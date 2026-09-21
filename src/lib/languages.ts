// Language metadata: native names, script fonts, and the state → language map.

export const languageNames: Record<string, string> = {
  English: "English",
  Hindi: "हिन्दी",
  Telugu: "తెలుగు",
  Tamil: "தமிழ்",
  Kannada: "ಕನ್ನಡ",
  Malayalam: "മലയാളം",
  Marathi: "मराठी",
  Bengali: "বাংলা",
  Gujarati: "ગુજરાતી",
  Punjabi: "ਪੰਜਾਬੀ",
  Odia: "ଓଡ଼ିଆ",
  Urdu: "اردو",
};

export const languageCode: Record<string, string> = {
  English: "en",
  Hindi: "hi",
  Telugu: "te",
  Tamil: "ta",
  Kannada: "kn",
  Malayalam: "ml",
  Marathi: "mr",
  Bengali: "bn",
  Gujarati: "gu",
  Punjabi: "pa",
  Odia: "or",
  Urdu: "ur",
};

// Font stack per language so the right Noto script font is used.
export const languageFont: Record<string, string> = {
  English: '"Lato", ui-sans-serif, sans-serif',
  Hindi: '"Noto Sans Devanagari", "Lato", sans-serif',
  Marathi: '"Noto Sans Devanagari", "Lato", sans-serif',
  Telugu: '"Noto Sans Telugu", "Lato", sans-serif',
  Tamil: '"Noto Sans Tamil", "Lato", sans-serif',
  Kannada: '"Noto Sans Kannada", "Lato", sans-serif',
  Malayalam: '"Noto Sans Malayalam", "Lato", sans-serif',
  Bengali: '"Noto Sans Bengali", "Lato", sans-serif',
  Gujarati: '"Noto Sans Gujarati", "Lato", sans-serif',
  Punjabi: '"Noto Sans Gurmukhi", "Lato", sans-serif',
  Odia: '"Noto Sans Oriya", "Lato", sans-serif',
  Urdu: '"Noto Nastaliq Urdu", "Noto Sans Arabic", "Lato", sans-serif',
};

export const rtlLanguages = ["Urdu"];

export const stateLanguage: Record<string, string> = {
  "Andhra Pradesh": "Telugu",
  Telangana: "Telugu",
  "Tamil Nadu": "Tamil",
  Puducherry: "Tamil",
  Karnataka: "Kannada",
  Kerala: "Malayalam",
  Lakshadweep: "Malayalam",
  Maharashtra: "Marathi",
  Goa: "Marathi",
  Gujarat: "Gujarati",
  "Dadra and Nagar Haveli and Daman and Diu": "Gujarati",
  "West Bengal": "Bengali",
  Tripura: "Bengali",
  Odisha: "Odia",
  Punjab: "Punjabi",
  "Jammu and Kashmir": "Urdu",
  "Uttar Pradesh": "Hindi",
  Bihar: "Hindi",
  "Madhya Pradesh": "Hindi",
  Rajasthan: "Hindi",
  Haryana: "Hindi",
  "Himachal Pradesh": "Hindi",
  Uttarakhand: "Hindi",
  Jharkhand: "Hindi",
  Chhattisgarh: "Hindi",
  Delhi: "Hindi",
  Chandigarh: "Hindi",
  Ladakh: "Hindi",
  "Andaman and Nicobar Islands": "Hindi",
};

export function languageForState(state?: string | null): string {
  if (!state) return "English";
  return stateLanguage[state] ?? "English";
}
