import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { SignInPanel } from "@/components/SignInPanel";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/profile";
import { useI18n } from "@/lib/i18n";
import { indianStates } from "@/lib/crops";
import { languages } from "@/lib/config";
import { languageNames } from "@/lib/languages";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Rural Roots" },
      { name: "description", content: "Your name, village, district, state, phone and preferred language." },
      { property: "og:title", content: "Profile — Rural Roots" },
      { property: "og:description", content: "Manage your Rural Roots profile and language." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, loading, signOut } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const { t, setLanguage, setState: setAppState } = useI18n();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    full_name: "",
    village: "",
    district: "",
    state: "",
    phone: "",
    preferred_language: "English",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name,
        village: profile.village,
        district: profile.district,
        state: profile.state,
        phone: profile.phone,
        preferred_language: profile.preferred_language,
      });
    }
  }, [profile]);

  if (!loading && !user) {
    return (
      <AppShell>
        <PageHeader title={t("profile.title")} subtitle={t("profile.guestHelp")} />
        <SignInPanel heading={t("profile.guest")} help={t("profile.guestHelp")} />
      </AppShell>
    );
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").upsert({ id: user.id, ...form });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("profile.saved"));
    if (form.state) setAppState(form.state);
    setLanguage(form.preferred_language);
    void qc.invalidateQueries({ queryKey: ["profile", user.id] });
  };

  const text = (key: "full_name" | "village" | "district" | "phone", label: string) => (
    <div>
      <label htmlFor={key} className="label-eyebrow">
        {label}
      </label>
      <input
        id={key}
        className="field mt-2"
        inputMode={key === "phone" ? "tel" : "text"}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </div>
  );

  return (
    <AppShell>
      <PageHeader title={t("profile.title")} subtitle={user?.email ?? ""} />
      <form onSubmit={save} className="space-y-5">
        {text("full_name", t("profile.fullName"))}
        {text("village", t("profile.village"))}
        {text("district", t("profile.district"))}
        <div>
          <label htmlFor="state" className="label-eyebrow">
            {t("common.state")}
          </label>
          <select
            id="state"
            className="field mt-2"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
          >
            <option value="">{t("common.chooseState")}</option>
            {indianStates.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        {text("phone", t("profile.phone"))}
        <div>
          <label htmlFor="lang" className="label-eyebrow">
            {t("profile.preferredLanguage")}
          </label>
          <select
            id="lang"
            className="field mt-2"
            value={form.preferred_language}
            onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
          >
            {languages.map((l) => (
              <option key={l} value={l}>
                {languageNames[l] ?? l}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn-primary w-full" disabled={saving}>
          {saving ? t("common.saving") : t("common.save")}
        </button>
      </form>
      <button type="button" className="tap mt-10 w-full justify-center gap-2 text-muted-foreground" onClick={() => void signOut()}>
        <LogOut strokeWidth={1.5} className="size-5" /> {t("auth.signOut")}
      </button>
    </AppShell>
  );
}
