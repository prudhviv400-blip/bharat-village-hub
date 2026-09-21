import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().optional(),
});

/** Email + password sign in / sign up, shown on its own page or inline on protected pages. */
export function SignInPanel({ heading, help }: { heading?: string; help?: string }) {
  const t = useT();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", name: "" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check your details");
      return;
    }
    setBusy(true);
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { emailRedirectTo: window.location.origin, data: { full_name: form.name } },
      });
      if (error) toast.error(error.message);
      else if (!data.session) setSent(true);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
      if (error) toast.error(error.message);
    }
    setBusy(false);
  };

  if (sent) {
    return (
      <div className="border-t border-sand pt-6">
        <p className="text-xl">{t("auth.checkEmail")}</p>
        <p className="mt-2 text-muted-foreground">{t("auth.checkEmailHelp")}</p>
      </div>
    );
  }

  return (
    <div>
      <p className="label-eyebrow">{heading ?? t("auth.needAccount")}</p>
      <p className="mt-2 text-muted-foreground">{help ?? t("auth.needAccountHelp")}</p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        {mode === "signup" && (
          <div>
            <label htmlFor="name" className="label-eyebrow">
              {t("auth.name")}
            </label>
            <input
              id="name"
              className="field mt-2"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
        )}
        <div>
          <label htmlFor="email" className="label-eyebrow">
            {t("auth.email")}
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="field mt-2"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="password" className="label-eyebrow">
            {t("auth.password")}
          </label>
          <input
            id="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className="field mt-2"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? t("common.loading") : mode === "login" ? t("auth.signIn") : t("auth.signUp")}
        </button>
        <button
          type="button"
          className="tap w-full justify-center text-muted-foreground underline"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
        >
          {mode === "login" ? t("auth.signUp") : t("auth.signIn")}
        </button>
      </form>
    </div>
  );
}
