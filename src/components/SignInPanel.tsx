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

export function SignInPanel({ heading, help }: { heading?: string; help?: string }) {
  const t = useT();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", name: "" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === "forgot") {
      const emailCheck = z.string().email("Enter a valid email").safeParse(form.email);

      if (!emailCheck.success) {
        toast.error("Enter a valid email");
        return;
      }

      setBusy(true);

      const { error } = await supabase.auth.resetPasswordForEmail(form.email, {
        redirectTo:
  window.location.hostname === "bharat-village-ijqz3d6gz-rural-roots.vercel.app"
    ? "https://bharat-village-ijqz3d6gz-rural-roots.vercel.app/auth/reset-password"
    : `${window.location.origin}/auth/reset-password`,
      });

      if (error) {
        toast.error(error.message);
      } else {
        setSent(true);
      }

      setBusy(false);
      return;
    }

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
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: form.name },
        },
      });

      if (error) {
        toast.error(error.message);
      } else if (!data.session) {
        setSent(true);
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      });

      if (error) {
        toast.error(error.message);
      }
    }

    setBusy(false);
  };

  if (sent) {
    return (
      <div className="border-t border-sand pt-6">
        <p className="text-xl">
          {mode === "forgot" ? "Check your email" : t("auth.checkEmail")}
        </p>

        <p className="mt-2 text-muted-foreground">
          {mode === "forgot"
            ? "If an account exists with this email, we sent a password reset link."
            : t("auth.checkEmailHelp")}
        </p>

        <button
          type="button"
          className="tap mt-4 underline"
          onClick={() => {
            setSent(false);
            setMode("login");
          }}
        >
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <div>
      <p className="label-eyebrow">
        {mode === "forgot"
          ? "Reset your password"
          : heading ?? t("auth.needAccount")}
      </p>

      <p className="mt-2 text-muted-foreground">
        {mode === "forgot"
          ? "Enter your email and we will send you a password reset link."
          : help ?? t("auth.needAccountHelp")}
      </p>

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
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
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
            onChange={(e) =>
              setForm({ ...form, email: e.target.value })
            }
          />
        </div>

        {mode !== "forgot" && (
          <div>
            <label htmlFor="password" className="label-eyebrow">
              {t("auth.password")}
            </label>

            <input
              id="password"
              type="password"
              autoComplete={
                mode === "login"
                  ? "current-password"
                  : "new-password"
              }
              className="field mt-2"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
            />
          </div>
        )}

        <button
          type="submit"
          className="btn-primary w-full"
          disabled={busy}
        >
          {busy
            ? t("common.loading")
            : mode === "forgot"
              ? "Send reset link"
              : mode === "login"
                ? t("auth.signIn")
                : t("auth.signUp")}
        </button>

        {mode === "login" && (
          <button
            type="button"
            className="tap w-full justify-center text-muted-foreground underline"
            onClick={() => setMode("forgot")}
          >
            Forgot password?
          </button>
        )}

        {mode !== "forgot" && (
          <button
            type="button"
            className="tap w-full justify-center text-muted-foreground underline"
            onClick={() =>
              setMode(mode === "login" ? "signup" : "login")
            }
          >
            {mode === "login"
              ? t("auth.signUp")
              : t("auth.signIn")}
          </button>
        )}

        {mode === "forgot" && (
          <button
            type="button"
            className="tap w-full justify-center text-muted-foreground underline"
            onClick={() => setMode("login")}
          >
            Back to sign in
          </button>
        )}
      </form>
    </div>
  );
}