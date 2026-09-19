import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Sprout, Store, MessageCircle, User } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/agriculture", label: "Agriculture", icon: Sprout },
  { to: "/market", label: "Market", icon: Store },
  { to: "/chat", label: "Chatbot", icon: MessageCircle },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function AppShell({ children, hideNav }: { children: ReactNode; hideNav?: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-background md:max-w-2xl">
      <main className={cn("flex-1 px-5 pt-6", hideNav ? "pb-6" : "pb-28")}>{children}</main>
      {!hideNav && (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur"
        >
          <ul className="mx-auto flex max-w-md justify-between px-2 pb-[env(safe-area-inset-bottom)] md:max-w-2xl">
            {tabs.map(({ to, label, icon: Icon }) => {
              const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
              return (
                <li key={to} className="flex-1">
                  <Link
                    to={to}
                    className={cn(
                      "tap flex flex-col items-center gap-1 py-2.5 text-xs font-medium",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    <Icon strokeWidth={active ? 2 : 1.5} className="size-6" />
                    {label}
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
