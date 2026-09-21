import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { SignInPanel } from "@/components/SignInPanel";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/market/mine")({
  component: MyProducts,
});

function MyProducts() {
  const t = useT();
  const { user, loading } = useAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", price: "", quantity: "" });

  const { data, isLoading } = useQuery({
    queryKey: ["my-products", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  if (!loading && !user) return <SignInPanel />;

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["my-products", user?.id] });
    void qc.invalidateQueries({ queryKey: ["products"] });
  };

  const toggleSold = async (id: string, isSold: boolean) => {
    const { error } = await supabase.from("products").update({ is_sold: !isSold }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(t("market.updated"));
      refresh();
    }
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(t("market.deleted"));
      refresh();
    }
  };

  const saveEdit = async (id: string) => {
    const { error } = await supabase
      .from("products")
      .update({ name: draft.name, price: Number(draft.price), quantity: draft.quantity })
      .eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(t("market.updated"));
      setEditing(null);
      refresh();
    }
  };

  if (isLoading) return <p className="text-muted-foreground">{t("common.loading")}</p>;
  if (!data || data.length === 0) return <p className="text-muted-foreground">{t("market.mineEmpty")}</p>;

  return (
    <ul>
      {data.map((p) => (
        <li key={p.id} className="border-b border-sand py-4">
          {editing === p.id ? (
            <div className="space-y-3">
              <input className="field" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              <input className="field" inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
              <input className="field" value={draft.quantity} onChange={(e) => setDraft({ ...draft, quantity: e.target.value })} />
              <div className="flex gap-3">
                <button type="button" className="btn-primary flex-1" onClick={() => void saveEdit(p.id)}>
                  {t("common.save")}
                </button>
                <button type="button" className="btn-outline flex-1" onClick={() => setEditing(null)}>
                  {t("common.cancel")}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-lg">{p.name}</p>
                <p className="whitespace-nowrap">
                  ₹{Number(p.price)} / {p.unit}
                </p>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {p.category}
                {p.quantity ? ` · ${p.quantity}` : ""} · {p.is_sold ? t("market.sold") : t("market.available")}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    setEditing(p.id);
                    setDraft({ name: p.name, price: String(p.price), quantity: p.quantity });
                  }}
                >
                  {t("common.edit")}
                </button>
                <button type="button" className="chip" onClick={() => void toggleSold(p.id, p.is_sold)}>
                  {p.is_sold ? t("market.markAvailable") : t("market.markSold")}
                </button>
                <button type="button" className="chip" onClick={() => void remove(p.id)}>
                  {t("common.delete")}
                </button>
              </div>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
