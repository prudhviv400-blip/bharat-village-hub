import { useQuery } from "@tanstack/react-query";

export type Place = {
  id: string;
  name: string;
  type: string;
  lat: number;
  lon: number;
  phone?: string;
  address?: string;
  distanceKm?: number;
};

const labels: Record<string, string> = {
  hospital: "Hospital",
  clinic: "Health centre",
  doctors: "Doctor",
  pharmacy: "Pharmacy",
  school: "School",
  college: "College",
  university: "University",
};

function distance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function fetchPlaces(lat: number, lon: number, amenities: string[], radiusKm = 15): Promise<Place[]> {
  const r = radiusKm * 1000;
  const filter = `["amenity"~"^(${amenities.join("|")})$"]`;
  const query = `[out:json][timeout:25];(node${filter}(around:${r},${lat},${lon});way${filter}(around:${r},${lat},${lon}););out center tags 60;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    body: "data=" + encodeURIComponent(query),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  if (!res.ok) throw new Error("Could not load nearby places");
  const d = (await res.json()) as {
    elements: { id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[];
  };
  const places: Place[] = [];
  for (const e of d.elements) {
    const plat = e.lat ?? e.center?.lat;
    const plon = e.lon ?? e.center?.lon;
    const t = e.tags ?? {};
    const name = t["name"];
    const amenity = t["amenity"] ?? "";
    if (plat == null || plon == null || !name) continue;
    const address = [t["addr:street"], t["addr:village"] || t["addr:city"], t["addr:district"]]
      .filter(Boolean)
      .join(", ");
    const phone = t["phone"] || t["contact:phone"];
    places.push({
      id: String(e.id),
      name,
      type: labels[amenity] ?? amenity,
      lat: plat,
      lon: plon,
      distanceKm: distance(lat, lon, plat, plon),
      ...(phone ? { phone } : {}),
      ...(address ? { address } : {}),
    });
  }
  return places.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
}

export function usePlaces(kind: "health" | "education", lat?: number, lon?: number) {
  const amenities = kind === "health" ? ["hospital", "clinic", "doctors", "pharmacy"] : ["school", "college", "university"];
  return useQuery({
    queryKey: ["places", kind, lat, lon],
    queryFn: () => fetchPlaces(lat!, lon!, amenities),
    enabled: lat != null && lon != null,
    staleTime: 60 * 60 * 1000,
  });
}
