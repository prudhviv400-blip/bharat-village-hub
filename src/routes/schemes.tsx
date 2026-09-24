import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { ChevronDown, ExternalLink, Search, Languages, Check, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { useI18n, useT } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { occupations, socialCategories } from "@/lib/config";
import { translateScheme, type SchemeText } from "@/lib/schemes.functions";
import type { StringKey } from "@/lib/i18n-strings";
import type { Tables } from "@/integrations/supabase/types";

type Scheme = Tables<"schemes">;

export const Route = createFileRoute("/schemes")({
  head: () => ({
    meta: [
      { title: "Government schemes — Rural Roots" },
      { name: "description", content: "Search central government schemes, check what fits you and learn how to apply." },
      { property: "og:title", content: "Government schemes — Rural Roots" },
      { property: "og:description", content: "Search central government schemes, check what fits you and learn how to apply." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SchemesPage,
});

const categories = ["Agriculture", "Health", "Education", "Housing", "Women", "Employment", "Market"] as const;

type Profile = { work: string; land: string; social: string };

function fits(s: Scheme, p: Profile): boolean {
  if (p.work && s.eligible_occupations.length > 0 && !s.eligible_occupations.includes(p.work)) return false;
  if (p.social && s.eligible_categories.length > 0 && !s.eligible_categories.includes(p.social)) return false;
  const land = parseFloat(p.land);
  if (!Number.isNaN(land) && s.max_land_acres != null && land > Number(s.max_land_acres)) return false;
  return true;
}

function SchemesPage() {
  const t = useT();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("All");
  const [checkOpen, setCheckOpen] = useState(false);
  const [profile, setProfile] = useState<Profile>({ work: "", land: "", social: "" });
  const active = !!(profile.work || profile.land || profile.social);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["schemes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schemes").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    let rows = (data ?? []).filter(
      (s) =>
        (cat === "All" || s.category === cat) &&
        (!term || `${s.name} ${s.short_name} ${s.description} ${s.benefits}`.toLowerCase().includes(term)),
    );
    if (active) {
      rows = [...rows].sort((a, b) => Number(fits(b, profile)) - Number(fits(a, profile)));
    }
    return rows;
  }, [data, q, cat, active, profile]);

  return (
    <AppShell>
      <PageHeader title={t("schemes.title")} subtitle={t("schemes.subtitle")} back />

      <label className="relative mb-5 block">
        <Search strokeWidth={1.5} className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-sage" />
        <input
          className="field ps-12"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("schemes.searchPlaceholder")}
          aria-label={t("schemes.searchPlaceholder")}
        />
      </label>

      <div className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1">
        {["All", ...categories].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`chip shrink-0 ${cat === c ? "chip-on" : ""}`}
          >
            {c === "All" ? t("common.all") : t(`schemes.cat${c}` as StringKey)}
          </button>
        ))}
      </div>

      <section className="mb-6 border-y border-border">
        <button
          type="button"
          onClick={() => setCheckOpen((o) => !o)}
          className="tap flex w-full items-center justify-between py-4 text-start"
          aria-expanded={checkOpen}
        >
          <span className="font-display text-xl">{t("schemes.check")}</span>
          <ChevronDown strokeWidth={1.5} className={`size-5 text-sage transition ${checkOpen ? "rotate-180" : ""}`} />
        </button>
        {checkOpen && (
          <div className="grid gap-4 pb-5">
            <label className="grid gap-1.5">
              <span className="label-eyebrow">{t("schemes.work")}</span>
              <select className="field" value={profile.work} onChange={(e) => setProfile({ ...profile, work: e.target.value })}>
                <option value="">{t("schemes.any")}</option>
                {occupations.map((o) => (
                  <option key={o} value={o}>{t(`occ.${o}` as StringKey)}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5">
              <span className="label-eyebrow">{t("schemes.land")}</span>
              <input
                className="field"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.1"
                value={profile.land}
                onChange={(e) => setProfile({ ...profile, land: e.target.value })}
              />
            </label>
            <label className="grid gap-1.5">
              <span className="label-eyebrow">{t("schemes.category")}</span>
              <select className="field" value={profile.social} onChange={(e) => setProfile({ ...profile, social: e.target.value })}>
                <option value="">{t("schemes.any")}</option>
                {socialCategories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            {active && (
              <button type="button" className="btn-outline" onClick={() => setProfile({ work: "", land: "", social: "" })}>
                {t("schemes.clear")}
              </button>
            )}
          </div>
        )}
      </section>

      {isLoading && <p className="text-muted-foreground">{t("common.loading")}…</p>}
      {error && (
        <div className="grid gap-3">
          <p>{t("schemes.error")}</p>
          <button type="button" className="btn-outline" onClick={() => refetch()}>{t("common.retry")}</button>
        </div>
      )}
      {data && list.length === 0 && <p className="text-muted-foreground">{t("schemes.empty")}</p>}

      <ul>
        {list.map((s) => (
          <SchemeRow key={s.id} s={s} verdict={active ? fits(s, profile) : null} />
        ))}
      </ul>

      <p className="mt-8 border-t border-border pt-5 text-base text-muted-foreground">{t("schemes.note")}</p>
    </AppShell>
  );
}

function SchemeRow({ s, verdict }: { s: Scheme; verdict: boolean | null }) {
  const t = useT();
  const { language } = useI18n();
  const [open, setOpen] = useState(false);
  const [tr, setTr] = useState<{ lang: string; text: SchemeText } | null>(null);
  const [showTr, setShowTr] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const run = useServerFn(translateScheme);

  const translated = tr && tr.lang === language && showTr ? tr.text : null;
  const text: SchemeText = translated ?? {
    description: s.description,
    benefits: s.benefits,
    eligibility_notes: s.eligibility_notes,
    how_to_apply: s.how_to_apply,
  };

  async function translate() {
    if (tr && tr.lang === language) {
      setShowTr(true);
      return;
    }
    setBusy(true);
    setErr(false);
    try {
      const res = await run({ data: { id: s.id, language } });
      if (res.text) {
        setTr({ lang: language, text: res.text });
        setShowTr(true);
      } else setErr(true);
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="border-b border-border">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="tap flex w-full items-start gap-3 py-4 text-start"
        aria-expanded={open}
      >
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="label-eyebrow text-brown">{t(`schemes.cat${s.category}` as StringKey) ?? s.category}</span>
            {verdict !== null && (
              <span className={`inline-flex items-center gap-1 text-sm ${verdict ? "text-foreground" : "text-muted-foreground"}`}>
                {verdict ? <Check strokeWidth={1.5} className="size-4" /> : <X strokeWidth={1.5} className="size-4" />}
                {verdict ? t("schemes.fits") : t("schemes.mayNot")}
              </span>
            )}
          </div>
          <p className="font-display text-xl leading-snug">{s.short_name || s.name}</p>
          <p className="mt-1 text-muted-foreground">{text.description}</p>
        </div>
        <ChevronDown strokeWidth={1.5} className={`mt-2 size-5 shrink-0 text-sage transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="grid gap-5 pb-6">
          {s.short_name && s.short_name !== s.name && <p className="text-base text-muted-foreground">{s.name}</p>}

          {language !== "English" && (
            <div>
              {translated ? (
                <button type="button" className="btn-outline" onClick={() => setShowTr(false)}>
                  {t("schemes.showEnglish")}
                </button>
              ) : (
                <button type="button" className="btn-outline inline-flex items-center gap-2" onClick={translate} disabled={busy}>
                  <Languages strokeWidth={1.5} className="size-5" />
                  {busy ? `${t("schemes.translating")}…` : t("schemes.translate")}
                </button>
              )}
              {err && <p className="mt-2 text-base text-muted-foreground">{t("schemes.translateError")}</p>}
            </div>
          )}

          <div>
            <p className="label-eyebrow mb-1.5">{t("schemes.benefits")}</p>
            <p>{text.benefits}</p>
          </div>
          <div>
            <p className="label-eyebrow mb-1.5">{t("schemes.who")}</p>
            <p>{text.eligibility_notes}</p>
          </div>
          <div>
            <p className="label-eyebrow mb-1.5">{t("schemes.how")}</p>
            <ol className="list-decimal space-y-1.5 ps-6">
              {text.how_to_apply.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
          {s.official_url && (
            <a
              href={s.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center justify-center gap-2"
            >
              {t("common.website")}
              <ExternalLink strokeWidth={1.5} className="size-5" />
            </a>
          )}
        </div>
      )}
    </li>
  );
}
