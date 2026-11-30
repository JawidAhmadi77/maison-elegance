import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect } from "react";

import type { GalleryImage } from "../../types";

export default function Lightbox({
  images,
  index,
  onClose,
  onNavigate,
}: {
  images: GalleryImage[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}) {
  const current = index !== null ? images[index] : null;

  const step = useCallback(
    (delta: number) => {
      if (index === null) return;
      onNavigate((index + delta + images.length) % images.length);
    },
    [index, images.length, onNavigate],
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, onClose, step]);

  return (
    <AnimatePresence>
      {current && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-coal/95 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={`${current.title} — photo viewer`}
          onClick={onClose}
        >
          <button
            className="absolute right-5 top-5 text-ivory/80 transition hover:text-gold"
            onClick={onClose}
            aria-label="Close photo viewer"
          >
            <X size={28} />
          </button>
          <button
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ivory/80 transition hover:text-gold sm:left-6"
            onClick={(e) => { e.stopPropagation(); step(-1); }}
            aria-label="Previous photo"
          >
            <ChevronLeft size={36} />
          </button>
          <figure
            className="max-h-[86vh] max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img
              key={current.id}
              src={current.image}
              alt={current.title}
              className="max-h-[74vh] w-full object-contain"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35 }}
            />
            <figcaption className="mt-4 text-center">
              <span className="font-serif text-2xl text-ivory">{current.title}</span>
              {current.description && (
                <span className="mt-1 block text-sm text-warmgray">{current.description}</span>
              )}
            </figcaption>
          </figure>
          <button
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ivory/80 transition hover:text-gold sm:right-6"
            onClick={(e) => { e.stopPropagation(); step(1); }}
            aria-label="Next photo"
          >
            <ChevronRight size={36} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
