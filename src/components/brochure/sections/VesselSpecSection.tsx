import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Expand, Compass } from 'lucide-react';
import type { VesselSpecSectionData, BrochureMedia } from '../../../types/brochure';
import {
  EditorialHeadline,
  GhostNumber,
  RichTextSegments,
  SectionEyebrow,
  SectionFooterBar,
} from '../EditorialPrimitives';

interface VesselSpecSectionProps {
  data: VesselSpecSectionData;
  websiteDisplay: string;
  onOpenLightbox: (images: BrochureMedia[], index: number) => void;
}

export const VesselSpecSection: React.FC<VesselSpecSectionProps> = ({
  data,
  websiteDisplay,
  onOpenLightbox,
}) => {
  const [selectedSpecIdx, setSelectedSpecIdx] = useState<number>(0);

  return (
    <section
      id={data.id}
      data-brochure-section={data.id}
      className="relative bg-white text-[#142537] overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[auto] lg:min-h-[88vh]">
        {/* Vessel Bow Photography (Top on Mobile, Full-height Right on Desktop) */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75 }}
          className="relative order-1 lg:order-2 lg:col-span-6 h-[46vh] min-h-[340px] sm:h-[54vh] lg:h-auto overflow-hidden group cursor-pointer"
          onClick={() => onOpenLightbox([data.media], 0)}
        >
          <img
            src={data.media.src}
            alt={data.media.alt}
            decoding="async"
            className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d1c2e]/30 via-transparent to-transparent pointer-events-none" />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLightbox([data.media], 0);
            }}
            className="absolute bottom-5 right-5 inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-full bg-[#0d1c2e]/75 hover:bg-[#0d1c2e] text-white/90 text-[10px] tracking-[0.18em] uppercase backdrop-blur-sm border border-white/15 transition cursor-pointer"
            aria-label="Ampliar fotografía del Yate Terranova"
          >
            <Expand className="w-3.5 h-3.5 text-[#c8a97e]" />
            <span className="hidden sm:inline">Ver embarcación</span>
          </button>
        </motion.div>

        {/* Vessel Specs Editorial Column */}
        <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col justify-between px-6 sm:px-10 lg:px-14 xl:px-16 py-12 sm:py-16">
          <div>
            <div className="flex items-start justify-between gap-4">
              <SectionEyebrow text={data.eyebrow} theme="light" className="mt-2" />
              <GhostNumber value={data.chapterNumber} theme="light" />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65 }}
              className="mt-3"
            >
              <EditorialHeadline
                light={data.titleLight}
                bold={data.titleBold}
                theme="light"
                sizeClass="text-[2.6rem] sm:text-5xl xl:text-[3.5rem]"
              />
              <p className="text-[11px] sm:text-xs font-bold tracking-[0.2em] uppercase text-[#142537] mt-4">
                {data.subtitle}
              </p>
              <p className="text-[15px] sm:text-base text-[#334150] leading-[1.75] mt-4 max-w-xl">
                {data.intro}
              </p>
            </motion.div>

            {/* Interactive 2x2 Technical Specs Grid */}
            <div className="mt-9 border-y border-[#142537]/14 py-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {data.specs.map((spec, idx) => {
                  const isSelected = selectedSpecIdx === idx;
                  return (
                    <button
                      key={spec.label}
                      type="button"
                      onClick={() => setSelectedSpecIdx(idx)}
                      className={`text-left p-4 rounded-xl border transition-all duration-200 cursor-pointer min-h-[84px] ${
                        isSelected
                          ? 'bg-[#faf9f5] border-[#8e6b3e]/55 shadow-[0_6px_20px_rgba(20,37,55,0.06)]'
                          : 'bg-transparent border-transparent hover:bg-[#faf9f5]/70 hover:border-[#142537]/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#8e6b3e]">
                          {spec.label}
                        </span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full transition-colors ${
                            isSelected ? 'bg-[#8e6b3e]' : 'bg-[#142537]/15'
                          }`}
                        />
                      </div>
                      <p className="text-sm font-medium text-[#142537] mt-1.5 leading-snug">
                        {spec.value}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active spec expanded architectural detail */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedSpecIdx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.22 }}
                  className="mt-4 px-4 py-3 rounded-xl bg-[#faf9f5] border-l-2 border-[#8e6b3e] flex items-start gap-3"
                >
                  <Compass className="w-4 h-4 text-[#8e6b3e] shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-[13px] text-[#334150] leading-relaxed">
                    <strong className="text-[#142537] font-semibold">
                      {data.specs[selectedSpecIdx].label}:
                    </strong>{' '}
                    {data.specs[selectedSpecIdx].detail}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Iconic "65 / 06" Highlight Block */}
          <div className="mt-9">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-8">
              <div className="shrink-0">
                <div className="flex items-baseline gap-1.5 leading-none">
                  <span className="brochure-display-light text-5xl sm:text-[3.5rem] text-[#142537]/30">
                    {data.highlightPrimary}
                  </span>
                  <span className="brochure-display-light text-3xl text-[#142537]/25">/</span>
                  <span className="brochure-display-black text-5xl sm:text-[3.5rem] text-[#8e6b3e]">
                    {data.highlightSecondary}
                  </span>
                </div>
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#8e6b3e] mt-2">
                  {data.highlightCaption}
                </p>
              </div>

              <div className="sm:border-l sm:border-[#142537]/15 sm:pl-7">
                <p className="text-sm text-[#334150] leading-relaxed">
                  <RichTextSegments
                    segments={data.highlightDescription}
                    boldClassName="font-semibold text-[#142537]"
                  />
                </p>
              </div>
            </div>

            <SectionFooterBar
              leftLabel={data.footerLabel}
              centerLabel={websiteDisplay}
              folio={data.folio}
              theme="light"
              className="mt-4"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
