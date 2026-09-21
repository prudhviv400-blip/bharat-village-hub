import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { SignInPanel } from "@/components/SignInPanel";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/profile";
import { productCategories } from "@/lib/config";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/market/add")({
  component: AddProduct,
});

const units = ["kg", "quintal", "dozen", "litre", "piece", "bag"];

function AddProduct() {
  const t = useT();
  const { user, loading } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: productCategories[0] as string,
    price: "",
    unit: "kg",
    quantity: "",
    description: "",
    contact: "",
    village: "",
  });

  if (!loading && !user) return <SignInPanel />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.name.trim() || !form.price) {
      toast.error("Please add a product name and price");
      return;
    }
    setBusy(true);
    let photo_url: string | null = null;
    if (photo) {
      const path = `${user.id}/${Date.now()}-${photo.name.replace(/[^\w.-]/g, "")}`;
      const { error } = await supabase.storage.from("product-photos").upload(path, photo);
      if (!error) photo_url = path;
    }
    const { error } = await supabase.from("products").insert({
      user_id: user.id,
      name: form.name.trim(),
      category: form.category,
      price: Number(form.price),
      unit: form.unit,
      quantity: form.quantity,
      description: form.description,
      contact: form.contact || profile?.phone || "",
      village: form.village || profile?.village || "",
      photo_url,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("market.published"));
    void qc.invalidateQueries({ queryKey: ["products"] });
    void navigate({ to: "/market/mine" });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label htmlFor="name" className="label-eyebrow">
          {t("market.name")}
        </label>
        <input id="name" className="field mt-2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div>
        <label htmlFor="cat" className="label-eyebrow">
          {t("market.categoryLabel")}
        </label>
        <select id="cat" className="field mt-2" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {productCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-3">
        <div className="flex-1">
          <label htmlFor="price" className="label-eyebrow">
            {t("market.price")}
          </label>
          <input id="price" inputMode="decimal" className="field mt-2" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        </div>
        <div className="flex-1">
          <label htmlFor="unit" className="label-eyebrow">
            {t("market.unit")}
          </label>
          <select id="unit" className="field mt-2" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="qty" className="label-eyebrow">
          {t("market.quantity")}
        </label>
        <input id="qty" className="field mt-2" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
      </div>
      <div>
        <label htmlFor="desc" className="label-eyebrow">
          {t("market.details")}
        </label>
        <textarea id="desc" rows={3} className="field mt-2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>
      <div>
        <label htmlFor="photo" className="label-eyebrow">
          {t("market.photo")}
        </label>
        <input id="photo" type="file" accept="image/*" className="field mt-2" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
      </div>
      <div>
        <label htmlFor="phone" className="label-eyebrow">
          {t("market.phone")}
        </label>
        <input id="phone" inputMode="tel" className="field mt-2" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
      </div>
      <div>
        <label htmlFor="village" className="label-eyebrow">
          {t("market.village")}
        </label>
        <input id="village" className="field mt-2" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} />
      </div>
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? t("common.saving") : t("market.publish")}
      </button>
    </form>
  );
}
