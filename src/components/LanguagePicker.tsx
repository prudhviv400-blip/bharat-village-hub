import { Languages } from "lucide-react";
import { languages } from "@/lib/config";
import { languageNames } from "@/lib/languages";
import { useI18n } from "@/lib/i18n";

export function LanguagePicker() {
  const { language, setLanguage, t } = useI18n();

  return (
    <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <Languages strokeWidth={1.5} className="size-5 text-sage" />
      <span className="sr-only">{t("common.language")}</span>
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        className="min-h-11 rounded-none border-0 border-b border-sand bg-transparent px-1 py-1 text-base text-foreground"
      >
        {languages.map((l) => (
          <option key={l} value={l}>
            {languageNames[l] ?? l}
          </option>
        ))}
      </select>
    </label>
  );
}
