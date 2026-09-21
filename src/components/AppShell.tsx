import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Sprout, Store, MessageCircle, User } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import type { StringKey } from "@/lib/i18n-strings";

const tabs = [
  { to: "/", key: "nav.home", icon: Home },
  { to: "/agriculture", key: "nav.agriculture", icon: Sprout },
  { to: "/market", key: "nav.market", icon: Store },
  { to: "/chat", key: "nav.chat", icon: MessageCircle },
  { to: "/profile", key: "nav.profile", icon: User },
] as const satisfies readonly { to: string; key: StringKey; icon: unknown }[];

export function AppShell({ children, hideNav }: { children: ReactNode; hideNav?: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const t = useT();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-background md:max-w-2xl">
      <main className={cn("flex-1 px-5 pt-6", hideNav ? "pb-8" : "pb-28")}>{children}</main>
      {!hideNav && (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-background"
        >
          <ul className="mx-auto flex max-w-md justify-between px-1 pb-[env(safe-area-inset-bottom)] md:max-w-2xl">
            {tabs.map(({ to, key, icon: Icon }) => {
              const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
              return (
                <li key={to} className="flex-1">
                  <Link
                    to={to}
                    className={cn(
                      "relative flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-[0.7rem] font-bold uppercase tracking-wider",
                      active ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {active && <span className="absolute inset-x-3 top-0 h-[2px] bg-brown" />}
                    <Icon strokeWidth={1.5} className={cn("size-6", active ? "text-foreground" : "text-sage")} />
                    {t(key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
