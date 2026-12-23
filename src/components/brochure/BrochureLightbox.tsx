import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { BrochureMedia } from '../../types/brochure';

interface BrochureLightboxProps {
  images: BrochureMedia[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export const BrochureLightbox: React.FC<BrochureLightboxProps> = ({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}) => {
  const isOpen = activeIndex !== null && images.length > 0;
  const current = isOpen && activeIndex !== null ? images[activeIndex] : null;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % images.length);
      if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + images.length) % images.length);
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, activeIndex, images.length, onClose, onChangeIndex]);

  return (
    <AnimatePresence>
      {isOpen && current && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[70] bg-[#07111d]/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-8"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={current.caption || current.alt}
        >
          {/* Top bar */}
          <div
            className="flex items-center justify-between gap-4 text-white max-w-6xl w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <span className="brochure-eyebrow text-[#c8a97e]">
                {String(activeIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
              </span>
              {current.caption && (
                <span className="hidden sm:inline text-xs tracking-[0.16em] uppercase text-white/75">
                  · {current.caption}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition cursor-pointer"
              aria-label="Cerrar galería"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Center image + navigation arrows */}
          <div
            className="relative flex-1 flex items-center justify-center my-4 max-w-6xl w-full mx-auto min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + images.length) % images.length)}
                className="absolute left-0 sm:left-2 z-10 w-12 h-12 rounded-full bg-[#0d1c2e]/85 hover:bg-[#c8a97e] hover:text-[#0d1c2e] text-white border border-white/15 flex items-center justify-center transition shadow-xl cursor-pointer"
                aria-label="Foto anterior"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <motion.img
              key={current.src}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
              src={current.src}
              alt={current.alt}
              className="max-h-[72vh] max-w-full w-auto object-contain rounded-sm shadow-2xl border border-white/10"
            />

            {images.length > 1 && (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
                className="absolute right-0 sm:right-2 z-10 w-12 h-12 rounded-full bg-[#0d1c2e]/85 hover:bg-[#c8a97e] hover:text-[#0d1c2e] text-white border border-white/15 flex items-center justify-center transition shadow-xl cursor-pointer"
                aria-label="Foto siguiente"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Bottom caption */}
          <div
            className="max-w-3xl w-full mx-auto text-center space-y-1"
            onClick={(e) => e.stopPropagation()}
          >
            {current.caption && (
              <p className="text-xs sm:text-sm font-semibold tracking-[0.18em] uppercase text-white">
                {current.caption}
              </p>
            )}
            {current.subcaption && (
              <p className="text-xs text-white/65">{current.subcaption}</p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
