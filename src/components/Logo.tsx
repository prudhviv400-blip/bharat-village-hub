import { useT } from "@/lib/i18n";

/** Line-drawn sprout with brown roots, spaced wordmark and tagline. */
export function Logo({ compact }: { compact?: boolean }) {
  const t = useT();

  return (
    <div className="flex flex-col items-center text-center">
      <svg viewBox="0 0 64 64" className={compact ? "size-9" : "size-14"} fill="none" aria-hidden="true">
        <g stroke="var(--color-sage)" strokeWidth="1.6" strokeLinecap="round">
          <path d="M32 40V16" />
          <path d="M32 24c-7 0-11-3-12-9 6-1 11 2 12 9Z" />
          <path d="M32 24c7 0 11-3 12-9-6-1-11 2-12 9Z" />
          <path d="M32 34c-6 0-10-3-11-8 6-1 10 2 11 8Z" />
          <path d="M32 34c6 0 10-3 11-8-6-1-10 2-11 8Z" />
        </g>
        <g stroke="var(--color-brown)" strokeWidth="1.4" strokeLinecap="round">
          <path d="M32 40v8" />
          <path d="M32 44c-4 1-6 4-7 8" />
          <path d="M32 44c4 1 6 4 7 8" />
        </g>
      </svg>
      <p className={compact ? "mt-2 text-sm font-bold uppercase tracking-[0.34em]" : "mt-3 text-xl uppercase tracking-[0.34em]"}>
        {t("app.name")}
      </p>
      <span className="mt-2 block h-px w-10 bg-brown" />
      {!compact && <p className="label-eyebrow mt-2">{t("app.tagline")}</p>}
    </div>
  );
}
