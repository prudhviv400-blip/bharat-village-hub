import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/profile";
import { indianStates } from "@/lib/crops";
import { languages } from "@/lib/config";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Rural Roots" },
      { name: "description", content: "Your name, village, district, state and preferred language." },
      { property: "og:title", content: "Profile — Rural Roots" },
      { property: "og:description", content: "Manage your Rural Roots profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, loading, signOut } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const qc = useQueryClient();
  const [form, setForm] = useState({ full_name: "", village: "", district: "", state: "", preferred_language: "English" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name,
        village: profile.village,
        district: profile.district,
        state: profile.state,
        preferred_language: profile.preferred_language,
      });
    }
  }, [profile]);

  if (!loading && !user) {
    return (
      <AppShell>
        <PageHeader title="Profile" />
        <div className="rounded-xl bg-secondary p-5">
          <p className="text-lg font-medium">You are not signed in</p>
          <p className="mt-1 text-muted-foreground">Sign in to save your details and sell products.</p>
          <Button asChild size="lg" className="mt-4 w-full">
            <Link to="/auth" search={{ next: "/profile" }}>Log in or sign up</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").upsert({ id: user.id, ...form });
    setSaving(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Profile saved");
      qc.invalidateQueries({ queryKey: ["profile", user.id] });
    }
  };

  const field = (key: keyof typeof form, label: string) => (
    <div className="space-y-2">
      <Label htmlFor={key} className="text-base">{label}</Label>
      <Input id={key} className="h-12 text-base" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </div>
  );

  return (
    <AppShell>
      <PageHeader title="Profile" subtitle={user?.email ?? ""} />
      <form onSubmit={save} className="space-y-5">
        {field("full_name", "Full name")}
        {field("village", "Village")}
        {field("district", "District")}
        <div className="space-y-2">
          <Label className="text-base">State</Label>
          <Select value={form.state} onValueChange={(v) => setForm({ ...form, state: v })}>
            <SelectTrigger className="h-12 text-base"><SelectValue placeholder="Select state" /></SelectTrigger>
            <SelectContent>{indianStates.map((s) => <SelectItem key={s} value={s} className="text-base">{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label className="text-base">Preferred language</Label>
          <Select value={form.preferred_language} onValueChange={(v) => setForm({ ...form, preferred_language: v })}>
            <SelectTrigger className="h-12 text-base"><SelectValue /></SelectTrigger>
            <SelectContent>{languages.map((l) => <SelectItem key={l} value={l} className="text-base">{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={saving}>{saving ? "Saving…" : "Save profile"}</Button>
      </form>
      <Button variant="ghost" className="mt-8 w-full text-muted-foreground" onClick={() => signOut()}>
        <LogOut strokeWidth={1.5} /> Log out
      </Button>
    </AppShell>
  );
}
