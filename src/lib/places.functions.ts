import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const selectors: Record<string, string[]> = {
  hospitals: ['nwr["amenity"="hospital"]'],

  phc: [
    'nwr["amenity"="clinic"]',
    'nwr["healthcare"="centre"]',
    'nwr["amenity"="doctors"]',
  ],

  pharmacy: [
    'nwr["amenity"="pharmacy"]',
    'nwr["healthcare"="pharmacy"]',
  ],

  blood: [
    'nwr["healthcare"="blood_donation"]',
    'nwr["healthcare"="blood_bank"]',
    'nwr["name"~"blood bank",i]',
  ],

  vet: ['nwr["amenity"="veterinary"]'],

  schools: ['nwr["amenity"="school"]'],

  govSchools: [
    'nwr["amenity"="school"]["operator:type"~"government|public",i]',
    'nwr["amenity"="school"]["name"~"government|govt|zphs|zilla|mpups|kendriya|navodaya|sarkari",i]',
  ],

  colleges: [
    'nwr["amenity"="college"]',
    'nwr["amenity"="university"]',
  ],

  iti: [
    'nwr["name"~"ITI|industrial training|skill|polytechnic",i]["amenity"]',
    'nwr["amenity"="training"]',
  ],

  anganwadi: [
    'nwr["name"~"anganwadi|anganvadi",i]',
    'nwr["amenity"="kindergarten"]',
  ],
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

/**
 * Straight-line distance.
 * Used as a fallback if road routing fails.
 */
function straightLineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

  const a =
    Math.sin(toRadians(lat2 - lat1) / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(toRadians(lon2 - lon1) / 2) ** 2;

  return (
    6371 *
    2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
}

/**
 * Get driving distance from OSRM.
 *
 * If OSRM fails for any reason, use straight-line distance
 * instead of breaking the entire nearby-places page.
 */
async function roadDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) {
  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${lon1},${lat1};${lon2},${lat2}` +
      `?overview=false`;

    const res = await fetch(url);

    if (!res.ok) {
      throw new Error(`OSRM request failed: ${res.status}`);
    }

    const data = (await res.json()) as {
      routes?: {
        distance?: number;
      }[];
    };

    const meters = data.routes?.[0]?.distance;

    if (typeof meters !== "number") {
      throw new Error("No route distance returned");
    }

    return meters / 1000;
  } catch (error) {
    console.error(
      "Road routing failed, using straight-line distance:",
      error,
    );

    return straightLineDistance(
      lat1,
      lon1,
      lat2,
      lon2,
    );
  }
}

const cache = new Map<
  string,
  {
    at: number;
    data: NearbyPlace[];
  }
>();

export const getNearbyPlaces = createServerFn({
  method: "POST",
})
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data }): Promise<NearbyPlace[]> => {
    /**
     * Cache nearby-place results for one hour.
     *
     * Coordinates are rounded to 2 decimal places so nearby
     * requests can reuse the same cached Overpass result.
     */
    const key = `${data.category}:${data.lat.toFixed(2)}:${data.lon.toFixed(2)}`;

    const hit = cache.get(key);

    if (hit && Date.now() - hit.at < 60 * 60 * 1000) {
      return hit.data;
    }

    /**
     * Search within 20 km around the user's location.
     */
    const radius = 20000;

    const parts = (selectors[data.category] ?? [])
      .map(
        (selector) =>
          `${selector}(around:${radius},${data.lat},${data.lon});`,
      )
      .join("");

    const query =
      `[out:json][timeout:25];` +
      `(${parts});` +
      `out center tags 80;`;

    /**
     * Get places from OpenStreetMap / Overpass.
     */
    const res = await fetch(
      "https://overpass-api.de/api/interpreter",
      {
        method: "POST",
        body: "data=" + encodeURIComponent(query),
        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded",
          "User-Agent": "RuralRoots/1.0",
        },
      },
    );

    if (!res.ok) {
      console.error(
        "Overpass failed",
        res.status,
        await res.text().catch(() => ""),
      );

      throw new Error("Could not load nearby places");
    }

    const osmData = (await res.json()) as {
      elements: {
        id: number;
        lat?: number;
        lon?: number;
        center?: {
          lat: number;
          lon: number;
        };
        tags?: Record<string, string>;
      }[];
    };

    /**
     * Convert OpenStreetMap results into our internal format.
     */
    const seen = new Set<string>();

    const candidates: Omit<
      NearbyPlace,
      "distanceKm"
    >[] = [];

    for (const element of osmData.elements ?? []) {
      const lat =
        element.lat ?? element.center?.lat;

      const lon =
        element.lon ?? element.center?.lon;

      const tags = element.tags ?? {};

      const name =
        tags["name"] ||
        tags["name:en"];

      /**
       * Ignore places without coordinates or names.
       */
      if (
        lat == null ||
        lon == null ||
        !name
      ) {
        continue;
      }

      const id = String(element.id);

      /**
       * Avoid duplicate OSM objects.
       */
      if (seen.has(id)) {
        continue;
      }

      seen.add(id);

      const phone =
        tags["phone"] ||
        tags["contact:phone"] ||
        tags["contact:mobile"];

      const address = [
        tags["addr:street"],
        tags["addr:village"] ||
          tags["addr:city"] ||
          tags["addr:place"],
        tags["addr:district"],
      ]
        .filter(Boolean)
        .join(", ");

      candidates.push({
        id,
        name,
        lat,
        lon,
        ...(phone ? { phone } : {}),
        ...(address ? { address } : {}),
      });
    }

    /**
     * Calculate road distances in parallel.
     *
     * Previously each OSRM request waited for the previous
     * request to finish. Promise.all allows the requests to
     * run concurrently.
     */
    const out = await Promise.all(
      candidates.map(
        async (
          place,
        ): Promise<NearbyPlace> => {
          const distanceKm =
            await roadDistance(
              data.lat,
              data.lon,
              place.lat,
              place.lon,
            );

          return {
            ...place,
            distanceKm,
          };
        },
      ),
    );

    /**
     * Sort by actual calculated distance.
     */
    out.sort(
      (a, b) =>
        a.distanceKm - b.distanceKm,
    );

    /**
     * Return only the 25 nearest places.
     */
    const result = out.slice(0, 25);

    /**
     * Store result in cache.
     */
    cache.set(key, {
      at: Date.now(),
      data: result,
    });

    return result;
  });