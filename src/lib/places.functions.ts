import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const selectors: Record<string, string[]> = {
  hospitals: ['nwr["amenity"="hospital"]'],
  phc: ['nwr["amenity"="clinic"]', 'nwr["healthcare"="centre"]', 'nwr["amenity"="doctors"]'],
  pharmacy: ['nwr["amenity"="pharmacy"]', 'nwr["healthcare"="pharmacy"]'],
  blood: ['nwr["healthcare"="blood_donation"]', 'nwr["healthcare"="blood_bank"]', 'nwr["name"~"blood bank",i]'],
  vet: ['nwr["amenity"="veterinary"]'],
  schools: ['nwr["amenity"="school"]'],
  govSchools: [
    'nwr["amenity"="school"]["operator:type"~"government|public",i]',
    'nwr["amenity"="school"]["name"~"government|govt|zphs|zilla|mpups|kendriya|navodaya|sarkari",i]',
  ],
  colleges: ['nwr["amenity"="college"]', 'nwr["amenity"="university"]'],
  iti: ['nwr["name"~"ITI|industrial training|skill|polytechnic",i]["amenity"]', 'nwr["amenity"="training"]'],
  anganwadi: ['nwr["name"~"anganwadi|anganvadi",i]', 'nwr["amenity"="kindergarten"]'],
};

const Input = z.object({
  category: z.enum(Object.keys(selectors) as [string, ...string[]]),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

export type NearbyPlace = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  distanceKm: number;
  phone?: string;
  address?: string;
};

function distance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const cache = new Map<string, { at: number; data: NearbyPlace[] }>();

export const getNearbyPlaces = createServerFn({ method: "POST" })
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data }): Promise<NearbyPlace[]> => {
    const key = `${data.category}:${data.lat.toFixed(2)}:${data.lon.toFixed(2)}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 60 * 60 * 1000) return hit.data;

    const radius = 20000;
    const parts = (selectors[data.category] ?? []).map((s) => `${s}(around:${radius},${data.lat},${data.lon});`).join("");
    const query = `[out:json][timeout:25];(${parts});out center tags 80;`;
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: "data=" + encodeURIComponent(query),
      headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "RuralRoots/1.0" },
    });
    if (!res.ok) {
      console.error("Overpass failed", res.status, await res.text().catch(() => ""));
      throw new Error("Could not load nearby places");
    }
    const d = (await res.json()) as {
      elements: { id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[];
    };
    const seen = new Set<string>();
    const out: NearbyPlace[] = [];
    for (const e of d.elements ?? []) {
      const plat = e.lat ?? e.center?.lat;
      const plon = e.lon ?? e.center?.lon;
      const t = e.tags ?? {};
      const name = t["name"] || t["name:en"];
      if (plat == null || plon == null || !name) continue;
      const id = String(e.id);
      if (seen.has(id)) continue;
      seen.add(id);
      const phone = t["phone"] || t["contact:phone"] || t["contact:mobile"];
      const address = [t["addr:street"], t["addr:village"] || t["addr:city"] || t["addr:place"], t["addr:district"]]
        .filter(Boolean)
        .join(", ");
      out.push({
        id,
        name,
        lat: plat,
        lon: plon,
        distanceKm: distance(data.lat, data.lon, plat, plon),
        ...(phone ? { phone } : {}),
        ...(address ? { address } : {}),
      });
    }
    out.sort((a, b) => a.distanceKm - b.distanceKm);
    const result = out.slice(0, 25);
    cache.set(key, { at: Date.now(), data: result });
    return result;
  });
