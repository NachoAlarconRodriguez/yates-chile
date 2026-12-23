import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Expand, ArrowRight } from 'lucide-react';
import type { RouteOverviewSectionData, BrochureMedia } from '../../../types/brochure';
import {
  EditorialHeadline,
  GhostNumber,
  SectionEyebrow,
  SectionFooterBar,
} from '../EditorialPrimitives';

interface RouteOverviewSectionProps {
  data: RouteOverviewSectionData;
  websiteDisplay: string;
  onOpenLightbox: (images: BrochureMedia[], index: number) => void;
}

export const RouteOverviewSection: React.FC<RouteOverviewSectionProps> = ({
  data,
  websiteDisplay,
  onOpenLightbox,
}) => {
  const defaultIdx = Math.max(
    0,
    data.stages.findIndex((s) => s.featured)
  );
  const [activeStageIdx, setActiveStageIdx] = useState<number>(defaultIdx);
  const activeStage = data.stages[activeStageIdx] || data.stages[0];

  return (
    <section
      id={data.id}
      data-brochure-section={data.id}
      className="relative bg-[#faf9f5] text-[#142537] overflow-hidden"
    >
      {/* Top Panoramic Glacier Banner (Shared by Horizontal & Vertical PDFs) */}
      <div
        className="relative h-[38vh] min-h-[260px] sm:h-[44vh] lg:h-[46vh] max-h-[460px] w-full overflow-hidden group cursor-pointer"
        onClick={() => onOpenLightbox([data.bannerMedia], 0)}
      >
        <img
          src={data.bannerMedia.src}
          alt={data.bannerMedia.alt}
          decoding="async"
          className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(13,28,46,0.58) 0%, rgba(13,28,46,0.12) 45%, rgba(13,28,46,0.42) 100%)',
          }}
        />

        {/* Coordinates Trail & Region Badge */}
        <div className="absolute top-5 sm:top-7 inset-x-0 max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-16 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-xs font-medium tracking-[0.2em] uppercase text-white/95 drop-shadow">
            {data.routeTrail.map((stop, idx) => (
              <React.Fragment key={stop}>
                <span>{stop}</span>
                {idx < data.routeTrail.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-[#c8a97e] shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>

          <span className="bg-[#0d1c2e]/78 backdrop-blur-sm border border-white/15 px-3.5 py-1.5 text-[10px] font-medium tracking-[0.22em] uppercase text-white/95">
            {data.regionBadge}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenLightbox([data.bannerMedia], 0);
          }}
          className="absolute bottom-4 right-5 inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-full bg-[#0d1c2e]/75 hover:bg-[#0d1c2e] text-white/90 text-[10px] tracking-[0.18em] uppercase backdrop-blur-sm border border-white/15 transition cursor-pointer"
          aria-label="Ampliar vista panorámica de Cordillera Darwin"
        >
          <Expand className="w-3.5 h-3.5 text-[#c8a97e]" />
          <span className="hidden sm:inline">Panorámica</span>
        </button>
      </div>

      {/* Editorial Body */}
      <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-16 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Header */}
          <div className="lg:col-span-4">
            <div className="flex items-start justify-between gap-4">
              <SectionEyebrow text={data.eyebrow} theme="light" className="mt-2" />
              <GhostNumber value={data.chapterNumber} theme="light" className="lg:hidden" />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6 }}
              className="mt-3"
            >
              <EditorialHeadline
                light={data.titleLight}
                bold={data.titleBold}
                theme="light"
                sizeClass="text-4xl sm:text-[2.75rem]"
              />
              <p className="text-sm sm:text-[15px] text-[#52606d] leading-relaxed mt-4">
                {data.intro}
              </p>
            </motion.div>
          </div>

          {/* Right Interactive 3-Stage Navigation Timeline */}
          <div className="lg:col-span-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {data.stages.map((stage, idx) => {
                const isActive = idx === activeStageIdx;
                return (
                  <button
                    key={stage.number}
                    type="button"
                    onClick={() => setActiveStageIdx(idx)}
                    className={`text-left pt-5 pb-4 px-3 -mx-3 md:mx-0 md:px-3 rounded-b-xl border-t-2 transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'border-[#8e6b3e] bg-white shadow-[0_10px_28px_rgba(20,37,55,0.06)]'
                        : 'border-[#142537]/15 hover:border-[#8e6b3e]/50 hover:bg-white/60'
                    }`}
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span
                        className={`brochure-display-black text-3xl sm:text-[2.1rem] leading-none transition-colors ${
                          isActive ? 'text-[#8e6b3e]' : 'text-[#142537]'
                        }`}
                      >
                        {stage.number}
                      </span>
                      <span
                        className={`brochure-display-light text-sm sm:text-base transition-colors ${
                          isActive ? 'text-[#8e6b3e]' : 'text-[#52606d]'
                        }`}
                      >
                        {stage.phase}
                      </span>
                    </div>

                    <h3
                      className={`text-xs font-bold tracking-[0.2em] uppercase mt-3 transition-colors ${
                        isActive ? 'text-[#8e6b3e]' : 'text-[#142537]'
                      }`}
                    >
                      {stage.title}
                    </h3>
                    <p className="text-sm text-[#52606d] leading-relaxed mt-2">
                      {stage.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Interactive Active Stage Detail Drawer */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStage.number}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24 }}
                className="mt-6 p-5 sm:p-6 rounded-2xl bg-white border border-[#142537]/10 shadow-[0_8px_24px_rgba(20,37,55,0.04)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#142537]/10">
                  <div className="flex items-center gap-2.5">
                    <span className="brochure-eyebrow text-[#8e6b3e]">
                      ETAPA {activeStage.number} · {activeStage.title}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] uppercase text-[#52606d]">
                    <MapPin className="w-3.5 h-3.5 text-[#8e6b3e]" />
                    {activeStage.coordinates}
                  </span>
                </div>

                <ul className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeStage.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-[#334150]">
                      <span className="text-[#8e6b3e] font-bold leading-5 shrink-0">—</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom Includes / Excludes Strip (faithful to Horizontal & Vertical PDFs) */}
        <div className="mt-12 pt-8 border-t border-[#142537]/14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <h3 className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#142537] mb-3.5">
              {data.includesTitle}
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
              {data.includes.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#334150]">
                  <span className="text-[#8e6b3e] font-semibold shrink-0">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4 lg:border-l lg:border-[#8e6b3e]/45 lg:pl-8 pt-6 lg:pt-0 border-t lg:border-t-0 border-[#142537]/12">
            <h3 className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#8e6b3e] mb-3">
              {data.excludesTitle}
            </h3>
            <ul className="space-y-2">
              {data.excludes.map((item) => (
                <li key={item} className="text-sm text-[#52606d] leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <SectionFooterBar
          leftLabel={data.footerLabel}
          centerLabel={websiteDisplay}
          folio={data.folio}
          theme="light"
          className="mt-6"
        />
      </div>
    </section>
  );
};
