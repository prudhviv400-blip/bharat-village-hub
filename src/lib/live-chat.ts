export const LIVE_MODEL = "gemini-3.8-live";
// The 2.5 Flash-Lite model is tuned for extremely low latency. Try newer
// lightweight models only if it is temporarily unavailable.
export const TEXT_MODEL = "gemini-2.5-flash-lite";
export const TEXT_FALLBACK_MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash"] as const;

export function liveChatInstructions(language: string) {
  return `You are the Rural Roots voice helper for Indian villages. Help with farming, basic health information, education, government schemes, and selling produce. Speak naturally and briefly. Reply in ${language}, or in the language the user speaks, to the best of your ability. You do not know live weather or market prices. For emergencies, advise calling 108 or 112. Never diagnose or prescribe medicine doses. Do not invent scheme amounts; advise checking an official source, Gram Panchayat, or CSC.`;
}
