import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, Send, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { apiErrorMessage } from "../../api/client";
import {
  cancelReservation,
  createReservation,
  fetchAvailability,
  fetchCategories,
  fetchMenuItems,
  fetchRestaurant,
  sendContactMessage,
} from "../../api/services";
import type { MenuItem, Reservation, Restaurant } from "../../types";
import { hoursSummary, serviceStatus } from "../../utils/hours";
import {
  detectIntent,
  findDishes,
  formatDateLong,
  parisToday,
  parseDate,
  parseGuests,
  parseTime,
  weekdayLabelOf,
} from "./nlp";

// The house concierge: a rule-based assistant that answers only
// from the restaurant's live records — hours, menu, availability —
// and books and cancels through the real reservations API. It is
// labelled as the house's automated concierge, never as a person
// and never as "AI".

const FALLBACK_CONTACT = {
  phone: "+33 1 42 00 00 00",
  email: "reservations@maison-elegance.example",
  address: "12 Rue de la Paix, Paris (sample address)",
};

interface Chip {
  label: string;
  onPick: () => void;
}
interface Msg {
  id: number;
  from: "bot" | "user";
  text: string;
  chips?: Chip[];
  card?: Reservation;
}
interface BookingData {
  date?: string;
  guests?: number;
  time?: string;
  name?: string;
  email?: string;
  phone?: string;
}
type Flow =
  | { kind: "booking"; data: BookingData }
  | { kind: "cancel"; code?: string }
  | { kind: "private"; name?: string; email?: string }
  | null;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const euro = (p: string) => `€${Number(p).toFixed(0)}`;

export default function Concierge() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const idRef = useRef(0);
  const greetedRef = useRef(false);
  const busyRef = useRef(false);
  const flowRef = useRef<Flow>(null);
  const ctxRef = useRef<BookingData>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const restaurantRef = useRef<Restaurant | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing, open]);

  useEffect(() => {
    if (open && !greetedRef.current) {
      greetedRef.current = true;
      void greet();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open ]);

  async function getRestaurant(): Promise<Restaurant | null> {
    if (restaurantRef.current) return restaurantRef.current;
    try {
      const r = await fetchRestaurant();
      restaurantRef.current = r;
      return r;
    } catch {
      return null;
    }
  }

  function push(from: "bot" | "user", text: string, extra?: Partial<Msg>) {
    idRef.current += 1;
    setMessages((m) => [...m, { id: idRef.current, from, text, ...extra }]);
  }

  async function say(text: string, extra?: Partial<Msg>) {
    setTyping(true);
    await sleep(Math.min(480 + text.length * 5, 1150));
    setTyping(false);
    push("bot", text, extra);
  }

  function mainChips(): Chip[] {
    return [
      { label: "Opening hours", onPick: () => void answerHours() },
      { label: "See the menu", onPick: () => void answerMenu() },
      { label: "Book a table", onPick: () => void startBooking({}) },
      { label: "Where are you", onPick: () => void answerLocation() },
      { label: "Private dining", onPick: () => void answerPrivate() },
      { label: "Contact", onPick: () => void answerContact() },
    ];
  }

  async function greet() {
    const r = await getRestaurant();
    if (!r) {
      await say(
        `Good evening, and welcome to Maison Élégance. I'm the house concierge — I'm having a little trouble reaching the house's system just now, but the house itself is at ${FALLBACK_CONTACT.phone} or ${FALLBACK_CONTACT.email}.`,
        { chips: mainChips() },
      );
      return;
    }
    const status = serviceStatus(r.opening_hours);
    await say(
      `Good evening, and welcome to Maison Élégance. I'm the house concierge — I can share the menu and hours, and take a reservation for you here.${
        status ? `\n${status.line} (Paris time).` : ""
      }`,
      { chips: mainChips() },
    );
  }

  // ------------------------------------------------------------- answers

  async function answerHours() {
    const r = await getRestaurant();
    if (!r) return say(`I can't reach the hours just now — the house is at ${FALLBACK_CONTACT.phone}.`, { chips: mainChips() });
    const status = serviceStatus(r.opening_hours);
    await say(
      `${status ? `${status.line} (Paris time).\n\n` : ""}${hoursSummary(r.opening_hours)}`,
      { chips: mainChips() },
    );
  }

  async function answerOpenNow() {
    const r = await getRestaurant();
    if (!r) return say(`I can't reach the house's system just now — do call us at ${FALLBACK_CONTACT.phone}.`, { chips: mainChips() });
    const status = serviceStatus(r.opening_hours);
    await say(
      status
        ? status.open
          ? `Yes — the kitchen is serving now, ${status.line.toLowerCase()}. Shall I find you a table?`
          : `Not at this moment — ${status.line.toLowerCase()}. I can take a reservation for the next seating, if you like.`
        : "I couldn't read today's hours just now.",
      {
        chips: [
          { label: "Book a table", onPick: () => void startBooking({}) },
          { label: "Opening hours", onPick: () => void answerHours() },
        ],
      },
    );
  }

  function dishLine(item: MenuItem): string {
    return `· ${item.name} — ${euro(item.price)}`;
  }

  async function answerMenu(categorySlug?: string) {
    try {
      const [items, categories] = await Promise.all([fetchMenuItems({}), fetchCategories()]);
      if (categorySlug) {
        const cat = categories.find((c) => c.slug === categorySlug);
        const inCat = items.filter((i) => i.category_slug === categorySlug);
        await say(
          `${cat?.name ?? "The menu"}:\n${inCat.map(dishLine).join("\n")}\n\nAsk me about any dish — its ingredients, or whether it suits an allergy.`,
          { chips: mainChips() },
        );
        return;
      }
      const featured = items.filter((i) => i.is_featured).slice(0, 4);
      await say(
        `The menu is written by the season, in ${categories.length} movements: ${categories.map((c) => c.name).join(", ")}.\n\nThe house is known for:\n${featured.map(dishLine).join("\n")}\n\nChoose a course to see it in full, or name a dish and I'll tell you about it.`,
        {
          chips: [
            ...categories.map((c) => ({
              label: c.name,
              onPick: () => void answerMenu(c.slug),
            })),
            { label: "Book a table", onPick: () => void startBooking({}) },
          ],
        },
      );
    } catch {
      await say(`The menu won't load for me just now — it is on the Menu page, and the house is at ${FALLBACK_CONTACT.phone}.`, { chips: mainChips() });
    }
  }

  async function answerDish(query: string) {
    try {
      const items = await fetchMenuItems({});
      const found = findDishes(items, query);
      if (found.length === 0) {
        await say(
          "I don't find that on tonight's menu — the menu changes with the season. Shall I show you the courses instead?",
          {
            chips: [
              { label: "See the menu", onPick: () => void answerMenu() },
              { label: "Book a table", onPick: () => void startBooking({}) },
            ],
          },
        );
        return;
      }
      const text = found
        .map(
          (i) =>
            `${i.name} — ${euro(i.price)} (${i.category_name})\n${i.description}\nIngredients: ${i.ingredients}.${
              i.allergen_list.length ? `\nAllergens noted: ${i.allergen_list.join(", ")}.` : ""
            }${i.is_available ? "" : "\nNot being served tonight, I'm afraid."}`,
        )
        .join("\n\n");
      await say(text, {
        chips: [
          { label: "Book a table", onPick: () => void startBooking({}) },
          { label: "See the menu", onPick: () => void answerMenu() },
        ],
      });
    } catch {
      await say(`I can't reach the menu just now — the house is at ${FALLBACK_CONTACT.phone}.`, { chips: mainChips() });
    }
  }

  async function answerPrice(query: string) {
    try {
      const items = await fetchMenuItems({});
      const found = findDishes(items, query);
      if (found.length > 0) {
        await say(`${found[0].name} is ${euro(found[0].price)}.`, {
          chips: [{ label: "Book a table", onPick: () => void startBooking({}) }],
        });
        return;
      }
      const prices = items.map((i) => Number(i.price));
      const mains = items.filter((i) => i.category_slug === "main-courses").map((i) => Number(i.price));
      await say(
        `Across the menu, dishes run from ${euro(String(Math.min(...prices)))} to ${euro(String(Math.max(...prices)))}` +
          (mains.length
            ? `; main courses from ${euro(String(Math.min(...mains)))} to ${euro(String(Math.max(...mains)))}`
            : "") +
          ". Name any dish and I'll give you its exact price.",
        { chips: mainChips() },
      );
    } catch {
      await say(`Prices won't load for me just now — the full menu with prices is on the Menu page.`, { chips: mainChips() });
    }
  }

  async function answerLocation() {
    const r = await getRestaurant();
    await say(
      `You'll find us at ${r?.address ?? FALLBACK_CONTACT.address}. The Contact page carries a map of the neighbourhood.`,
      {
        chips: [
          { label: "Contact", onPick: () => void answerContact() },
          { label: "Book a table", onPick: () => void startBooking({}) },
        ],
      },
    );
  }

  async function answerContact() {
    const r = await getRestaurant();
    await say(
      `The house is at ${r?.phone ?? FALLBACK_CONTACT.phone}, or ${r?.email ?? FALLBACK_CONTACT.email} — messages are read the same day.`,
      { chips: mainChips() },
    );
  }

  async function answerPrivate() {
    await say(
      "Behind the salon, the private room seats eight around one table, with a menu written for the occasion. For parties of more than eight, the house arranges the evening personally — I can take your details and pass them on, if you like.",
      {
        chips: [
          { label: "Arrange an enquiry", onPick: () => void startPrivate() },
          { label: "Book a table (up to 8)", onPick: () => void startBooking({}) },
        ],
      },
    );
  }

  async function answerFaq(topic: string) {
    const r = await getRestaurant();
    const contact = `the house can tell you more at ${r?.phone ?? FALLBACK_CONTACT.phone} or ${r?.email ?? FALLBACK_CONTACT.email}`;
    if (/allerg/.test(topic)) {
      await say(
        "Every dish on the Menu page lists its allergens, and I can check a dish for you here — name it, and tell me the allergy. Do also mention it when you reserve, and the kitchen will be ready.",
        { chips: [{ label: "See the menu", onPick: () => void answerMenu() }] },
      );
      return;
    }
    if (/vegetarian|vegan|gluten/.test(topic)) {
      await say(
        "The menu doesn't label dishes by diet, so I won't guess — each dish's ingredients are listed on the Menu page, and I can read them out for any dish you name. For a firm answer, " + contact + ".",
        { chips: [{ label: "See the menu", onPick: () => void answerMenu() }] },
      );
      return;
    }
    await say(
      `The house hasn't published that detail, and I'd rather not invent it — ${contact}.`,
      { chips: mainChips() },
    );
  }

  // ------------------------------------------------------------- booking

  function dateChips(onPick: (iso: string) => void): Chip[] {
    const { iso: today } = parisToday();
    const chips: Chip[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(`${today}T12:00:00Z`);
      d.setUTCDate(d.getUTCDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const label = i === 0 ? `Today` : i === 1 ? `Tomorrow` : weekdayLabelOf(iso);
      chips.push({
        label: `${label} · ${new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`,
        onPick: () => onPick(iso),
      });
    }
    return chips;
  }

  async function startBooking(seed: BookingData) {
    const data: BookingData = { ...ctxRef.current, ...seed };
    // A mentioned time ("at 7") is a preference, never a confirmed
    // slot — the slot step must check it against live availability.
    delete data.time;
    flowRef.current = { kind: "booking", data };
    await advanceBooking();
  }

  async function advanceBooking() {
    const flow = flowRef.current;
    if (!flow || flow.kind !== "booking") return;
    const d = flow.data;
    const r = await getRestaurant();
    const { iso: today } = parisToday();

    if (!d.date) {
      await say("With pleasure. Which evening shall I look at? You can tap a day, or simply type it — “Friday”, “21 Nov”.", {
        chips: dateChips((iso) => {
          push("user", iso === today ? "Today" : formatDateLong(iso));
          if (flowRef.current?.kind === "booking") flowRef.current.data.date = iso;
          ctxRef.current.date = iso;
          void advanceBooking();
        }),
      });
      return;
    }
    if (d.date < today) {
      d.date = undefined;
      await say("That date has already passed, I'm afraid. Shall we look at a coming evening?", {
        chips: dateChips((iso) => {
          push("user", formatDateLong(iso));
          if (flowRef.current?.kind === "booking") flowRef.current.data.date = iso;
          ctxRef.current.date = iso;
          void advanceBooking();
        }),
      });
      return;
    }
    // Closed day (from the real hours) — say so, offer the next open day.
    const dayInfo = r?.opening_hours.find((h) => h.weekday_label === weekdayLabelOf(d.date!));
    if (dayInfo?.is_closed) {
      const closedDate = d.date;
      d.date = undefined;
      let next: string | null = null;
      for (let i = 1; i <= 7; i++) {
        const cand = new Date(`${closedDate}T12:00:00Z`);
        cand.setUTCDate(cand.getUTCDate() + i);
        const candIso = cand.toISOString().slice(0, 10);
        const info = r?.opening_hours.find((h) => h.weekday_label === weekdayLabelOf(candIso));
        if (info && !info.is_closed) { next = candIso; break; }
      }
      await say(
        `The house is closed on ${weekdayLabelOf(closedDate)}s, I'm afraid.${next ? ` The next open evening is ${formatDateLong(next)}.` : ""}`,
        {
          chips: [
            ...(next
              ? [{
                  label: formatDateLong(next),
                  onPick: () => {
                    push("user", formatDateLong(next!));
                    if (flowRef.current?.kind === "booking") flowRef.current.data.date = next!;
                    ctxRef.current.date = next!;
                    void advanceBooking();
                  },
                }]
              : []),
            ...dateChips((iso) => {
              push("user", formatDateLong(iso));
              if (flowRef.current?.kind === "booking") flowRef.current.data.date = iso;
              ctxRef.current.date = iso;
              void advanceBooking();
            }).slice(0, 3),
          ],
        },
      );
      return;
    }
    if (!d.guests) {
      await say(`For ${formatDateLong(d.date)} — how many at the table?`, {
        chips: [
          ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
            label: `${n}`,
            onPick: () => {
              push("user", `${n} guest${n > 1 ? "s" : ""}`);
              if (flowRef.current?.kind === "booking") flowRef.current.data.guests = n;
              ctxRef.current.guests = n;
              void advanceBooking();
            },
          })),
          { label: "9 or more", onPick: () => void startPrivate() },
        ],
      });
      return;
    }
    if (d.guests > 8) {
      flowRef.current = null;
      await say("For more than eight, the house prefers to arrange the evening personally — let me take your details for a private-dining enquiry instead.");
      await startPrivate();
      return;
    }
    if (!d.time) {
      await offerSlots(d);
      return;
    }
    if (!d.name) {
      await say(`Lovely — ${formatDateLong(d.date)} at ${d.time}, for ${d.guests}. May I have the name for the reservation?`);
      return;
    }
    if (!d.email) {
      await say(`Thank you, ${d.name.split(" ")[0]}. An email for the confirmation?`);
      return;
    }
    if (!d.phone) {
      await say("And a phone number, in case the house needs to reach you?");
      return;
    }
    await submitBooking(d);
  }

  async function offerSlots(d: BookingData, apology?: string) {
    try {
      const avail = await fetchAvailability(d.date!, d.guests!);
      if (avail.closed) {
        d.date = undefined;
        await say(`The house is closed that evening, I'm afraid. Another evening, perhaps?`, {
          chips: dateChips((iso) => {
            push("user", formatDateLong(iso));
            if (flowRef.current?.kind === "booking") flowRef.current.data.date = iso;
            ctxRef.current.date = iso;
            void advanceBooking();
          }),
        });
        return;
      }
      const free = avail.slots.filter((s) => s.available).map((s) => s.time);
      if (free.length === 0) {
        await say(
          `I'm sorry — ${formatDateLong(d.date!)} is fully seated for ${d.guests}. Another evening may serve better:`,
          {
            chips: dateChips((iso) => {
              push("user", formatDateLong(iso));
              if (flowRef.current?.kind === "booking") {
                flowRef.current.data.date = iso;
                flowRef.current.data.time = undefined;
              }
              ctxRef.current.date = iso;
              void advanceBooking();
            }),
          },
        );
        return;
      }
      const preferred = ctxRef.current.time;
      const note = apology
        ? apology
        : preferred && free.includes(preferred)
          ? `${preferred} is available. `
          : preferred
            ? `${preferred} is taken, I'm afraid — the nearest seatings are shown below. `
            : "";
      await say(
        `${note}On ${formatDateLong(d.date!)}, for ${d.guests} guest${d.guests! > 1 ? "s" : ""}, these seatings are still free:`,
        {
          chips: free.map((t) => ({
            label: t,
            onPick: () => {
              push("user", t);
              if (flowRef.current?.kind === "booking") flowRef.current.data.time = t;
              ctxRef.current.time = t;
              void advanceBooking();
            },
          })),
        },
      );
    } catch {
      await say(`Availability won't load for me just now. The Reservations page shows the same live seatings — or the house is at ${FALLBACK_CONTACT.phone}.`, {
        chips: [
          {
            label: "Open the reservation form",
            onPick: () => {
              const q = new URLSearchParams();
              if (d.date) q.set("date", d.date);
              if (d.guests) q.set("guests", String(d.guests));
              navigate(`/reservations?${q.toString()}`);
              setOpen(false);
            },
          },
        ],
      });
    }
  }

  async function submitBooking(d: BookingData) {
    try {
      const reservation = await createReservation({
        customer_name: d.name!,
        email: d.email!,
        phone: d.phone!,
        date: d.date!,
        time: d.time!,
        guests: d.guests!,
      });
      flowRef.current = null;
      ctxRef.current = {};
      await say("It is done — the house has saved your table:", { card: reservation });
      await say("Keep your code safe; you can cancel here with it whenever you need. Is there anything else?", {
        chips: mainChips(),
      });
    } catch (err) {
      const msg = apiErrorMessage(err, "");
      if (/no table|not available|taken|free at that time/i.test(msg) && flowRef.current?.kind === "booking") {
        flowRef.current.data.time = undefined;
        ctxRef.current.time = undefined;
        await offerSlots(d, "I'm sorry — that seating was just taken. The nearest free times are:");
        return;
      }
      flowRef.current = null;
      await say(
        `I'm sorry, the reservation couldn't be saved${msg ? ` — ${msg}` : ""}. The Reservations page will take the same details, or the house is at ${FALLBACK_CONTACT.phone}.`,
        { chips: mainChips() },
      );
    }
  }

  // ------------------------------------------------------------- cancel

  async function startCancel() {
    flowRef.current = { kind: "cancel" };
    await say("Of course. May I have your confirmation code? It looks like ME-XXXXXX, and it's on your confirmation card.");
  }

  async function advanceCancel(text: string) {
    const flow = flowRef.current;
    if (!flow || flow.kind !== "cancel") return;
    if (!flow.code) {
      const m = text.toUpperCase().match(/ME-[A-Z0-9]{4,}/);
      if (!m) {
        await say("That doesn't look like one of our codes — they begin with ME-. Could you check the card once more?");
        return;
      }
      flow.code = m[0];
      await say("Thank you. And the email the reservation was made with?");
      return;
    }
    const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0];
    if (!email) {
      await say("I'll need the email from the reservation to release the table — could you type it in full?");
      return;
    }
    try {
      await cancelReservation(flow.code, email);
      flowRef.current = null;
      await say("Done — that reservation has been cancelled, and the table released. We hope to welcome you another evening.", {
        chips: mainChips(),
      });
    } catch (err) {
      flowRef.current = null;
      await say(
        `${apiErrorMessage(err, "I couldn't cancel that reservation.")} If the code and email are right, the house can help at ${FALLBACK_CONTACT.phone}.`,
        { chips: mainChips() },
      );
    }
  }

  // ------------------------------------------------------------- private dining

  async function startPrivate() {
    flowRef.current = { kind: "private" };
    await say("Gladly. May I have your name, and I'll take the enquiry from there?");
  }

  async function advancePrivate(text: string) {
    const flow = flowRef.current;
    if (!flow || flow.kind !== "private") return;
    if (!flow.name) {
      flow.name = text.trim();
      await say(`Thank you, ${flow.name.split(" ")[0]}. An email the house can reply to?`);
      return;
    }
    if (!flow.email) {
      const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0];
      if (!email) {
        await say("That email doesn't look complete — could you type it once more?");
        return;
      }
      flow.email = email;
      await say("And the occasion — a date, roughly how many guests, anything the house should know?");
      return;
    }
    try {
      await sendContactMessage({
        name: flow.name,
        email: flow.email,
        subject: "Private dining enquiry",
        message: text.trim(),
      });
      flowRef.current = null;
      await say("Your enquiry is with the house — they reply within one working day. Is there anything else?", {
        chips: mainChips(),
      });
    } catch {
      flowRef.current = null;
      await say(`The message couldn't be sent just now — the house is at ${FALLBACK_CONTACT.email} or ${FALLBACK_CONTACT.phone}.`, {
        chips: mainChips(),
      });
    }
  }

  // ------------------------------------------------------------- input routing

  async function handleFlowText(text: string) {
    const flow = flowRef.current;
    if (!flow) return false;
    if (flow.kind === "cancel") { await advanceCancel(text); return true; }
    if (flow.kind === "private") { await advancePrivate(text); return true; }
    if (flow.kind === "booking") {
      const d = flow.data;
      // A single sentence may carry the whole evening: "tomorrow,
      // for four, at seven" — take everything offered, then ask
      // only for what's still missing.
      const date = parseDate(text);
      const guests = parseGuests(text);
      const time = parseTime(text);
      if (date && !d.date) { d.date = date; ctxRef.current.date = date; }
      if (guests && !d.guests) {
        if (guests > 8) { flowRef.current = null; await say("For more than eight, the house arranges the evening personally — let me take an enquiry instead."); await startPrivate(); return true; }
        d.guests = guests; ctxRef.current.guests = guests;
      }
      if (time && !d.time) ctxRef.current.time = time; // preference; slots confirm it
      if (d.date && d.guests && !d.time) { await advanceBooking(); return true; }
      if (!d.date || !d.guests) { await advanceBooking(); return true; }
      if (!d.name) {
        d.name = text.trim();
        await advanceBooking();
        return true;
      }
      if (!d.email) {
        const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0];
        if (email) { d.email = email; await advanceBooking(); return true; }
        const phone = text.replace(/[^\d+]/g, "");
        if (phone.length >= 6) { d.phone = phone; await say("And an email for the confirmation?"); return true; }
        await say("I'll need an email for the confirmation — could you type it in full?");
        return true;
      }
      if (!d.phone) {
        const phone = text.replace(/[^\d+]/g, "");
        if (phone.length >= 6) { d.phone = phone; await advanceBooking(); return true; }
        const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0];
        if (email && !d.email) { d.email = email; await advanceBooking(); return true; }
        await say("A phone number, in case the house needs to reach you — just the digits will do.");
        return true;
      }
      await advanceBooking();
      return true;
    }
    return false;
  }

  async function handleText(raw: string) {
    const text = raw.trim();
    if (!text) return;
    push("user", text);
    // If the concierge is mid-reply, hold the message in queue
    // rather than losing it — a fast typist is still a guest.
    while (busyRef.current) await sleep(150);
    busyRef.current = true;
    try {
      if (await handleFlowText(text)) return;

      // Fresh intents remember what's mentioned, for follow-ups.
      const date = parseDate(text);
      const guests = parseGuests(text);
      const time = parseTime(text);
      if (date) ctxRef.current.date = date;
      if (guests) ctxRef.current.guests = guests;
      if (time) ctxRef.current.time = time;

      const intent = detectIntent(text);
      const lower = text.toLowerCase();
      if (intent === "cancel" || /cancel/.test(lower)) return void (await startCancel());
      if (intent === "book" || date || guests) {
        return void (await startBooking({ ...(date ? { date } : {}), ...(guests ? { guests } : {}) }));
      }
      switch (intent) {
        case "open_now": return void (await answerOpenNow());
        case "hours": return void (await answerHours());
        case "menu": return void (await answerMenu());
        case "price": return void (await answerPrice(text));
        case "private": return void (await answerPrivate());
        case "location": return void (await answerLocation());
        case "contact": return void (await answerContact());
        case "faq": return void (await answerFaq(lower));
        case "greeting":
          return void (await say("Good evening — a pleasure. How may I help?", { chips: mainChips() }));
        case "thanks":
          return void (await say("You're most welcome. The house looks forward to seeing you.", { chips: mainChips() }));
        default: {
          // A dish named without ceremony: "the scallops?"
          const items = await fetchMenuItems({}).catch(() => null);
          if (items && findDishes(items, text).length > 0) return void (await answerDish(text));
          return void (await say(
            "I can help with the house's hours, its menu, and reservations — and take a booking here, if you like. For anything beyond that, " +
              `the house is at ${FALLBACK_CONTACT.phone} or ${FALLBACK_CONTACT.email}.`,
            { chips: mainChips() },
          ));
        }
      }
    } finally {
      busyRef.current = false;
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = input;
    setInput("");
    void handleText(text);
  }

  function pickChip(chip: Chip) {
    if (busyRef.current) return;
    busyRef.current = true;
    Promise.resolve(chip.onPick()).finally(() => { busyRef.current = false; });
  }

  // ------------------------------------------------------------- render

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button
            className="fixed bottom-5 right-5 z-[85] flex h-14 w-14 items-center justify-center rounded-full border border-gold/60 bg-coal text-gold shadow-xl shadow-black/50 transition hover:bg-ink"
            onClick={() => setOpen(true)}
            aria-label="Open the house concierge chat"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.3, delay: 0.6 }}
          >
            <MessageCircle size={24} />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.section
            className="fixed inset-0 z-[86] flex flex-col bg-coal sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(660px,85vh)] sm:w-[392px] sm:border sm:border-gold/30 sm:shadow-2xl sm:shadow-black/60"
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="Maison Concierge — the house's automated concierge"
          >
            <header className="flex items-center gap-3 border-b border-line bg-ink px-5 py-4">
              <span className="flex h-10 w-10 items-center justify-center border border-gold/50 font-serif text-lg text-gold">
                M<span className="italic">É</span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-lg leading-tight text-ivory">Maison Concierge</p>
                <p className="text-[11px] uppercase tracking-[0.18em] text-warmgray">
                  The house's automated concierge
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-warmgray transition hover:text-gold"
                aria-label="Close concierge chat"
              >
                <X size={22} />
              </button>
            </header>

            <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
              <AnimatePresence initial={false}>
                {messages.map((m) => (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className={m.from === "user" ? "flex justify-end" : "flex justify-start"}
                  >
                    <div className={m.from === "user" ? "max-w-[85%]" : "max-w-[92%]"}>
                      <div
                        className={
                          m.from === "user"
                            ? "bg-gold px-4 py-3 text-[14px] leading-relaxed text-coal"
                            : "border-l-2 border-gold/60 bg-ink px-4 py-3 text-[14px] leading-relaxed text-ivory/90"
                        }
                      >
                        <p className="whitespace-pre-line">{m.text}</p>
                        {m.card && (
                          <div className="mt-3 border border-gold/50 p-1">
                            <div className="border border-gold/30 px-4 py-4 text-center">
                              <p className="text-[9px] uppercase tracking-widest2 text-warmgray">
                                Confirmation code
                              </p>
                              <p className="mt-1 font-serif text-3xl tracking-[0.12em] text-gold">
                                {m.card.confirmation_code}
                              </p>
                              <p className="mt-2 text-[13px] text-ivory/85">
                                {formatDateLong(m.card.date)} · {m.card.time.slice(0, 5)} ·{" "}
                                {m.card.guests} guest{m.card.guests > 1 ? "s" : ""}
                                {m.card.table_name ? ` · ${m.card.table_name}` : ""}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                      {m.chips && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {m.chips.map((c) => (
                            <button
                              key={c.label}
                              onClick={() => pickChip(c)}
                              className="border border-gold/40 px-3 py-1.5 text-[12px] tracking-wide text-gold transition hover:bg-gold hover:text-coal"
                            >
                              {c.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {typing && (
                <div className="flex justify-start" aria-label="The concierge is writing">
                  <div className="flex gap-1.5 border-l-2 border-gold/60 bg-ink px-4 py-3.5">
                    {[0, 1, 2].map((i) => (
                      <motion.span
                        key={i}
                        className="h-1.5 w-1.5 rounded-full bg-gold"
                        animate={{ opacity: [0.25, 1, 0.25] }}
                        transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18 }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={onSubmit} className="flex border-t border-line bg-ink">
              <label htmlFor="concierge-input" className="sr-only">Message the concierge</label>
              <input
                id="concierge-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about hours, the menu, a table…"
                className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-[14px] text-ivory placeholder:text-warmgray/60 focus:outline-none"
                autoComplete="off"
              />
              <button
                type="submit"
                className="shrink-0 px-4 text-gold transition hover:text-ivory disabled:opacity-40"
                disabled={!input.trim()}
                aria-label="Send message"
              >
                <Send size={19} />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
