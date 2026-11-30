import { useEffect, useState } from "react";

import { useRestaurant } from "../../hooks/useApi";
import { serviceStatus } from "../../utils/hours";

// One quiet line, computed from the house's real opening hours:
// a gold pulse while the kitchen is serving, a still dot when not.
export default function NowServing({ className = "" }: { className?: string }) {
  const { data: restaurant } = useRestaurant();
  const [, setTick] = useState(0);

  // Re-check every minute so the line never goes stale mid-visit.
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);

  const status = restaurant ? serviceStatus(restaurant.opening_hours) : null;
  if (!status) return null;
  return (
    <p className={`inline-flex items-center gap-2.5 text-[11px] uppercase tracking-widest2 ${className}`}>
      <span className="relative flex h-1.5 w-1.5">
        {status.open && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" />
        )}
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-gold" />
      </span>
      <span className={status.open ? "text-gold" : "text-warmgray"}>{status.line}</span>
      <span className="text-warmgray/60">· Paris time</span>
    </p>
  );
}
