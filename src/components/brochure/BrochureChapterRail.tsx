import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { List, X } from 'lucide-react';
import type { BrochureChapterMeta } from '../../types/brochure';

interface BrochureChapterRailProps {
  chapters: BrochureChapterMeta[];
  activeId: string;
  onJump: (id: string) => void;
}

export const BrochureChapterRail: React.FC<BrochureChapterRailProps> = ({
  chapters,
  activeId,
  onJump,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeChapter = chapters.find((c) => c.id === activeId) || chapters[0];

  const handleSelect = (id: string) => {
    setMobileOpen(false);
    onJump(id);
  };

  return (
    <>
      {/* Desktop right-side floating chapter rail */}
      <nav
        aria-label="Capítulos del brochure"
        className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-1.5 py-3 px-2 rounded-full bg-[#0d1c2e]/75 backdrop-blur-md border border-white/12 shadow-[0_12px_32px_rgba(6,13,24,0.35)]"
      >
        {chapters.map((chapter) => {
          const isActive = chapter.id === activeId;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => handleSelect(chapter.id)}
              className="group relative flex items-center gap-2.5 px-2 py-1.5 rounded-full transition cursor-pointer"
              aria-current={isActive ? 'location' : undefined}
            >
              {/* Hover tooltip */}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-200 absolute right-full mr-3 whitespace-nowrap bg-[#0d1c2e]/95 text-white text-[10px] font-medium tracking-[0.18em] uppercase px-3 py-1.5 rounded-full border border-[#c8a97e]/35 shadow-lg">
                {chapter.folio} · {chapter.shortLabel}
              </span>

              <span
                className={`text-[10px] font-semibold tracking-[0.14em] transition-colors ${
                  isActive ? 'text-[#c8a97e]' : 'text-white/45 group-hover:text-white/85'
                }`}
              >
                {chapter.folio}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-2.5 h-2.5 bg-[#c8a97e] ring-4 ring-[#c8a97e]/25'
                    : 'w-1.5 h-1.5 bg-white/35 group-hover:bg-white/75'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Mobile / Tablet floating index pill */}
      <div className="xl:hidden fixed bottom-5 right-4 z-40">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-3 min-h-[48px] rounded-full bg-[#0d1c2e]/92 backdrop-blur-md text-white border border-[#c8a97e]/40 shadow-[0_10px_28px_rgba(6,13,24,0.45)] text-[11px] font-semibold tracking-[0.16em] uppercase cursor-pointer active:scale-95 transition"
          aria-label="Abrir índice de capítulos"
        >
          <List className="w-4 h-4 text-[#c8a97e]" />
          <span>{activeChapter?.folio}</span>
          <span className="text-white/45">/</span>
          <span className="text-white/70">{String(chapters.length).padStart(2, '0')}</span>
        </button>
      </div>

      {/* Mobile index bottom sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="xl:hidden fixed inset-0 z-50 bg-[#0d1c2e]/70 backdrop-blur-xs flex items-end"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-[#0d1c2e] border-t border-[#c8a97e]/35 rounded-t-3xl px-5 pt-5 pb-8 text-white shadow-2xl max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div>
                  <p className="brochure-eyebrow text-[#c8a97e]">ÍNDICE EDITORIAL</p>
                  <p className="text-xs text-white/60 mt-0.5">Selecciona un capítulo para navegar</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
                  aria-label="Cerrar índice"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-3 divide-y divide-white/8">
                {chapters.map((chapter) => {
                  const isActive = chapter.id === activeId;
                  return (
                    <button
                      key={chapter.id}
                      type="button"
                      onClick={() => handleSelect(chapter.id)}
                      className={`w-full flex items-center justify-between py-3.5 px-2 text-left min-h-[48px] transition cursor-pointer ${
                        isActive ? 'text-[#c8a97e]' : 'text-white/85 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="brochure-display font-bold text-base w-7">
                          {chapter.folio}
                        </span>
                        <span className="text-sm font-medium tracking-wide">
                          {chapter.shortLabel}
                        </span>
                      </div>
                      {isActive && (
                        <span className="w-2 h-2 rounded-full bg-[#c8a97e]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
