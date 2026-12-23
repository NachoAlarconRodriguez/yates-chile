import React from 'react';
import { motion } from 'framer-motion';
import { Expand } from 'lucide-react';
import type { EditorialSplitSectionData, BrochureMedia } from '../../../types/brochure';
import {
  EditorialHeadline,
  GhostNumber,
  NauticalBarcode,
  RichTextSegments,
  SectionEyebrow,
  SectionFooterBar,
} from '../EditorialPrimitives';

interface EditorialSplitSectionProps {
  data: EditorialSplitSectionData;
  websiteDisplay: string;
  onOpenLightbox: (images: BrochureMedia[], index: number) => void;
}

export const EditorialSplitSection: React.FC<EditorialSplitSectionProps> = ({
  data,
  websiteDisplay,
  onOpenLightbox,
}) => {
  return (
    <section
      id={data.id}
      data-brochure-section={data.id}
      className="relative bg-[#faf9f5] text-[#142537] overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[auto] lg:min-h-[86vh]">
        {/* Photography Column (Top on Mobile like Vertical PDF, Right on Desktop like Horizontal PDF) */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75 }}
          className="relative order-1 lg:order-2 lg:col-span-7 h-[42vh] min-h-[300px] sm:h-[50vh] lg:h-auto overflow-hidden group cursor-pointer"
          onClick={() => onOpenLightbox([data.media], 0)}
        >
          <img
            src={data.media.src}
            alt={data.media.alt}
            decoding="async"
            className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
          />

          {/* Subtle depth overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d1c2e]/35 via-transparent to-[#0d1c2e]/15 pointer-events-none" />

          {/* Mobile location pill (from Vertical PDF p.02) */}
          <div className="lg:hidden absolute top-5 left-5 bg-[#0d1c2e]/80 backdrop-blur-sm px-3.5 py-1.5 text-[10px] tracking-[0.2em] uppercase text-white/95 font-medium">
            {data.photoPill}
          </div>

          {/* Desktop vertical editorial word "BEAGLE" over left edge of photo (from Horizontal PDF p.02) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex absolute left-6 inset-y-0 items-center pointer-events-none"
          >
            <span className="brochure-vertical-word text-[4.5rem] xl:text-[5.5rem] text-white/95 drop-shadow-[0_6px_24px_rgba(13,28,46,0.45)]">
              {data.verticalWord}
            </span>
          </div>

          {/* Subtle Lightbox affordance */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLightbox([data.media], 0);
            }}
            className="absolute bottom-5 right-5 inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-full bg-[#0d1c2e]/75 hover:bg-[#0d1c2e] text-white/90 text-[10px] tracking-[0.18em] uppercase backdrop-blur-sm border border-white/15 transition cursor-pointer"
            aria-label="Ampliar fotografía"
          >
            <Expand className="w-3.5 h-3.5 text-[#c8a97e]" />
            <span className="hidden sm:inline">Ampliar</span>
          </button>

          {/* Desktop folio over bottom-right corner of photo (matches Horizontal PDF) */}
          <span className="hidden lg:block absolute bottom-6 right-24 brochure-display font-semibold text-base text-white/90 pointer-events-none">
            {data.folio}
          </span>
        </motion.div>

        {/* Editorial Text Column (Bottom on Mobile, Left on Desktop) */}
        <div className="relative order-2 lg:order-1 lg:col-span-5 flex flex-col justify-between px-6 sm:px-10 lg:px-14 xl:px-16 py-12 sm:py-16 lg:py-16">
          {/* Mobile right-edge vertical watermark word (matches Vertical PDF p.02) */}
          <div
            aria-hidden="true"
            className="lg:hidden absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-[0.07] text-[#142537]"
          >
            <span className="brochure-vertical-word text-6xl sm:text-7xl">
              {data.verticalWord}
            </span>
          </div>

          <div>
            <div className="flex items-start justify-between gap-4">
              <SectionEyebrow text={data.eyebrow} theme="light" className="mt-2" />
              <GhostNumber value={data.chapterNumber} theme="light" />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.65 }}
              className="mt-4"
            >
              <EditorialHeadline
                light={data.titleLight}
                bold={data.titleBold}
                theme="light"
                sizeClass="text-4xl sm:text-[2.75rem] xl:text-[3.15rem]"
              />
              <div className="w-11 h-[1.5px] bg-[#8e6b3e] mt-6 mb-7" aria-hidden="true" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="space-y-5 text-[15px] sm:text-base text-[#334150] leading-[1.78] max-w-lg relative z-10"
            >
              {data.paragraphs.map((p, idx) => (
                <p key={idx}>
                  <RichTextSegments
                    segments={p.segments}
                    boldClassName="font-semibold text-[#142537]"
                  />
                </p>
              ))}
            </motion.div>
          </div>

          {/* Bottom Coordinates + Nautical Barcode Strip */}
          <div className="mt-12 pt-6 border-t border-[#142537]/14 relative z-10">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="flex items-end gap-8 sm:gap-10">
                {data.stats.map((stat) => (
                  <div key={stat.label}>
                    <p className="brochure-display-black text-2xl sm:text-[1.7rem] text-[#142537] leading-none">
                      {stat.value}
                    </p>
                    <p className="text-[10px] font-medium tracking-[0.2em] uppercase text-[#52606d] mt-2">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col items-start sm:items-end">
                <NauticalBarcode className="text-[#142537]" />
                <p className="text-[9px] font-medium tracking-[0.22em] uppercase text-[#52606d] mt-1.5">
                  {data.barcodeLabel}
                </p>
              </div>
            </div>

            <SectionFooterBar
              leftLabel={data.footerLabel}
              centerLabel={websiteDisplay}
              folio={data.folio}
              theme="light"
              className="lg:hidden"
            />
            <p className="hidden lg:block brochure-meta text-[10px] text-[#52606d]/75 mt-7">
              {data.footerLabel}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
