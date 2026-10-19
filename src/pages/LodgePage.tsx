import React, { useState, useEffect } from 'react';
import { ArrowLeft, Compass, Users, Maximize2, ChevronLeft, ChevronRight, X, Home, MapPin, FileText, Sun, UtensilsCrossed, BedDouble, CheckCircle2, AlertCircle, Plus, Trash2, ArrowRight, ShieldCheck, Loader2, ExternalLink, Download, Clock, Info } from 'lucide-react';
import { useLodge } from '../hooks/useLodge';
import { useCatalogServices } from '../hooks/useCatalogServices';
import { useSiteContent } from '../hooks/useSiteContent';
import { useLanguage } from '../context/LanguageContext';
import { formatPhone, formatRut } from '../lib/formatters';
import type { CatalogService } from '../services/catalogService';
import { normalizeExternalMediaUrl, isMediaVideo, getMediaFallbackUrl } from '../services/cmsService';
import { getRoomNightlyRate } from '../services/lodgeService';
import { LodgeDateRangePicker } from '../components/modules/LodgeDateRangePicker';
import { getEmbeddablePdfUrl, getDirectPdfUrl } from '../services/expeditionService';
import { emailService } from '../services/emailService';

// Reliable calculation of stay nights avoiding timezone drift and past-date anomalies
export const calculateStayNights = (inDate: string, outDate: string): number => {
  if (!inDate || !outDate) return 1;
  const p1 = inDate.split('-').map(Number);
  const p2 = outDate.split('-').map(Number);
  if (p1.length !== 3 || p2.length !== 3) return 1;
  const [y1, m1, d1] = p1;
  const [y2, m2, d2] = p2;
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 1;
  const date1 = new Date(y1, m1 - 1, d1);
  const date2 = new Date(y2, m2 - 1, d2);
  const diffMs = date2.getTime() - date1.getTime();
  const rawNights = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (isNaN(rawNights) || rawNights < 1) return 1;
  return Math.min(rawNights, 60);
};

interface LodgePageProps {
  onNavigate: (path: string) => void;
}

export const LodgePage: React.FC<LodgePageProps> = ({ onNavigate }) => {
  const { rooms, isRoomBookedForRange, isDateFullyBooked, createBooking } = useLodge();
  const { services: catalogExcursions } = useCatalogServices();
  const { getSection } = useSiteContent();
  const { language, t } = useLanguage();
  const isEn = language === 'EN';
  const lodgeInfo = getSection('lodge_info');
  const lodgeDining = getSection('lodge_dining');
  
  const generalPolicies = getSection('general_policies');
  const globalLodgePolicyUrl = (generalPolicies?.metadata as any)?.lodge_policy_url;

  const lodgePolicyPdfUrl =
    globalLodgePolicyUrl ||
    (lodgeInfo?.metadata as any)?.policy_pdf_url ||
    (typeof window !== 'undefined' ? localStorage.getItem('yates_lodge_policy_pdf_url') : '') ||
    '';
  const hasPolicyPdf = Boolean(lodgePolicyPdfUrl && lodgePolicyPdfUrl.trim().length > 0);
  const embedPdfUrl = hasPolicyPdf ? getEmbeddablePdfUrl(lodgePolicyPdfUrl) : '';
  const directPdfUrl = hasPolicyPdf ? getDirectPdfUrl(lodgePolicyPdfUrl) : '';
  
  // Modal State
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [modalStep, setModalStep] = useState<1 | 2 | 3>(1); // 1: Fechas & Habitación, 2: Excursiones, 3: Contacto & Resumen
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestRut, setGuestRut] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [paxCount, setPaxCount] = useState(2);
  const [selectedExcursions, setSelectedExcursions] = useState<Array<{ service: CatalogService; date: string; pax: number }>>([]);
  
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<{
    code: string;
    deposit: number;
    total: number;
    subtotal?: number;
    iva?: number;
    roomName: string;
    excursionsTotal: number;
  } | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [acceptPolicies, setAcceptPolicies] = useState(false);
  const [showPoliciesModal, setShowPoliciesModal] = useState(false);

  // Auto-deselect or reassign room if selected room is occupied or oversized for chosen dates/pax
  useEffect(() => {
    if (!checkIn || !checkOut || rooms.length === 0) return;
    if (selectedRoomId) {
      const isOccupied = isRoomBookedForRange(selectedRoomId, checkIn, checkOut);
      const room = rooms.find((r) => r.id === selectedRoomId);
      const isOversized = room ? paxCount > (room.max_pax ?? 3) : false;
      if (isOccupied || isOversized) {
        const firstAvailable = rooms.find(
          (r) => !isRoomBookedForRange(r.id, checkIn, checkOut) && paxCount <= (r.max_pax ?? 3)
        );
        setSelectedRoomId(firstAvailable ? firstAvailable.id : '');
      }
    } else {
      const firstAvailable = rooms.find(
        (r) => !isRoomBookedForRange(r.id, checkIn, checkOut) && paxCount <= (r.max_pax ?? 3)
      );
      if (firstAvailable) {
        setSelectedRoomId(firstAvailable.id);
      }
    }
  }, [checkIn, checkOut, paxCount, rooms, selectedRoomId, isRoomBookedForRange]);


  const [flipped, setFlipped] = React.useState<Record<string, boolean>>({});
  const toggleFlip = (id: string) => {
    setFlipped((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const currentDateFormatted = React.useMemo(() => {
    return new Intl.DateTimeFormat(isEn ? 'en-US' : 'es-CL', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date()).toUpperCase();
  }, [isEn]);

  const [fullscreenIndex, setFullscreenIndex] = React.useState<number | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const scrollGallery = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { clientWidth } = scrollRef.current;
      const cardWidth = clientWidth / (window.innerWidth >= 1024 ? 3 : window.innerWidth >= 640 ? 2 : 1);
      const scrollAmount = direction === 'left' ? -cardWidth : cardWidth;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showPoliciesModal) {
          setShowPoliciesModal(false);
        } else if (showBookingModal) {
          setShowBookingModal(false);
          setBookingSuccess(null);
          setBookingError(null);
          setModalStep(1);
          setAcceptPolicies(false);
        } else if (fullscreenIndex !== null) {
          setFullscreenIndex(null);
        }
      } else if (fullscreenIndex !== null) {
        if (e.key === 'ArrowRight') {
          setFullscreenIndex((prev) => (prev !== null ? (prev + 1) % images.length : null));
        } else if (e.key === 'ArrowLeft') {
          setFullscreenIndex((prev) => (prev !== null ? (prev - 1 + images.length) % images.length : null));
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fullscreenIndex, showBookingModal, showPoliciesModal]);

  const [selectedFeature, setSelectedFeature] = React.useState<'arquitectura' | 'quincho' | 'exploraciones' | 'atardeceres'>('arquitectura');

  const lodgeLogbookSec = getSection('lodge_logbook');
  const cmsEntries = (lodgeLogbookSec?.metadata as any)?.entries || {};

  const logbookEntries = {
    arquitectura: {
      title: (isEn && cmsEntries.arquitectura?.nav_title_en) || cmsEntries.arquitectura?.nav_title || (isEn ? 'Architecture & Thermal Insulation' : 'Arquitectura & Aislación Térmica'),
      nav_description: (isEn && cmsEntries.arquitectura?.nav_description_en) || cmsEntries.arquitectura?.nav_description || (isEn ? 'Environmentally harmonious architecture, premium thermal insulation and weather-resistant materials for total island comfort.' : 'Arquitectura armónica con el entorno, altos estándares de calidad, excelente aislación térmica y materiales resistentes para un confort total.'),
      day: cmsEntries.arquitectura?.day || 'Diseño & Calidad Constructiva',
      location: cmsEntries.arquitectura?.location || 'Uberlindo Andaur 222',
      coordinates: cmsEntries.arquitectura?.coordinates || '33°38\' S, 78°50\' W',
      wind: cmsEntries.arquitectura?.wind || 'Brisa Marina',
      temp: cmsEntries.arquitectura?.temp || '16°C Ext',
      text: (isEn && cmsEntries.arquitectura?.text_en) || cmsEntries.arquitectura?.text || (isEn ? 'Rincón de Navegantes was designed to integrate harmoniously into the landscape of Robinson Crusoe. Built with thermal insulation and weather-resistant materials for high comfort.' : 'Rincón de Navegantes fue diseñado para integrarse de manera armónica al paisaje de Robinson Crusoe, privilegiando una arquitectura respetuosa con el entorno y preparada para las particulares condiciones de la isla. Su construcción incorpora altos estándares de calidad, excelente aislación térmica y materiales seleccionados por su resistencia y durabilidad, ofreciendo espacios confortables, eficientes y protegidos frente al viento, la humedad y las variaciones climáticas. Un diseño que combina calidad constructiva, funcionalidad y conexión con el paisaje, permitiendo disfrutar de la naturaleza de la isla con un alto nivel de confort.'),
      image: cmsEntries.arquitectura?.image || '/jf-noviembre.jpg',
    },
    quincho: {
      title: (isEn && cmsEntries.quincho?.nav_title_en) || cmsEntries.quincho?.nav_title || lodgeDining.title || (isEn ? 'Expansive BBQ Lounge & Gatherings' : 'Amplio Quincho & Encuentros'),
      nav_description: (isEn && cmsEntries.quincho?.nav_description_en) || cmsEntries.quincho?.nav_description || (isEn ? 'Cozy oceanfront BBQ pavilion to gather, cook and savor grilled delicacies over embers against Cumberland Bay.' : 'Quincho acogedor para compartir, cocinar y disfrutar de comidas al calor de las brasas frente al mar.'),
      day: cmsEntries.quincho?.day || 'Momentos al Aire Libre',
      location: cmsEntries.quincho?.location || 'Quincho del Lodge',
      coordinates: cmsEntries.quincho?.coordinates || '33°38\' S, 78°50\' W',
      wind: cmsEntries.quincho?.wind || 'Calma',
      temp: cmsEntries.quincho?.temp || '18°C Ext',
      text: (isEn && cmsEntries.quincho?.text_en) || cmsEntries.quincho?.text || lodgeDining.body_text || (isEn ? 'The lodge features a spacious oceanfront BBQ pavilion, ideal for cooking and gathering around the grill after an island excursion.' : 'El lodge cuenta con un amplio quincho, un espacio acogedor ideal para compartir, cocinar y disfrutar de encuentros al aire libre. Su entorno invita a reunirse después de una jornada recorriendo la isla y vivir momentos inolvidables frente al paisaje de Robinson Crusoe.'),
      image: cmsEntries.quincho?.image || lodgeDining.media_url || 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1000&q=80',
    },
    exploraciones: {
      title: (isEn && cmsEntries.exploraciones?.nav_title_en) || cmsEntries.exploraciones?.nav_title || (isEn ? 'Exclusive Island Expeditions' : 'Exploraciones Exclusivas'),
      nav_description: (isEn && cmsEntries.exploraciones?.nav_description_en) || cmsEntries.exploraciones?.nav_description || (isEn ? 'Horseback trekking, endemic forest hiking, marine fauna scuba/snorkeling and coastal cruising guided by local masters.' : 'Cabalgatas, senderismo en bosques endémicos, buceo y snorkel con fauna marina, y navegaciones costeras.'),
      day: cmsEntries.exploraciones?.day || 'Aventura con Expertos Locales',
      location: cmsEntries.exploraciones?.location || 'Isla Robinson Crusoe',
      coordinates: cmsEntries.exploraciones?.coordinates || '33°39\' S, 78°51\' W',
      wind: cmsEntries.exploraciones?.wind || 'SW 14 Nudos',
      temp: cmsEntries.exploraciones?.temp || '15°C Ext',
      text: (isEn && cmsEntries.exploraciones?.text_en) || cmsEntries.exploraciones?.text || (isEn ? 'Led by local guides, we explore Robinson Crusoe Island through unique adventures: horseback treks, giant fern forest trails, and scuba diving.' : 'Guiados por expertos locales, exploramos la isla Robinson Crusoe a través de experiencias únicas: cabalgatas por paisajes de gran belleza, senderismo entre bosques de helechos gigantes y especies endémicas, buceo y snorkel en aguas de extraordinaria biodiversidad, y navegaciones que revelan acantilados, bahías y rincones inaccesibles por tierra. Cada aventura permite descubrir la historia, la naturaleza y el espíritu de una de las islas más fascinantes del mundo.'),
      image: cmsEntries.exploraciones?.image || 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80',
    },
    atardeceres: {
      title: (isEn && cmsEntries.atardeceres?.nav_title_en) || cmsEntries.atardeceres?.nav_title || (isEn ? 'Oceanfront Sunsets' : 'Atardeceres Frente al Mar'),
      nav_description: (isEn && cmsEntries.atardeceres?.nav_description_en) || cmsEntries.atardeceres?.nav_description || (isEn ? 'Prime location in Cumberland Bay to witness breathtaking sunsets as twilight illuminates the Pacific ocean.' : 'Ubicación privilegiada en Bahía Cumberland para contemplar la caída del sol sobre el océano.'),
      day: cmsEntries.atardeceres?.day || 'Horizonte Infinito',
      location: cmsEntries.atardeceres?.location || 'Frente al Mar (Bahía Cumberland)',
      coordinates: cmsEntries.atardeceres?.coordinates || '33°38\' S, 78°50\' W',
      wind: cmsEntries.atardeceres?.wind || 'Calma',
      temp: cmsEntries.atardeceres?.temp || '14°C Ext',
      text: (isEn && cmsEntries.atardeceres?.text_en) || cmsEntries.atardeceres?.text || (isEn ? 'From Rincón de Navegantes, the Pacific Ocean becomes an everyday spectacle. Its prime waterfront vantage provides unforgettable sunsets.' : 'Desde Rincón de Navegantes, el océano se convierte en parte del paisaje cotidiano. Su ubicación privilegiada frente al mar permite contemplar atardeceres inolvidables, mientras el cielo cambia de color y el sol se pierde en el horizonte. Un escenario único para descansar, compartir y dejarse envolver por la inmensidad de Robinson Crusoe.'),
      image: cmsEntries.atardeceres?.image || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80',
    },
  };

  const [currentPhotoIndex, setCurrentPhotoIndex] = React.useState<number>(0);

  const images = [
    {
      url: '/lodge/lodge-terraza-quincho.jpg',
      title: 'Terraza & Quincho Panorámico',
      location: 'Lodge Rincón de Navegantes • Vista al Mar',
      desc: 'Terraza techada de madera noble con vista frontal al mar y bahía Cumberland, ideal para asados y encuentros al aire libre.',
    },
    {
      url: '/lodge/lodge-suite-panoramica.jpg',
      title: 'Suite Panorámica con Vista al Océano',
      location: 'Cabina Principal • Revestimientos en Madera',
      desc: 'Cama matrimonial con amplio ventanal panorámico, gaveteros integrados de madera y vista directa al horizonte del Pacífico.',
    },
    {
      url: '/lodge/lodge-habitacion-velero.jpg',
      title: 'Habitación Náutica con Altillo',
      location: 'Cabina 2 • Inspiración Isleña',
      desc: 'Espacio de gran altura con cama baja y altillo, decoración marinera artesanal, ventanales altos y luz natural.',
    },
    {
      url: '/lodge/lodge-habitacion-individual.jpg',
      title: 'Habitación Luminosa Frente al Mar',
      location: 'Cabina 3 • Confort y Calidez',
      desc: 'Habitación independiente con cama de descanso, escritorio plegable de madera noble y vista directa a la costanera marina.',
    },
    {
      url: '/lodge/lodge-bano-privado.jpg',
      title: 'Baño Privado en Suite',
      location: '4 Cabinas con Baño Privado',
      desc: 'Baño completo independiente con tocador de madera, espejo amplio, ducha y diseño contemporáneo para cada habitación.',
    },
    {
      url: '/rincon-de-navegantes.jpg',
      title: 'Lodge Rincón de Navegantes',
      location: 'Uberlindo Andaur 222 • Robinson Crusoe',
      desc: 'Refugio boutique frente al mar diseñado para albergar hasta 11 pasajeros en 4 cabinas privadas con baño en suite.',
    },
  ];

  return (
    <div className="bg-white text-slate-900 min-h-screen">
      
      {/* HERO SECTION */}
      <section className="relative h-[70vh] sm:h-[80vh] flex items-end justify-start overflow-hidden">
        {isMediaVideo(lodgeInfo.media_url) ? (
          <video
            src={normalizeExternalMediaUrl(lodgeInfo.media_url)}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <img
            src={normalizeExternalMediaUrl(lodgeInfo.media_url) || "/rincon-de-navegantes.jpg"}
            alt={lodgeInfo.title || "Lodge Rincón de Navegantes"}
            className="absolute inset-0 w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = getMediaFallbackUrl(lodgeInfo.media_url) || "/rincon-de-navegantes.jpg";
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-transparent" />
        
        {/* Navigation Overlays */}
        <div className="absolute top-6 left-6 sm:left-10 z-20">
          <button
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 bg-slate-950/60 hover:bg-slate-950/80 backdrop-blur-md text-white font-semibold px-4 py-2.5 rounded-xl border border-white/10 transition shadow-lg text-xs cursor-pointer min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4 text-white" />
            <span>{t('Volver a Inicio', 'Back to Home')}</span>
          </button>
        </div>

        {/* Sernatur Official Circular Badge */}
        <div className="absolute top-5 sm:top-6 right-6 sm:right-10 z-20 pointer-events-auto">
          <div className="group relative flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full bg-white shadow-2xl border-2 border-white/90 p-1 sm:p-1.5 transition-all duration-300 hover:scale-105 hover:shadow-blue-900/20">
            <img
              src="/sernatur-circular.png"
              alt="Servicio Turístico Registrado Sernatur"
              className="w-full h-full object-contain rounded-full select-none"
            />
          </div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 sm:px-10 pb-8 sm:pb-12 space-y-3.5">
          <h1 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight drop-shadow-md">
            {lodgeInfo.title || t('Lodge Rincón de Navegantes', 'Rincón de Navegantes Lodge')}
          </h1>
          <p className="text-slate-200 text-xs sm:text-sm font-normal leading-relaxed max-w-2xl opacity-90 drop-shadow-sm">
            {lodgeInfo.body_text || t('Ubicado justo frente al mar en la Bahía Cumberland. Diseñado en torno a 4 cabinas independientes con baño privado cada una y vista al océano para hasta 11 pasajeros, amplio quincho, terraza y expediciones exclusivas.', 'Located right on the oceanfront in Cumberland Bay. Designed around 4 independent en-suite oceanview cabins for up to 11 guests, spacious quincho, terrace, and exclusive expeditions.')}
          </p>
          <div className="pt-2">
            <button
              onClick={() => {
                if (rooms.length > 0) setSelectedRoomId(rooms[0].id);
                setShowBookingModal(true);
              }}
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-950 font-extrabold px-6 py-3 rounded-xl transition-all shadow-xl text-xs sm:text-sm border border-white/90 cursor-pointer hover:scale-[1.02]"
            >
              <BedDouble className="w-4 h-4 text-slate-950" />
              <span>{t('Reservar Habitación en el Lodge', 'Book Room at the Lodge')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* TECH SPECS GRID (3D FLIPS ON CLICK) */}
      <section className="py-16 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 sm:px-10">
          {/* Tech Specs Cards in a Single Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 max-w-5xl mx-auto">
            
            {/* Card 1: NORTE / CABINAS */}
            <div
              onClick={() => toggleFlip('suites')}
              className="relative h-48 w-full cursor-pointer select-none"
              style={{ perspective: '1000px' }}
            >
              <div
                className="w-full h-full duration-700"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: flipped['suites'] ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              >
                {/* Front */}
                <div
                  className="absolute inset-0 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center justify-center space-y-2 hover:shadow-md hover:border-emerald-900/40 hover:shadow-emerald-900/5 transition-all duration-300"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <div className="w-11 h-11 rounded-full bg-slate-50 flex items-center justify-center relative border border-slate-200 shadow-inner">
                    <Home className="w-4.5 h-4.5 text-emerald-800 relative z-10" />
                    <Compass className="w-9 h-9 text-emerald-800/10 absolute" />
                  </div>
                  <div>
                    <span className="text-slate-400 text-[8px] uppercase font-bold tracking-widest block">{t('NORTE / HABITACIONES', 'NORTH / ROOMS')}</span>
                    <span className="text-base font-bold text-slate-900 block mt-0.5">{rooms.length} {t('Habitaciones', 'Rooms')}</span>
                    <span className="text-slate-500 text-[10px] block">{t('Baño Privado & Vista al Mar', 'Private Bath & Ocean View')}</span>
                  </div>
                  <span className="text-[8px] text-emerald-800 font-bold tracking-wider pt-1 animate-pulse uppercase">{t('Click para detalle', 'Click for details')}</span>
                </div>

                {/* Back */}
                <div
                  className="absolute inset-0 bg-white p-3.5 sm:p-4 rounded-2xl border-2 border-emerald-800/50 shadow-md flex flex-col items-center text-center justify-between text-slate-800"
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                >
                  <span className="text-emerald-850 text-[9px] font-bold uppercase tracking-wider block">{t('Distribución de Cabinas', 'Cabin Distribution')}</span>

                  <ul className="text-slate-700 text-[8.5px] sm:text-[9px] leading-snug space-y-1 text-left px-1 w-full max-w-[195px]">
                    {rooms.map((r) => (
                      <li key={r.id} className="flex items-start gap-1.5">
                        <span className="text-emerald-800 font-bold leading-none mt-0.5">•</span>
                        <span><strong>{r.room_name}</strong> ({r.room_type}, {r.max_pax} pax)</span>
                      </li>
                    ))}
                  </ul>

                  <span className="text-[8px] text-emerald-850/60 font-mono uppercase">{t('Volver ➔', 'Back ➔')}</span>
                </div>
              </div>
            </div>

            {/* Card 2: OESTE / CAPACIDAD */}
            <div
              onClick={() => toggleFlip('capacidad')}
              className="relative h-48 w-full cursor-pointer select-none"
              style={{ perspective: '1000px' }}
            >
              <div
                className="w-full h-full duration-700"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: flipped['capacidad'] ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              >
                {/* Front */}
                <div
                  className="absolute inset-0 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center justify-center space-y-2 hover:shadow-md hover:border-emerald-900/40 hover:shadow-emerald-900/5 transition-all duration-300"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <div className="w-11 h-11 rounded-full bg-slate-50 flex items-center justify-center relative border border-slate-200 shadow-inner">
                    <Users className="w-4.5 h-4.5 text-emerald-800 relative z-10" />
                    <Compass className="w-9 h-9 text-emerald-800/10 absolute" />
                  </div>
                  <div>
                    <span className="text-slate-400 text-[8px] uppercase font-bold tracking-widest block">{t('OESTE / CAPACIDAD', 'WEST / CAPACITY')}</span>
                    <span className="text-base font-bold text-slate-900 block mt-0.5">{t('Hasta', 'Up to')} {rooms.reduce((acc, r) => acc + (r.max_pax || 2), 0)} {t('Pasajeros', 'Guests')}</span>
                    <span className="text-slate-500 text-[10px] block">{t('Exclusividad total', 'Total exclusivity')}</span>
                  </div>
                  <span className="text-[8px] text-emerald-800 font-bold tracking-wider pt-1 animate-pulse uppercase">{t('Click para detalle', 'Click for details')}</span>
                </div>

                {/* Back */}
                <div
                  className="absolute inset-0 bg-white p-5 rounded-2xl border-2 border-emerald-800/50 shadow-md flex flex-col items-center text-center justify-center space-y-2 text-slate-800"
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                >
                  <span className="text-emerald-850 text-[9px] font-bold uppercase tracking-wider">{t('Aforo Exclusivo', 'Exclusive Capacity')}</span>
                  <p className="text-slate-600 text-[10px] leading-relaxed max-w-[180px] mx-auto">
                    {t('Capacidad máxima para una estadía íntima, conectada con el entorno y en absoluta tranquilidad isleña.', 'Maximum capacity for an intimate stay in absolute island serenity.')}
                  </p>
                  <span className="text-[8px] text-emerald-850/60 font-mono pt-1 uppercase">{t('Volver ➔', 'Back ➔')}</span>
                </div>
              </div>
            </div>

            {/* Card 3: SUR / UBICACIÓN */}
            <div
              onClick={() => toggleFlip('ubicacion')}
              className="relative h-48 w-full cursor-pointer select-none"
              style={{ perspective: '1000px' }}
            >
              <div
                className="w-full h-full duration-700"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: flipped['ubicacion'] ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              >
                {/* Front */}
                <div
                  className="absolute inset-0 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center justify-center space-y-2 hover:shadow-md hover:border-emerald-900/40 hover:shadow-emerald-900/5 transition-all duration-300"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <div className="w-11 h-11 rounded-full bg-slate-50 flex items-center justify-center relative border border-slate-200 shadow-inner">
                    <MapPin className="w-4.5 h-4.5 text-emerald-800 relative z-10" />
                    <Compass className="w-9 h-9 text-emerald-800/10 absolute" />
                  </div>
                  <div>
                    <span className="text-slate-400 text-[8px] uppercase font-bold tracking-widest block">{t('SUR / UBICACIÓN', 'SOUTH / LOCATION')}</span>
                    <span className="text-base font-bold text-slate-900 block mt-0.5">Robinson Crusoe</span>
                    <span className="text-slate-500 text-[10px] block">Uberlindo Andaur 222</span>
                  </div>
                  <span className="text-[8px] text-emerald-800 font-bold tracking-wider pt-1 animate-pulse uppercase">{t('Click para detalle', 'Click for details')}</span>
                </div>

                {/* Back */}
                <div
                  className="absolute inset-0 bg-white p-5 rounded-2xl border-2 border-emerald-800/50 shadow-md flex flex-col items-center text-center justify-center space-y-2 text-slate-800"
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                >
                  <span className="text-emerald-850 text-[9px] font-bold uppercase tracking-wider">{t('Isla Robinson Crusoe', 'Robinson Crusoe Island')}</span>
                  <p className="text-slate-600 text-[10px] leading-relaxed max-w-[180px] mx-auto">
                    {t('Ubicación privilegiada en primera línea de mar en Uberlindo Andaur 222, Bahía Cumberland, con vistas panorámicas al océano.', 'Privileged beachfront location at Uberlindo Andaur 222, Cumberland Bay, with panoramic ocean views.')}
                  </p>
                  <span className="text-[8px] text-emerald-850/60 font-mono pt-1 uppercase">{t('Volver ➔', 'Back ➔')}</span>
                </div>
              </div>
            </div>

            {/* Card 4: ESTE / ESPACIOS & QUINCHO */}
            <div
              onClick={() => toggleFlip('conectividad')}
              className="relative h-48 w-full cursor-pointer select-none"
              style={{ perspective: '1000px' }}
            >
              <div
                className="w-full h-full duration-700"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: flipped['conectividad'] ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              >
                {/* Front */}
                <div
                  className="absolute inset-0 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center justify-center space-y-2 hover:shadow-md hover:border-emerald-900/40 hover:shadow-emerald-900/5 transition-all duration-300"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <div className="w-11 h-11 rounded-full bg-slate-50 flex items-center justify-center relative border border-slate-200 shadow-inner">
                    <UtensilsCrossed className="w-4.5 h-4.5 text-emerald-800 relative z-10" />
                    <Compass className="w-9 h-9 text-emerald-800/10 absolute" />
                  </div>
                  <div>
                    <span className="text-slate-400 text-[8px] uppercase font-bold tracking-widest block">{t('ESTE / ESPACIOS & CONECTIVIDAD', 'EAST / SPACES & CONNECTIVITY')}</span>
                    <span className="text-base font-bold text-slate-900 block mt-0.5">{t('Quincho & Starlink', 'Grill & Starlink')}</span>
                    <span className="text-slate-500 text-[10px] block">{t('Terraza • Internet Satelital', 'Terrace • Satellite Internet')}</span>
                  </div>
                  <span className="text-[8px] text-emerald-800 font-bold tracking-wider pt-1 animate-pulse uppercase">{t('Click para detalle', 'Click for details')}</span>
                </div>

                {/* Back */}
                <div
                  className="absolute inset-0 bg-white p-4 sm:p-5 rounded-2xl border-2 border-emerald-800/50 shadow-md flex flex-col items-center text-center justify-center space-y-2 text-slate-800"
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                >
                  <span className="text-emerald-850 text-[9px] font-bold uppercase tracking-wider">{t('Espacios & Conectividad', 'Spaces & Connectivity')}</span>
                  <p className="text-slate-600 text-[9.5px] sm:text-[10px] leading-relaxed max-w-[190px] mx-auto">
                    {t('Amplio quincho para cocinar y compartir, terraza con vista panorámica, jardines con naturaleza endémica e Internet Satelital Starlink 24/7.', 'Spacious quincho grill, oceanview terrace, endemic gardens, and 24/7 Starlink satellite internet.')}
                  </p>
                  <span className="text-[8px] text-emerald-850/60 font-mono pt-1 uppercase">{t('Volver ➔', 'Back ➔')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FICHA TÉCNICA OFICIAL DEL LODGE / TECHNICAL SPECIFICATIONS MATRIX */}
      <section className="py-16 bg-slate-50 border-t border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 sm:px-10">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="text-emerald-850 font-bold text-xs uppercase tracking-widest bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-800/15 inline-flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-emerald-800" />
              <span>{t('Ficha Técnica Oficial • Isla Robinson Crusoe', 'Official Technical Sheet • Robinson Crusoe Island')}</span>
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
              {t('Detalle y Especificaciones del Lodge Rincón de Navegantes', 'Details & Specifications of Rincón de Navegantes Lodge')}
            </h2>
            <p className="text-slate-600 text-sm max-w-xl mx-auto">
              {t('Refugio boutique frente al mar de 4 cabinas independientes con baño privado, amplio quincho, terraza y exploraciones exclusivas.', 'Boutique oceanfront retreat with 4 independent en-suite cabins, expansive quincho, terrace, and bespoke adventures.')}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {/* Box 1: Ubicación & Emplazamiento */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-800">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-lg text-slate-900">{t('Ubicación & Entorno', 'Location & Environment')}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{t('Emplazamiento privilegiado', 'Privileged location')}</p>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700 pt-2 border-t border-slate-100">
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Dirección:', 'Address:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">Uberlindo Andaur 222</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Posición:', 'Position:')}</span>
                  <span className="font-bold text-emerald-700 text-right whitespace-nowrap">{t('Frente al mar', 'Beachfront')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Destino:', 'Destination:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">Isla Robinson Crusoe</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Archipiélago:', 'Archipelago:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">Juan Fernández</span>
                </li>
              </ul>
            </div>

            {/* Box 2: Cabinas & Capacidad */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-800">
                <Home className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-lg text-slate-900">{t('Cabinas & Capacidad', 'Cabins & Capacity')}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{t('Hasta 11 Pasajeros', 'Up to 11 Guests')}</p>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700 pt-2 border-t border-slate-100">
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Total Cabinas:', 'Total Cabins:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">{t('4 Independientes', '4 Independent')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('3 Cabinas:', '3 Cabins:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">{t('Hasta 3 pax c/u', 'Up to 3 pax each')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('1 Cabina:', '1 Cabin:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">{t('Hasta 2 pax', 'Up to 2 pax')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Baños:', 'Bathrooms:')}</span>
                  <span className="font-bold text-emerald-800 text-right whitespace-nowrap">{t('Privado en c/u', 'Private in each')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Vista:', 'View:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">{t('Directa al Océano', 'Direct Ocean View')}</span>
                </li>
              </ul>
            </div>

            {/* Box 3: Espacios Comunes & Quincho */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-800">
                <UtensilsCrossed className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-lg text-slate-900">{t('Quincho & Espacios', 'Quincho & Spaces')}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{t('Encuentros al aire libre', 'Outdoor gatherings')}</p>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700 pt-2 border-t border-slate-100">
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Amplio Quincho:', 'Spacious Quincho:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">{t('Cocina & Encuentros', 'Cooking & Gathering')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Terraza:', 'Terrace:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">{t('Frente al océano', 'Oceanfront')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Jardines:', 'Gardens:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">{t('Jardines Endémicos', 'Endemic Gardens')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Internet Satelital:', 'Satellite Internet:')}</span>
                  <span className="font-bold text-emerald-700 text-right flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Starlink 24/7
                  </span>
                </li>
              </ul>
            </div>

            {/* Box 4: Exploraciones Exclusivas */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-800">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-lg text-slate-900">{t('Exploraciones Exclusivas', 'Exclusive Explorations')}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{t('Guiadas por expertos locales', 'Guided by local experts')}</p>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700 pt-2 border-t border-slate-100">
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Cabalgatas:', 'Horseback Riding:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">{t('Rutas Panorámicas', 'Scenic Trails')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Senderismo:', 'Hiking:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">{t('Bosques & Endémicos', 'Native Forests')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Buceo & Snorkel:', 'Diving & Snorkel:')}</span>
                  <span className="font-bold text-blue-900 text-right whitespace-nowrap">{t('Biodiversidad Marina', 'Marine Biodiversity')}</span>
                </li>
                <li className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 shrink-0 whitespace-nowrap">{t('Navegación:', 'Boat Tours:')}</span>
                  <span className="font-bold text-slate-900 text-right whitespace-nowrap">{t('Acantilados & Bahías', 'Cliffs & Bays')}</span>
                </li>
              </ul>
            </div>

          </div>
        </div>
      </section>

      {/* CHARACTERISTICS & AMENITIES (CAPTAIN'S LOGBOOK INTERACTIVE DASHBOARD) */}
      <section className="py-20 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-6 sm:px-10">
          
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-emerald-800 font-bold text-xs uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full border border-emerald-800/10">
              {t('Arquitectura & Vida en Tierra', 'Architecture & Life on Land')}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 leading-tight mt-3">
              {t('Detalles y Relatos del Refugio', 'Chronicles & Stories of the Sanctuary')}
            </h2>
            <p className="text-slate-500 text-sm mt-2">
              {t('Explora las particularidades de nuestro santuario insular y las vivencias de naturaleza prístina en la indómita Isla Robinson Crusoe.', 'Explore the nuances of our island sanctuary and encounters with pristine nature on wild Robinson Crusoe Island.')}
            </p>
          </div>

          {/* Mobile Fast-Switch Feature Pills (< lg) */}
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar mb-4">
            {[
              { id: 'arquitectura' as const, label: t('Arquitectura', 'Architecture'), icon: Home },
              { id: 'quincho' as const, label: t('Quincho & Asados', 'Quincho & BBQ'), icon: UtensilsCrossed },
              { id: 'exploraciones' as const, label: t('Exploraciones', 'Expeditions'), icon: Compass },
              { id: 'atardeceres' as const, label: t('Atardeceres', 'Sunsets'), icon: Sun },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = selectedFeature === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedFeature(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 border cursor-pointer active:scale-95 ${
                    isActive
                      ? 'bg-emerald-800 border-emerald-700 text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-200' : 'text-slate-500'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            
            {/* Left Column: Logbook (5 cols) */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="flex-1 bg-white border border-slate-200 rounded-3xl shadow-sm hover:shadow-md transition-shadow duration-300 p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
                {/* Background watermark */}
                <Compass className="w-48 h-48 text-slate-50 absolute -right-16 -bottom-16 pointer-events-none" />
                
                <div className="space-y-6 relative z-10">
                  {/* Logbook Header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <span className="font-mono text-[10px] uppercase font-bold tracking-widest text-slate-400">
                      Lodge Chronicle
                    </span>
                    <span className="font-mono text-[10px] uppercase font-black tracking-widest text-emerald-800 animate-pulse">
                      • {currentDateFormatted}
                    </span>
                  </div>

                  {/* Logbook Meta Tags */}
                  <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100 font-mono text-[10px] text-slate-600">
                    <div className="space-y-1">
                      <span className="text-slate-400 uppercase text-[8px] tracking-wider block">{t('Zona', 'Zone')}</span>
                      <span className="font-bold text-slate-800 block truncate">{logbookEntries[selectedFeature].location}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-slate-400 uppercase text-[8px] tracking-wider block">{t('Coordenadas', 'Coordinates')}</span>
                      <span className="font-bold text-slate-800 block truncate">{logbookEntries[selectedFeature].coordinates}</span>
                    </div>
                    <div className="space-y-1 border-t border-slate-200/60 pt-2">
                      <span className="text-slate-400 uppercase text-[8px] tracking-wider block">{t('Viento Promedio', 'Average Wind')}</span>
                      <span className="font-bold text-slate-800 block">{logbookEntries[selectedFeature].wind}</span>
                    </div>
                    <div className="space-y-1 border-t border-slate-200/60 pt-2">
                      <span className="text-slate-400 uppercase text-[8px] tracking-wider block">{t('Temp. Promedio', 'Average Temp')}</span>
                      <span className="font-bold text-slate-800 block">{logbookEntries[selectedFeature].temp}</span>
                    </div>
                  </div>

                  {/* Entry Content */}
                  <div className="space-y-3">
                    <h3 className="font-serif font-bold text-xl text-slate-900">
                      {logbookEntries[selectedFeature].title}
                    </h3>
                    <p className="text-slate-655 text-xs sm:text-sm leading-relaxed font-sans font-light">
                      {logbookEntries[selectedFeature].text}
                    </p>
                  </div>
                </div>

                {/* Miniature Snapshot */}
                <div className="mt-8 pt-6 border-t border-slate-100 relative z-10 flex items-center gap-3">
                  <img
                    src={normalizeExternalMediaUrl(logbookEntries[selectedFeature].image)}
                    alt="Lodge preview"
                    className="w-14 h-14 rounded-xl object-cover border border-slate-200 shadow-inner"
                  />
                  <div className="font-mono text-[9px] uppercase tracking-wider text-slate-400">
                    {t('Snapshot Santuario', 'Sanctuary Snapshot')}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Dynamic Feature selector cards (7 cols) */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-4">
              
              {/* Feature 1: Arquitectura */}
              <div
                onClick={() => setSelectedFeature('arquitectura')}
                onMouseEnter={() => setSelectedFeature('arquitectura')}
                className={`p-6 rounded-2xl border cursor-pointer transition-all duration-300 flex items-start gap-4 ${
                  selectedFeature === 'arquitectura'
                    ? 'border-emerald-800 bg-emerald-50/10 shadow-md translate-x-1'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-all duration-300 ${
                  selectedFeature === 'arquitectura' ? 'bg-emerald-800 border-emerald-700 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                }`}>
                  <Home className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-base text-slate-900">{logbookEntries.arquitectura.title}</h4>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    {logbookEntries.arquitectura.nav_description}
                  </p>
                </div>
              </div>

              {/* Feature 2: Quincho */}
              <div
                onClick={() => setSelectedFeature('quincho')}
                onMouseEnter={() => setSelectedFeature('quincho')}
                className={`p-6 rounded-2xl border cursor-pointer transition-all duration-300 flex items-start gap-4 ${
                  selectedFeature === 'quincho'
                    ? 'border-emerald-800 bg-emerald-50/10 shadow-md translate-x-1'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-all duration-300 ${
                  selectedFeature === 'quincho' ? 'bg-emerald-800 border-emerald-700 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                }`}>
                  <UtensilsCrossed className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-base text-slate-900">{logbookEntries.quincho.title}</h4>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    {logbookEntries.quincho.nav_description}
                  </p>
                </div>
              </div>

              {/* Feature 3: Exploraciones */}
              <div
                onClick={() => setSelectedFeature('exploraciones')}
                onMouseEnter={() => setSelectedFeature('exploraciones')}
                className={`p-6 rounded-2xl border cursor-pointer transition-all duration-300 flex items-start gap-4 ${
                  selectedFeature === 'exploraciones'
                    ? 'border-emerald-800 bg-emerald-50/10 shadow-md translate-x-1'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-all duration-300 ${
                  selectedFeature === 'exploraciones' ? 'bg-emerald-800 border-emerald-700 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                }`}>
                  <Compass className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-base text-slate-900">{logbookEntries.exploraciones.title}</h4>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    {logbookEntries.exploraciones.nav_description}
                  </p>
                </div>
              </div>

              {/* Feature 4: Atardeceres */}
              <div
                onClick={() => setSelectedFeature('atardeceres')}
                onMouseEnter={() => setSelectedFeature('atardeceres')}
                className={`p-6 rounded-2xl border cursor-pointer transition-all duration-300 flex items-start gap-4 ${
                  selectedFeature === 'atardeceres'
                    ? 'border-emerald-800 bg-emerald-50/10 shadow-md translate-x-1'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-all duration-300 ${
                  selectedFeature === 'atardeceres' ? 'bg-emerald-800 border-emerald-700 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                }`}>
                  <Sun className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-base text-slate-900">{logbookEntries.atardeceres.title}</h4>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    {logbookEntries.atardeceres.nav_description}
                  </p>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* PHOTO GALLERY VIEWER IN PLACE OF TOUR */}
      <section className="py-20 bg-slate-50 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 space-y-12">
          
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-900/10 border border-emerald-900/20 text-emerald-800 text-xs font-semibold uppercase tracking-wider">
              <Compass className="w-3.5 h-3.5 text-emerald-950 animate-[spin_30s_linear_infinite]" />
              <span>{t('Galería Fotográfica del Lodge', 'Lodge Photo Gallery')}</span>
            </span>
            <h3 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900">
              {t('Espacios y Habitaciones', 'Spaces and Rooms')}
            </h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              {t('Fotografías reales del Lodge Rincón de Navegantes en la Isla Robinson Crusoe: terraza con quincho exterior, suites panorámicas, habitaciones náuticas y baños en suite frente al mar.', 'Authentic photography of Rincón de Navegantes Lodge on Robinson Crusoe Island: outdoor quincho terrace, panoramic suites, nautical rooms, and oceanfront en-suite bathrooms.')}
            </p>
          </div>

          {/* Main Photo Gallery Container */}
          <div className="relative w-full max-w-5xl mx-auto h-[550px] rounded-3xl overflow-hidden border border-slate-200 shadow-2xl bg-slate-950 flex flex-col justify-between group">
            {/* The Active Photo Image */}
            <div className="absolute inset-0 w-full h-full">
              <img
                src={images[currentPhotoIndex].url}
                alt={images[currentPhotoIndex].title}
                className="w-full h-full object-cover transition-all duration-700 ease-in-out scale-100"
              />
              {/* Soft luxury overlay vignette */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-black/40 pointer-events-none" />
            </div>

            {/* Top Bar HUD */}
            <div className="relative z-20 w-full p-5 sm:p-6 flex justify-between items-center pointer-events-none">
              <div className="bg-slate-900/85 border border-slate-800/60 backdrop-blur-md px-4 py-2 rounded-xl text-white/95 font-mono text-[10px] sm:text-xs tracking-wider uppercase flex items-center gap-2 select-none shadow-md">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{t('Lodge Cumberland • Foto', 'Cumberland Lodge • Photo')} 0{currentPhotoIndex + 1} {t('de', 'of')} 0{images.length}</span>
              </div>
              <div className="bg-slate-900/85 border border-slate-800/60 backdrop-blur-md px-4 py-2 rounded-xl text-emerald-300 font-mono text-[10px] sm:text-xs tracking-wider select-none shadow-md hidden sm:flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{images[currentPhotoIndex].location || 'Robinson Crusoe'}</span>
              </div>
            </div>

            {/* Left & Right Slider Controls */}
            <div className="absolute inset-y-0 left-0 right-0 flex items-center justify-between px-4 sm:px-6 pointer-events-none z-20">
              <button
                type="button"
                onClick={() => setCurrentPhotoIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1))}
                className="w-12 h-12 rounded-full bg-slate-900/80 hover:bg-slate-900 border border-white/20 text-white backdrop-blur-md flex items-center justify-center transition-all duration-200 pointer-events-auto hover:scale-105 active:scale-95 shadow-xl cursor-pointer"
                aria-label="Foto anterior"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPhotoIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1))}
                className="w-12 h-12 rounded-full bg-slate-900/80 hover:bg-slate-900 border border-white/20 text-white backdrop-blur-md flex items-center justify-center transition-all duration-200 pointer-events-auto hover:scale-105 active:scale-95 shadow-xl cursor-pointer"
                aria-label="Foto siguiente"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Bottom Caption Strip & Thumbnail Dots */}
            <div className="relative z-20 w-full p-5 sm:p-7 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
              <div className="space-y-1 max-w-xl text-left">
                <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest block font-bold">
                  {images[currentPhotoIndex].location}
                </span>
                <h4 className="font-serif font-bold text-lg sm:text-2xl text-white">
                  {images[currentPhotoIndex].title}
                </h4>
                <p className="text-slate-300 text-xs sm:text-sm font-light leading-relaxed line-clamp-2">
                  {images[currentPhotoIndex].desc}
                </p>
              </div>

              {/* Dots Selector */}
              <div className="flex items-center gap-2 self-center sm:self-end bg-slate-900/70 border border-slate-800/80 backdrop-blur-md p-2 rounded-full">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentPhotoIndex(idx)}
                    className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                      currentPhotoIndex === idx
                        ? 'w-7 bg-white shadow-xs'
                        : 'w-2.5 bg-white/30 hover:bg-white/60'
                    }`}
                    aria-label={`Ver foto ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* PHOTO GALLERY */}
      <section className="py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 space-y-12">
          
          <div className="text-center space-y-2">
            <span className="text-emerald-800 font-bold text-xs uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full border border-emerald-800/10">
              {t('Galería Fotográfica Exclusiva', 'Exclusive Photo Gallery')}
            </span>
            <h3 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900">
              {t('Espacios y Momentos en el Refugio', 'Spaces & Moments at the Refuge')}
            </h3>
            <p className="text-slate-500 text-xs sm:text-sm max-w-lg mx-auto">
              {t('Deslice horizontalmente para recorrer las vistas exclusivas del lodge. Haga clic en cualquier imagen para abrir el visualizador interactivo en pantalla completa.', 'Slide horizontally to browse exclusive views of the lodge. Click any image to open full-screen interactive viewer.')}
            </p>
          </div>

          {/* Self-contained CSS styles for hiding scrollbar */}
          <style>{`
            .no-scrollbar::-webkit-scrollbar {
              display: none;
            }
          `}</style>

          {/* Carousel Container */}
          <div className="relative group/carousel px-4">
            {/* Left navigation arrow button */}
            <button
              onClick={() => scrollGallery('left')}
              className="absolute -left-2 sm:-left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/95 border border-slate-200 shadow-md flex items-center justify-center text-slate-800 hover:bg-slate-50 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer focus:outline-none opacity-0 group-hover/carousel:opacity-100 focus:opacity-100"
              aria-label="Anterior"
            >
              <ChevronLeft className="w-6 h-6 text-slate-700" />
            </button>

            {/* Right navigation arrow button */}
            <button
              onClick={() => scrollGallery('right')}
              className="absolute -right-2 sm:-right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/95 border border-slate-200 shadow-md flex items-center justify-center text-slate-800 hover:bg-slate-50 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer focus:outline-none opacity-0 group-hover/carousel:opacity-100 focus:opacity-100"
              aria-label="Siguiente"
            >
              <ChevronRight className="w-6 h-6 text-slate-700" />
            </button>

            {/* Scrollable strip */}
            <div
              ref={scrollRef}
              className="flex gap-4 sm:gap-6 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-4"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {images.map((img, idx) => (
                <div
                  key={idx}
                  onClick={() => setFullscreenIndex(idx)}
                  className="w-full sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] shrink-0 snap-start cursor-pointer group/card focus:outline-none"
                >
                  <div className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm group-hover/card:shadow-md transition-all duration-300 flex flex-col h-full">
                    {/* Visual container */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                      <img
                        src={img.url}
                        alt={img.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                      />
                      <div className="absolute inset-0 bg-slate-950/5 opacity-0 group-hover/card:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                        <div className="bg-white/90 backdrop-blur-sm text-slate-900 text-xs font-bold px-4 py-2 rounded-xl shadow-md border border-slate-200 flex items-center gap-1.5 transform translate-y-2 group-hover/card:translate-y-0 transition-transform duration-300">
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Ampliar Vista</span>
                        </div>
                      </div>
                    </div>

                    {/* Metadata detail */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-2">
                      <div className="space-y-1">
                        <h4 className="font-serif font-bold text-base text-slate-900 group-hover/card:text-emerald-800 transition-colors">
                          {img.title}
                        </h4>
                        <p className="text-slate-600 text-xs leading-relaxed font-sans line-clamp-2">
                          {img.desc}
                        </p>
                      </div>
                      <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block pt-2 border-t border-slate-100">
                        Lodge Rincón de Navegantes
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Lightbox full-screen modal */}
      {fullscreenIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-lg flex items-center justify-center p-4 sm:p-6 select-none animate-[fadeIn_0.2s_ease-out] cursor-pointer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFullscreenIndex(null);
          }}
        >
          {/* Close trigger button */}
          <button
            onClick={() => setFullscreenIndex(null)}
            className="absolute top-6 right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer z-30 focus:outline-none"
            aria-label="Cerrar visor"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="w-full max-w-7xl h-full flex flex-col justify-between py-6 space-y-6">
            
            {/* Main view strip container */}
            <div className="flex-1 grid lg:grid-cols-12 gap-8 items-center justify-center min-h-0">
              
              {/* Left Column: Image & Navigation (8 cols) */}
              <div className="lg:col-span-8 h-full flex items-center justify-between gap-4 relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setFullscreenIndex((prev) => (prev !== null ? (prev - 1 + images.length) % images.length : null));
                  }}
                  className="w-12 h-12 rounded-full bg-white/10 border border-white/5 flex items-center justify-center text-white hover:bg-white/20 active:scale-90 transition-all duration-200 cursor-pointer focus:outline-none shrink-0 z-20"
                  aria-label="Imagen anterior"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>

                <div
                  className="flex-1 flex items-center justify-center h-full max-h-[50vh] lg:max-h-[55vh] overflow-hidden p-2"
                  onClick={() => setFullscreenIndex(null)}
                >
                  <img
                    src={images[fullscreenIndex].url}
                    alt={images[fullscreenIndex].title}
                    className="max-w-full max-h-full object-contain rounded-xl shadow-2xl border border-white/10 animate-[zoomIn_0.3s_ease-out]"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setFullscreenIndex((prev) => (prev !== null ? (prev + 1) % images.length : null));
                  }}
                  className="w-12 h-12 rounded-full bg-white/10 border border-white/5 flex items-center justify-center text-white hover:bg-white/20 active:scale-90 transition-all duration-200 cursor-pointer focus:outline-none shrink-0 z-20"
                  aria-label="Siguiente imagen"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>

              {/* Right Column: Narrative Detail Panel (4 cols) */}
              <div className="lg:col-span-4 flex flex-col justify-center text-left h-full">
                <div className="bg-slate-900/60 border border-white/10 backdrop-blur-md rounded-2xl p-6 space-y-4 shadow-xl">
                  <div className="space-y-1">
                    <span className="font-mono text-[9px] text-emerald-400 uppercase tracking-widest block font-bold">
                      Especificación de Espacio
                    </span>
                    <h4 className="font-serif font-bold text-base sm:text-lg text-white">
                      {images[fullscreenIndex].title}
                    </h4>
                  </div>
                  <p className="text-slate-300 text-xs sm:text-sm leading-relaxed font-sans">
                    {images[fullscreenIndex].desc}
                  </p>
                  <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>Categoría: Santuario Insular</span>
                    <span className="text-emerald-400 font-bold uppercase tracking-wider">Juan Fernández Lodge</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Thumbnails HUD */}
            <div className="space-y-4">
              {/* Image counter */}
              <div className="text-center font-mono text-[10px] text-slate-400 uppercase tracking-widest">
                Foto {fullscreenIndex + 1} de {images.length}
              </div>

              {/* Thumbnail cards strip */}
              <div className="flex justify-center items-center gap-2 sm:gap-3 overflow-x-auto max-w-lg mx-auto py-2">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setFullscreenIndex(idx)}
                    className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all duration-300 shrink-0 cursor-pointer ${
                      fullscreenIndex === idx ? 'border-emerald-500 scale-105 shadow-md shadow-emerald-500/20' : 'border-white/20 hover:border-white/50 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.title}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RESERVATION CTA */}
      <section className="py-20 bg-slate-950 border-t border-slate-900 text-center relative overflow-hidden">
        <div className="absolute w-[500px] h-[500px] rounded-full bg-emerald-500/5 -top-64 left-1/2 -translate-x-1/2 blur-[120px]" />
        
        <div className="max-w-4xl mx-auto px-6 relative z-10 space-y-6 text-white">
          <h3 className="font-serif text-3xl sm:text-5xl font-bold text-white leading-tight">
            ¿Listo para Vivir la Experiencia Robinson Crusoe?
          </h3>
          <p className="text-slate-300 text-sm sm:text-lg max-w-2xl mx-auto">
            Selecciona una de nuestras 4 exclusivas habitaciones con vista al mar y asegura tu estadía directamente mediante transferencia bancaria.
          </p>
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => {
                if (rooms.length > 0) setSelectedRoomId(rooms[0].id);
                setShowBookingModal(true);
              }}
              className="inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-8 py-4 rounded-xl transition shadow-xl text-sm min-h-[48px] cursor-pointer"
            >
              <BedDouble className="w-4 h-4 text-slate-950" />
              <span>Reservar Habitación en el Lodge</span>
            </button>
            <a
              href={`https://wa.me/56981312920?text=${encodeURIComponent('Hola, me gustaría comunicarme con un Concierge de Yates Chile para consultar sobre estadías en el Lodge y excursiones.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold px-6 py-4 rounded-xl transition text-sm min-h-[48px] cursor-pointer border border-slate-700"
            >
              <Home className="w-4 h-4 text-slate-300" />
              <span>Consultar con Concierge</span>
            </a>
          </div>
        </div>
      </section>

      {/* BOOKING MODAL */}
      {showBookingModal && (
        <div
          className="fixed inset-0 z-50 bg-[#060B14]/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn cursor-pointer"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowBookingModal(false);
              setBookingSuccess(null);
              setBookingError(null);
              setModalStep(1);
              setAcceptPolicies(false);
            }
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-xl w-full bg-white sm:rounded-3xl rounded-t-3xl border-t sm:border border-slate-200/90 p-5 sm:p-8 shadow-[0_25px_70px_rgba(11,25,44,0.35)] space-y-6 max-h-[92vh] overflow-y-auto text-slate-800 cursor-default"
          >
            {/* Mobile Drag Indicator */}
            <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto sm:hidden -mt-1 mb-3" />

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#0B192C]/80 block">Lodge Rincón de Navegantes</span>
                <h4 className="font-serif text-xl sm:text-2xl font-bold text-[#0B192C]">Reserva de Estadía & Excursiones</h4>
              </div>
              <button
                onClick={() => {
                  setShowBookingModal(false);
                  setBookingSuccess(null);
                  setBookingError(null);
                  setModalStep(1);
                  setAcceptPolicies(false);
                }}
                className="text-slate-400 hover:text-[#0B192C] transition p-2 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingSuccess ? (
              <div className="bg-[#F8FAFC] border border-slate-200/90 rounded-2xl p-6 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-[#0B192C] mx-auto" />
                <h5 className="font-serif text-xl font-bold text-[#0B192C]">¡Solicitud de Reserva Registrada!</h5>
                <div className="bg-white p-3.5 rounded-xl font-mono text-[#0B192C] text-xs border border-slate-200 shadow-sm">
                  Código de Reserva: <strong className="text-[#0B192C] text-sm tracking-wider font-bold">{bookingSuccess.code}</strong>
                </div>

                <div className="bg-amber-50 border border-amber-200/90 rounded-xl p-3.5 text-left text-xs text-amber-950 space-y-1 shadow-2xs">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Habitación sujeta a confirmación de abono (50%)</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-800 font-normal">
                    Tu solicitud ha quedado registrada en espera de pago. La habitación <strong>solo quedará formalmente asegurada y bloqueada en el calendario</strong> una vez recibido y conciliado el <strong>abono del 50%</strong>.
                  </p>
                </div>
                
                {/* Breakdown */}
                <div className="text-left bg-white p-4 rounded-xl space-y-2 text-xs text-slate-700 border border-slate-200 shadow-2xs">
                  <span className="font-bold text-[#0B192C] uppercase text-[10px] tracking-wider block">
                    Resumen de tu Estadía
                  </span>
                  <div className="flex justify-between">
                    <span>Habitación Asignada:</span>
                    <strong className="text-[#0B192C]">{bookingSuccess.roomName}</strong>
                  </div>
                  {bookingSuccess.subtotal != null && (
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal (Neto):</span>
                      <span className="font-mono">${bookingSuccess.subtotal.toLocaleString('es-CL')} CLP</span>
                    </div>
                  )}
                  {bookingSuccess.excursionsTotal > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>Excursiones Adicionales:</span>
                      <strong>+${bookingSuccess.excursionsTotal.toLocaleString('es-CL')} CLP</strong>
                    </div>
                  )}
                  {bookingSuccess.iva != null && (
                    <div className="flex justify-between text-slate-600">
                      <span>IVA / VAT (19%):</span>
                      <span className="font-mono">${bookingSuccess.iva.toLocaleString('es-CL')} CLP</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-slate-100 text-[#0B192C] font-bold">
                    <span>Total General:</span>
                    <span>${bookingSuccess.total.toLocaleString('es-CL')} CLP</span>
                  </div>
                </div>

                <div className="text-left bg-white p-4 rounded-xl space-y-2 text-xs text-slate-700 border border-slate-200 shadow-2xs">
                  <span className="font-bold text-[#0B192C] uppercase text-[10px] tracking-wider block">
                    Datos para Transferencia Bancaria
                  </span>
                  <div><strong>Pie Requerido (50%):</strong> ${bookingSuccess.deposit.toLocaleString('es-CL')} CLP</div>
                  <div><strong>Banco:</strong> Banco de Chile</div>
                  <div><strong>Titular:</strong> Yates Chile SpA</div>
                  <div><strong>RUT:</strong> 77.892.341-K</div>
                  <div><strong>Cuenta Corriente:</strong> Nº 00-123456-78</div>
                  <div><strong>Email Comprobantes:</strong> pagos@yateschile.cl</div>
                </div>
                
                <p className="text-[11px] text-slate-500">
                  Nuestro concierge validará el comprobante de transferencia y te enviará el voucher oficial de check-in a tu correo.
                </p>
                <button
                  onClick={() => {
                    setShowBookingModal(false);
                    setBookingSuccess(null);
                    setModalStep(1);
                    setAcceptPolicies(false);
                  }}
                  className="w-full bg-[#0B192C] hover:bg-[#182C4A] text-white font-bold py-3.5 rounded-xl text-xs transition shadow-md shadow-[#0B192C]/15 cursor-pointer"
                >
                  Entendido, Finalizar
                </button>
              </div>
            ) : (
              <div>
                {/* Step Indicators */}
                <div className="flex items-center justify-between mb-6 px-2">
                  <div className={`flex items-center gap-2 text-xs font-semibold ${modalStep === 1 ? 'text-[#0B192C]' : 'text-slate-400'}`}>
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs transition ${modalStep === 1 ? 'bg-[#0B192C] text-white font-bold shadow-sm' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}>1</span>
                    <span>Habitación</span>
                  </div>
                  <div className="h-0.5 w-8 bg-slate-200" />
                  <div className={`flex items-center gap-2 text-xs font-semibold ${modalStep === 2 ? 'text-[#0B192C]' : 'text-slate-400'}`}>
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs transition ${modalStep === 2 ? 'bg-[#0B192C] text-white font-bold shadow-sm' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}>2</span>
                    <span>Excursiones</span>
                  </div>
                  <div className="h-0.5 w-8 bg-slate-200" />
                  <div className={`flex items-center gap-2 text-xs font-semibold ${modalStep === 3 ? 'text-[#0B192C]' : 'text-slate-400'}`}>
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs transition ${modalStep === 3 ? 'bg-[#0B192C] text-white font-bold shadow-sm' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}>3</span>
                    <span>Confirmación</span>
                  </div>
                </div>

                {bookingError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-xl flex items-center gap-2 text-xs mb-4">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{bookingError}</span>
                  </div>
                )}

                {/* STEP 1: DATES & ROOM */}
                {modalStep === 1 && (() => {
                  const hasDates = Boolean(checkIn && checkOut);
                  const hasAvailableRoom = hasDates
                    ? rooms.some((r) => !isRoomBookedForRange(r.id, checkIn, checkOut) && paxCount <= (r.max_pax ?? 3))
                    : true;

                  return (
                    <div className="space-y-4">
                      <LodgeDateRangePicker
                        checkIn={checkIn}
                        checkOut={checkOut}
                        onCheckInChange={(newDate) => {
                          setCheckIn(newDate);
                          if (bookingError) setBookingError(null);
                        }}
                        onCheckOutChange={(newDate) => {
                          setCheckOut(newDate);
                          if (bookingError) setBookingError(null);
                        }}
                        isDateDisabled={isDateFullyBooked}
                      />

                      {/* NO ROOMS AVAILABLE ALERT */}
                      {hasDates && !hasAvailableRoom && (
                        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/90 text-rose-900 text-xs flex items-start gap-2.5 animate-fadeIn">
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <span className="font-bold block text-rose-950">Todas las habitaciones están ocupadas en estas fechas</span>
                            <span className="text-[11px] text-rose-800 leading-relaxed block">
                              No hay disponibilidad entre el {checkIn} y el {checkOut}. Por favor selecciona otro rango de fechas en el calendario o contáctanos con nuestro Concierge para alternativas.
                            </span>
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-600 block mb-1">
                          Cantidad de Pasajeros ({paxCount} {paxCount === 1 ? 'huésped' : 'huéspedes'})
                        </label>
                        <div className="flex items-center gap-2">
                          {[1, 2, 3].map((num) => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => {
                                setPaxCount(num);
                                if (num > 2 && selectedRoomId === 'room-1') {
                                  setSelectedRoomId('room-2');
                                }
                              }}
                              className={`flex-1 py-2.5 text-xs font-bold rounded-xl border transition cursor-pointer ${
                                paxCount === num
                                  ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-sm'
                                  : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {num} {num === 1 ? 'Pasajero' : 'Pasajeros'}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 mb-2">
                          <label className="text-[10px] uppercase font-bold text-slate-600 block">
                            {t('Selecciona tu Habitación en el Lodge', 'Select Your Room at the Lodge')}
                          </label>
                          <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[10.5px] text-slate-500 font-medium">
                            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{t('Tarifas sin impuestos. Estos se calculan al confirmar.', 'Rates without taxes. These are calculated at confirmation.')}</span>
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {rooms.map((r) => {
                            const isOversized = paxCount > (r.max_pax ?? 3);
                            const isOccupied = hasDates ? isRoomBookedForRange(r.id, checkIn, checkOut) : false;
                            const isSelectable = !isOversized && !isOccupied;
                            const isSelected = selectedRoomId === r.id;

                            return (
                              <button
                                key={r.id}
                                type="button"
                                disabled={!isSelectable}
                                onClick={() => {
                                  if (isSelectable) {
                                    setSelectedRoomId(r.id);
                                    if (bookingError) setBookingError(null);
                                  }
                                }}
                                className={`p-3.5 rounded-2xl border text-left transition relative ${
                                  isOccupied
                                    ? 'opacity-60 border-rose-200 bg-rose-50/40 cursor-not-allowed'
                                    : isOversized
                                    ? 'opacity-40 border-slate-200 bg-slate-100 cursor-not-allowed'
                                    : isSelected
                                    ? 'bg-[#0B192C]/5 border-[#0B192C] ring-2 ring-[#0B192C]/15 shadow-sm cursor-pointer'
                                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70 cursor-pointer'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-[#0B192C]">{r.room_name}</span>
                                  <span className="text-[10px] text-[#0B192C] font-mono font-bold">
                                    ${getRoomNightlyRate(r, paxCount).toLocaleString('es-CL')}/noche
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-500 mt-1">
                                  {r.max_pax === 2 ? 'Matrimonial / Doble (Máx 2 pax)' : 'Triple con vista al mar (Máx 3 pax)'}
                                </p>
                                {isOccupied && (
                                  <span className="inline-flex items-center gap-1.5 text-[9px] text-rose-700 font-bold bg-rose-100/90 px-2 py-0.5 rounded-md mt-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                                    No disponible en estas fechas
                                  </span>
                                )}
                                {isOversized && !isOccupied && (
                                  <span className="text-[9px] text-rose-600 font-semibold block mt-1">
                                    Excede capacidad para {paxCount} pax
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={hasDates && !hasAvailableRoom}
                        onClick={() => {
                          if (!checkIn || !checkOut) {
                            setBookingError('Por favor selecciona las fechas de Check-in y Check-out.');
                            return;
                          }
                          const now = new Date();
                          const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
                          if (checkIn < localToday) {
                            setBookingError('La fecha de Check-in no puede ser anterior a la fecha de hoy.');
                            return;
                          }
                          if (checkIn >= checkOut) {
                            setBookingError('La fecha de Check-out debe ser posterior al Check-in.');
                            return;
                          }
                          const nights = calculateStayNights(checkIn, checkOut);
                          if (nights > 30) {
                            setBookingError('La estadía máxima en línea es de 30 noches. Para estadías prolongadas, consulta con nuestro Concierge.');
                            return;
                          }
                          if (!selectedRoomId) {
                            setBookingError('Por favor selecciona una habitación disponible.');
                            return;
                          }
                          if (isRoomBookedForRange(selectedRoomId, checkIn, checkOut)) {
                            setBookingError('La habitación seleccionada no está disponible en las fechas elegidas. Por favor selecciona otra habitación.');
                            return;
                          }
                          setBookingError(null);
                          setModalStep(2);
                        }}
                        className={`w-full font-bold py-3.5 rounded-xl text-xs transition flex items-center justify-center gap-2 mt-4 shadow-lg ${
                          hasDates && !hasAvailableRoom
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                            : 'bg-[#0B192C] hover:bg-[#182C4A] text-white shadow-[#0B192C]/15 cursor-pointer'
                        }`}
                      >
                        <span>Siguiente: Personalizar con Excursiones</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })()}

                {/* STEP 2: OPTIONAL EXCURSIONS */}
                {modalStep === 2 && (
                  <div className="space-y-4">
                    <div className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                      <div className="text-[11px] text-slate-700">
                        <span className="text-slate-500 block text-[9px] uppercase font-bold">Estadía Seleccionada:</span>
                        {checkIn} ➔ {checkOut} <span className="text-[#0B192C] font-semibold">({calculateStayNights(checkIn, checkOut)} {calculateStayNights(checkIn, checkOut) === 1 ? 'noche' : 'noches'})</span>
                      </div>
                      <span className="text-[10px] bg-[#0B192C]/10 text-[#0B192C] border border-[#0B192C]/15 px-2 py-0.5 rounded-md font-semibold">
                        {paxCount} {paxCount === 1 ? 'Pasajero' : 'Pasajeros'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h5 className="text-xs font-bold text-[#0B192C] flex items-center gap-1.5">
                        <Compass className="w-4 h-4 text-[#0B192C]" />
                        <span>Agrega Excursiones a tu Estadía (Opcional)</span>
                      </h5>
                      <p className="text-[10px] text-slate-500">
                        Solo disponibles para huéspedes del Lodge durante las fechas de su reserva.
                      </p>
                    </div>

                    <div className="space-y-2.5 max-h-[40vh] overflow-y-auto pr-1">
                      {catalogExcursions.filter((service) => service.is_active !== false).map((service) => {
                        const existing = selectedExcursions.find((item) => item.service.id === service.id);
                        return (
                          <div
                            key={service.id}
                            className={`p-3 rounded-xl border transition ${
                              existing
                                ? 'bg-[#0B192C]/5 border-[#0B192C]/40 ring-1 ring-[#0B192C]/20'
                                : 'bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              {service.image_url && (
                                <img
                                  src={normalizeExternalMediaUrl(service.image_url)}
                                  alt={service.name}
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = '/rincon-de-navegantes.jpg';
                                  }}
                                  className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-200"
                                />
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-[#0B192C] leading-snug">{service.name}</span>
                                  <span className="text-xs font-mono text-[#0B192C] font-semibold shrink-0">
                                    ${service.price_clp.toLocaleString('es-CL')} CLP
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">{service.description}</p>
                              </div>
                            </div>
                            
                            <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                              {existing ? (
                                <div className="flex items-center gap-2 w-full justify-between">
                                  <div className="flex items-center gap-2">
                                    <label className="text-[9px] text-slate-500 font-bold uppercase">Día:</label>
                                    <input
                                      type="date"
                                      min={checkIn}
                                      max={checkOut}
                                      value={existing.date}
                                      onChange={(e) => {
                                        const newDate = e.target.value;
                                        setSelectedExcursions((prev) =>
                                          prev.map((it) => (it.service.id === service.id ? { ...it, date: newDate } : it))
                                        );
                                      }}
                                      className="bg-[#F8FAFC] border border-slate-200 rounded-lg px-2 py-1 text-[11px] text-[#0B192C]"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedExcursions((prev) => prev.filter((it) => it.service.id !== service.id));
                                    }}
                                    className="text-rose-500 hover:text-rose-700 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Quitar</span>
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedExcursions((prev) => [
                                      ...prev,
                                      { service, date: checkIn || '', pax: paxCount },
                                    ]);
                                  }}
                                  className="text-[#0B192C] hover:text-[#182C4A] hover:underline text-[10px] font-bold flex items-center gap-1 ml-auto cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Agregar a mi estadía</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setModalStep(1)}
                        className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3.5 rounded-xl text-xs transition border border-slate-200 cursor-pointer"
                      >
                        Atrás
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalStep(3)}
                        className="flex-2 bg-[#0B192C] hover:bg-[#182C4A] text-white font-bold py-3.5 rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-[#0B192C]/15 cursor-pointer"
                      >
                        <span>Siguiente: Datos de Contacto</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: CONTACT & CONFIRMATION */}
                {modalStep === 3 && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!guestName || !guestEmail || !guestPhone) {
                        setBookingError('Por favor completa todos los campos de contacto requeridos.');
                        return;
                      }
                      if (!acceptPolicies) {
                        setBookingError('Debes aceptar las políticas de reserva del lodge para continuar.');
                        return;
                      }
                      setBookingLoading(true);
                      setBookingError(null);

                      const room = rooms.find((r) => r.id === selectedRoomId);
                      const nights = calculateStayNights(checkIn, checkOut);
                      const roomSubtotal = getRoomNightlyRate(room, paxCount) * nights;
                      const excursionsSubtotal = selectedExcursions.reduce((acc, it) => acc + it.service.price_clp * it.pax, 0);
                      const netTotal = roomSubtotal + excursionsSubtotal;
                      const ivaAmount = Math.round(netTotal * 0.19);
                      const grandTotal = netTotal + ivaAmount;

                      const excursionsNote = selectedExcursions.length > 0
                        ? `\nExcursiones seleccionadas: ` + selectedExcursions.map(e => `${e.service.name} (${e.date}, ${e.pax} pax)`).join(', ')
                        : '';

                      const res = await createBooking({
                        roomId: selectedRoomId,
                        guestName,
                        guestEmail,
                        guestPhone,
                        guestRutPassport: guestRut,
                        checkIn,
                        checkOut,
                        paxCount,
                        totalAmount: grandTotal,
                        notes: `Reserva web${excursionsNote}`,
                      });

                      setBookingLoading(false);
                      if (res.success && res.bookingCode) {
                        setBookingSuccess({
                          code: res.bookingCode,
                          deposit: Math.round(grandTotal * 0.5),
                          total: grandTotal,
                          subtotal: netTotal,
                          iva: ivaAmount,
                          roomName: room?.room_name || 'Habitación Lodge',
                          excursionsTotal: excursionsSubtotal,
                        });

                        // Trigger automated Brevo Lodge emails (Guest & Admin)
                        emailService.sendLodgeBookingEmails({
                          lodgeName: lodgeInfo.title || 'Lodge Rincón de Navegantes',
                          fullName: guestName,
                          email: guestEmail,
                          phone: guestPhone,
                          checkIn: checkIn,
                          checkOut: checkOut,
                          guestsCount: paxCount,
                          cabinType: room?.room_name || 'Habitación Lodge',
                          notes: excursionsNote || undefined,
                        }).catch((emailErr) => console.warn('Could not dispatch lodge booking emails:', emailErr));
                      } else {
                        setBookingError(res.error || 'Error al procesar la reserva.');
                      }
                    }}
                    className="space-y-4 text-xs"
                  >
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-600 block mb-1">Nombre Completo</label>
                      <input
                        type="text"
                        autoComplete="name"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Ej: Sebastián Errázuriz"
                        className="w-full min-h-[44px] bg-[#F8FAFC] hover:bg-slate-100/60 focus:bg-white border border-slate-200/90 rounded-xl px-3.5 py-2 text-[#0B192C] focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 text-xs transition"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-600 block mb-1">Correo Electrónico</label>
                        <input
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          placeholder="nombre@email.com"
                          className="w-full min-h-[44px] bg-[#F8FAFC] hover:bg-slate-100/60 focus:bg-white border border-slate-200/90 rounded-xl px-3.5 py-2 text-[#0B192C] focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 text-xs transition"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-600 block mb-1">Teléfono / WhatsApp</label>
                        <input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(formatPhone(e.target.value))}
                          placeholder="+56 9 1234 5678"
                          className="w-full min-h-[44px] bg-[#F8FAFC] hover:bg-slate-100/60 focus:bg-white border border-slate-200/90 rounded-xl px-3.5 py-2 text-[#0B192C] focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 text-xs transition"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-600 block mb-1">RUT o Pasaporte (Opcional)</label>
                      <input
                        type="text"
                        autoCapitalize="characters"
                        value={guestRut}
                        onChange={(e) => setGuestRut(formatRut(e.target.value))}
                        placeholder="12.345.678-9"
                        className="w-full min-h-[44px] bg-[#F8FAFC] hover:bg-slate-100/60 focus:bg-white border border-slate-200/90 rounded-xl px-3.5 py-2 text-[#0B192C] focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 text-xs transition"
                      />
                    </div>

                    {/* Cost Breakdown */}
                    <div className="bg-[#F8FAFC] p-4 rounded-xl border border-slate-200 space-y-2 text-slate-700">
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">
                        {t('Desglose de la Inversión', 'Investment Breakdown')}
                      </span>
                      {(() => {
                        const room = rooms.find((r) => r.id === selectedRoomId);
                        const nights = calculateStayNights(checkIn, checkOut);
                        const roomSubtotal = getRoomNightlyRate(room, paxCount) * nights;
                        const excursionsSubtotal = selectedExcursions.reduce((acc, it) => acc + it.service.price_clp * it.pax, 0);
                        const netTotal = roomSubtotal + excursionsSubtotal;
                        const ivaAmount = Math.round(netTotal * 0.19);
                        const grandTotal = netTotal + ivaAmount;

                        return (
                          <>
                            <div className="flex justify-between text-xs">
                              <span>Estadía {nights} {nights === 1 ? 'noche' : 'noches'} ({room?.room_name || 'Lodge'}):</span>
                              <span className="font-mono text-[#0B192C] font-semibold">${roomSubtotal.toLocaleString('es-CL')} CLP</span>
                            </div>
                            {selectedExcursions.map((ex, idx) => (
                              <div key={idx} className="flex justify-between text-[11px] text-amber-700 pl-2">
                                <span>+ {ex.service.name} ({ex.date}):</span>
                                <span className="font-mono">${(ex.service.price_clp * ex.pax).toLocaleString('es-CL')} CLP</span>
                              </div>
                            ))}
                            <div className="flex justify-between text-xs text-slate-600 pt-0.5">
                              <span>IVA / VAT (19%):</span>
                              <span className="font-mono font-medium text-slate-700">${ivaAmount.toLocaleString('es-CL')} CLP</span>
                            </div>
                            <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-[#0B192C] text-sm">
                              <span>Total General:</span>
                              <span className="text-[#0B192C] font-mono text-base font-bold">${grandTotal.toLocaleString('es-CL')} CLP</span>
                            </div>
                            <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                              <span>Pie para Confirmar (50%):</span>
                              <span className="text-[#0B192C] font-mono font-semibold">${Math.round(grandTotal * 0.5).toLocaleString('es-CL')} CLP</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    {/* Checkbox Aceptación Políticas de Reserva */}
                    <div className="pt-1">
                      <label className="flex items-start gap-2.5 cursor-pointer select-none text-slate-600 text-xs">
                        <input
                          type="checkbox"
                          checked={acceptPolicies}
                          onChange={(e) => {
                            setAcceptPolicies(e.target.checked);
                            if (bookingError) setBookingError(null);
                          }}
                          className="mt-0.5 w-4 h-4 min-w-[16px] min-h-[16px] shrink-0 accent-[#0B192C] cursor-pointer rounded border border-slate-300 transition"
                        />
                        <span className="text-xs text-slate-600 leading-snug">
                          He leído y acepto las{' '}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              setShowPoliciesModal(true);
                            }}
                            className="text-[#0B192C] font-bold underline hover:text-[#182C4A] cursor-pointer inline-flex items-center gap-0.5"
                          >
                            políticas de reserva del lodge
                          </button>
                          .
                        </span>
                      </label>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setModalStep(2)}
                        className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3.5 rounded-xl text-xs transition border border-slate-200 cursor-pointer"
                      >
                        Atrás
                      </button>
                      <button
                        type="submit"
                        disabled={bookingLoading || !acceptPolicies}
                        className={`flex-2 py-3.5 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-2 shadow-lg ${
                          acceptPolicies && !bookingLoading
                            ? 'bg-[#0B192C] hover:bg-[#182C4A] text-white cursor-pointer shadow-[#0B192C]/15 hover:scale-[1.005] active:scale-[0.995]'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none border border-slate-200'
                        }`}
                      >
                        {bookingLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Registrando...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Confirmar Solicitud de Reserva</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL DE POLÍTICAS DE RESERVA DEL LODGE */}
      {showPoliciesModal && (
        <div
          className="fixed inset-0 z-60 bg-[#060B14]/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPoliciesModal(false);
          }}
        >
          <div className={`bg-white rounded-3xl shadow-2xl ${hasPolicyPdf ? 'max-w-4xl w-full h-[88vh] max-h-[92vh]' : 'max-w-xl w-full max-h-[85vh]'} flex flex-col relative text-slate-800 border border-slate-200 overflow-hidden animate-scaleIn`}>
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-[#F8FAFC]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#0B192C] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ShieldCheck className="w-5 h-5 text-sky-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif font-bold text-base sm:text-lg text-[#0B192C] tracking-tight truncate">
                      Políticas de Reserva del Lodge
                    </h3>
                    {hasPolicyPdf && (
                      <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        <FileText className="w-3 h-3" />
                        <span>PDF Oficial</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    Lodge Rincón de Navegantes — Cabo de Hornos
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {hasPolicyPdf && (
                  <a
                    href={directPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                    title="Abrir PDF en pestaña nueva"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
                    <span className="hidden sm:inline">Pantalla Completa</span>
                  </a>
                )}
                <button
                  onClick={() => setShowPoliciesModal(false)}
                  className="text-slate-400 hover:text-slate-900 p-2 rounded-full hover:bg-slate-100 transition cursor-pointer"
                  title="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            {hasPolicyPdf ? (
              <div className="flex-1 w-full bg-slate-100/60 p-2 sm:p-4 overflow-hidden flex flex-col">
                <iframe
                  src={embedPdfUrl}
                  className="w-full h-full rounded-2xl border border-slate-200/80 bg-white shadow-xs"
                  title="Documento de Políticas de Reserva del Lodge en PDF"
                />
              </div>
            ) : (
              <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs text-slate-600 leading-relaxed text-left">
                <div className="space-y-1">
                  <h4 className="font-bold text-[#0B192C] text-xs uppercase tracking-wider">
                    1. Garantía y Abono de Reserva (Pie)
                  </h4>
                  <p>
                    Para confirmar y asegurar su reserva en el lodge, se solicita el abono del <strong>50% del total presupuestado</strong> vía transferencia bancaria. La habitación queda formalmente bloqueada y reservada una vez validado dicho abono por nuestro equipo.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-[#0B192C] text-xs uppercase tracking-wider">
                    2. Saldo Restante y Liquidación
                  </h4>
                  <p>
                    El 50% restante del valor de la estadía y excursiones contratadas deberá ser cancelado antes de su llegada o directamente durante el Check-in en las dependencias del Lodge.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-[#0B192C] text-xs uppercase tracking-wider">
                    3. Horarios de Check-in & Check-out
                  </h4>
                  <p>
                    <strong>Check-in:</strong> Desde las 15:00 hrs.<br />
                    <strong>Check-out:</strong> Hasta las 11:00 hrs.<br />
                    En caso de requerir horarios especiales por itinerario de vuelos o navegación por el Canal Beagle, se deberá coordinar previamente con nuestro equipo de Concierge.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-[#0B192C] text-xs uppercase tracking-wider">
                    4. Políticas de Cancelación y Reprogramación
                  </h4>
                  <p>
                    • <strong>Más de 15 días antes del ingreso:</strong> Permite reprogramar la estadía sin penalización dentro de la misma temporada, o solicitar reembolso con un cargo administrativo del 15%.<br />
                    • <strong>Menos de 15 días o No-show:</strong> El abono inicial (50%) no es reembolsable debido a los costos logísticos y al bloqueo exclusivo de habitaciones en territorio austral.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-[#0B192C] text-xs uppercase tracking-wider">
                    5. Excursiones y Condiciones Meteorológicas
                  </h4>
                  <p>
                    Dada la naturaleza geográfica y climática de la Región de Magallanes y Cabo de Hornos, las excursiones marítimas y terrestres están supeditadas a las directrices de la Autoridad Marítima (DIRECTEMAR) y criterios de seguridad náutica. En caso de suspensión por condiciones climáticas adversas, la actividad será reprogramada o sustituida por otra experiencia equivalente.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-[#0B192C] text-xs uppercase tracking-wider">
                    6. Conservación del Territorio Austral
                  </h4>
                  <p>
                    Exigimos un estricto compromiso con el cuidado de los ecosistemas prístinos australes, respetando senderos habilitados y la fauna y flora nativa de la reserva.
                  </p>
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 bg-[#F8FAFC] flex items-center justify-between gap-3">
              {hasPolicyPdf ? (
                <a
                  href={directPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-sky-700 hover:text-sky-900 font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar Documento</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowPoliciesModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition cursor-pointer"
                >
                  Cerrar
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setAcceptPolicies(true);
                  setShowPoliciesModal(false);
                  if (bookingError) setBookingError(null);
                }}
                className="px-5 py-2.5 bg-[#0B192C] hover:bg-[#182C4A] text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-md shadow-[#0B192C]/10"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Entendido y Aceptar Políticas</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

