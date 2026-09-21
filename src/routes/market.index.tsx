import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Phone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { productCategories } from "@/lib/config";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/market/")({
  component: BrowseMarket,
});

function BrowseMarket() {
  const t = useT();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");

  const { data, isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_sold", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const items = (data ?? []).filter(
    (p) =>
      (category === "All" || p.category === category) &&
      (query.trim() === "" || p.name.toLowerCase().includes(query.trim().toLowerCase())),
  );

  return (
    <div>
      <input
        className="field"
        placeholder={t("market.searchPlaceholder")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="mt-4 flex flex-wrap gap-2">
        {["All", ...productCategories].map((c) => (
          <button key={c} type="button" className={category === c ? "chip-on" : "chip"} onClick={() => setCategory(c)}>
            {c === "All" ? t("common.all") : c}
          </button>
        ))}
      </div>

      {isLoading && <p className="mt-6 text-muted-foreground">{t("common.loading")}</p>}
      {!isLoading && items.length === 0 && <p className="mt-6 text-muted-foreground">{t("market.empty")}</p>}

      <ul className="mt-6">
        {items.map((p) => (
          <li key={p.id} className="border-b border-sand py-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-lg">{p.name}</p>
              <p className="whitespace-nowrap">
                ₹{Number(p.price)} / {p.unit}
              </p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {p.category}
              {p.quantity ? ` · ${p.quantity}` : ""}
              {p.village ? ` · ${p.village}` : ""}
            </p>
            {p.description && <p className="mt-2 text-sm">{p.description}</p>}
            {p.contact && (
              <a href={`tel:${p.contact}`} className={cn("btn-outline mt-3 w-full")}>
                <Phone strokeWidth={1.5} className="size-5 text-sage" /> {t("market.callSeller")}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
