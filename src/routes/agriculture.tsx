import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CloudSun, Droplets, ExternalLink, MapPin, Phone, Sprout, Wind } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { useI18n, useT } from "@/lib/i18n";
import { useLocation } from "@/lib/location";
import { buildAlerts, describeCode, useWeather } from "@/lib/weather";
import { currentSeason, seasonWhenKey, stateCrops, type Season } from "@/lib/crops";
import { getCropAdvice } from "@/lib/advice.functions";
import type { StringKey } from "@/lib/i18n-strings";

export const Route = createFileRoute("/agriculture")({
  head: () => ({
    meta: [
      { title: "Crop advice — Rural Roots" },
      { name: "description", content: "Crop advice, weather and seasonal tips for your village." },
      { property: "og:title", content: "Crop advice — Rural Roots" },
      { property: "og:description", content: "Crop advice, weather and seasonal tips for your village." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AgriculturePage,
});

const seasons: Season[] = ["Kharif", "Rabi", "Zaid"];
const seasonLabel: Record<Season, StringKey> = {
  Kharif: "season.kharif",
  Rabi: "season.rabi",
  Zaid: "season.zaid",
};
const seasonTips: Record<Season, StringKey> = {
  Kharif: "agri.tipsKharif",
  Rabi: "agri.tipsRabi",
  Zaid: "agri.tipsZaid",
};
const waterLabel = { Low: "agri.waterLow", Medium: "agri.waterMedium", High: "agri.waterHigh" } as const;

function AgriculturePage() {
  const t = useT();
  const { language, state } = useI18n();
  const { location, detecting, error: locError, detect, search } = useLocation();
  const [season, setSeason] = useState<Season>(currentSeason());
  const [query, setQuery] = useState("");
  const weather = useWeather(location?.lat, location?.lon);
  const askAdvice = useServerFn(getCropAdvice);

  const advice = useMutation({
    mutationFn: () =>
      askAdvice({
        data: {
          season,
          language,
          ...(location?.name ? { place: location.name } : query.trim() ? { place: query.trim() } : {}),
          ...(location ? { lat: location.lat, lon: location.lon } : {}),
        },
      }),
  });

  const fallbackState = location?.state ?? state ?? "";
  const fallback = stateCrops[fallbackState];
  const alerts = weather.data ? buildAlerts(weather.data) : [];

  return (
    <AppShell>
      <PageHeader title={t("agri.title")} subtitle={t("agri.subtitle")} />

      {/* Season */}
      <p className="label-eyebrow">{t("home.seasonLabel")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {seasons.map((s) => (
          <button key={s} type="button" className={season === s ? "chip-on" : "chip"} onClick={() => setSeason(s)}>
            {t(seasonLabel[s])}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{t(seasonWhenKey(season))}</p>
      <p className="mt-2 text-sm">{t(seasonTips[season])}</p>

      {/* Location */}
      <p className="label-eyebrow mt-9">{t("agri.place")}</p>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) void search(query.trim());
        }}
      >
        <input
          className="field flex-1"
          placeholder={t("common.locationPlaceholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" className="btn-outline whitespace-nowrap">
          {t("common.find")}
        </button>
      </form>
      <button type="button" className="btn-outline mt-2 w-full" onClick={detect} disabled={detecting}>
        <MapPin strokeWidth={1.5} className="size-5 text-sage" />
        {detecting ? t("common.detecting") : t("common.useLocation")}
      </button>
      {location && (
        <p className="mt-3 text-sm text-muted-foreground">
          {location.name}
        </p>
      )}
      {locError && <p className="mt-2 text-sm text-muted-foreground">{locError}</p>}

      <button
        type="button"
        className="btn-primary mt-4 w-full"
        onClick={() => advice.mutate()}
        disabled={advice.isPending || (!location && !query.trim())}
      >
        <Sprout strokeWidth={1.5} className="size-5" />
        {advice.isPending ? t("agri.thinking") : t("agri.getAdvice")}
      </button>

      {/* AI advice */}
      {advice.isPending && <p className="mt-4 text-muted-foreground">{t("agri.thinking")}…</p>}
      {advice.isError && <p className="mt-4 text-muted-foreground">{t("agri.error")}</p>}
      {advice.data && (
        <section className="mt-8">
          <p className="label-eyebrow">{t("agri.bestCrops")}</p>
          <ul className="mt-2">
            {advice.data.crops.map((c) => (
              <li key={c.name} className="border-b border-sand py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-lg">{c.name}</p>
                  <p className="whitespace-nowrap text-sm text-muted-foreground">
                    {t("agri.water")}: {t(waterLabel[c.water])}
                  </p>
                </div>
                <p className="mt-1 text-sm">{c.reason}</p>
              </li>
            ))}
          </ul>
          {(advice.data.climate || advice.data.soil) && (
            <>
              <p className="label-eyebrow mt-7">{t("agri.climate")}</p>
              {advice.data.climate && <p className="mt-2 text-sm">{advice.data.climate}</p>}
              {advice.data.soil && <p className="mt-1 text-sm">{advice.data.soil}</p>}
            </>
          )}
        </section>
      )}

      {/* Weather */}
      {location && (
        <section className="mt-9">
          <p className="label-eyebrow">{t("agri.weather")}</p>
          {weather.isLoading && <p className="mt-2 text-muted-foreground">{t("common.loading")}…</p>}
          {weather.data && (
            <>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
                <span className="flex items-center gap-2 text-2xl">
                  <CloudSun strokeWidth={1.5} className="size-6 text-sage" />
                  {Math.round(weather.data.tempNow)}°C
                </span>
                <span className="text-sm text-muted-foreground">{describeCode(weather.data.code)}</span>
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Droplets strokeWidth={1.5} className="size-4 text-sage" />
                  {weather.data.humidity}%
                </span>
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Wind strokeWidth={1.5} className="size-4 text-sage" />
                  {Math.round(weather.data.wind)} km/h
                </span>
              </div>

              {alerts.length > 0 && (
                <>
                  <p className="label-eyebrow mt-6">{t("agri.alerts")}</p>
                  <ul className="mt-2 space-y-1">
                    {alerts.map((a) => (
                      <li key={a.text} className="text-sm">
                        {a.text}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <p className="label-eyebrow mt-6">{t("agri.forecast")}</p>
              <ul className="mt-2">
                {weather.data.daily.map((d, i) => (
                  <li key={d.date} className="flex items-baseline justify-between gap-3 border-b border-sand py-3">
                    <span className="text-sm">
                      {i === 0
                        ? t("agri.today")
                        : new Date(d.date).toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}
                    </span>
                    <span className="text-sm text-muted-foreground">{describeCode(d.code)}</span>
                    <span className="whitespace-nowrap text-sm">
                      {Math.round(d.max)}° / {Math.round(d.min)}° · {Math.round(d.rain)} mm
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {weather.isError && <p className="mt-2 text-sm text-muted-foreground">{t("agri.error")}</p>}
        </section>
      )}

      {/* Fallback state crop list */}
      {!advice.data && (
        <section className="mt-9">
          <p className="label-eyebrow">{t("agri.fallback")}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t("agri.noAdvice")}</p>
          {fallback ? (
            <ul className="mt-3">
              {fallback.map((c) => (
                <li key={c} className="border-b border-sand py-3">
                  {c}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">{t("common.setLocation")}</p>
          )}
        </section>
      )}

      {/* Help links */}
      <section className="mt-9">
        <p className="label-eyebrow">{t("agri.links")}</p>
        <a
          href="https://mausam.imd.gov.in"
          target="_blank"
          rel="noreferrer"
          className="row flex items-center justify-between gap-3"
        >
          <span>{t("agri.imd")}</span>
          <ExternalLink strokeWidth={1.5} className="size-5 text-sage" />
        </a>
        <a href="tel:18001801551" className="row flex items-center justify-between gap-3">
          <span>{t("agri.kcc")}</span>
          <Phone strokeWidth={1.5} className="size-5 text-sage" />
        </a>
      </section>

      <p className="mt-8 text-sm text-muted-foreground">{t("agri.disclaimer")}</p>
    </AppShell>
  );
}
