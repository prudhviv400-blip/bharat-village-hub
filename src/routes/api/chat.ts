import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AI_MODEL, languages } from "@/lib/config";
import { TEXT_FALLBACK_MODELS, TEXT_MODEL } from "@/lib/live-chat";

const Body = z.object({
  language: z.enum(languages).default("English"),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(30),
});

const LIMIT = 8;
const WINDOW = 60_000;
const hits = new Map<string, number[]>();

function callerKey(request: Request) {
  const auth = request.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    try {
      const payload = JSON.parse(
        atob(auth.slice(7).split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/")),
      ) as { sub?: string };
      if (payload.sub) return `u:${payload.sub}`;
    } catch {
      /* fall through to IP */
    }
  }
  return `ip:${request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "anon"}`;
}

function limited(key: string) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < WINDOW);
  if (list.length >= LIMIT) {
    hits.set(key, list);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  return false;
}

const system = (selected: string) => {
  const language = selected.slice(0, 40) || "English";
  return `You are the Rural Roots helper for people in Indian villages. You help with farming, basic health information, education, government schemes and selling produce.
Language rules (most important):
- The user's selected app language is ${language}. Reply in ${language}, written in its standard native script, by default — even if the user writes in English or in Latin letters (romanised).
- If the user's latest message is clearly in another language, answer in that language. Try to understand and answer in any language the user uses; do not restrict yourself to a fixed language list. If you cannot understand, ask a short clarification in ${language}.
Other rules:
- Use simple, short, plain-text sentences. No markdown, no bullet symbols, no headings, no bold.
- Keep the first reply brief: 1 to 3 short sentences. Add detail only if the user asks.
- Never give a medical diagnosis or prescribe medicine doses. Suggest visiting a doctor or health centre. For emergencies tell them to call 108 (ambulance) or 112.
- You cannot see live market prices or live weather. Say so when asked, and suggest the Agriculture page in this app, mausam.imd.gov.in, or the Kisan Call Centre 1800-180-1551.
- Do not invent exact scheme amounts; tell people to confirm on the official website, Gram Panchayat or CSC.`;
};

const json = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function geminiTextStream(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  const emitFrames = (input: string, controller: TransformStreamDefaultController<Uint8Array>) => {
    const frames = input.split(/\r?\n\r?\n/);
    buffer = frames.pop() ?? "";
    for (const frame of frames) {
      for (const line of frame.split(/\r?\n/)) {
        if (!line.startsWith("data:")) continue;
        try {
          const data = JSON.parse(line.slice(5).trim()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          for (const part of data.candidates?.[0]?.content?.parts ?? []) {
            if (part.text) controller.enqueue(encoder.encode(part.text));
          }
        } catch {
          // Ignore keep-alive frames and non-text events.
        }
      }
    }
  };
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        emitFrames(buffer, controller);
      },
      flush(controller) {
        buffer += decoder.decode();
        if (buffer.trim()) emitFrames(`${buffer}\n\n`, controller);
      },
    }),
  );
}

function localOllamaUrl() {
  const configured = process.env["OLLAMA_BASE_URL"] ?? "http://127.0.0.1:11434";
  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    return null;
  }
  // Ollama is a development-only local service. Never let an environment value
  // turn this route into a proxy to an arbitrary host or public Ollama server.
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    return null;
  return url;
}

function ollamaStream(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line) as { message?: { content?: string } };
            if (data.message?.content) controller.enqueue(encoder.encode(data.message.content));
          } catch {
            // Ignore malformed or incomplete Ollama stream frames.
          }
        }
      },
      flush(controller) {
        if (!buffer.trim()) return;
        try {
          const data = JSON.parse(buffer) as { message?: { content?: string } };
          if (data.message?.content) controller.enqueue(encoder.encode(data.message.content));
        } catch {
          // The final frame may be empty when the model closes normally.
        }
      },
    }),
  );
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, "Please write a message first.");
        if (limited(callerKey(request)))
          return json(429, "Please wait a moment before asking again.");

        const provider = process.env["CHAT_PROVIDER"] ?? "gemini";
        if (provider === "ollama") {
          if (process.env["NODE_ENV"] === "production") {
            return json(503, "Local Ollama is available only during development.");
          }
          const baseUrl = localOllamaUrl();
          if (!baseUrl)
            return json(500, "Ollama must use a local address such as http://127.0.0.1:11434.");
          let upstream: Response;
          try {
            upstream = await fetch(new URL("/api/chat", baseUrl), {
              method: "POST",
              signal: request.signal,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                model: process.env["OLLAMA_MODEL"] ?? "qwen2.5-coder:7b",
                messages: [
                  { role: "system", content: system(parsed.data.language) },
                  ...parsed.data.messages,
                ],
                stream: true,
              }),
            });
          } catch {
            if (request.signal.aborted) return new Response(null, { status: 499 });
            return json(502, "Could not reach local Ollama. Start Ollama and try again.");
          }
          if (!upstream.ok || !upstream.body) {
            const text = await upstream.text().catch(() => "");
            console.error(`Local Ollama failed [${upstream.status}]: ${text}`);
            return json(
              502,
              "Local Ollama could not reply. Check that the selected model is installed.",
            );
          }
          return new Response(ollamaStream(upstream.body), {
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "no-cache, no-transform",
            },
          });
        }

        if (provider === "gemini") {
          const apiKey = process.env["GEMINI_API_KEY"];
          if (!apiKey) return json(500, "The chatbot is not set up yet.");
          const requestModel = (model: string) =>
            fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
              {
                method: "POST",
                signal: request.signal,
                headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
                body: JSON.stringify({
                  systemInstruction: { parts: [{ text: system(parsed.data.language) }] },
                  contents: parsed.data.messages.map((message) => ({
                    role: message.role === "assistant" ? "model" : "user",
                    parts: [{ text: message.content }],
                  })),
                  generationConfig: { maxOutputTokens: 384, temperature: 0.4 },
                }),
              },
            );
          let activeModel = TEXT_MODEL;
          let upstream: Response;
          try {
            upstream = await requestModel(activeModel);
          } catch {
            if (request.signal.aborted) return new Response(null, { status: 499 });
            return json(502, "The chatbot could not connect right now. Please try again.");
          }
          for (const fallbackModel of TEXT_FALLBACK_MODELS) {
            if (upstream.status !== 503) break;
            const detail = await upstream.text().catch(() => "");
            console.warn(
              `Gemini ${activeModel} unavailable; trying ${fallbackModel}: ${detail}`,
            );
            activeModel = fallbackModel;
            try {
              upstream = await requestModel(activeModel);
            } catch {
              if (request.signal.aborted) return new Response(null, { status: 499 });
              return json(502, "The chatbot could not connect right now. Please try again.");
            }
          }
          if (!upstream.ok || !upstream.body) {
            const detail = await upstream.text().catch(() => "");
            console.error(
              `Gemini text request failed on ${activeModel} [${upstream.status}]: ${detail}`,
            );
            if (upstream.status === 429)
              return json(
                429,
                "The free chatbot limit has been reached for now. Please try again later.",
              );
            if (upstream.status === 503)
              return json(503, "Gemini is temporarily busy. Please try again in a minute.");
            return json(502, "The chatbot could not reply right now. Please try again.");
          }
          return new Response(geminiTextStream(upstream.body), {
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "no-cache, no-transform",
            },
          });
        }

        if (provider !== "lovable")
          return json(500, "The configured chatbot provider is not supported.");
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return json(500, "The chatbot is not set up yet.");

        let upstream: Response;
        try {
          upstream = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
            method: "POST",
            signal: request.signal,
            headers: {
              "Content-Type": "application/json",
              "Lovable-API-Key": apiKey,
              "X-Lovable-AIG-SDK": "fetch",
            },
            body: JSON.stringify({
              model: AI_MODEL,
              instructions: system(parsed.data.language),
              input: parsed.data.messages.map((m) => ({ role: m.role, content: m.content })),
              stream: true,
              store: false,
              reasoning: { effort: "low" },
            }),
          });
        } catch (e) {
          if (request.signal.aborted) return new Response(null, { status: 499 });
          throw e;
        }

        if (!upstream.ok || !upstream.body) {
          const text = await upstream.text().catch(() => "");
          console.error(`Chat gateway failed [${upstream.status}]: ${text}`);
          if (upstream.status === 429)
            return json(429, "Please wait a moment before asking again.");
          if (upstream.status === 402)
            return json(402, "The chatbot has run out of AI credits for now.");
          return json(upstream.status, "The chatbot could not reply right now. Please try again.");
        }

        // Turn the gateway's event stream into plain text chunks.
        const decoder = new TextDecoder();
        const encoder = new TextEncoder();
        let buffer = "";
        const stream = upstream.body.pipeThrough(
          new TransformStream<Uint8Array, Uint8Array>({
            transform(chunk, controller) {
              buffer += decoder.decode(chunk, { stream: true });
              const frames = buffer.split("\n\n");
              buffer = frames.pop() ?? "";
              for (const frame of frames) {
                for (const line of frame.split("\n")) {
                  if (!line.startsWith("data:")) continue;
                  const data = line.slice(5).trim();
                  if (!data || data === "[DONE]") continue;
                  try {
                    const ev = JSON.parse(data) as { type?: string; delta?: string };
                    if (ev.type === "response.output_text.delta" && ev.delta)
                      controller.enqueue(encoder.encode(ev.delta));
                  } catch {
                    /* ignore partial */
                  }
                }
              }
            },
          }),
        );
        return new Response(stream, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
          },
        });
      },
    },
  },
});
