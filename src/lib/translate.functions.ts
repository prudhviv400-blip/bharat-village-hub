import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { en, seeded, STRINGS_VERSION, type Strings } from "./i18n-strings";
import { AI_MODEL, languages } from "./config";

const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

function parseJson(text: string): Record<string, string> {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned) as unknown;
    if (parsed && typeof parsed === "object") {
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === "string") out[k] = v;
      }
      return out;
    }
  } catch {
    // ignore malformed output; English is the fallback
  }
  return {};
}

async function askAi(language: string, source: Record<string, string>): Promise<Record<string, string>> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return {};
  const res = await fetch(GATEWAY, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: AI_MODEL,
      messages: [
        {
          role: "system",
          content:
            `Translate app interface strings into ${language} for rural Indian users. ` +
            `Use very simple everyday words. Keep numbers, phone numbers and proper scheme names as they are. ` +
            `Reply with JSON only: the same keys, translated values. No explanation, no markdown.`,
        },
        { role: "user", content: JSON.stringify(source) },
      ],
    }),
  });
  if (!res.ok) return {};
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return parseJson(body.choices?.[0]?.message?.content ?? "");
}

/**
 * Returns the cached interface translation for a language, translating it with
 * the AI once and storing it in ui_translations. Missing keys fall back to
 * English in the client.
 */
export const getTranslations = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ language: z.string() }).parse(d))
  .handler(async ({ data }): Promise<{ strings: Strings }> => {
    const language = data.language;
    if (language === "English" || !(languages as readonly string[]).includes(language)) {
      return { strings: {} };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("ui_translations")
      .select("strings")
      .eq("language", language)
      .eq("cache_key", STRINGS_VERSION)
      .maybeSingle();

    if (row?.strings && Object.keys(row.strings as object).length > 0) {
      return { strings: row.strings as Strings };
    }

    const seed = (seeded[language] ?? {}) as Record<string, string>;
    const missing = Object.fromEntries(Object.entries(en).filter(([k]) => !(k in seed)));

    let translated: Record<string, string> = {};
    try {
      translated = await askAi(language, missing);
    } catch (error) {
      console.error("translation failed", error);
    }

    const strings = { ...translated, ...seed } as Strings;
    if (Object.keys(translated).length > 0) {
      await supabaseAdmin
        .from("ui_translations")
        .upsert({ language, cache_key: STRINGS_VERSION, strings }, { onConflict: "language,cache_key" });
    }
    return { strings };
  });
