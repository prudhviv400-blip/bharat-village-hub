import { useCallback, useEffect, useState } from "react";

export type UserLocation = {
  lat: number;
  lon: number;
  name: string;
  state?: string;
};

const KEY = "rr-location";
const listeners = new Set<() => void>();

function read(): UserLocation | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as UserLocation) : null;
  } catch {
    return null;
  }
}

function write(loc: UserLocation) {
  window.localStorage.setItem(KEY, JSON.stringify(loc));
  listeners.forEach((l) => l());
}

export async function reverseGeocode(
  lat: number,
  lon: number,
): Promise<UserLocation> {
  const res = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
  );

  const d = (await res.json()) as {
    locality?: string;
    city?: string;
    principalSubdivision?: string;
    localityInfo?: {
      administrative?: {
        name?: string;
        adminLevel?: number;
      }[];
    };
  };

  const administrative = d.localityInfo?.administrative ?? [];

  // Prefer a specific local area such as "Mallapur"
  // instead of a broader locality such as "Uppal".
  const ward = administrative.find(
    (x) => x.adminLevel === 10,
  )?.name;

  const mandal = administrative.find(
    (x) => x.adminLevel === 6,
  )?.name;

  const specificArea =
  ward
    ? ward.replace(/^Ward\s+\d+\s+/i, "")
    : d.locality || d.city || "Your area";

  const city =
    d.city && d.city !== specificArea
      ? d.city
      : undefined;

  return {
    lat,
    lon,
    name: [
      specificArea,
      city,
      d.principalSubdivision,
    ]
      .filter(Boolean)
      .join(", "),
    ...(d.principalSubdivision
      ? { state: d.principalSubdivision }
      : {}),
  };
}

export async function geocode(
  query: string,
): Promise<UserLocation | null> {
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&countryCode=IN`,
  );

  const d = (await res.json()) as {
    results?: {
      latitude: number;
      longitude: number;
      name: string;
      admin1?: string;
    }[];
  };

  const r = d.results?.[0];

  if (!r) return null;

  return {
    lat: r.latitude,
    lon: r.longitude,
    name: [r.name, r.admin1]
      .filter(Boolean)
      .join(", "),
    ...(r.admin1 ? { state: r.admin1 } : {}),
  };
}

export function useLocation() {
  const [location, setLocation] =
    useState<UserLocation | null>(null);

  const [detecting, setDetecting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    setLocation(read());

    const l = () => setLocation(read());

    listeners.add(l);

    return () => {
      listeners.delete(l);
    };
  }, []);

  const detect = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Location is not supported on this device.");
      return;
    }

    setDetecting(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const location = await reverseGeocode(
            pos.coords.latitude,
            pos.coords.longitude,
          );

          write(location);
        } catch {
          write({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            name: "Your area",
          });
        } finally {
          setDetecting(false);
        }
      },
      () => {
        setError(
          "Could not detect location. Please allow access or type your village.",
        );
        setDetecting(false);
      },
      {
        timeout: 10000,
      },
    );
  }, []);

  const search = useCallback(
    async (query: string) => {
      setError(null);

      const found = await geocode(query);

      if (found) {
        write(found);
      } else {
        setError(
          "Place not found. Try a nearby town name.",
        );
      }
    },
    [],
  );

  return {
    location,
    detecting,
    error,
    detect,
    search,
  };
}