import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { LIVE_MODEL, liveChatInstructions } from "@/lib/live-chat";
import { languages } from "@/lib/config";

const Body = z.object({ language: z.enum(languages).default("English") });
const WINDOW = 60_000;
const LIMIT = 5;
const hits = new Map<string, number[]>();

function rateLimited(request: Request) {
  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "anonymous";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW);
  if (recent.length >= LIMIT) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

export const Route = createFileRoute("/api/live-token")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const origin = request.headers.get("origin");
        if (origin && origin !== new URL(request.url).origin)
          return new Response(null, { status: 403 });
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success)
          return new Response(JSON.stringify({ error: "Invalid voice chat settings." }), {
            status: 400,
          });
        if (rateLimited(request))
          return new Response(
            JSON.stringify({ error: "Please wait a moment before starting another voice chat." }),
            { status: 429 },
          );

        const apiKey = process.env["GEMINI_API_KEY"];
        if (!apiKey)
          return new Response(JSON.stringify({ error: "Voice chat is not connected yet." }), {
            status: 503,
          });

        const now = Date.now();
        if (hits.size > 5000) {
          for (const [key, times] of hits) {
            if (times.every((time) => now - time >= WINDOW)) hits.delete(key);
          }
        }
        let upstream: Response;
        try {
          upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/auth_tokens", {
            method: "POST",
            signal: request.signal,
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({
              authToken: {
                uses: 1,
                expireTime: new Date(now + 10 * 60_000).toISOString(),
                newSessionExpireTime: new Date(now + 60_000).toISOString(),
                bidiGenerateContentSetup: {
                  model: `models/${LIVE_MODEL}`,
                  generationConfig: { responseModalities: ["AUDIO"] },
                  inputAudioTranscription: {},
                  outputAudioTranscription: {},
                  systemInstruction: {
                    parts: [{ text: liveChatInstructions(parsed.data.language) }],
                  },
                },
              },
            }),
          });
        } catch {
          if (request.signal.aborted) return new Response(null, { status: 499 });
          return new Response(
            JSON.stringify({ error: "Could not start voice chat. Please try again." }),
            { status: 502 },
          );
        }

        if (!upstream.ok) {
          // Google returns actionable validation details for token-creation
          // errors. Keep them server-side so the public UI never sees them.
          const detail = (await upstream.text().catch(() => "")).slice(0, 1200);
          console.error(`Gemini Live token creation failed [${upstream.status}]: ${detail}`);
          return new Response(
            JSON.stringify({ error: "Could not start voice chat. Please try again." }),
            { status: upstream.status === 429 ? 429 : 502 },
          );
        }
        const token = (await upstream.json().catch(() => null)) as { name?: string } | null;
        if (!token?.name)
          return new Response(
            JSON.stringify({ error: "Could not start voice chat. Please try again." }),
            { status: 502 },
          );
        return new Response(JSON.stringify({ token: token.name }), {
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
