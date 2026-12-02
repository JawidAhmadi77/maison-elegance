import type { OpeningHours } from "../types";

// The house keeps Paris hours; status is always computed against
// Europe/Paris time, never the visitor's own clock.
const PARIS = "Europe/Paris";

export interface ServiceStatus {
  open: boolean;
  line: string; // e.g. "Now serving until 22:30" / "Opens Tuesday at 18:00"
}

function parisNow(): { weekday: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: PARIS,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const dayMap: Record<string, number> = {
    Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6,
  };
  const weekday = dayMap[get("weekday")] ?? 0;
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  return { weekday, minutes };
}

function toMinutes(t: string | null): number | null {
  if (!t) return null;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

const fmt = (mins: number) =>
  `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

export function serviceStatus(hours: OpeningHours[]): ServiceStatus | null {
  if (!hours || hours.length === 0) return null;
  const { weekday, minutes } = parisNow();
  const byDay = new Map(hours.map((h) => [h.weekday, h]));

  const today = byDay.get(weekday);
  if (today && !today.is_closed) {
    const open = toMinutes(today.open_time);
    const close = toMinutes(today.close_time);
    if (open !== null && close !== null) {
      if (minutes >= open && minutes < close) {
        return { open: true, line: `Now serving until ${fmt(close)}` };
      }
      if (minutes < open) {
        return { open: false, line: `Opens today at ${fmt(open)}` };
      }
    }
  }
  for (let i = 1; i <= 7; i++) {
    const day = byDay.get((weekday + i) % 7);
    if (day && !day.is_closed) {
      const open = toMinutes(day.open_time);
      if (open !== null) {
        return {
          open: false,
          line: `Opens ${day.weekday_label} at ${fmt(open)}`,
        };
      }
    }
  }
  return null;
}

export function hoursSummary(hours: OpeningHours[]): string {
  return hours
    .map((h) =>
      h.is_closed
        ? `${h.weekday_label}: Closed`
        : `${h.weekday_label}: ${h.open_time?.slice(0, 5)} – ${h.close_time?.slice(0, 5)}`,
    )
    .join("\n");
}
