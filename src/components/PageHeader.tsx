import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  back,
  action,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex items-start gap-2">
      {back && (
        <Link
          to="/"
          aria-label="Back to home"
          className="tap -ml-3 flex items-center justify-center rounded-full text-foreground"
        >
          <ChevronLeft strokeWidth={1.5} className="size-7" />
        </Link>
      )}
      <div className="flex-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
