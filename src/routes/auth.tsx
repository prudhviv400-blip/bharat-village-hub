import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { Logo } from "@/components/Logo";
import { SignInPanel } from "@/components/SignInPanel";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>) => ({
    next: typeof s["next"] === "string" ? (s["next"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — Rural Roots" },
      {
        name: "description",
        content: "Sign in or create your Rural Roots account to sell your produce and save your profile.",
      },
      { property: "og:title", content: "Sign in — Rural Roots" },
      { property: "og:description", content: "Sign in or create your Rural Roots account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user } = useAuth();
  const { next } = Route.useSearch();
  const navigate = useNavigate();
  const t = useT();
  const safeNext = next && next.startsWith("/") ? next : "/";

  useEffect(() => {
    if (user) navigate({ to: safeNext });
  }, [user, navigate, safeNext]);

  return (
    <AppShell hideNav>
      <div className="mt-6">
        <Logo />
      </div>
      <div className="mt-10">
        <SignInPanel heading={t("auth.signIn")} help={t("auth.needAccountHelp")} />
      </div>
    </AppShell>
  );
}
