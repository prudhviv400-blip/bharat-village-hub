import { useState } from "react";
import { LocateFixed, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocation } from "@/lib/location";

export function LocationPicker() {
  const { location, detecting, error, detect, search } = useLocation();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);

  const onSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    await search(query.trim());
    setSearching(false);
  };

  return (
    <section className="rounded-xl bg-secondary p-4">
      <p className="text-sm text-muted-foreground">Your location</p>
      <p className="text-lg font-medium">{location ? location.name : "Not set"}</p>
      <div className="mt-3 flex flex-col gap-2">
        <Button variant="outline" onClick={detect} disabled={detecting} className="w-full">
          <LocateFixed strokeWidth={1.5} /> {detecting ? "Detecting…" : "Detect my location"}
        </Button>
        <form onSubmit={onSearch} className="flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Or type village / town"
            className="h-12 flex-1 bg-background text-base"
          />
          <Button type="submit" size="icon" disabled={searching} aria-label="Search location">
            <Search strokeWidth={1.5} />
          </Button>
        </form>
      </div>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </section>
  );
}
