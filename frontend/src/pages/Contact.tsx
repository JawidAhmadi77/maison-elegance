import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Clock, Mail, MapPin, Phone } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";
import { z } from "zod";

import { apiErrorMessage } from "../api/client";
import { sendContactMessage } from "../api/services";
import PageHeader from "../components/common/PageHeader";
import Reveal from "../components/common/Reveal";
import SectionHeading from "../components/common/SectionHeading";
import { useRestaurant } from "../hooks/useApi";

const schema = z.object({
  name: z.string().min(2, "Please tell us your name."),
  email: z.string().email("That email does not look right."),
  subject: z.string().min(3, "Please add a subject."),
  message: z.string().min(10, "Please write a little more so we can help."),
});

type FormValues = z.infer<typeof schema>;

// Sample location (Rue de la Paix, Paris) for the placeholder address.
const MAP_EMBED =
  "https://www.openstreetmap.org/export/embed.html?bbox=2.3255%2C48.8665%2C2.3385%2C48.8725&layer=mapnik&marker=48.8698%2C2.3312";

export default function Contact() {
  const { data: restaurant } = useRestaurant();
  const [params] = useSearchParams();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { subject: params.get("subject") ?? "" },
  });

  async function onSubmit(values: FormValues) {
    setError("");
    try {
      await sendContactMessage(values);
      setSent(true);
    } catch (err) {
      setError(apiErrorMessage(err, "Your message could not be sent. Please try again."));
    }
  }

  const hours = restaurant?.opening_hours ?? [];

  return (
    <main>
      <PageHeader
        eyebrow="Contact"
        title="Write to the House"
        image="/images/cocktail-pour.jpg"
        intro="Reservations for more than eight, private dining, press — or simply a question about the evening."
      />

      <section className="py-16 sm:py-20">
        <div className="container-x grid gap-14 lg:grid-cols-2">
          <Reveal>
            <div className="space-y-8">
              <div className="flex gap-5">
                <MapPin size={22} className="mt-1 shrink-0 text-gold" />
                <div>
                  <h3 className="font-serif text-2xl text-ivory">Address</h3>
                  <p className="mt-1 text-warmgray">{restaurant?.address ?? "12 Rue de la Paix, Paris (sample address)"}</p>
                </div>
              </div>
              <div className="flex gap-5">
                <Phone size={22} className="mt-1 shrink-0 text-gold" />
                <div>
                  <h3 className="font-serif text-2xl text-ivory">Telephone</h3>
                  <p className="mt-1 text-warmgray">{restaurant?.phone ?? "+33 1 42 00 00 00"}</p>
                </div>
              </div>
              <div className="flex gap-5">
                <Mail size={22} className="mt-1 shrink-0 text-gold" />
                <div>
                  <h3 className="font-serif text-2xl text-ivory">Email</h3>
                  <p className="mt-1 text-warmgray">{restaurant?.email ?? "reservations@maison-elegance.example"}</p>
                </div>
              </div>
              <div className="flex gap-5">
                <Clock size={22} className="mt-1 shrink-0 text-gold" />
                <div>
                  <h3 className="font-serif text-2xl text-ivory">Opening Hours</h3>
                  <ul className="mt-2 space-y-1.5 text-warmgray">
                    {hours.map((h) => (
                      <li key={h.weekday} className="flex gap-4">
                        <span className="w-24 shrink-0">{h.weekday_label}</span>
                        <span>
                          {h.is_closed
                            ? "Closed"
                            : `${h.open_time?.slice(0, 5)} – ${h.close_time?.slice(0, 5)}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="overflow-hidden border border-line">
                <iframe
                  title="Map — Maison Élégance, Rue de la Paix, Paris (sample location)"
                  src={MAP_EMBED}
                  className="h-72 w-full grayscale-[35%]"
                  loading="lazy"
                />
              </div>
              <p className="text-[12px] text-warmgray/70">
                In the 2nd arrondissement, a short walk from Place Vendôme.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            {sent ? (
              <div className="border border-gold/40 bg-ink p-10 text-center" role="status">
                <CheckCircle2 size={38} className="mx-auto text-gold" />
                <h3 className="mt-5 font-serif text-3xl text-ivory">Thank you — your message is with us.</h3>
                <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-warmgray">
                  We read every message the same day and reply within one
                  working day.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="border border-line bg-ink p-7 sm:p-10"
                noValidate
              >
                <SectionHeading eyebrow="Send a Message" title="How Can We Help?" align="left" />
                <div className="mt-8 grid gap-6 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ct-name" className="field-label">Name</label>
                    <input id="ct-name" className="field" autoComplete="name" {...register("name")} />
                    {errors.name && <p className="mt-2 text-sm text-red-300" role="alert">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="ct-email" className="field-label">Email</label>
                    <input id="ct-email" type="email" className="field" autoComplete="email" {...register("email")} />
                    {errors.email && <p className="mt-2 text-sm text-red-300" role="alert">{errors.email.message}</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="ct-subject" className="field-label">Subject</label>
                    <input id="ct-subject" className="field" {...register("subject")} />
                    {errors.subject && <p className="mt-2 text-sm text-red-300" role="alert">{errors.subject.message}</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="ct-message" className="field-label">Message</label>
                    <textarea id="ct-message" rows={6} className="field" {...register("message")} />
                    {errors.message && <p className="mt-2 text-sm text-red-300" role="alert">{errors.message.message}</p>}
                  </div>
                </div>
                {error && (
                  <p className="mt-6 border border-red-300/30 bg-red-300/10 px-4 py-3 text-sm text-red-200" role="alert">
                    {error}
                  </p>
                )}
                <button type="submit" className="btn-gold mt-8" disabled={isSubmitting}>
                  {isSubmitting ? "Sending…" : "Send Message"}
                </button>
              </form>
            )}
          </Reveal>
        </div>
      </section>
    </main>
  );
}
