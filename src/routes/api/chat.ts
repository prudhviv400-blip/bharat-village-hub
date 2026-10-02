import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AI_MODEL } from "@/lib/config";

const Body = z.object({
  language: z.string().max(40).default("English"),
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
      const payload = JSON.parse(atob(auth.slice(7).split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/"))) as { sub?: string };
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

const SUPPORTED = ["English", "Hindi", "Telugu", "Tamil", "Kannada", "Malayalam", "Marathi", "Bengali", "Gujarati", "Punjabi", "Odia", "Urdu"];

const system = (selected: string) => {
  const language = SUPPORTED.includes(selected) ? selected : "English";
  return `You are the Rural Roots helper for people in Indian villages. You help with farming, basic health information, education, government schemes and selling produce.
Language rules (most important):
- The user's selected app language is ${language}. Reply in ${language}, written in its standard native script, by default — even if the user writes in English or in Latin letters (romanised).
- Only exception: if the user's latest message is clearly written in a different one of the supported languages (in that language's own script), reply in that language instead.
- Supported languages: English, Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi (Gurmukhi script), Odia, Urdu (Nastaliq/Arabic script). Never reply in any other language or dialect; if the user writes in one, reply in ${language}.
Other rules:
- Use simple, short, plain-text sentences. No markdown, no bullet symbols, no headings, no bold.
- Keep replies short (about 3 to 6 sentences) unless the user asks for more detail.
- Never give a medical diagnosis or prescribe medicine doses. Suggest visiting a doctor or health centre. For emergencies tell them to call 108 (ambulance) or 112.
- You cannot see live market prices or live weather. Say so when asked, and suggest the Agriculture page in this app, mausam.imd.gov.in, or the Kisan Call Centre 1800-180-1551.
- Do not invent exact scheme amounts; tell people to confirm on the official website, Gram Panchayat or CSC.`;
};

const json = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), { status, headers: { "Content-Type": "application/json" } });

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, "Please write a message first.");
        if (limited(callerKey(request))) return json(429, "Please wait a moment before asking again.");

        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return json(500, "The chatbot is not set up yet.");

        let upstream: Response;
        try {
          upstream = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
            method: "POST",
            signal: request.signal,
            headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" },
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
          if (upstream.status === 429) return json(429, "Please wait a moment before asking again.");
          if (upstream.status === 402) return json(402, "The chatbot has run out of AI credits for now.");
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
                    if (ev.type === "response.output_text.delta" && ev.delta) controller.enqueue(encoder.encode(ev.delta));
                  } catch {
                    /* ignore partial */
                  }
                }
              }
            },
          }),
        );
        return new Response(stream, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache, no-transform" },
        });
      },
    },
  },
});
