import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { AppShell } from "@/components/AppShell";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

const passwordSchema = z
  .object({
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const Route = createFileRoute("/auth/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset Password — Rural Roots" },
      {
        name: "description",
        content: "Reset your Rural Roots account password.",
      },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        setReady(true);
      }
    };

    void checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setReady(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const updatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = passwordSchema.safeParse({
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check your password");
      return;
    }

    setBusy(true);

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      toast.error(error.message);
      setBusy(false);
      return;
    }

    setUpdated(true);
    setBusy(false);

    setTimeout(() => {
      navigate({ to: "/" });
    }, 1500);
  };

  if (updated) {
    return (
      <AppShell hideNav>
        <div className="mt-6">
          <Logo />
        </div>

        <div className="mt-10 max-w-md">
          <p className="label-eyebrow">Password updated</p>

          <h1 className="mt-2 text-2xl font-semibold">
            Your password has been changed.
          </h1>

          <p className="mt-3 text-muted-foreground">
            You can now continue using your Rural Roots account.
          </p>
        </div>
      </AppShell>
    );
  }

  if (!ready && !user) {
    return (
      <AppShell hideNav>
        <div className="mt-6">
          <Logo />
        </div>

        <div className="mt-10 max-w-md">
          <p className="label-eyebrow">Password reset</p>

          <h1 className="mt-2 text-2xl font-semibold">
            Checking your reset link...
          </h1>

          <p className="mt-3 text-muted-foreground">
            Please wait while we verify your password reset session.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell hideNav>
      <div className="mt-6">
        <Logo />
      </div>

      <div className="mt-10 max-w-md">
        <p className="label-eyebrow">Reset your password</p>

        <h1 className="mt-2 text-2xl font-semibold">
          Create a new password
        </h1>

        <p className="mt-3 text-muted-foreground">
          Choose a new password for your Rural Roots account.
        </p>

        <form onSubmit={updatePassword} className="mt-6 space-y-4">
          <div>
            <label htmlFor="password" className="label-eyebrow">
              New password
            </label>

            <input
              id="password"
              type="password"
              autoComplete="new-password"
              className="field mt-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className="label-eyebrow">
              Confirm password
            </label>

            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              className="field mt-2"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
            />
          </div>

          <button
            type="submit"
            className="btn-primary w-full"
            disabled={busy}
          >
            {busy ? "Updating..." : "Update password"}
          </button>

          <Link
            to="/auth"
            className="tap flex w-full justify-center text-muted-foreground underline"
          >
            Back to sign in
          </Link>
        </form>
      </div>
    </AppShell>
  );
}