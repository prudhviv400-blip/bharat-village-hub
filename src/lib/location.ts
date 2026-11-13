import { useCallback, useEffect, useRef, useState } from "react";

export type UserLocation = {
  lat: number;
  lon: number;
  name: string;
  state?: string;
  accuracyMeters?: number;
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
    { signal: AbortSignal.timeout(5000) },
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

  if (!res.ok) throw new Error("Could not resolve the location name");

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
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&countryCode=IN`,
    { signal: AbortSignal.timeout(8000) },
  );

  const d = (await res.json()) as {
    results?: {
      latitude: number;
      longitude: number;
      name: string;
      admin1?: string;
      admin2?: string;
    }[];
  };

  if (!res.ok) throw new Error("Location search failed");

  const results = d.results ?? [];
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const r =
    results.find((candidate) =>
      [candidate.name, candidate.admin2, candidate.admin1]
        .filter(Boolean)
        .join(", ")
        .toLocaleLowerCase() === normalizedQuery,
    ) ??
    results.find((candidate) =>
      [candidate.name, candidate.admin2, candidate.admin1]
        .filter(Boolean)
        .join(", ")
        .toLocaleLowerCase()
        .includes(normalizedQuery),
    ) ?? results[0];

  if (!r) return null;

  return {
    lat: r.latitude,
    lon: r.longitude,
    name: [r.name, r.admin2, r.admin1]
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

  const [searching, setSearching] =
    useState(false);

  const detectionId = useRef(0);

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

    const currentDetection = ++detectionId.current;

    const savePosition = (pos: GeolocationPosition, accuracyMeters?: number) => {
      if (detectionId.current !== currentDetection) return;
      const coordinates: UserLocation = {
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        name: "Your area",
        ...(accuracyMeters != null ? { accuracyMeters } : {}),
      };

      // Coordinates become available to nearby search immediately. Naming
      // them is a separate, best-effort request and cannot block the results.
      write(coordinates);
      void reverseGeocode(coordinates.lat, coordinates.lon)
        .then((namedLocation) => {
          const latest = read();
          if (
            detectionId.current === currentDetection &&
            latest?.lat === coordinates.lat &&
            latest.lon === coordinates.lon
          ) {
            write({ ...namedLocation, ...coordinates, name: namedLocation.name });
          }
        })
        .catch(() => undefined);
    };

    let precisePositionReceived = false;

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (!precisePositionReceived) {
          savePosition(pos, pos.coords.accuracy);
        }
        setDetecting(false);
      },
      () => {
        // Some devices cannot provide a quick network-based position. Try
        // once more with a longer, high-accuracy GPS read.
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            precisePositionReceived = true;
            savePosition(pos, pos.coords.accuracy);
            setDetecting(false);
          },
          () => {
            if (detectionId.current !== currentDetection) return;
            setError(
              "Could not detect location. Please allow access or type your village.",
            );
            setDetecting(false);
          },
          { timeout: 12000, maximumAge: 0, enableHighAccuracy: true },
        );
      },
      {
        timeout: 6000,
        maximumAge: 120000,
        enableHighAccuracy: false,
      },
    );
  }, []);

  const search = useCallback(
    async (query: string) => {
      setError(null);

      setSearching(true);
      try {
        const found = await geocode(query);

        if (found) {
          write(found);
        } else {
          setError(
            "Place not found. Try a nearby town name.",
          );
        }
      } catch {
        setError("Could not search location. Please try again.");
      } finally {
        setSearching(false);
      }
    },
    [],
  );

  return {
    location,
    detecting,
    searching,
    error,
    detect,
    search,
  };
}