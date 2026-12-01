import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown, Star } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import Reveal from "../components/common/Reveal";
import SectionHeading from "../components/common/SectionHeading";
import { CardsSkeleton } from "../components/common/Skeleton";
import Magnetic from "../components/fx/Magnetic";
import Marquee from "../components/fx/Marquee";
import NowServing from "../components/fx/NowServing";
import ParallaxImage from "../components/fx/ParallaxImage";
import { useMenuItems, useRestaurant, useReviews } from "../hooks/useApi";

const EASE = [0.22, 1, 0.36, 1] as const;

// One masked line of the hero headline, rising into place.
function HeroLine({ children, delay }: { children: ReactNode; delay: number }) {
  return (
    <span className="block overflow-hidden pb-1">
      <motion.span
        className="block"
        initial={{ y: "110%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.9, delay, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <motion.img
        src="/images/hero-interior.jpg"
        alt="The candle-lit dining room of Maison Élégance"
        className="absolute inset-0 h-full w-full object-cover"
        initial={{ scale: 1 }}
        animate={reduce ? undefined : { scale: 1.09 }}
        transition={{ duration: 22, ease: "linear" }}
      />
      <div className="absolute inset-0 bg-coal/60" aria-hidden />
      <div className="absolute inset-0 bg-gradient-to-b from-coal/70 via-transparent to-coal" aria-hidden />
      <div className="film-grain" aria-hidden />
      <div className="container-x relative py-36 text-center">
        <motion.p
          className="eyebrow"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.15 }}
        >
          Fine Dining · Paris
        </motion.p>
        <h1 className="mx-auto mt-6 max-w-4xl font-serif text-[13vw] font-medium uppercase leading-[0.95] tracking-wide text-ivory sm:text-7xl lg:text-[86px]">
          <HeroLine delay={0.3}>An Art of</HeroLine>
          <HeroLine delay={0.45}>
            <span className="italic normal-case text-gold">Fine Dining</span>
          </HeroLine>
        </h1>
        <motion.div
          className="mx-auto mt-8 h-px w-24 bg-gold"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.9, delay: 0.75, ease: EASE }}
          aria-hidden
        />
        <motion.p
          className="mx-auto mt-7 max-w-xl text-base leading-relaxed text-ivory/85 sm:text-lg"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.9, ease: EASE }}
        >
          Where exceptional cuisine meets timeless elegance.
        </motion.p>
        <motion.div
          className="mt-7 flex justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1.05 }}
        >
          <NowServing />
        </motion.div>
        <motion.div
          className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.15, ease: EASE }}
        >
          <Magnetic className="w-full sm:w-auto">
            <Link to="/menu" className="btn-gold w-full sm:w-auto">
              Discover Our Menu
            </Link>
          </Magnetic>
          <Magnetic className="w-full sm:w-auto">
            <Link to="/reservations" className="btn-ghost w-full sm:w-auto">
              Reserve Your Experience
            </Link>
          </Magnetic>
        </motion.div>
      </div>
      <motion.a
        href="#introduction"
        className="absolute bottom-8 left-1/2 -translate-x-1/2 text-ivory/60 transition hover:text-gold"
        aria-label="Scroll to introduction"
        animate={reduce ? undefined : { y: [0, 7, 0], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
      >
        <ChevronDown size={26} />
      </motion.a>
    </section>
  );
}

function Introduction() {
  const { data: restaurant } = useRestaurant();
  return (
    <section id="introduction" className="py-24 sm:py-32">
      <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <div className="relative">
            <img
              src="/images/chef-plating.jpg"
              alt="A chef finishing a plate at the pass"
              className="aspect-[4/5] w-full object-cover sm:aspect-[5/5]"
              loading="lazy"
            />
            <div className="absolute -bottom-5 -right-5 hidden h-full w-full border border-gold/30 sm:block" aria-hidden />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <SectionHeading eyebrow="The House" title="BEYOND DINING. AN EXPERIENCE." align="left" />
          <p className="mt-7 leading-relaxed text-warmgray">
            {restaurant?.description ??
              "A fine-dining room devoted to quiet luxury: charcoal fire, seasonal produce and service that never hurries the table."}
          </p>
          <p className="mt-5 leading-relaxed text-warmgray">
            Every evening is composed like a piece of music — a quiet room, a
            lit fire, plates that arrive in their own time. Nothing here is
            rushed, and nothing is accidental.
          </p>
          <Link
            to="/about"
            className="mt-9 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.25em] text-gold transition hover:gap-3"
          >
            Our Story <ArrowRight size={15} />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function Signature() {
  const { data: items, isLoading } = useMenuItems({ featured: true });
  const featured = (items ?? []).filter((i) => i.image).slice(0, 4);
  return (
    <section className="bg-ink py-24 sm:py-32">
      <div className="container-x">
        <Reveal>
          <SectionHeading eyebrow="Signature Cuisine" title="Plates the House Is Known For" />
        </Reveal>
        {isLoading ? (
          <div className="mt-16"><CardsSkeleton count={3} /></div>
        ) : (
          <div className="mt-16 grid gap-8 md:grid-cols-12">
            {featured.map((item, i) => (
              <Reveal
                key={item.id}
                delay={0.08 * i}
                className={
                  i === 0
                    ? "md:col-span-7"
                    : i === 1
                      ? "md:col-span-5 md:mt-16"
                      : i === 2
                        ? "md:col-span-5"
                        : "md:col-span-7 md:-mt-10"
                }
              >
                <article className="group">
                  <div className="overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      className={`w-full object-cover transition duration-700 group-hover:scale-105 ${
                        i === 0 || i === 3 ? "aspect-[16/10]" : "aspect-[4/3]"
                      }`}
                    />
                  </div>
                  <div className="mt-5 flex items-baseline justify-between gap-4">
                    <h3 className="font-serif text-2xl text-ivory sm:text-3xl">{item.name}</h3>
                    <span className="shrink-0 font-serif text-xl text-gold">
                      €{Number(item.price).toFixed(0)}
                    </span>
                  </div>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-warmgray">
                    {item.description}
                  </p>
                  <p className="mt-3 text-[10px] uppercase tracking-widest2 text-gold/80">
                    {item.category_name}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        )}
        <Reveal className="mt-16 text-center">
          <Link to="/menu" className="btn-ghost">
            View the Full Menu
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

const TASTING_COURSES = [
  { numeral: "I", name: "Saffron Velouté", description: "A warm sip of saffron and roasted cauliflower velouté." },
  { numeral: "II", name: "Seared Hokkaido Scallops", description: "Scallops seared hard, cauliflower velouté, oscietra caviar." },
  { numeral: "III", name: "Garden Dumplings", description: "Steamed garden dumplings with a herb broth." },
  { numeral: "IV", name: "Wild Sea Bass", description: "Whole sea bass, fennel, champagne beurre blanc." },
  { numeral: "V", name: "Wagyu Tenderloin", description: "Charcoal-grilled wagyu, smoked aubergine, bone-marrow jus." },
  { numeral: "VI", name: "The Élégance Plate", description: "The chef's selection of the evening, served at the table." },
  { numeral: "VII", name: "Caramel Fondant", description: "Warm caramel fondant, gold leaf, smoked salt ice cream." },
];

function TastingMenu() {
  return (
    <section className="py-24 sm:py-32">
      <div className="container-x">
        <Reveal>
          <SectionHeading eyebrow="Le Menu Dégustation" title="Seven Courses, One Evening" />
          <p className="mx-auto mt-6 max-w-xl text-center leading-relaxed text-warmgray">
            The kitchen's whole argument, in seven plates — served to the
            entire table, every evening.
          </p>
        </Reveal>
        <div className="mx-auto mt-14 max-w-2xl">
          {TASTING_COURSES.map((course, i) => (
            <Reveal key={course.numeral} delay={0.05 * i}>
              <div
                className={`flex items-baseline gap-5 py-5 sm:gap-8 ${
                  i > 0 ? "border-t border-line" : ""
                }`}
              >
                <span className="w-8 shrink-0 text-right font-serif text-sm italic text-gold">
                  {course.numeral}
                </span>
                <div>
                  <h3 className="font-serif text-2xl text-ivory">{course.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-warmgray">
                    {course.description}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-12 text-center">
          <p className="font-serif text-3xl text-ivory">
            €145 <span className="text-lg text-warmgray">per guest</span>
            <span className="mx-4 text-gold" aria-hidden>·</span>
            <span className="text-2xl text-gold">Sommelier's pairing €85</span>
          </p>
          <p className="mt-3 text-[11px] uppercase tracking-widest2 text-warmgray/70">
            Served to the whole table · Tuesday to Sunday
          </p>
          <Link to="/reservations" className="btn-gold mt-9">
            Reserve the Tasting
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function Chef() {
  return (
    <section className="relative overflow-hidden py-28 sm:py-36">
      <div className="opacity-25">
        <ParallaxImage src="/images/kitchen-fire.jpg" alt="" amount={8} />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-coal via-coal/80 to-transparent" aria-hidden />
      <div className="container-x relative">
        <Reveal>
          <p className="eyebrow">Chef's Philosophy</p>
          <h2 className="mt-5 max-w-2xl font-serif text-5xl leading-tight text-ivory sm:text-6xl">
            PASSION ON <span className="italic text-gold">EVERY PLATE.</span>
          </h2>
          <blockquote className="mt-8 max-w-xl border-l border-gold/60 pl-6 font-serif text-2xl italic leading-relaxed text-ivory/90">
            "We cook the way a tailor cuts — quietly, exactly, and only for
            the person in front of us."
          </blockquote>
          <p className="mt-6 max-w-xl leading-relaxed text-warmgray">
            The kitchen works over charcoal and patience. The chef's name and
            portrait will be announced when the house opens its doors —
            until then, the plates speak first.
          </p>

        </Reveal>
      </div>
    </section>
  );
}

function Experience() {
  const shots = [
    { src: "/images/interior-two.jpg", alt: "The dining room, set for the evening", label: "The Room" },
    { src: "/images/table-setting.jpg", alt: "A table set with glassware and candlelight", label: "The Table" },
    { src: "/images/dish-service.jpg", alt: "A course being served at the table", label: "The Service" },
  ];
  return (
    <section className="py-24 sm:py-32">
      <div className="container-x">
        <Reveal>
          <SectionHeading eyebrow="The Experience" title="An Evening, Composed" />
        </Reveal>
        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {shots.map((shot, i) => (
            <Reveal key={shot.label} delay={0.08 * i} className={i === 1 ? "md:mt-12" : ""}>
              <figure className="group relative overflow-hidden">
                <img
                  src={shot.src}
                  alt={shot.alt}
                  loading="lazy"
                  className="aspect-[3/4] w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-coal/90 to-transparent p-6 pt-16">
                  <span className="font-serif text-2xl italic text-ivory">{shot.label}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function PrivateDining() {
  return (
    <section className="bg-ink py-24 sm:py-32">
      <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <SectionHeading eyebrow="Private Dining" title="One Table. One Evening. Yours." align="left" />
          <p className="mt-7 leading-relaxed text-warmgray">
            Behind the salon, a single room seats eight around one table —
            for celebrations, quiet business, or an evening that should
            belong to one party only. A dedicated menu is written for each
            occasion.
          </p>
          <p className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-semibold uppercase tracking-widest2 text-ivory/80">
            <span>Seats eight</span>
            <span className="text-gold" aria-hidden>·</span>
            <span>One table</span>
            <span className="text-gold" aria-hidden>·</span>
            <span>A menu written for your occasion</span>
          </p>
          <Link
            to="/contact?subject=Private%20dining%20enquiry"
            className="mt-9 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.25em] text-gold transition hover:gap-3"
          >
            Enquire about private dining <ArrowRight size={15} />
          </Link>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="relative">
            <img
              src="/images/cocktail-pour.jpg"
              alt="A cocktail being poured in the private salon"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
            />
            <div className="absolute -bottom-5 -left-5 hidden h-full w-full border border-gold/30 sm:block" aria-hidden />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function GiftCards() {
  const cards = [
    {
      name: "The Aperitif",
      price: "€75",
      text: "Champagne and the first courses — an introduction to the house.",
    },
    {
      name: "The Tasting",
      price: "€145",
      text: "The full seven-course dégustation, for one guest.",
    },
    {
      name: "The Evening for Two",
      price: "€290",
      text: "The tasting menu for two, the way the house intends it.",
    },
  ];
  return (
    <section className="py-24 sm:py-32">
      <div className="container-x">
        <Reveal>
          <SectionHeading eyebrow="Gift Cards" title="An Evening, Given" />
          <p className="mx-auto mt-6 max-w-xl text-center leading-relaxed text-warmgray">
            Some gifts are opened; this one is sat down to. A Maison Élégance
            gift card is written by hand and sent by post or email.
          </p>
        </Reveal>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {cards.map((card, i) => (
            <Reveal key={card.name} delay={0.08 * i}>
              <article className="flex h-full flex-col border border-line bg-ink p-8 text-center">
                <p className="font-serif text-xl italic text-ivory">{card.name}</p>
                <p className="mt-4 font-serif text-4xl text-gold">{card.price}</p>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-warmgray">{card.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-12 text-center">
          <Link to="/contact?subject=Gift%20card%20enquiry" className="btn-ghost">
            Enquire About a Gift Card
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function Testimonials() {
  const { data: reviews } = useReviews();
  if (!reviews || reviews.length === 0) return null;
  return (
    <section className="bg-ink py-24 sm:py-28">
      <div className="container-x">
        <Reveal>
          <SectionHeading eyebrow="Guest Book" title="In Our Guests' Words" />
          <p className="mt-4 text-center text-[11px] uppercase tracking-widest2 text-warmgray/70">
            Sample entries — genuine guest reviews will replace these
          </p>
        </Reveal>
        <div className="mt-14 grid gap-10 md:grid-cols-3">
          {reviews.slice(0, 3).map((review, i) => (
            <Reveal key={review.id} delay={0.08 * i}>
              <figure className="flex h-full flex-col border border-line bg-coal p-8">
                <div className="flex gap-1 text-gold" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: review.rating }).map((_, s) => (
                    <Star key={s} size={14} fill="currentColor" />
                  ))}
                </div>
                <blockquote className="mt-5 flex-1 font-serif text-xl italic leading-relaxed text-ivory/90">
                  "{review.text.replace(/^Sample review text — /, "")}"
                </blockquote>
                <figcaption className="mt-6 text-[11px] uppercase tracking-widest2 text-warmgray">
                  {review.customer_name}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function ReservationCta() {
  return (
    <section className="relative overflow-hidden py-32">
      <ParallaxImage src="/images/table-setting.jpg" alt="" amount={10} />
      <div className="absolute inset-0 bg-coal/70" aria-hidden />
      <div className="container-x relative text-center">
        <Reveal>
          <h2 className="font-serif text-5xl uppercase tracking-wide text-ivory sm:text-6xl">
            Your Table <span className="italic normal-case text-gold">Awaits.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-ivory/85">
            Discover an unforgettable dining experience.
          </p>
          <Magnetic className="mt-10">
            <Link to="/reservations" className="btn-gold">
              Reserve Your Table
            </Link>
          </Magnetic>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main>
      <Hero />
      <Introduction />
      <Signature />
      <Marquee />
      <TastingMenu />
      <Chef />
      <Experience />
      <PrivateDining />
      <GiftCards />
      <Testimonials />
      <ReservationCta />
    </main>
  );
}
