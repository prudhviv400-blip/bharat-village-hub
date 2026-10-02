import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type CropAdvice = {
  name: string;
  water: "Low" | "Medium" | "High";
  reason: string;
};

export type Advice = {
  place: string;
  climate: string;
  soil: string;
  crops: CropAdvice[];
};

const Input = z.object({
  place: z.string().max(120).optional(),
  lat: z.number().optional(),
  lon: z.number().optional(),
  season: z.enum(["Kharif", "Rabi", "Zaid"]),
  language: z.string().max(40).default("English"),
});

function clean(text: string) {
  return text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
}

const water = new Set(["Low", "Medium", "High"]);

function parseAdvice(text: string, place: string): Advice | null {
  try {
    const raw = JSON.parse(clean(text)) as Record<string, unknown>;

    const list = Array.isArray(raw["crops"])
      ? (raw["crops"] as Record<string, unknown>[])
      : [];

    const crops: CropAdvice[] = list
      .filter(
        (c) =>
          typeof c["name"] === "string" &&
          typeof c["reason"] === "string",
      )
      .slice(0, 6)
      .map((c) => ({
        name: String(c["name"]),
        water: water.has(String(c["water"]))
          ? (String(c["water"]) as CropAdvice["water"])
          : "Medium",
        reason: String(c["reason"]),
      }));

    if (crops.length === 0) return null;

    return {
      place:
        typeof raw["place"] === "string"
          ? String(raw["place"])
          : place,
      climate:
        typeof raw["climate"] === "string"
          ? String(raw["climate"])
          : "",
      soil:
        typeof raw["soil"] === "string"
          ? String(raw["soil"])
          : "",
      crops,
    };
  } catch {
    return null;
  }
}

// Very simple in-memory rate limit per worker instance.
const hits = new Map<string, number[]>();

function allow(
  key: string,
  limit = 12,
  windowMs = 60_000,
) {
  const now = Date.now();

  const list = (hits.get(key) ?? []).filter(
    (t) => now - t < windowMs,
  );

  if (list.length >= limit) return false;

  list.push(now);
  hits.set(key, list);

  return true;
}

export const getCropAdvice = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }): Promise<Advice> => {
    const key = process.env["GEMINI_API_KEY"];

    if (!key) {
      throw new Error("AI is not configured.");
    }

    if (!allow("crop-advice")) {
      throw new Error(
        "Too many requests. Please wait a minute and try again.",
      );
    }

    const place =
      data.place?.trim() ||
      (data.lat != null && data.lon != null
        ? `latitude ${data.lat.toFixed(3)}, longitude ${data.lon.toFixed(3)}`
        : "");

    if (!place) {
      throw new Error(
        "Please give a place or use your location.",
      );
    }

    const model = "gemini-3.5-flash-lite";

    const systemPrompt =
      "You advise Indian smallholder farmers. Use typical rainfall, " +
      "temperature, soil type, irrigation availability and local market " +
      "demand for the place given. Reply with JSON only, no markdown. " +
      `The JSON must have this structure: ` +
      `{"place":string,"climate":string,"soil":string,"crops":[` +
      `{"name":string,"water":"Low"|"Medium"|"High","reason":string}]}. ` +
      'Return exactly 6 crops. "reason" must be one short simple sentence. ' +
      '"water" must be exactly Low, Medium or High in English. ' +
      `Write place, climate, soil, crop names and reasons in ${data.language}, ` +
      "using very simple words. Do not invent subsidy amounts or prices.";

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: systemPrompt,
              },
            ],
          },

          contents: [
            {
              role: "user",
              parts: [
                {
                  text:
                    `Place: ${place}. ` +
                    `Season: ${data.season}. ` +
                    "Give the 6 best crops to sow in this season here.",
                },
              ],
            },
          ],

          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 600,
            responseMimeType: "application/json",
          },
        }),
      },
    );

    if (!res.ok) {
      const detail = await res.text().catch(() => "");

      console.error(
        `Gemini crop advice failed [${res.status}]: ${detail}`,
      );

      if (res.status === 429) {
        throw new Error(
          "The advice service is busy. Please try again in a minute.",
        );
      }

      if (res.status === 503) {
        throw new Error(
          "Gemini is temporarily busy. Please try again in a minute.",
        );
      }

      throw new Error(
        "Could not get advice right now. Please try again.",
      );
    }

    const body = (await res.json()) as {
      candidates?: {
        content?: {
          parts?: {
            text?: string;
          }[];
        };
      }[];
    };

    const text =
      body.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

    const advice = parseAdvice(text, place);

    if (!advice) {
      console.error(
        "Gemini returned an invalid crop advice response:",
        text,
      );

      throw new Error(
        "Could not get advice right now. Please try again.",
      );
    }

    return advice;
  });