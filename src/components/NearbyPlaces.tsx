import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MapPin, Navigation, Phone } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useLocation } from "@/lib/location";
import { getNearbyPlaces } from "@/lib/places.functions";
import type { StringKey } from "@/lib/i18n-strings";

export type NearbyCategory = { id: string; label: StringKey };

export function LocationField() {
  const t = useT();
  const { location, detecting, searching, error, detect, search } = useLocation();
  const [query, setQuery] = useState("");

  return (
    <section>
      <p className="label-eyebrow">{t("agri.place")}</p>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();

          if (query.trim()) {
            void search(query.trim());
          }
        }}
      >
        <input
          className="field min-w-0 flex-1"
          placeholder={t("common.locationPlaceholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <button
          type="submit"
          className="btn-outline whitespace-nowrap"
          disabled={searching}
        >
          {searching ? `${t("common.loading")}…` : t("common.find")}
        </button>
      </form>

      <button
        type="button"
        className="btn-outline mt-2 w-full"
        onClick={detect}
        disabled={detecting}
      >
        <MapPin
          strokeWidth={1.5}
          className="size-5 text-sage"
        />

        {detecting
          ? t("common.detecting")
          : t("common.useLocation")}
      </button>

      {location && (
        <div className="mt-3 text-sm text-muted-foreground">
          <p>{location.name}</p>

          <p className="mt-1 text-xs">
            GPS: {location.lat.toFixed(6)},{" "}
            {location.lon.toFixed(6)}
            {location.accuracyMeters != null
              ? ` (±${Math.round(location.accuracyMeters)} m)`
              : ""}
          </p>
        </div>
      )}

      {error && (
        <p className="mt-2 text-sm text-muted-foreground">
          {error}
        </p>
      )}
    </section>
  );
}

export function NearbyPlaces({
  categories,
  heading,
}: {
  categories: NearbyCategory[];
  heading: StringKey;
}) {
  const t = useT();
  const { location } = useLocation();

  const [cat, setCat] = useState(
    categories[0]!.id
  );

  const fetchPlaces =
    useServerFn(getNearbyPlaces);

  const q = useQuery({
    queryKey: [
      "nearby",
      cat,
      location?.lat,
      location?.lon,
    ],

    queryFn: () =>
      fetchPlaces({
        data: {
          category: cat,
          lat: location!.lat,
          lon: location!.lon,
        },
      }),

    enabled: !!location,

    staleTime: 60 * 60 * 1000,

    retry: 1,
  });

  return (
    <section className="mt-9">
      <p className="label-eyebrow">
        {t(heading)}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className={
              cat === c.id
                ? "chip-on"
                : "chip"
            }
            onClick={() =>
              setCat(c.id)
            }
          >
            {t(c.label)}
          </button>
        ))}
      </div>

      {!location && (
        <p className="mt-4 text-muted-foreground">
          {t("common.setLocation")}
        </p>
      )}

      {location && q.isPending && (
        <p className="mt-4 text-muted-foreground">
          {t("common.loading")}…
        </p>
      )}

      {q.isError && (
        <div className="mt-4">
          <p className="text-muted-foreground">
            {t("places.error")}
          </p>

          <button
            type="button"
            className="btn-outline mt-3"
            onClick={() => void q.refetch()}
          >
            {t("common.retry")}
          </button>
        </div>
      )}

      {q.data &&
        q.data.length === 0 && (
          <p className="mt-4 text-muted-foreground">
            {t("common.noResults")}
          </p>
        )}

      {q.data &&
        q.data.length > 0 && (
          <ul className="mt-3">
            {q.data.map((p) => (
              <li
                key={p.id}
                className="border-b border-sand py-4"
              >
                <p className="text-lg leading-snug">
                  {p.name}
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  {p.distanceKm.toFixed(1)}{" "}
                  {t("common.km")}

                  {p.address
                    ? ` · ${p.address}`
                    : ""}
                </p>

                <div className="mt-3 flex gap-2">
                  {p.phone && (
                    <a
                      href={`tel:${p.phone
                        .split(/[;,]/)[0]!
                        .replace(/\s/g, "")}`}
                      className="btn-outline flex-1"
                    >
                      <Phone
                        strokeWidth={1.5}
                        className="size-5 text-sage"
                      />

                      {t("common.call")}
                    </a>
                  )}

                  <a
                    href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
                      `${location!.lat},${location!.lon}`
                    )}&destination=${encodeURIComponent(
                      [
                        p.name,
                        p.address,
                      ]
                        .filter(Boolean)
                        .join(", ")
                    )}&travelmode=driving`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-outline flex-1"
                  >
                    <Navigation
                      strokeWidth={1.5}
                      className="size-5 text-sage"
                    />

                    {t(
                      "common.directions"
                    )}
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}