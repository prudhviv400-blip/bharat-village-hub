export type Season = "Kharif" | "Rabi" | "Zaid";

export type Crop = {
  name: string;
  seasons: Season[];
  soil: string;
  water: "Low" | "Medium" | "High";
  reason: string;
  states?: string[]; // preferred states; empty = pan-India
};

export function currentSeason(date = new Date()): Season {
  const m = date.getMonth() + 1;
  if (m >= 6 && m <= 10) return "Kharif";
  if (m >= 11 || m <= 3) return "Rabi";
  return "Zaid";
}

export const seasonInfo: Record<Season, string> = {
  Kharif: "June – October, sown with the monsoon",
  Rabi: "November – March, sown after monsoon in cool weather",
  Zaid: "April – May, short summer crops with irrigation",
};

const south = ["Andhra Pradesh", "Telangana", "Tamil Nadu", "Karnataka", "Kerala"];
const north = ["Punjab", "Haryana", "Uttar Pradesh", "Uttarakhand", "Himachal Pradesh", "Rajasthan", "Delhi"];
const east = ["West Bengal", "Odisha", "Bihar", "Jharkhand", "Assam", "Chhattisgarh"];
const west = ["Maharashtra", "Gujarat", "Madhya Pradesh", "Goa"];

export const crops: Crop[] = [
  { name: "Paddy (Rice)", seasons: ["Kharif"], soil: "Clay or loamy, holds water", water: "High", reason: "Monsoon rain fills fields; main staple with assured MSP.", states: [...south, ...east] },
  { name: "Cotton", seasons: ["Kharif"], soil: "Black cotton soil", water: "Medium", reason: "Thrives in warm monsoon months on black soil.", states: ["Maharashtra", "Gujarat", "Telangana", "Andhra Pradesh", "Punjab", "Haryana"] },
  { name: "Maize", seasons: ["Kharif", "Rabi"], soil: "Well-drained loam", water: "Medium", reason: "Fast growing, good fodder and grain demand.", states: [] },
  { name: "Soybean", seasons: ["Kharif"], soil: "Black or loamy", water: "Medium", reason: "Fixes nitrogen and improves soil; strong oil market.", states: ["Madhya Pradesh", "Maharashtra", "Rajasthan"] },
  { name: "Groundnut", seasons: ["Kharif", "Zaid"], soil: "Sandy loam", water: "Low", reason: "Handles light soils and short dry spells.", states: ["Gujarat", "Andhra Pradesh", "Tamil Nadu", "Karnataka", "Rajasthan"] },
  { name: "Bajra (Pearl millet)", seasons: ["Kharif"], soil: "Sandy, poor soils", water: "Low", reason: "Drought-tolerant, low input, nutritious millet.", states: ["Rajasthan", "Gujarat", "Haryana", "Maharashtra"] },
  { name: "Arhar (Pigeon pea)", seasons: ["Kharif"], soil: "Well-drained loam", water: "Low", reason: "Deep roots survive dry spells; pulses fetch good price.", states: ["Maharashtra", "Karnataka", "Madhya Pradesh", "Uttar Pradesh"] },
  { name: "Wheat", seasons: ["Rabi"], soil: "Loamy, well-drained", water: "Medium", reason: "Cool winter suits growth; assured procurement.", states: [...north, "Madhya Pradesh", "Bihar"] },
  { name: "Mustard", seasons: ["Rabi"], soil: "Light loam", water: "Low", reason: "Needs only 1–2 irrigations; oilseed demand is high.", states: ["Rajasthan", "Haryana", "Uttar Pradesh", "Madhya Pradesh"] },
  { name: "Chana (Chickpea)", seasons: ["Rabi"], soil: "Sandy loam to black", water: "Low", reason: "Grows on residual moisture; improves soil nitrogen.", states: ["Madhya Pradesh", "Maharashtra", "Rajasthan", "Karnataka"] },
  { name: "Potato", seasons: ["Rabi"], soil: "Loose, well-drained loam", water: "Medium", reason: "Cool nights give good tuber size; quick 90-day crop.", states: ["Uttar Pradesh", "West Bengal", "Bihar", "Punjab", "Gujarat"] },
  { name: "Onion", seasons: ["Rabi", "Kharif"], soil: "Well-drained loam", water: "Medium", reason: "High market demand; stores well after rabi harvest.", states: ["Maharashtra", "Karnataka", "Gujarat", "Madhya Pradesh"] },
  { name: "Sugarcane", seasons: ["Rabi", "Zaid"], soil: "Deep loam", water: "High", reason: "Long-duration cash crop where canal water is available.", states: ["Uttar Pradesh", "Maharashtra", "Karnataka", "Tamil Nadu"] },
  { name: "Moong (Green gram)", seasons: ["Zaid", "Kharif"], soil: "Loam", water: "Low", reason: "60-day summer pulse; adds nitrogen before kharif.", states: [] },
  { name: "Watermelon", seasons: ["Zaid"], soil: "Sandy loam", water: "Medium", reason: "Hot summer sells well; grows on riverbeds.", states: [] },
  { name: "Cucumber", seasons: ["Zaid"], soil: "Loam with compost", water: "Medium", reason: "Quick summer vegetable with steady local demand.", states: [] },
  { name: "Vegetables (Tomato, Brinjal, Okra)", seasons: ["Kharif", "Rabi", "Zaid"], soil: "Fertile loam", water: "Medium", reason: "Short cycle, sell fresh at local market year-round.", states: [] },
  { name: "Ragi (Finger millet)", seasons: ["Kharif"], soil: "Red loam", water: "Low", reason: "Hardy, nutritious, suits dry uplands.", states: ["Karnataka", "Tamil Nadu", "Andhra Pradesh", "Odisha"] },
  { name: "Jute", seasons: ["Kharif"], soil: "Alluvial, moist", water: "High", reason: "Humid monsoon climate; fibre demand from mills.", states: ["West Bengal", "Assam", "Bihar", "Odisha"] },
  { name: "Turmeric", seasons: ["Kharif"], soil: "Well-drained loam", water: "Medium", reason: "High-value spice crop with 8–9 month cycle.", states: ["Telangana", "Andhra Pradesh", "Tamil Nadu", "Maharashtra", "Odisha"] },
];

export function suggestCrops(season: Season, state?: string) {
  return crops
    .filter((c) => c.seasons.includes(season))
    .map((c) => ({ ...c, local: !!state && !!c.states?.length && c.states.includes(state) }))
    .sort((a, b) => Number(b.local) - Number(a.local) || (a.states?.length ? 1 : 0) - (b.states?.length ? 1 : 0));
}

export const indianStates = [...north, ...south, ...east, ...west, "Jammu and Kashmir", "Ladakh", "Sikkim", "Meghalaya", "Manipur", "Mizoram", "Nagaland", "Tripura", "Arunachal Pradesh", "Puducherry", "Chandigarh", "Andaman and Nicobar Islands", "Lakshadweep", "Dadra and Nagar Haveli and Daman and Diu"].sort();

/** The next season to plan for: Kharif (Jun–Jul), Rabi (Oct–Dec), Zaid (Feb–Mar). */
export function nextSeason(date = new Date()): Season {
  const m = date.getMonth() + 1;
  if (m >= 1 && m <= 3) return "Zaid";
  if (m >= 4 && m <= 7) return "Kharif";
  if (m >= 8 && m <= 12) return "Rabi";
  return "Kharif";
}

export function seasonWhenKey(season: Season): "season.kharifWhen" | "season.rabiWhen" | "season.zaidWhen" {
  if (season === "Kharif") return "season.kharifWhen";
  if (season === "Rabi") return "season.rabiWhen";
  return "season.zaidWhen";
}
