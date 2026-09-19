// Single place to change the AI model used by the chatbot.
export const AI_MODEL = "openai/gpt-6-astra";

export const languages = [
  "English",
  "Hindi",
  "Telugu",
  "Tamil",
  "Kannada",
  "Malayalam",
  "Marathi",
  "Bengali",
  "Gujarati",
  "Punjabi",
  "Odia",
  "Urdu",
] as const;

export const speechLocale: Record<string, string> = {
  English: "en-IN",
  Hindi: "hi-IN",
  Telugu: "te-IN",
  Tamil: "ta-IN",
  Kannada: "kn-IN",
  Malayalam: "ml-IN",
  Marathi: "mr-IN",
  Bengali: "bn-IN",
  Gujarati: "gu-IN",
  Punjabi: "pa-IN",
  Odia: "or-IN",
  Urdu: "ur-IN",
};

export const productCategories = ["Grains", "Vegetables", "Fruits", "Dairy", "Seeds", "Livestock", "Tools", "Other"] as const;

export const occupations = ["farmer", "labourer", "student", "artisan", "dairy", "fisher", "trader", "entrepreneur", "other"] as const;
export const socialCategories = ["General", "OBC", "SC", "ST", "Minority"] as const;
