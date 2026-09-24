import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { AI_MODEL, languages } from "./config";

const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

export type SchemeText = {
  description: string;
  benefits: string;
  eligibility_notes: string;
  how_to_apply: string[];
};

const hits = new Map<string, number[]>();
function limited(key: string, max = 20) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(key, list);
  return list.length > max;
}

export const translateScheme = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), language: z.string() }).parse(d))
  .handler(async ({ data }): Promise<{ text: SchemeText | null; error?: string }> => {
    if (data.language === "English" || !(languages as readonly string[]).includes(data.language)) {
      return { text: null };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cacheKey = `scheme:${data.id}:v1`;
    const { data: cached } = await supabaseAdmin
      .from("ui_translations")
      .select("strings")
      .eq("language", data.language)
      .eq("cache_key", cacheKey)
      .maybeSingle();
    if (cached?.strings && (cached.strings as SchemeText).description) {
      return { text: cached.strings as unknown as SchemeText };
    }
    if (limited("scheme")) return { text: null, error: "busy" };

    const { data: s } = await supabaseAdmin
      .from("schemes")
      .select("name, description, benefits, eligibility_notes, how_to_apply")
      .eq("id", data.id)
      .maybeSingle();
    if (!s) return { text: null, error: "missing" };

    const key = process.env["LOVABLE_API_KEY"];
    if (!key) return { text: null, error: "config" };
    try {
      const res = await fetch(GATEWAY, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: AI_MODEL,
          reasoning_effort: "low",
          messages: [
            {
              role: "system",
              content:
                `Translate this Indian government scheme text into ${data.language} using simple everyday words for rural users. ` +
                `Keep scheme names, numbers, amounts and website names exactly as given. Do not add information. ` +
                `Reply with JSON only: {"description": string, "benefits": string, "eligibility_notes": string, "how_to_apply": string[]}.`,
            },
            {
              role: "user",
              content: JSON.stringify({
                description: s.description,
                benefits: s.benefits,
                eligibility_notes: s.eligibility_notes,
                how_to_apply: s.how_to_apply,
              }),
            },
          ],
        }),
      });
      if (!res.ok) return { text: null, error: "ai" };
      const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const raw = (body.choices?.[0]?.message?.content ?? "")
        .trim()
        .replace(/^```(?:json)?/i, "")
        .replace(/```$/, "")
        .trim();
      const parsed = z
        .object({
          description: z.string(),
          benefits: z.string(),
          eligibility_notes: z.string(),
          how_to_apply: z.array(z.string()),
        })
        .parse(JSON.parse(raw));
      await supabaseAdmin
        .from("ui_translations")
        .upsert(
          { language: data.language, cache_key: cacheKey, strings: parsed },
          { onConflict: "language,cache_key" },
        );
      return { text: parsed };
    } catch (e) {
      console.error("scheme translation failed", e);
      return { text: null, error: "ai" };
    }
  });
