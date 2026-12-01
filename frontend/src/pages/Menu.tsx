import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { Printer, Search, SearchX } from "lucide-react";
import { useMemo, useState, type MouseEvent } from "react";

import PageHeader from "../components/common/PageHeader";
import Reveal from "../components/common/Reveal";
import { MenuSkeleton } from "../components/common/Skeleton";
import { useCategories, useMenuItems } from "../hooks/useApi";
import type { MenuItem } from "../types";

function DishRow({
  item,
  index,
  onHover,
}: {
  item: MenuItem;
  index: number;
  onHover: (item: MenuItem | null) => void;
}) {
  return (
    <motion.article
      className="flex gap-5 sm:gap-7"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.55, delay: (index % 4) * 0.06, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => onHover(item)}
      onMouseLeave={() => onHover(null)}
    >
      {item.image ? (
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          className="h-28 w-28 shrink-0 object-cover sm:h-32 sm:w-32 [@media(pointer:fine)]:hidden"
        />
      ) : (
        <div
          aria-hidden
          className="flex h-28 w-28 shrink-0 items-center justify-center border border-line bg-ink sm:h-32 sm:w-32 [@media(pointer:fine)]:hidden"
        >
          <span className="font-serif text-3xl italic text-gold/50">
            {item.name.charAt(0)}
          </span>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-serif text-[22px] leading-snug text-ivory sm:text-2xl">
            {item.name}
            {item.is_featured && (
              <span className="ml-3 align-middle text-[9px] font-sans font-semibold uppercase tracking-widest2 text-gold">
                Signature
              </span>
            )}
          </h3>
          <span className="shrink-0 font-serif text-xl text-gold">
            €{Number(item.price).toFixed(0)}
          </span>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-warmgray">{item.description}</p>
        {item.ingredients && (
          <p className="mt-2 text-[13px] italic text-warmgray/80">{item.ingredients}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {item.allergen_list.map((a) => (
            <span
              key={a}
              className="border border-line px-2 py-0.5 text-[10px] uppercase tracking-[0.15em] text-warmgray"
            >
              {a}
            </span>
          ))}
          <span
            className={`text-[10px] uppercase tracking-[0.15em] ${
              item.is_available ? "text-emerald-300/80" : "text-red-300/80"
            }`}
          >
            {item.is_available ? "Available tonight" : "Unavailable tonight"}
          </span>
        </div>
      </div>
    </motion.article>
  );
}

export default function Menu() {
  const { data: categories } = useCategories();
  const [active, setActive] = useState<string>("all");
  const [search, setSearch] = useState("");
  const { data: items, isLoading, isError } = useMenuItems({
    category: active === "all" ? undefined : active,
    search: search || undefined,
  });

  // The floating photograph that follows the cursor over the list —
  // the pattern from the award sites. Fine pointers only; touch
  // keeps the inline thumbnails and never sees this layer.
  const [hovered, setHovered] = useState<MenuItem | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const fx = useSpring(mx, { stiffness: 160, damping: 20, mass: 0.5 });
  const fy = useSpring(my, { stiffness: 160, damping: 20, mass: 0.5 });
  function trackMouse(e: MouseEvent) {
    mx.set(e.clientX);
    my.set(e.clientY);
  }

  const grouped = useMemo(() => {
    const map = new Map<string, { name: string; items: MenuItem[] }>();
    for (const item of items ?? []) {
      const key = item.category_slug;
      if (!map.has(key)) map.set(key, { name: item.category_name, items: [] });
      map.get(key)!.items.push(item);
    }
    return [...map.values()];
  }, [items]);

  return (
    <main>
      <PageHeader
        eyebrow="The Menu"
        title="A Menu Written by the Season"
        image="/images/dish-lamb.jpg"
        intro="Demonstration menu — dishes and prices are editable sample data, managed from the restaurant's dashboard."
      />

      <section className="py-16 sm:py-20" onMouseMove={trackMouse}>
        <motion.div
          className="pointer-events-none fixed left-0 top-0 z-40 hidden [@media(pointer:fine)]:block"
          style={{ x: fx, y: fy }}
          aria-hidden
        >
          <AnimatePresence>
            {hovered?.image && (
              <motion.img
                key={hovered.id}
                src={hovered.image}
                alt=""
                className="ml-8 w-60 -translate-y-1/2 border border-gold/40 object-cover shadow-2xl shadow-black/60"
                initial={{ opacity: 0, scale: 0.9, rotate: -2.5 }}
                animate={{ opacity: 1, scale: 1, rotate: -2.5 }}
                exit={{ opacity: 0, scale: 0.94, rotate: -2.5 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
          </AnimatePresence>
        </motion.div>
        <div className="container-x print-area">
          <div className="no-print flex flex-col gap-6 border-b border-line pb-8 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="flex flex-wrap gap-x-7 gap-y-3"
              role="tablist"
              aria-label="Menu categories"
            >
              <button
                role="tab"
                aria-selected={active === "all"}
                onClick={() => setActive("all")}
                className={`text-[11px] font-medium uppercase tracking-[0.25em] transition ${
                  active === "all" ? "text-gold" : "text-warmgray hover:text-ivory"
                }`}
              >
                All
              </button>
              {(categories ?? []).map((cat) => (
                <button
                  key={cat.slug}
                  role="tab"
                  aria-selected={active === cat.slug}
                  onClick={() => setActive(cat.slug)}
                  className={`text-[11px] font-medium uppercase tracking-[0.25em] transition ${
                    active === cat.slug ? "text-gold" : "text-warmgray hover:text-ivory"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <div className="relative flex-1 lg:w-64">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-warmgray"
                />
                <label htmlFor="menu-search" className="sr-only">Search the menu</label>
                <input
                  id="menu-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search dishes, ingredients…"
                  className="field !py-2.5 pl-9"
                />
              </div>
              <button
                onClick={() => window.print()}
                className="btn-ghost shrink-0 !px-4 !py-2.5"
                aria-label="Print the menu"
              >
                <Printer size={15} /> <span className="hidden sm:inline">Print</span>
              </button>
            </div>
          </div>

          <p className="no-print mt-6 text-[11px] uppercase tracking-widest2 text-warmgray/70">
            Sample menu — allergen information is shown per dish; please tell us about allergies when you reserve.
          </p>

          {isLoading ? (
            <div className="mt-14"><MenuSkeleton /></div>
          ) : isError ? (
            <p className="mt-14 text-center text-warmgray" role="alert">
              The menu could not be loaded just now. Please try again shortly.
            </p>
          ) : grouped.length === 0 ? (
            <div className="mt-14 flex flex-col items-center gap-4 text-center">
              <SearchX size={30} className="text-gold" />
              <p className="font-serif text-2xl text-ivory">Nothing on the menu matches that.</p>
              <p className="max-w-sm text-sm text-warmgray">
                Try a different word — a dish, an ingredient — or browse the full menu.
              </p>
              <button
                className="btn-ghost mt-2"
                onClick={() => { setSearch(""); setActive("all"); }}
              >
                Clear the search
              </button>
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.name} className="mt-14">
                <Reveal>
                  <div className="flex items-center gap-6">
                    <h2 className="font-serif text-3xl italic text-gold sm:text-4xl">{group.name}</h2>
                    <span className="h-px flex-1 bg-line" aria-hidden />
                  </div>
                </Reveal>
                <div className="mt-9 grid gap-x-14 gap-y-10 lg:grid-cols-2">
                  {group.items.map((item, i) => (
                    <DishRow key={item.id} item={item} index={i} onHover={setHovered} />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
