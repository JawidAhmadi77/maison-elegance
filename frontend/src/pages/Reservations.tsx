import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CalendarCheck, ChevronDown, Clock, Printer, Users } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";
import { z } from "zod";

import { apiErrorMessage } from "../api/client";
import {
  cancelReservation,
  createReservation,
  fetchAvailability,
} from "../api/services";
import PageHeader from "../components/common/PageHeader";
import Reveal from "../components/common/Reveal";
import SectionHeading from "../components/common/SectionHeading";
import type { Reservation } from "../types";

const schema = z.object({
  customer_name: z.string().min(2, "Please tell us your name."),
  email: z.string().email("That email does not look right."),
  phone: z.string().min(6, "Please add a phone number so we can reach you."),
  date: z.string().min(1, "Choose a date."),
  guests: z.number().min(1).max(8),
  special_requests: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// The confirmation, presented as the house's card — gold-ruled,
// monogrammed, and printable as a keepsake via the print sheet.
export function ConfirmationCard({
  reservation,
  onAgain,
}: {
  reservation: Reservation;
  onAgain?: () => void;
}) {
  return (
    <motion.div
      id="confirmation-card"
      className="border border-gold/50 bg-ink p-1.5"
      role="status"
      initial={{ opacity: 0, y: 26, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="border border-gold/30 px-7 py-9 text-center sm:px-10">
        <p className="font-serif text-3xl tracking-[0.08em] text-ivory">
          M<span className="italic text-gold">É</span>
        </p>
        <p className="mt-2 text-[10px] uppercase tracking-widest2 text-warmgray">
          Maison Élégance · Paris
        </p>
        <div className="mx-auto mt-6 h-px w-16 bg-gold/70" aria-hidden />
        <h2 className="mt-6 font-serif text-3xl text-ivory">Your reservation is received.</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-warmgray">
          We have saved your table, {reservation.customer_name.split(" ")[0]}. A
          confirmation has been sent to {reservation.email} — in this
          demonstration it is printed to the server log rather than delivered.
        </p>
        <p className="eyebrow mt-8">Confirmation code</p>
        <p className="mt-2 font-serif text-5xl tracking-[0.15em] text-gold">
          {reservation.confirmation_code}
        </p>
        <dl className="mx-auto mt-8 grid max-w-md grid-cols-2 gap-x-6 gap-y-4 text-left">
          <div>
            <dt className="field-label !mb-1">Date</dt>
            <dd className="text-ivory">{formatDate(reservation.date)}</dd>
          </div>
          <div>
            <dt className="field-label !mb-1">Time</dt>
            <dd className="text-ivory">{reservation.time.slice(0, 5)}</dd>
          </div>
          <div>
            <dt className="field-label !mb-1">Party</dt>
            <dd className="text-ivory">{reservation.guests} guest{reservation.guests > 1 ? "s" : ""}</dd>
          </div>
          <div>
            <dt className="field-label !mb-1">Table</dt>
            <dd className="text-ivory">{reservation.table_name ?? "Assigned on arrival"}</dd>
          </div>
        </dl>
        <p className="mt-8 text-sm text-warmgray">
          Status: <span className="text-ivory">{reservation.status}</span> — the
          house confirms each reservation; keep your code to change or cancel.
        </p>
        <div className="no-print mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button onClick={() => window.print()} className="btn-gold">
            <Printer size={15} /> Save / print card
          </button>
          {onAgain && (
            <button onClick={onAgain} className="btn-ghost">
              Make another reservation
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function Confirmation({ reservation, onAgain }: { reservation: Reservation; onAgain: () => void }) {
  return <ConfirmationCard reservation={reservation} onAgain={onAgain} />;
}

function CancelForm() {
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const mutation = useMutation({
    mutationFn: () => cancelReservation(code, email),
    onSuccess: () =>
      setMessage({ kind: "ok", text: "Your reservation has been cancelled. We hope to welcome you another time." }),
    onError: (error) =>
      setMessage({ kind: "err", text: apiErrorMessage(error, "We could not cancel that reservation.") }),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    mutation.mutate();
  }

  return (
    <form onSubmit={onSubmit} className="border border-line bg-ink p-7">
      <h3 className="font-serif text-2xl text-ivory">Change of plans?</h3>
      <p className="mt-2 text-sm leading-relaxed text-warmgray">
        Cancel with your confirmation code and the email you booked with —
        no account needed.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cancel-code" className="field-label">Confirmation code</label>
          <input
            id="cancel-code"
            className="field uppercase"
            placeholder="ME-XXXXXX"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="cancel-email" className="field-label">Email</label>
          <input
            id="cancel-email"
            type="email"
            className="field"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
      </div>
      {message && (
        <p
          role={message.kind === "err" ? "alert" : "status"}
          className={`mt-4 text-sm ${message.kind === "err" ? "text-red-300" : "text-emerald-300"}`}
        >
          {message.text}
        </p>
      )}
      <button type="submit" className="btn-ghost mt-6" disabled={mutation.isPending}>
        {mutation.isPending ? "Cancelling…" : "Cancel reservation"}
      </button>
    </form>
  );
}

const FAQS = [
  {
    q: "How do I change or cancel my reservation?",
    a: "Cancel on this page with your confirmation code and the email you booked with, or call the house. Please give us as much notice as you can — the tables are few, and another guest will be glad of yours.",
  },
  {
    q: "How long is the table ours?",
    a: "Every seating is two hours, which the house finds is exactly the length of a good evening. If the night is quiet, no one will hurry you.",
  },
  {
    q: "Can the kitchen handle allergies or dietary requirements?",
    a: "Yes. Tell us in the special requests when you book — or call ahead — and the kitchen will compose around it, including for the tasting menu.",
  },
  {
    q: "Is there a dress code?",
    a: "Smart elegant. Jackets are not required, but sportswear is not the house's language.",
  },
  {
    q: "Can I book the private room?",
    a: "The private room seats eight around one table, with a menu written for your occasion. Enquire through the contact page and the house will reply with details.",
  },
  {
    q: "Where are you, and where do we park?",
    a: "12 Rue de la Paix, in the 2nd arrondissement — a short walk from Place Vendôme, with public parking a few minutes away.",
  },
  {
    q: "Do you sell gift cards?",
    a: "Yes — from €75, up to the full tasting for two. Enquire through the contact page and the card will be written by hand and sent by post or email.",
  },
];

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="border-t border-line py-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading eyebrow="Good to Know" title="Questions, Answered" />
        </Reveal>
        <div className="mx-auto mt-12 max-w-3xl">
          {FAQS.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className={i > 0 ? "border-t border-line" : ""}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-6 py-6 text-left"
                >
                  <span className="font-serif text-xl text-ivory sm:text-2xl">{item.q}</span>
                  <ChevronDown
                    size={20}
                    className={`shrink-0 text-gold transition duration-300 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {isOpen && (
                  <p className="max-w-2xl pb-7 leading-relaxed text-warmgray">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default function Reservations() {
  // The concierge (and shared links) can hand a guest in with the
  // evening already chosen: /reservations?date=…&guests=…&time=…
  const [params] = useSearchParams();
  const paramGuests = Number(params.get("guests"));
  const [selectedTime, setSelectedTime] = useState<string>(params.get("time") ?? "");
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);
  const [submitError, setSubmitError] = useState<string>("");

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: params.get("date") || todayIso(),
      guests: paramGuests >= 1 && paramGuests <= 8 ? paramGuests : 2,
      special_requests: "",
    },
  });

  const date = watch("date");
  const guests = Number(watch("guests")) || 2;

  const availability = useQuery({
    queryKey: ["availability", date, guests],
    queryFn: () => fetchAvailability(date, guests),
    enabled: Boolean(date),
  });

  const slots = availability.data?.slots ?? [];
  const availableCount = useMemo(() => slots.filter((s) => s.available).length, [slots]);

  const mutation = useMutation({
    mutationFn: createReservation,
    onSuccess: (reservation) => setConfirmed(reservation),
    onError: (error) =>
      setSubmitError(
        apiErrorMessage(error, "We could not save that reservation. Please try another time."),
      ),
  });

  function onSubmit(values: FormValues) {
    setSubmitError("");
    if (!selectedTime) {
      setSubmitError("Please choose a time — the gold slots are the ones still free.");
      return;
    }
    mutation.mutate({ ...values, time: selectedTime });
  }

  return (
    <main>
      <PageHeader
        eyebrow="Reservations"
        title="Reserve Your Experience"
        image="/images/table-setting.jpg"
        intro="A handful of tables, seated from 18:00. Your reservation is only confirmed once the house has saved it — you will see a confirmation code here."
      />

      <section className="py-16 sm:py-20">
        <div className="container-x grid gap-12 lg:grid-cols-5">
          <Reveal className="lg:col-span-2">
            <div className="space-y-9">
              {[
                {
                  icon: CalendarCheck,
                  title: "Choose the evening",
                  text: "Pick a date and party size — the times shown are the seatings genuinely still free, checked against the house's tables.",
                },
                {
                  icon: Clock,
                  title: "Two hours, unhurried",
                  text: "Every table is yours for a two-hour seating. Larger parties and later evenings: call us and we will do our best.",
                },
                {
                  icon: Users,
                  title: "Parties over eight",
                  text: "For more than eight guests — or the private room — write to us from the contact page and we will arrange it personally.",
                },
              ].map((row) => (
                <div key={row.title} className="flex gap-5">
                  <row.icon size={22} className="mt-1 shrink-0 text-gold" />
                  <div>
                    <h3 className="font-serif text-2xl text-ivory">{row.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-warmgray">{row.text}</p>
                  </div>
                </div>
              ))}
              <div className="border-t border-line pt-8">
                <CancelForm />
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-3">
            {confirmed ? (
              <Confirmation reservation={confirmed} onAgain={() => setConfirmed(null)} />
            ) : (
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="border border-line bg-ink p-7 sm:p-10"
                noValidate
              >
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <label htmlFor="res-date" className="field-label">Date</label>
                    <input id="res-date" type="date" min={todayIso()} className="field" {...register("date")} />
                    {errors.date && <p className="mt-2 text-sm text-red-300" role="alert">{errors.date.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="res-guests" className="field-label">Guests</label>
                    <select id="res-guests" className="field" {...register("guests", { valueAsNumber: true })}>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <option key={n} value={n}>{n} guest{n > 1 ? "s" : ""}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <fieldset className="mt-8">
                  <legend className="field-label">Time</legend>
                  {availability.isLoading ? (
                    <p className="text-sm text-warmgray">Checking the evening's tables…</p>
                  ) : availability.isError ? (
                    <p className="text-sm text-red-300" role="alert">
                      Availability could not be loaded. Please refresh and try again.
                    </p>
                  ) : availability.data?.closed ? (
                    <p className="text-sm text-warmgray">
                      The house is closed on {formatDate(date)} — please choose another evening.
                    </p>
                  ) : (
                    <motion.div
                      key={`${date}-${guests}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Available times">
                        {slots.map((slot) => (
                          <button
                            key={slot.time}
                            type="button"
                            role="radio"
                            aria-checked={selectedTime === slot.time}
                            disabled={!slot.available}
                            onClick={() => setSelectedTime(slot.time)}
                            className={`min-w-[76px] border px-3 py-2.5 text-sm tracking-wider transition ${
                              selectedTime === slot.time
                                ? "border-gold bg-gold font-semibold text-coal"
                                : slot.available
                                  ? "border-line text-ivory hover:border-gold hover:text-gold"
                                  : "cursor-not-allowed border-line/50 text-warmgray/40 line-through"
                            }`}
                          >
                            {slot.time}
                          </button>
                        ))}
                      </div>
                      <p className="mt-3 text-[13px] text-warmgray">
                        {availableCount > 0
                          ? `${availableCount} seating${availableCount > 1 ? "s" : ""} still free for ${guests} guest${guests > 1 ? "s" : ""}.`
                          : "Fully seated for that party size — try another evening."}
                      </p>
                    </motion.div>
                  )}
                </fieldset>

                <div className="mt-8 grid gap-6 sm:grid-cols-2">
                  <div>
                    <label htmlFor="res-name" className="field-label">Full name</label>
                    <input id="res-name" className="field" autoComplete="name" placeholder="Your name" {...register("customer_name")} />
                    {errors.customer_name && <p className="mt-2 text-sm text-red-300" role="alert">{errors.customer_name.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="res-phone" className="field-label">Phone</label>
                    <input id="res-phone" className="field" autoComplete="tel" placeholder="+33 …" {...register("phone")} />
                    {errors.phone && <p className="mt-2 text-sm text-red-300" role="alert">{errors.phone.message}</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="res-email" className="field-label">Email</label>
                    <input id="res-email" type="email" className="field" autoComplete="email" placeholder="you@example.com" {...register("email")} />
                    {errors.email && <p className="mt-2 text-sm text-red-300" role="alert">{errors.email.message}</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="res-requests" className="field-label">Special requests <span className="normal-case text-warmgray/60">(optional)</span></label>
                    <textarea id="res-requests" rows={3} className="field" placeholder="A quiet corner, an anniversary, an allergy we should know about…" {...register("special_requests")} />
                  </div>
                </div>

                {submitError && (
                  <p className="mt-6 border border-red-300/30 bg-red-300/10 px-4 py-3 text-sm text-red-200" role="alert">
                    {submitError}
                  </p>
                )}
                <button type="submit" className="btn-gold mt-8 w-full sm:w-auto" disabled={mutation.isPending}>
                  {mutation.isPending ? "Saving your table…" : "Confirm Reservation"}
                </button>
                <p className="mt-4 text-[13px] leading-relaxed text-warmgray">
                  The button saves nothing until the house's system accepts the
                  booking — if the last table goes first, we will tell you here
                  rather than pretend.
                </p>
              </form>
            )}
          </Reveal>
        </div>
      </section>
      <Faq />
    </main>
  );
}
