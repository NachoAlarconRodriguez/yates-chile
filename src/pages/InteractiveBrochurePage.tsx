import React, { useState, useEffect, useMemo, useCallback } from 'react';
import '../styles/brochure.css';
import { getBrochureBySlug, BROCHURES_LIST } from '../data/brochures';
import {
  extractBrochureConfig,
  getBrochureConfigSectionKey,
} from '../services/brochureConfigService';
import { useSiteContentContext } from '../context/SiteContentContext';
import { useExpeditions } from '../hooks/useExpeditions';
import {
  getExpeditionAvailableSpots,
  type PublicExpedition,
} from '../services/expeditionService';
import { normalizeBrochureUrl } from '../services/cmsService';
import type { BrochureMedia } from '../types/brochure';
import { BrochureNav } from '../components/brochure/BrochureNav';
import { BrochureChapterRail } from '../components/brochure/BrochureChapterRail';
import { BrochureLightbox } from '../components/brochure/BrochureLightbox';
import { CoverSection } from '../components/brochure/sections/CoverSection';
import { EditorialSplitSection } from '../components/brochure/sections/EditorialSplitSection';
import { VesselSpecSection } from '../components/brochure/sections/VesselSpecSection';
import { GalleryEditorialSection } from '../components/brochure/sections/GalleryEditorialSection';
import { RouteOverviewSection } from '../components/brochure/sections/RouteOverviewSection';
import { PricingConditionsSection } from '../components/brochure/sections/PricingConditionsSection';
import { ClosingContactSection } from '../components/brochure/sections/ClosingContactSection';
import { ExpeditionBookingModal } from '../components/modules/ExpeditionBookingModal';
import { ArrowLeft, Compass } from 'lucide-react';

interface InteractiveBrochurePageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export const InteractiveBrochurePage: React.FC<InteractiveBrochurePageProps> = ({
  slug,
  onNavigate,
}) => {
  const brochure = useMemo(() => getBrochureBySlug(slug), [slug]);
  const { getRawSection } = useSiteContentContext();
  const { expeditions, refreshExpeditions } = useExpeditions();

  const [activeSectionId, setActiveSectionId] = useState<string>(
    brochure?.sections[0]?.id || 'portada'
  );
  const [guests, setGuests] = useState<number>(2);
  const [selectedDepartureId, setSelectedDepartureId] = useState<string>('');
  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(false);
  const [bookingModalInitialStep, setBookingModalInitialStep] = useState<0 | 1 | 2>(1);
  const [lightboxState, setLightboxState] = useState<{
    images: BrochureMedia[];
    index: number | null;
  }>({ images: [], index: null });

  // Resolve live Supabase departures linked to this brochure
  const linkedDepartures = useMemo<PublicExpedition[]>(() => {
    if (!brochure || !expeditions.length) return [];

    const activeList = expeditions.filter(
      (exp) => exp.status !== 'completed' && exp.status !== 'cancelled' && exp.spotsLeft !== 'bloqueado'
    );

    const sortByDate = (list: PublicExpedition[]) =>
      [...list].sort((a, b) => {
        const dateA = new Date(a.departureDate || a.startDate || '2099-01-01').getTime();
        const dateB = new Date(b.departureDate || b.startDate || '2099-01-01').getTime();
        return dateA - dateB;
      });

    // Priority 1: explicitly linked via Admin dropdown (interactiveBrochureSlug)
    const explicitMatches = activeList.filter(
      (exp) =>
        (exp.interactiveBrochureSlug || (exp as any).interactive_brochure_slug) === brochure.slug
    );
    if (explicitMatches.length > 0) {
      return sortByDate(explicitMatches);
    }

    // Priority 2: smart match via matchKeywords (e.g. 'glaciar', 'beagle')
    const keywords = (brochure.matchKeywords || []).map((k) => k.toLowerCase());
    if (keywords.length > 0) {
      const keywordMatches = activeList.filter((exp) => {
        const haystack = `${exp.name || ''} ${exp.routeId || ''} ${exp.location || ''}`.toLowerCase();
        return keywords.some((kw) => haystack.includes(kw));
      });
      if (keywordMatches.length > 0) {
        return sortByDate(keywordMatches);
      }
    }

    return [];
  }, [brochure, expeditions]);

  // Select default departure (prefer first with available spots)
  const selectedDeparture = useMemo<PublicExpedition | null>(() => {
    if (linkedDepartures.length === 0) return null;
    if (selectedDepartureId) {
      const match = linkedDepartures.find((d) => d.id === selectedDepartureId);
      if (match) return match;
    }
    const firstAvailable = linkedDepartures.find((d) => getExpeditionAvailableSpots(d) > 0);
    return firstAvailable || linkedDepartures[0];
  }, [linkedDepartures, selectedDepartureId]);

  // Keep guests clamped to live remaining spots whenever selectedDeparture changes
  useEffect(() => {
    if (!selectedDeparture) return;
    const spots = getExpeditionAvailableSpots(selectedDeparture);
    if (spots > 0 && guests > spots) {
      setGuests(spots);
    }
  }, [selectedDeparture, guests]);

  // Resolve Admin-configured PDF download + optional USD reference for this brochure
  const adminBrochureConfig = useMemo(() => {
    if (!brochure) return { pdfDownloadEnabled: false, pdfUrl: '', usdReferencePerPax: undefined as number | undefined };
    const sectionKey = getBrochureConfigSectionKey(brochure.slug);
    const cmsSection = getRawSection(sectionKey);
    const cfg = extractBrochureConfig(brochure.slug, cmsSection);

    // Fallback: if admin enabled PDF download but left pdfUrl empty, check if a linked expedition has a PDF
    let resolvedUrl = cfg.pdfUrl;
    if (cfg.pdfDownloadEnabled && !resolvedUrl) {
      const linkedExp =
        selectedDeparture ||
        expeditions.find(
          (exp) => exp.interactiveBrochureSlug === brochure.slug && (exp.brochureUrl || (exp as any).brochure_url)
        );
      const rawLinkedUrl = linkedExp?.brochureUrl || (linkedExp as any)?.brochure_url || '';
      if (rawLinkedUrl) {
        resolvedUrl = normalizeBrochureUrl(rawLinkedUrl);
      }
    }

    const pricingSection = brochure.sections.find((s) => s.type === 'pricing-conditions');
    const defaultUsd =
      pricingSection && pricingSection.type === 'pricing-conditions'
        ? pricingSection.usdReferenceAmount || pricingSection.priceAmount
        : undefined;

    return {
      pdfDownloadEnabled: cfg.pdfDownloadEnabled,
      pdfUrl: resolvedUrl,
      usdReferencePerPax: cfg.usdReferencePerPax ?? defaultUsd,
    };
  }, [brochure, getRawSection, expeditions, selectedDeparture]);

  // Reset active section when slug changes
  useEffect(() => {
    if (brochure?.sections[0]) {
      setActiveSectionId(brochure.sections[0].id);
    }
  }, [brochure]);

  // Track visible chapter deterministically based on viewport scroll position
  useEffect(() => {
    if (!brochure) return;

    const updateActiveSection = () => {
      const triggerY = window.innerHeight * 0.35;
      let currentId = brochure.sections[0]?.id || 'portada';
      for (const section of brochure.sections) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerY) {
          currentId = section.id;
        }
      }
      setActiveSectionId(currentId);
    };

    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
    };
  }, [brochure]);

  const scrollToSection = useCallback((id: string) => {
    setActiveSectionId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleOpenBookingModal = useCallback(
    (startStep: 1 | 2 = 1) => {
      if (selectedDeparture) {
        setBookingModalInitialStep(startStep);
        setIsBookingModalOpen(true);
      } else {
        scrollToSection('tarifa');
      }
    },
    [selectedDeparture, scrollToSection]
  );

  // Top-bar "RESERVAR" opens the real booking modal directly when a linked departure exists
  const handleTopReserveClick = useCallback(() => {
    if (selectedDeparture) {
      setBookingModalInitialStep(1);
      setIsBookingModalOpen(true);
    } else {
      scrollToSection('tarifa');
    }
  }, [selectedDeparture, scrollToSection]);

  const handleOpenLightbox = useCallback((images: BrochureMedia[], index: number) => {
    setLightboxState({ images, index });
  }, []);

  const handleCloseLightbox = useCallback(() => {
    setLightboxState((prev) => ({ ...prev, index: null }));
  }, []);

  const handleConsultWhatsappFromPricing = useCallback(() => {
    if (!brochure) return;
    const closing = brochure.sections.find((s) => s.type === 'closing-contact');
    const primaryDigits =
      closing && closing.type === 'closing-contact' && closing.contacts[0]
        ? closing.contacts[0].whatsappDigits
        : '56951493394';

    const liveClp = selectedDeparture?.pricePerPaxClp || 0;
    const usdPerPax = adminBrochureConfig.usdReferencePerPax || 5000;
    const totalLine =
      liveClp > 0
        ? `$${(liveClp * guests).toLocaleString('es-CL')} CLP (Ref. US$ ${(usdPerPax * guests).toLocaleString('es-CL')})`
        : `US$ ${(usdPerPax * guests).toLocaleString('es-CL')}`;

    const dateLine = selectedDeparture
      ? `\nSalida de interés: ${selectedDeparture.name} (${selectedDeparture.startDate} al ${selectedDeparture.endDate})`
      : '';

    const message = `${brochure.whatsappBaseMessage}${dateLine}\n\nViajeros estimados: ${guests}\nValor referencial total: ${totalLine}`;
    window.open(
      `https://wa.me/${primaryDigits}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }, [brochure, guests, selectedDeparture, adminBrochureConfig.usdReferencePerPax]);

  if (!brochure) {
    return (
      <div className="brochure-shell min-h-[100svh] bg-[#0d1c2e] text-white flex flex-col items-center justify-center px-6 py-16 text-center">
        <img
          src="/vegvisir-emblem-white.webp"
          alt="Yates Chile"
          className="w-16 h-16 object-contain opacity-90 mb-6"
        />
        <p className="brochure-eyebrow text-[#c8a97e]">YATES CHILE · BROCHURES DIGITALES</p>
        <h1 className="brochure-display text-3xl sm:text-5xl text-white mt-3">
          <span className="brochure-display-light">Brochure no</span>{' '}
          <span className="brochure-display-black">encontrado</span>
        </h1>
        <p className="text-sm sm:text-base text-white/70 max-w-md mt-4">
          El enlace que intentas abrir no corresponde a un brochure digital activo. Puedes explorar
          nuestras expediciones disponibles a continuación.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {BROCHURES_LIST.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => onNavigate(`/brochure/${item.slug}`)}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[48px] rounded-full bg-[#c8a97e] hover:bg-[#d7bc94] text-[#0d1c2e] text-xs font-bold tracking-[0.16em] uppercase transition cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>{item.name}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => onNavigate('/expediciones')}
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[48px] rounded-full border border-white/20 hover:bg-white/10 text-white text-xs font-semibold tracking-[0.16em] uppercase transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#c8a97e]" />
            <span>Ver Expediciones</span>
          </button>
        </div>
      </div>
    );
  }

  const activeChapter =
    brochure.sections.find((s) => s.id === activeSectionId) || brochure.sections[0];

  return (
    <>
      <div className="brochure-shell min-h-screen w-full relative">
        {/* Minimal Floating Editorial Nav */}
        <BrochureNav
          title={brochure.shortTitle}
          activeFolio={activeChapter.folio}
          activeLabel={activeChapter.shortLabel}
          pdfDownloadEnabled={adminBrochureConfig.pdfDownloadEnabled}
          pdfUrl={adminBrochureConfig.pdfUrl}
          onReserveClick={handleTopReserveClick}
          onNavigateHome={() => onNavigate('/expediciones')}
        />

        {/* Floating Chapter Rail (Desktop right edge / Mobile bottom sheet) */}
        <BrochureChapterRail
          chapters={brochure.sections}
          activeId={activeSectionId}
          onJump={scrollToSection}
        />

        {/* Editorial Chapters Flow */}
        <article className="w-full">
          {brochure.sections.map((section) => {
            switch (section.type) {
              case 'cover':
                return (
                  <CoverSection
                    key={section.id}
                    data={section}
                    websiteDisplay={brochure.websiteDisplay}
                    onExploreClick={() => {
                      const second = brochure.sections[1];
                      if (second) scrollToSection(second.id);
                    }}
                  />
                );
              case 'editorial-split':
                return (
                  <EditorialSplitSection
                    key={section.id}
                    data={section}
                    websiteDisplay={brochure.websiteDisplay}
                    onOpenLightbox={handleOpenLightbox}
                  />
                );
              case 'vessel-spec':
                return (
                  <VesselSpecSection
                    key={section.id}
                    data={section}
                    websiteDisplay={brochure.websiteDisplay}
                    onOpenLightbox={handleOpenLightbox}
                  />
                );
              case 'gallery-editorial':
                return (
                  <GalleryEditorialSection
                    key={section.id}
                    data={section}
                    websiteDisplay={brochure.websiteDisplay}
                    onOpenLightbox={handleOpenLightbox}
                  />
                );
              case 'route-overview':
                return (
                  <RouteOverviewSection
                    key={section.id}
                    data={section}
                    websiteDisplay={brochure.websiteDisplay}
                    onOpenLightbox={handleOpenLightbox}
                  />
                );
              case 'pricing-conditions':
                return (
                  <PricingConditionsSection
                    key={section.id}
                    data={section}
                    websiteDisplay={brochure.websiteDisplay}
                    guests={guests}
                    onChangeGuests={setGuests}
                    linkedDepartures={linkedDepartures}
                    selectedDeparture={selectedDeparture}
                    onSelectDeparture={setSelectedDepartureId}
                    usdReferencePerPax={adminBrochureConfig.usdReferencePerPax}
                    onOpenBookingModal={handleOpenBookingModal}
                    onConsultWhatsapp={handleConsultWhatsappFromPricing}
                  />
                );
              case 'closing-contact':
                return (
                  <ClosingContactSection
                    key={section.id}
                    data={section}
                    guests={guests}
                    whatsappMessage={brochure.whatsappBaseMessage}
                    pdfDownloadEnabled={adminBrochureConfig.pdfDownloadEnabled}
                    pdfUrl={adminBrochureConfig.pdfUrl}
                    onBackToTop={() => scrollToSection('portada')}
                    onNavigateSite={() => onNavigate('/')}
                  />
                );
              default:
                return null;
            }
          })}
        </article>

        {/* HD Lightbox Modal */}
        <BrochureLightbox
          images={lightboxState.images}
          activeIndex={lightboxState.index}
          onClose={handleCloseLightbox}
          onChangeIndex={(next) => setLightboxState((prev) => ({ ...prev, index: next }))}
        />
      </div>

      {/* Real Expedition Booking Wizard mounted outside `.brochure-shell` to preserve its native UI styling */}
      <ExpeditionBookingModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        expedition={selectedDeparture}
        initialStep={bookingModalInitialStep}
        initialPaxCount={guests}
        usdReferencePerPax={adminBrochureConfig.usdReferencePerPax}
        onBookingCompleted={() => {
          refreshExpeditions();
        }}
      />
    </>
  );
};
