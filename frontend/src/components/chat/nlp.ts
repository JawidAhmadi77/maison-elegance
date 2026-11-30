// Small, honest language tools for the concierge: keyword intents,
// entity extraction (dates, party sizes, times) and fuzzy matching
// against the live menu. No machine learning, no invented facts —
// everything resolves against the house's real data or says so.

import type { MenuItem } from "../../types";

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};

export function parisToday(): { iso: string; weekday: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris",
    year: "numeric", month: "2-digit", day: "2-digit", weekday: "short",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const dayMap: Record<string, number> = {
    Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6,
  };
  return {
    iso: `${get("year")}-${get("month")}-${get("day")}`,
    weekday: dayMap[get("weekday")] ?? 0,
  };
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function weekdayOf(iso: string): number {
  // 0 = Monday … 6 = Sunday
  const js = new Date(`${iso}T12:00:00Z`).getUTCDay(); // 0 = Sunday
  return (js + 6) % 7;
}

const WEEKDAYS: Record<string, number> = {
  monday: 0, tuesday: 1, wednesday: 2, thursday: 3,
  friday: 4, saturday: 5, sunday: 6,
};
const MONTHS: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3,
  april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7,
  august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9,
  nov: 10, november: 10, dec: 11, december: 11,
};

export function parseDate(text: string): string | null {
  const t = ` ${text.toLowerCase()} `;
  const { iso: today, weekday: todayWd } = parisToday();

  if (/ day after tomorrow /.test(t)) return addDays(today, 2);
  if (/ tomorrow /.test(t)) return addDays(today, 1);
  if (/ today | tonight /.test(t)) return today;

  // "21 nov", "nov 21", "21/11", "21.11"
  const named = t.match(/(\d{1,2})\s*(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*/) ??
    t.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+(\d{1,2})\b/);
  if (named) {
    const [a, b] = [named[1], named[2]];
    const day = /^\d+$/.test(a) ? Number(a) : Number(b);
    const mon = MONTHS[/^\d+$/.test(a) ? b : a];
    if (mon !== undefined && day >= 1 && day <= 31) {
      const year = Number(today.slice(0, 4));
      let iso = `${year}-${String(mon + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      if (iso < today) iso = `${year + 1}-${iso.slice(5)}`;
      return iso;
    }
  }
  const numeric = t.match(/(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?/);
  if (numeric) {
    const day = Number(numeric[1]);
    const mon = Number(numeric[2]);
    if (day >= 1 && day <= 31 && mon >= 1 && mon <= 12) {
      const year = numeric[3] ? Number(numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3]) : Number(today.slice(0, 4));
      let iso = `${year}-${String(mon).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      if (!numeric[3] && iso < today) iso = `${year + 1}-${iso.slice(5)}`;
      return iso;
    }
  }
  const isoMatch = t.match(/(20\d{2})-(\d{2})-(\d{2})/);
  if (isoMatch) return isoMatch[0].trim();

  // Weekday names: "friday", "this friday", "next friday"
  for (const [name, wd] of Object.entries(WEEKDAYS)) {
    if (t.includes(` ${name}`)) {
      let delta = (wd - todayWd + 7) % 7;
      if (t.includes(`next ${name}`) && delta === 0) delta = 7;
      if (t.includes("next week")) delta += 7;
      return addDays(today, delta);
    }
  }
  if (/ next week /.test(t)) return addDays(today, 7);
  return null;
}

export function parseGuests(text: string): number | null {
  const t = text.toLowerCase();
  const wordAlt = Object.keys(NUMBER_WORDS).join("|");
  const patterns = [
    new RegExp(`(?:table for|party of|group of|for)\\s+(\\d{1,2}|${wordAlt})\\b`),
    new RegExp(`\\b(\\d{1,2}|${wordAlt})\\s+(?:people|persons|guests|diners|of us)\\b`),
    new RegExp(`\\bwe are\\s+(\\d{1,2}|${wordAlt})\\b`),
    new RegExp(`\\bwe're\\s+(\\d{1,2}|${wordAlt})\\b`),
  ];
  for (const p of patterns) {
    const m = t.match(p);
    if (m) {
      const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMBER_WORDS[m[1]];
      if (n >= 1 && n <= 30) return n;
    }
  }
  return null;
}

export function parseTime(text: string): string | null {
  const t = text.toLowerCase();
  const wordAlt = Object.keys(NUMBER_WORDS).join("|");
  let m = t.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/);
  if (m) {
    let h = Number(m[1]);
    const min = m[2];
    if (m[3] === "pm" && h < 12) h += 12;
    if (m[3] === "am" && h === 12) h = 0;
    if (h <= 23) return `${String(h).padStart(2, "0")}:${min}`;
  }
  m = t.match(new RegExp(`\\b(\\d{1,2}|${wordAlt})\\s*(pm|am|p\\.m\\.|a\\.m\\.)\\b`));
  if (m) {
    let h = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMBER_WORDS[m[1]];
    const isPm = m[2].startsWith("p");
    if (isPm && h < 12) h += 12;
    if (!isPm && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:00`;
  }
  m = t.match(new RegExp(`\\bat\\s+(\\d{1,2}|${wordAlt})\\b(?!\\s*(?:people|guests|persons))`));
  if (m) {
    let h = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMBER_WORDS[m[1]];
    // A bare hour for dinner, in a restaurant, means the evening.
    if (h >= 1 && h <= 11) h += 12;
    if (h <= 23) return `${String(h).padStart(2, "0")}:00`;
  }
  return null;
}

export type Intent =
  | "cancel" | "book" | "open_now" | "hours" | "menu" | "dish"
  | "price" | "private" | "location" | "contact" | "faq"
  | "greeting" | "thanks" | "unknown";

export function detectIntent(text: string): Intent {
  const t = ` ${text.toLowerCase()} `;
  if (/\b(cancel|call off|annul)/.test(t)) return "cancel";
  if (/\b(open now|open right now|currently open|are you open|is it open)\b/.test(t)) return "open_now";
  if (/\b(private|party|parties|event|celebrat|group booking|banquet|wedding)\b/.test(t)) return "private";
  if (/\b(book|reserve|reservation|table)\b/.test(t)) return "book";
  if (/(hour|opening|open|clos|what time do you)/.test(t)) return "hours";
  if (/\b(where|address|located|location|direction|get there|parking|park)\b/.test(t)) return "location";
  if (/\b(phone|email|call you|contact|reach you|number)\b/.test(t)) return "contact";
  if (/\b(price|cost|how much|expensive)\b/.test(t)) return "price";
  if (/\b(dress|wear|attire|children|kids|wheelchair|accessib|gift|voucher|allergy|allerg|vegetarian|vegan|gluten)\b/.test(t)) return "faq";
  if (/\b(menu|dish|dishes|eat|food|starter|main course|dessert|seafood|tasting)\b/.test(t)) return "menu";
  if (/^\s*(hi|hello|hey|good (morning|afternoon|evening)|bonjour)\b/.test(t)) return "greeting";
  if (/\b(thank|thanks|merci)\b/.test(t)) return "thanks";
  return "unknown";
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

const STOP = new Set(["the", "a", "an", "do", "you", "have", "has", "what", "is", "are", "how", "much", "does", "cost", "price", "of", "for", "with", "and", "please", "tell", "me", "about", "your", "any", "can", "i", "get", "show", "give", "in", "on", "at", "to", "dish", "food", "eat", "like", "want", "would", "there"]);

// Fuzzy dish search over the live menu: exact token hits first,
// then small-typo tolerance on longer words.
export function findDishes(items: MenuItem[], query: string, limit = 3): MenuItem[] {
  const tokens = query.toLowerCase().replace(/[^a-zà-ÿ\s-]/g, " ").split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  if (tokens.length === 0) return [];
  const scored = items.map((item) => {
    const name = item.name.toLowerCase();
    const nameWords = name.split(/[\s,]+/);
    const hay = `${name} ${item.category_name.toLowerCase()} ${item.ingredients.toLowerCase()}`;
    const fuzzyIn = (words: string[], tok: string) =>
      words.some(
        (w) => w.length > 3 && Math.abs(w.length - tok.length) <= 2 && levenshtein(w, tok) <= 1,
      );
    let score = 0;
    for (const tok of tokens) {
      if (name.includes(tok)) score += 3;
      else if (fuzzyIn(nameWords, tok)) score += 2.5;
      else if (hay.includes(tok)) score += 1.5;
      else if (fuzzyIn(hay.split(/[\s,]+/), tok)) score += 1;
    }
    return { item, score };
  }).filter((s) => s.score >= 1.5);
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

export function formatDateLong(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long",
  });
}

export function weekdayLabelOf(iso: string): string {
  return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][weekdayOf(iso)];
}
