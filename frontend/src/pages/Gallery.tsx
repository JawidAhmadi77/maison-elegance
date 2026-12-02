import { useState } from "react";

import Lightbox from "../components/common/Lightbox";
import PageHeader from "../components/common/PageHeader";
import Reveal from "../components/common/Reveal";
import { CardsSkeleton } from "../components/common/Skeleton";
import { useGallery } from "../hooks/useApi";

const FILTERS: { value?: string; label: string }[] = [
  { value: undefined, label: "All" },
  { value: "food", label: "Food" },
  { value: "interior", label: "Interior" },
  { value: "kitchen", label: "Kitchen & Chef" },
  { value: "atmosphere", label: "Atmosphere" },
];

export default function Gallery() {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const { data: images, isLoading, isError } = useGallery(category);
  const list = images ?? [];

  return (
    <main>
      <PageHeader
        eyebrow="Gallery"
        title="The House, in Photographs"
        image="/images/dish-service.jpg"
        intro="Food, fire and the room itself. Select any photograph to view it properly."
      />
      <section className="py-14 sm:py-16">
        <div className="container-x">
          <div className="flex flex-wrap gap-x-7 gap-y-3" role="tablist" aria-label="Gallery categories">
            {FILTERS.map((f) => (
              <button
                key={f.label}
                role="tab"
                aria-selected={category === f.value}
                onClick={() => { setCategory(f.value); setLightboxIndex(null); }}
                className={`text-[11px] font-medium uppercase tracking-[0.25em] transition ${
                  category === f.value ? "text-gold" : "text-warmgray hover:text-ivory"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="mt-12"><CardsSkeleton count={6} /></div>
          ) : isError ? (
            <p className="mt-12 text-center text-warmgray" role="alert">
              The gallery could not be loaded just now. Please try again shortly.
            </p>
          ) : list.length === 0 ? (
            <p className="mt-12 text-center text-warmgray">
              No photographs in this collection yet.
            </p>
          ) : (
            <div className="mt-12 columns-1 gap-5 sm:columns-2 lg:columns-3 [&>*]:mb-5">
              {list.map((image, i) => (
                <Reveal key={image.id}>
                  <button
                    className="group relative block w-full overflow-hidden text-left"
                    onClick={() => setLightboxIndex(i)}
                    aria-label={`View photo: ${image.title}`}
                    data-cursor="view"
                  >
                    <img
                      src={image.image}
                      alt={image.title}
                      loading="lazy"
                      className="w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                    <span className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-coal/90 to-transparent p-5 pt-14 opacity-0 transition group-hover:opacity-100">
                      <span>
                        <span className="block font-serif text-xl text-ivory">{image.title}</span>
                        <span className="text-[10px] uppercase tracking-widest2 text-gold">
                          {image.category_label}
                        </span>
                      </span>
                    </span>
                  </button>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <Lightbox
        images={list}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </main>
  );
}
