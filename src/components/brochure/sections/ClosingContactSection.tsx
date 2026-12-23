import React from 'react';
import { motion } from 'framer-motion';
import { Mail, Globe, Download, ArrowUp } from 'lucide-react';
import type { ClosingContactSectionData } from '../../../types/brochure';
import { WhatsAppIcon } from '../EditorialPrimitives';

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

interface ClosingContactSectionProps {
  data: ClosingContactSectionData;
  guests: number;
  whatsappMessage: string;
  pdfDownloadEnabled: boolean;
  pdfUrl?: string;
  onBackToTop: () => void;
  onNavigateSite: () => void;
}

export const ClosingContactSection: React.FC<ClosingContactSectionProps> = ({
  data,
  guests,
  whatsappMessage,
  pdfDownloadEnabled,
  pdfUrl,
  onBackToTop,
  onNavigateSite,
}) => {
  const buildWhatsappHref = (digits: string, contactName: string) => {
    const text = `${whatsappMessage}\n\nContacto: ${contactName}\nViajeros estimados: ${guests}`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  };

  const canDownloadPdf = pdfDownloadEnabled && Boolean(pdfUrl);

  return (
    <section
      id={data.id}
      data-brochure-section={data.id}
      className="relative min-h-[92svh] w-full flex flex-col justify-between overflow-hidden bg-[#0d1c2e] text-white"
    >
      {/* Full-Bleed Responsive Closing Scene */}
      <div className="absolute inset-0 z-0">
        <picture>
          {data.media.mobileSrc && (
            <source media="(max-width: 767px)" srcSet={data.media.mobileSrc} />
          )}
          <img
            src={data.media.src}
            alt={data.media.alt}
            decoding="async"
            className="w-full h-full object-cover object-center"
          />
        </picture>

        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(13,28,46,0.45) 0%, rgba(13,28,46,0.62) 45%, rgba(13,28,46,0.88) 100%)',
          }}
        />
      </div>

      {/* Top Spacer */}
      <div className="h-12 sm:h-16 relative z-10" />

      {/* Center Editorial Signature + Contact Box */}
      <div className="relative z-10 max-w-4xl w-full mx-auto px-6 sm:px-10 py-10 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65 }}
          className="flex flex-col items-center"
        >
          <img
            src="/vegvisir-emblem-white.webp"
            alt="Vegvisir Yates Chile"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain opacity-95 drop-shadow-[0_6px_24px_rgba(0,0,0,0.45)]"
          />
          <p className="brochure-eyebrow text-white/85 mt-5">{data.eyebrow}</p>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="brochure-display text-white text-4xl sm:text-5xl lg:text-[3.75rem] leading-[1.04] mt-4"
        >
          <span className="brochure-display-light">{data.titleLight}</span>
          <br />
          <span className="brochure-display-black">{data.titleBold}</span>
        </motion.h2>

        <div className="w-14 h-[1.5px] bg-[#c8a97e] mx-auto my-6" aria-hidden="true" />

        <p className="text-xs sm:text-sm font-medium tracking-[0.26em] uppercase text-white/90">
          {data.welcomeLine}
        </p>

        {/* Bronze-Bordered Editorial Contact Frame (faithful to PDF p.08) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, delay: 0.2 }}
          className="mt-9 bg-[#0d1c2e]/78 backdrop-blur-md border border-[#c8a97e]/55 p-6 sm:p-8 text-left shadow-[0_24px_50px_rgba(6,13,24,0.45)]"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0">
            {data.contacts.map((person, idx) => (
              <div
                key={person.name}
                className={`${
                  idx > 0
                    ? 'pt-5 md:pt-0 border-t md:border-t-0 md:border-l border-white/15 md:pl-7'
                    : ''
                } md:pr-6 flex flex-col justify-between gap-3`}
              >
                <div>
                  <p className="text-[10px] font-bold tracking-[0.24em] uppercase text-[#c8a97e]">
                    {person.name}
                  </p>
                  <a
                    href={`mailto:${person.email}`}
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-white hover:text-[#c8a97e] transition break-all"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#c8a97e]/80 shrink-0" />
                    <span>{person.email}</span>
                  </a>
                  <p className="text-xs text-white/75 mt-1">{person.phoneDisplay}</p>
                </div>

                <a
                  href={buildWhatsappHref(person.whatsappDigits, person.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-white/10 hover:bg-[#c8a97e] text-white hover:text-[#0d1c2e] border border-white/15 hover:border-[#c8a97e] text-[11px] font-semibold tracking-[0.14em] uppercase transition cursor-pointer"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>WhatsApp {person.name}</span>
                </a>
              </div>
            ))}

            {/* Instagram & Web Column */}
            <div className="pt-5 md:pt-0 border-t md:border-t-0 md:border-l border-white/15 md:pl-7 flex flex-col justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold tracking-[0.24em] uppercase text-[#c8a97e]">
                  INSTAGRAM & WEB
                </p>
                <a
                  href={data.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-white hover:text-[#c8a97e] transition"
                >
                  <InstagramIcon className="w-3.5 h-3.5 text-[#c8a97e]/80 shrink-0" />
                  <span>{data.instagramHandle}</span>
                </a>
                <button
                  type="button"
                  onClick={onNavigateSite}
                  className="mt-1.5 flex items-center gap-2 text-xs text-white/75 hover:text-white transition cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-[#c8a97e]/80 shrink-0" />
                  <span>{data.websiteDisplay}</span>
                </button>
              </div>

              {canDownloadPdf ? (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-[#c8a97e]/15 hover:bg-[#c8a97e] text-[#c8a97e] hover:text-[#0d1c2e] border border-[#c8a97e]/50 text-[11px] font-semibold tracking-[0.14em] uppercase transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar PDF</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateSite}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-white/8 hover:bg-white/16 text-white border border-white/15 text-[11px] font-semibold tracking-[0.14em] uppercase transition cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-[#c8a97e]" />
                  <span>Visitar Sitio Web</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Discreet back-to-top button */}
        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={onBackToTop}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-white/65 hover:text-white hover:bg-white/10 text-[11px] tracking-[0.18em] uppercase transition cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5 text-[#c8a97e]" />
            <span>Volver a la portada</span>
          </button>
        </div>
      </div>

      {/* Bottom Coordinates Footer Bar */}
      <div className="relative z-10 max-w-[1380px] w-full mx-auto px-6 sm:px-10 lg:px-16 pb-7 pt-4 flex items-center justify-between gap-4 text-[10px] sm:text-[11px] text-white/55">
        <span className="brochure-meta">{data.coordinates}</span>
        <span className="brochure-meta hidden sm:inline-block">{data.regionFooter}</span>
        <span className="brochure-display font-semibold text-base text-white/85">{data.folio}</span>
      </div>
    </section>
  );
};
