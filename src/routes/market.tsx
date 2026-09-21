import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/market")({
  head: () => ({
    meta: [
      { title: "Market — Rural Roots" },
      { name: "description", content: "Browse produce from nearby farmers, or list your own crops, dairy, seeds and tools." },
      { property: "og:title", content: "Market — Rural Roots" },
      { property: "og:description", content: "Buy and sell farm produce directly with nearby farmers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MarketLayout,
});

function MarketLayout() {
  const t = useT();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const tabs = [
    { to: "/market", label: t("market.browse") },
    { to: "/market/add", label: t("market.addTab") },
    { to: "/market/mine", label: t("market.mineTab") },
  ] as const;

  return (
    <AppShell>
      <PageHeader title={t("market.title")} />
      <nav className="mb-6 flex gap-5 border-b border-sand">
        {tabs.map((tab) => {
          const active = tab.to === "/market" ? pathname === "/market" : pathname.startsWith(tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={cn(
                "-mb-px min-h-12 border-b-2 pb-2 pt-2 text-sm font-bold uppercase tracking-wider",
                active ? "border-brown text-foreground" : "border-transparent text-muted-foreground",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      <Outlet />
    </AppShell>
  );
}
