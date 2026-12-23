import React from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import type { CoverSectionData } from '../../../types/brochure';
import { EditorialHeadline, SectionFooterBar } from '../EditorialPrimitives';

interface CoverSectionProps {
  data: CoverSectionData;
  websiteDisplay: string;
  onExploreClick: () => void;
}

export const CoverSection: React.FC<CoverSectionProps> = ({
  data,
  websiteDisplay,
  onExploreClick,
}) => {
  return (
    <section
      id={data.id}
      data-brochure-section={data.id}
      className="relative min-h-[100svh] w-full flex flex-col justify-between overflow-hidden bg-[#0d1c2e] text-white"
    >
      {/* Responsive Cover Photography (Horizontal Desktop / Vertical Mobile) */}
      <div className="absolute inset-0 z-0">
        <picture>
          {data.media.mobileSrc && (
            <source media="(max-width: 767px)" srcSet={data.media.mobileSrc} />
          )}
          <img
            src={data.media.src}
            alt={data.media.alt}
            className="w-full h-full object-cover object-center scale-[1.01]"
            fetchPriority="high"
          />
        </picture>

        {/* Cinematic directional vignette matching PDF contrast */}
        <div
          className="absolute inset-0 hidden md:block"
          style={{
            background:
              'linear-gradient(95deg, rgba(11,24,40,0.88) 0%, rgba(13,28,46,0.72) 42%, rgba(13,28,46,0.34) 74%, rgba(13,28,46,0.48) 100%)',
          }}
        />
        <div
          className="absolute inset-0 md:hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(11,24,40,0.72) 0%, rgba(13,28,46,0.38) 32%, rgba(11,24,40,0.78) 58%, rgba(11,24,40,0.95) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-44"
          style={{
            background: 'linear-gradient(180deg, transparent 0%, rgba(11,24,40,0.9) 100%)',
          }}
        />
      </div>

      {/* Top Editorial Masthead (spaced below fixed BrochureNav) */}
      <div className="relative z-10 max-w-[1380px] w-full mx-auto px-6 sm:px-10 lg:px-16 pt-20 sm:pt-24 flex items-start justify-between gap-4">
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="flex items-center gap-3.5"
        >
          <img
            src="/vegvisir-emblem-white.webp"
            alt="Emblema Vegvisir Yates Chile"
            className="w-10 h-10 sm:w-12 sm:h-12 object-contain opacity-95"
          />
          <div className="leading-tight">
            <p className="text-xs sm:text-sm font-semibold tracking-[0.26em] uppercase text-white">
              {data.brandTitle}
            </p>
            <p className="text-[9px] sm:text-[10px] font-medium tracking-[0.26em] uppercase text-white/75 mt-0.5">
              {data.brandSubtitle}
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
          className="text-right leading-tight"
        >
          <p className="text-[10px] sm:text-xs font-medium tracking-[0.22em] uppercase text-white/95">
            {data.coordinates}
          </p>
          <p className="text-[9px] sm:text-[10px] font-normal tracking-[0.22em] uppercase text-white/75 mt-0.5">
            {data.regionLine}
          </p>
        </motion.div>
      </div>

      {/* Center / Lower-Left Hero Headline Block */}
      <div className="relative z-10 max-w-[1380px] w-full mx-auto px-6 sm:px-10 lg:px-16 py-10 md:py-12 my-auto flex flex-col justify-end md:justify-center">
        <div className="max-w-2xl mt-20 md:mt-0">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="brochure-eyebrow text-white/90 mb-3 sm:mb-4"
          >
            {data.eyebrow}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06 }}
          >
            <EditorialHeadline
              as="h1"
              light={data.titleLight}
              bold={data.titleBold}
              theme="dark"
              sizeClass="text-[2.75rem] sm:text-[4rem] lg:text-[5.25rem]"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.12 }}
            className="flex items-center gap-3.5 mt-5 sm:mt-6"
          >
            <span className="w-10 sm:w-12 h-[1.5px] bg-[#c8a97e] shrink-0" aria-hidden="true" />
            <p className="text-[11px] sm:text-xs font-medium tracking-[0.22em] uppercase text-white/95">
              {data.locationLine}
            </p>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.18 }}
            className="brochure-display-light text-base sm:text-lg lg:text-[1.22rem] text-white/90 leading-relaxed mt-4 sm:mt-5 max-w-xl drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
          >
            {data.summary}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="mt-7 sm:mt-8"
          >
            <button
              type="button"
              onClick={onExploreClick}
              className="group inline-flex items-center gap-3 px-6 py-3.5 min-h-[48px] rounded-full border border-[#c8a97e]/60 bg-[#0d1c2e]/55 hover:bg-[#c8a97e] text-white hover:text-[#0d1c2e] backdrop-blur-sm transition-all duration-300 text-xs font-semibold tracking-[0.18em] uppercase cursor-pointer"
            >
              <span>Explorar expedición</span>
              <ChevronDown className="w-4 h-4 text-[#c8a97e] group-hover:text-[#0d1c2e] group-hover:translate-y-0.5 transition-transform" />
            </button>
          </motion.div>
        </div>
      </div>

      {/* Bottom 4-Metric Editorial Strip + Folio */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.55 }}
        className="relative z-10 max-w-[1380px] w-full mx-auto px-6 sm:px-10 lg:px-16 pb-6 sm:pb-8"
      >
        <div className="border-t border-white/20 pt-5 grid grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-6 lg:gap-0">
          {data.metrics.map((metric, idx) => (
            <div
              key={metric.label}
              className={`${
                idx > 0 ? 'lg:border-l lg:border-white/20 lg:pl-7' : ''
              } lg:pr-6`}
            >
              <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-white/55">
                {metric.label}
              </p>
              <p className="text-xs sm:text-sm font-medium text-white mt-1 leading-snug">
                <span className="hidden sm:inline">{metric.value}</span>
                <span className="sm:hidden">{metric.shortValue || metric.value}</span>
              </p>
            </div>
          ))}
        </div>

        <SectionFooterBar
          leftLabel={data.footerLabel}
          centerLabel={websiteDisplay}
          folio={data.folio}
          theme="dark"
        />
      </motion.div>
    </section>
  );
};
