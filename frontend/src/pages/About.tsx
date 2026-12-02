import { ArrowRight } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

import PageHeader from "../components/common/PageHeader";
import Reveal from "../components/common/Reveal";
import SectionHeading from "../components/common/SectionHeading";
import { useRestaurant } from "../hooks/useApi";

export default function About() {
  const { data: restaurant } = useRestaurant();
  const location = useLocation();

  // Support the "Experience" nav link landing on the section below.
  useEffect(() => {
    if (location.hash) {
      const el = document.querySelector(location.hash);
      el?.scrollIntoView({ behavior: "smooth" });
    }
  }, [location.hash]);

  return (
    <main>
      <PageHeader
        eyebrow="Our Story"
        title="A House Built on Quiet Detail"
        image="/images/interior-two.jpg"
        intro="Maison Élégance is a demonstration brand — its story below is the shape of the real one, ready to be replaced with the house's own history."
      />

      <section className="py-24">
        <div className="container-x grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <SectionHeading eyebrow="The Story" title="Began with a Fire" align="left" />
            <div className="mt-7 space-y-5 leading-relaxed text-warmgray">
              <p>
                {restaurant?.description ??
                  "A fine-dining room devoted to quiet luxury: charcoal fire, seasonal produce and service that never hurries the table."}
              </p>
              <p>
                The room was designed the way the menu is written — nothing
                decorative without a purpose, nothing precious for its own
                sake. Candlelight over polish, linen over noise.
              </p>
              <p>
                Two seatings a night, a handful of tables, and a kitchen that
                would rather cook for twenty people beautifully than two
                hundred adequately.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <img
              src="/images/hero-interior.jpg"
              alt="The main dining room of Maison Élégance"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
            />
          </Reveal>
        </div>
      </section>

      <section className="bg-ink py-24">
        <div className="container-x grid items-center gap-14 lg:grid-cols-2">
          <Reveal className="order-2 lg:order-1">
            <img
              src="/images/chef-plating.jpg"
              alt="The chef finishing a plate at the pass"
              className="aspect-[4/5] w-full object-cover sm:aspect-[5/4] lg:aspect-[4/5]"
              loading="lazy"
            />
          </Reveal>
          <Reveal delay={0.1} className="order-1 lg:order-2">
            <SectionHeading eyebrow="The Chef" title="PASSION ON EVERY PLATE." align="left" />
            <div className="mt-7 space-y-5 leading-relaxed text-warmgray">
              <p>
                The kitchen is led by a chef whose name the house will
                announce at opening. The philosophy, however, is already on
                the pass every night: buy the best the season offers, treat
                it simply, and let fire do the talking.
              </p>
              <p>
                Sauces are finished to order. Bread is baked twice a day.
                The tasting menu changes when the market changes, not when
                the calendar says so.
              </p>

            </div>
          </Reveal>
        </div>
      </section>

      <section id="experience" className="py-24">
        <div className="container-x">
          <Reveal>
            <SectionHeading eyebrow="The Experience" title="How an Evening Unfolds" />
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              {
                img: "/images/dish-service.jpg",
                title: "The Arrival",
                text: "A quiet room, a lit candle, the first small plate from the kitchen — offered, never announced.",
              },
              {
                img: "/images/kitchen-fire.jpg",
                title: "The Fire",
                text: "The charcoal grill is lit at five and burns all evening. Most of the menu passes over it.",
              },
              {
                img: "/images/table-setting.jpg",
                title: "The Table",
                text: "Tables are set for conversation: low light, real linen, space to breathe between courses.",
              },
            ].map((card, i) => (
              <Reveal key={card.title} delay={0.08 * i}>
                <article>
                  <img
                    src={card.img}
                    alt={card.title}
                    className="aspect-[4/3] w-full object-cover"
                    loading="lazy"
                  />
                  <h3 className="mt-5 font-serif text-2xl text-ivory">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-warmgray">{card.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-ink py-24">
        <div className="container-x grid items-center gap-12 lg:grid-cols-5">
          <Reveal className="lg:col-span-3">
            <SectionHeading eyebrow="Private Dining" title="The Private Room" align="left" />
            <p className="mt-7 max-w-xl leading-relaxed text-warmgray">
              Behind the salon, a single room seats eight around one table —
              for celebrations, quiet business, or an evening that should
              belong to one party only. A dedicated menu is written for
              each occasion.
            </p>
            <Link
              to="/contact?subject=Private%20dining%20enquiry"
              className="mt-9 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.25em] text-gold transition hover:gap-3"
            >
              Enquire about private dining <ArrowRight size={15} />
            </Link>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-2">
            <img
              src="/images/table-setting.jpg"
              alt="The private dining table, set for eight"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
            />
          </Reveal>
        </div>
      </section>

      <section className="py-24">
        <div className="container-x text-center">
          <Reveal>
            <SectionHeading eyebrow="Careers" title="Join the House" />
            <p className="mx-auto mt-6 max-w-xl leading-relaxed text-warmgray">
              The house hires slowly, for the kitchen and the floor, and keeps
              people for years. If your craft is quiet, exact work, write to
              us with your story — we read everything.
            </p>
            <Link
              to="/contact?subject=Careers"
              className="mt-9 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.25em] text-gold transition hover:gap-3"
            >
              Write to us <ArrowRight size={15} />
            </Link>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
