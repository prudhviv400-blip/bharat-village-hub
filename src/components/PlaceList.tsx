import { MapPin, Phone, Navigation } from "lucide-react";
import type { Place } from "@/lib/places";

export function PlaceList({ places }: { places: Place[] }) {
  return (
    <ul className="space-y-3">
      {places.map((p) => (
        <li key={p.id} className="rounded-xl bg-secondary p-4">
          <div className="flex items-start gap-3">
            <div className="icon-tile">
              <MapPin strokeWidth={1.5} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-medium leading-snug">{p.name}</h3>
              <p className="text-sm text-muted-foreground">
                {p.type}
                {p.distanceKm != null && ` · ${p.distanceKm.toFixed(1)} km away`}
              </p>
              {p.address && <p className="mt-1 text-sm text-muted-foreground">{p.address}</p>}
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            {p.phone && (
              <a
                href={`tel:${p.phone.replace(/\s/g, "")}`}
                className="tap flex flex-1 items-center justify-center gap-2 rounded-lg bg-background font-medium"
              >
                <Phone strokeWidth={1.5} className="size-5" /> Call
              </a>
            )}
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`}
              target="_blank"
              rel="noreferrer"
              className="tap flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary font-medium text-primary-foreground"
            >
              <Navigation strokeWidth={1.5} className="size-5" /> Directions
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}
