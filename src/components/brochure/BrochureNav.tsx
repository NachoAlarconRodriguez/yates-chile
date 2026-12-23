import React, { useState, useEffect } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Download, Share2, Check, ArrowLeft, Compass } from 'lucide-react';

interface BrochureNavProps {
  title: string;
  activeFolio: string;
  activeLabel: string;
  pdfDownloadEnabled: boolean;
  pdfUrl?: string;
  onReserveClick: () => void;
  onNavigateHome: () => void;
}

export const BrochureNav: React.FC<BrochureNavProps> = ({
  title,
  activeFolio,
  activeLabel,
  pdfDownloadEnabled,
  pdfUrl,
  onReserveClick,
  onNavigateHome,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [copied, setCopied] = useState(false);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: `${title} — Yates Chile`,
      text: `Descubre el brochure digital interactivo de ${title} — Yates Chile`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
    } catch {
      // Fall through to clipboard copy if user cancels or share fails
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const canDownloadPdf = pdfDownloadEnabled && Boolean(pdfUrl);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0d1c2e]/90 backdrop-blur-md border-b border-white/10 shadow-[0_10px_30px_rgba(6,13,24,0.32)]'
          : 'bg-gradient-to-b from-[#0d1c2e]/75 via-[#0d1c2e]/30 to-transparent'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-14 sm:h-16 flex items-center justify-between gap-3">
        {/* Left: Back to site + Brand / Active chapter */}
        <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-full text-white/75 hover:text-white hover:bg-white/10 transition text-[11px] font-medium tracking-[0.14em] uppercase cursor-pointer shrink-0"
            title="Volver a yateschile.cl"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#c8a97e]" />
            <span className="hidden sm:inline">Yates Chile</span>
          </button>

          <span className="h-4 w-px bg-white/15 hidden sm:inline-block shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/vegvisir-emblem-white.webp"
              alt="Vegvisir"
              className="w-6 h-6 sm:w-7 sm:h-7 object-contain opacity-90 shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <p className="text-[11px] sm:text-xs font-semibold tracking-[0.16em] uppercase text-white truncate">
                {title}
              </p>
              <p className="text-[10px] tracking-[0.18em] uppercase text-[#c8a97e] truncate">
                {activeFolio} · {activeLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {canDownloadPdf && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[40px] rounded-full border border-white/20 bg-white/5 hover:bg-white/15 text-white text-[11px] font-semibold tracking-[0.12em] uppercase transition cursor-pointer"
              title="Descargar brochure en PDF"
            >
              <Download className="w-3.5 h-3.5 text-[#c8a97e]" />
              <span className="hidden md:inline">Descargar PDF</span>
              <span className="md:hidden">PDF</span>
            </a>
          )}

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-full border border-white/15 bg-white/5 hover:bg-white/15 text-white/90 hover:text-white text-[11px] font-medium tracking-[0.12em] uppercase transition cursor-pointer"
            title="Compartir brochure"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline text-emerald-300">Copiado</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-[#c8a97e]" />
                <span className="hidden sm:inline">Compartir</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReserveClick}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 min-h-[40px] rounded-full bg-[#c8a97e] hover:bg-[#d6ba92] text-[#0d1c2e] text-[11px] font-bold tracking-[0.14em] uppercase transition shadow-md cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 hidden sm:inline" />
            <span>Reservar</span>
          </button>
        </div>
      </div>

      {/* Gold hairline reading progress bar */}
      <motion.div
        style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
        className="h-[2px] w-full bg-gradient-to-r from-[#8e6b3e] via-[#c8a97e] to-[#e6cfa8]"
      />
    </header>
  );
};
