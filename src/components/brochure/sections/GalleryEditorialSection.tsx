import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Expand } from 'lucide-react';
import type { GalleryEditorialSectionData, BrochureMedia } from '../../../types/brochure';
import {
  EditorialHeadline,
  GhostNumber,
  RichTextSegments,
  SectionEyebrow,
  SectionFooterBar,
} from '../EditorialPrimitives';

interface GalleryEditorialSectionProps {
  data: GalleryEditorialSectionData;
  websiteDisplay: string;
  onOpenLightbox: (images: BrochureMedia[], index: number) => void;
}

export const GalleryEditorialSection: React.FC<GalleryEditorialSectionProps> = ({
  data,
  websiteDisplay,
  onOpenLightbox,
}) => {
  const [activePhotoIdx, setActivePhotoIdx] = useState<number>(0);
  const isDark = data.theme === 'dark';

  const bgClass = isDark ? 'bg-[#0d1c2e] text-white' : 'bg-[#faf9f5] text-[#142537]';
  const accentText = isDark ? 'text-[#c8a97e]' : 'text-[#8e6b3e]';
  const accentLine = isDark ? 'bg-[#c8a97e]' : 'bg-[#8e6b3e]';
  const borderClass = isDark ? 'border-white/12' : 'border-[#142537]/12';
  const bodyClass = isDark ? 'text-white/75' : 'text-[#52606d]';
  const captionMain = isDark ? 'text-white/90' : 'text-[#142537]';
  const captionSub = isDark ? 'text-white/50' : 'text-[#52606d]/80';

  const [tallPhoto, topRightPhoto, bottomRightPhoto] = data.photos;

  const renderPhotoCard = (photo: BrochureMedia, photoIndex: number, aspectClass: string) => {
    const isHighlighted = activePhotoIdx === photoIndex;
    return (
      <div className="flex flex-col h-full">
        <button
          type="button"
          onClick={() => onOpenLightbox([...data.photos], photoIndex)}
          onMouseEnter={() => setActivePhotoIdx(photoIndex)}
          className={`relative w-full ${aspectClass} overflow-hidden group cursor-pointer text-left transition-all duration-300 ${
            isHighlighted
              ? isDark
                ? 'ring-2 ring-[#c8a97e]/80 shadow-[0_14px_32px_rgba(0,0,0,0.45)]'
                : 'ring-2 ring-[#8e6b3e]/75 shadow-[0_14px_30px_rgba(20,37,55,0.14)]'
              : 'ring-1 ring-black/10'
          }`}
          aria-label={`Ampliar ${photo.caption || photo.alt}`}
        >
          <img
            src={photo.src}
            alt={photo.alt}
            decoding="async"
            className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-[#0d1c2e]/0 group-hover:bg-[#0d1c2e]/20 transition-colors duration-300" />
          <span className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#0d1c2e]/70 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-xs border border-white/15">
            <Expand className="w-4 h-4 text-[#c8a97e]" />
          </span>
        </button>

        <div className="flex items-baseline justify-between gap-2 pt-2.5">
          <p className={`text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase ${captionMain}`}>
            {photo.code && <span className={`mr-1.5 ${accentText}`}>{photo.code}</span>}
            {photo.caption}
          </p>
          {photo.subcaption && !isDark && (
            <span className={`text-[10px] tracking-[0.18em] uppercase shrink-0 ${captionSub}`}>
              {photo.subcaption}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <section
      id={data.id}
      data-brochure-section={data.id}
      className={`relative ${bgClass} py-14 sm:py-16 lg:py-20 overflow-hidden`}
    >
      <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-16">
        {/* Top Header Block (Shared across Mobile & Desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Editorial Column on Desktop / Header + List on Mobile */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-4">
                <SectionEyebrow text={data.eyebrow} theme={data.theme} className="mt-2" />
                <GhostNumber value={data.chapterNumber} theme={data.theme} />
              </div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{ duration: 0.45 }}
                className="mt-3"
              >
                <EditorialHeadline
                  light={data.titleLight}
                  bold={data.titleBold}
                  theme={data.theme}
                  sizeClass="text-4xl sm:text-[2.75rem] xl:text-[3.15rem]"
                />
                <div className={`w-11 h-[1.5px] ${accentLine} mt-5`} aria-hidden="true" />
              </motion.div>
            </div>

            {/* Mobile Photo Mosaic (appears between title and numbered list, matching Vertical PDF p.04 & p.06) */}
            <div className="lg:hidden mt-8 grid grid-cols-12 gap-3.5">
              <div className="col-span-6">
                {renderPhotoCard(tallPhoto, 0, 'aspect-[3/4.6]')}
              </div>
              <div className="col-span-6 flex flex-col gap-3.5 justify-between">
                {renderPhotoCard(topRightPhoto, 1, 'aspect-[4/3]')}
                {renderPhotoCard(bottomRightPhoto, 2, 'aspect-[4/3]')}
              </div>
            </div>

            {/* Synchronized Interactive List 01–03 */}
            <div className={`mt-8 lg:mt-10 divide-y ${borderClass} border-y ${borderClass}`}>
              {data.items.map((item) => {
                const isActive = activePhotoIdx === item.linkedPhotoIndex;
                return (
                  <button
                    key={item.number}
                    type="button"
                    onMouseEnter={() => setActivePhotoIdx(item.linkedPhotoIndex)}
                    onClick={() => setActivePhotoIdx(item.linkedPhotoIndex)}
                    className={`w-full text-left py-5 px-3 transition-colors cursor-pointer flex items-start gap-4 border-l-2 ${
                      isActive
                        ? isDark
                          ? 'bg-white/[0.045] border-l-[#c8a97e]'
                          : 'bg-[#142537]/[0.035] border-l-[#8e6b3e]'
                        : 'border-l-transparent hover:bg-black/[0.02]'
                    }`}
                  >
                    <span
                      className={`brochure-display-black text-lg sm:text-xl leading-tight shrink-0 pt-0.5 transition-colors ${accentText}`}
                    >
                      {item.number}
                    </span>
                    <div className="min-w-0">
                      <h3
                        className={`brochure-display-black text-lg sm:text-[1.22rem] leading-snug ${
                          isDark ? 'text-white' : 'text-[#142537]'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p className={`text-sm leading-relaxed mt-1.5 ${bodyClass}`}>
                        <RichTextSegments
                          segments={item.description}
                          boldClassName={
                            isDark ? 'font-semibold text-white' : 'font-semibold text-[#142537]'
                          }
                        />
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Optional Footer Note or Metadata */}
            <div className="mt-6">
              {data.footerMeta && (
                <p className="brochure-meta text-[10px] text-[#c8a97e]/85">{data.footerMeta}</p>
              )}
              {data.footnote && (
                <p className={`text-xs italic leading-relaxed ${captionSub}`}>{data.footnote}</p>
              )}
            </div>
          </div>

          {/* Desktop Asymmetric 3-Photo Editorial Mosaic (Horizontal PDF p.04 & p.06) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="hidden lg:grid lg:col-span-7 grid-cols-12 gap-5 items-stretch"
          >
            <div className="col-span-6 flex flex-col">
              {renderPhotoCard(tallPhoto, 0, 'flex-1 min-h-[520px]')}
            </div>
            <div className="col-span-6 grid grid-rows-2 gap-5">
              {renderPhotoCard(topRightPhoto, 1, 'h-full min-h-[245px]')}
              {renderPhotoCard(bottomRightPhoto, 2, 'h-full min-h-[245px]')}
            </div>
          </motion.div>
        </div>

        <SectionFooterBar
          leftLabel={data.footerLabel}
          centerLabel={websiteDisplay}
          folio={data.folio}
          theme={data.theme}
          className="mt-10"
        />
      </div>
    </section>
  );
};
