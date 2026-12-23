import React from 'react';
import { motion } from 'framer-motion';
import { Users, Minus, Plus, Calendar, ArrowRight, Clock, CheckCircle2 } from 'lucide-react';
import type { PricingConditionsSectionData } from '../../../types/brochure';
import {
  getExpeditionAvailableSpots,
  isExpeditionSoldOut,
  type PublicExpedition,
} from '../../../services/expeditionService';
import {
  EditorialHeadline,
  RichTextSegments,
  SectionEyebrow,
  SectionFooterBar,
  WhatsAppIcon,
} from '../EditorialPrimitives';

interface PricingConditionsSectionProps {
  data: PricingConditionsSectionData;
  websiteDisplay: string;
  guests: number;
  onChangeGuests: (next: number) => void;
  linkedDepartures: PublicExpedition[];
  selectedDeparture: PublicExpedition | null;
  onSelectDeparture: (id: string) => void;
  usdReferencePerPax?: number;
  onOpenBookingModal: (startStep?: 1 | 2) => void;
  onConsultWhatsapp: () => void;
}

const formatClp = (amount: number) => `$${Math.round(amount).toLocaleString('es-CL')}`;
const formatUsd = (amount: number) => `US$ ${Math.round(amount).toLocaleString('es-CL')}`;

export const PricingConditionsSection: React.FC<PricingConditionsSectionProps> = ({
  data,
  websiteDisplay,
  guests,
  onChangeGuests,
  linkedDepartures,
  selectedDeparture,
  onSelectDeparture,
  usdReferencePerPax,
  onOpenBookingModal,
  onConsultWhatsapp,
}) => {
  const hasLiveDeparture = Boolean(selectedDeparture);
  const availableSpots = selectedDeparture ? getExpeditionAvailableSpots(selectedDeparture) : 0;
  const soldOut = selectedDeparture ? isExpeditionSoldOut(selectedDeparture) : false;
  const departureTotalSlots = selectedDeparture?.totalSlots || data.maxGuests;

  // When a live departure exists in Supabase: official CLP + optional USD reference.
  // When no departure is published yet: show USD only (per user specification).
  const liveClpPerPax =
    selectedDeparture && selectedDeparture.pricePerPaxClp > 0
      ? selectedDeparture.pricePerPaxClp
      : 0;
  const showDualClpAndUsd = hasLiveDeparture && liveClpPerPax > 0;

  const effectiveUsdPerPax =
    usdReferencePerPax && usdReferencePerPax > 0
      ? usdReferencePerPax
      : data.usdReferenceAmount || data.priceAmount;

  const effectiveMaxGuests = hasLiveDeparture
    ? soldOut
      ? 1
      : Math.max(1, Math.min(departureTotalSlots, availableSpots))
    : data.maxGuests;

  const clampedGuests = Math.max(1, Math.min(effectiveMaxGuests, guests));

  const primaryPerPax = showDualClpAndUsd ? liveClpPerPax : effectiveUsdPerPax;
  const primaryTotal = primaryPerPax * clampedGuests;
  const primaryDeposit = Math.round((primaryTotal * data.depositPercent) / 100);
  const primaryBalance = primaryTotal - primaryDeposit;

  const usdTotal = effectiveUsdPerPax * clampedGuests;
  const usdDeposit = Math.round((usdTotal * data.depositPercent) / 100);
  const usdBalance = usdTotal - usdDeposit;

  const formatPrimary = (val: number) =>
    showDualClpAndUsd ? `${formatClp(val)} CLP` : formatUsd(val);

  return (
    <section
      id={data.id}
      data-brochure-section={data.id}
      className="relative overflow-hidden"
    >
      {/* Desktop: 50/50 split (Policies Left #ECECE7 | Pricing Right #0D1C2E)
          Mobile: Pricing Top -> Photographic Peak Divider -> Policies Bottom (faithful to Vertical PDF p.07) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[auto] lg:min-h-[88vh]">
        {/* DARK PRICING PANEL (Top on Mobile, Right on Desktop) */}
        <div className="relative order-1 lg:order-2 lg:col-span-6 bg-[#0d1c2e] text-white px-6 sm:px-10 lg:px-14 xl:px-16 py-14 sm:py-16 flex flex-col justify-between overflow-hidden">
          {/* Subtle Vegvisir watermark in top-right corner */}
          <img
            src="/vegvisir-emblem-white.webp"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-12 -right-12 w-72 h-72 sm:w-80 sm:h-80 object-contain opacity-[0.06]"
          />

          <div className="relative z-10">
            <SectionEyebrow text={data.pricingEyebrow} theme="dark" />

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.4 }}
              className="mt-4"
            >
              <EditorialHeadline
                light={data.pricingTitleLight}
                bold={data.pricingTitleBold}
                inline
                theme="dark"
                sizeClass="text-3xl sm:text-4xl xl:text-[2.65rem]"
              />
            </motion.div>

            {/* Primary Rate Block (CLP + Ref. USD when live departure exists; USD only otherwise) */}
            <div className="border-y border-white/15 py-7 my-7">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="brochure-display-black text-4xl sm:text-5xl xl:text-[3.75rem] text-white leading-none tracking-tight">
                  {showDualClpAndUsd ? formatClp(liveClpPerPax) : formatUsd(effectiveUsdPerPax)}
                </p>
                {showDualClpAndUsd && (
                  <span className="text-xs sm:text-sm font-semibold tracking-[0.22em] uppercase text-white/65">
                    CLP
                  </span>
                )}
              </div>

              {showDualClpAndUsd && effectiveUsdPerPax > 0 && (
                <p className="text-xs sm:text-sm font-medium tracking-[0.14em] uppercase text-[#c8a97e] mt-2.5">
                  Ref. {formatUsd(effectiveUsdPerPax)} USD · {data.priceSubtitle}
                </p>
              )}

              {!showDualClpAndUsd && (
                <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#c8a97e] mt-3">
                  {data.priceSubtitle}
                </p>
              )}

              <p className="text-sm text-white/75 leading-relaxed mt-2.5 max-w-md">
                {data.priceDescription}
              </p>
            </div>

            {/* Steps 01–03 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-5">
              {data.steps.map((step) => (
                <div
                  key={step.number}
                  className="border-l border-[#c8a97e]/55 pl-4 flex items-start gap-3.5"
                >
                  <span className="brochure-display-black text-xl text-[#c8a97e] leading-none pt-0.5 shrink-0">
                    {step.number}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-white">
                      {step.title}
                    </p>
                    <p className="text-xs sm:text-sm text-white/72 mt-1 leading-relaxed">
                      <RichTextSegments
                        segments={step.description}
                        boldClassName="font-semibold text-white"
                      />
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Live Departure Selector + Booking Simulator */}
            <div className="mt-8 p-5 rounded-2xl bg-white/[0.04] border border-[#c8a97e]/30 backdrop-blur-xs space-y-4">
              {/* Live Departures from Supabase (when linked) */}
              {hasLiveDeparture && selectedDeparture && (
                <div className="pb-3.5 border-b border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#c8a97e] shrink-0" />
                      <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/80">
                        {linkedDepartures.length > 1 ? 'Selecciona tu fecha de zarpe' : 'Próximo zarpe confirmado'}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-[0.14em] uppercase ${
                        soldOut
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                      }`}
                    >
                      {soldOut ? (
                        <>
                          <Clock className="w-3 h-3" />
                          <span>Salida Completa</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>
                            {availableSpots} {availableSpots === 1 ? 'cupo disponible' : 'cupos disponibles'} de {departureTotalSlots}
                          </span>
                        </>
                      )}
                    </span>
                  </div>

                  {linkedDepartures.length > 1 ? (
                    <div className="flex flex-wrap gap-2">
                      {linkedDepartures.map((dep) => {
                        const depSpots = getExpeditionAvailableSpots(dep);
                        const depSoldOut = depSpots <= 0;
                        const isSelected = dep.id === selectedDeparture.id;
                        return (
                          <button
                            key={dep.id}
                            type="button"
                            onClick={() => onSelectDeparture(dep.id)}
                            className={`px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                              isSelected
                                ? 'bg-[#c8a97e]/20 border-[#c8a97e] text-white'
                                : 'bg-[#081320]/70 border-white/15 text-white/75 hover:border-white/35'
                            }`}
                          >
                            <p className="text-[11px] font-semibold">
                              {dep.startDate} – {dep.endDate}
                            </p>
                            <p className="text-[10px] text-[#c8a97e] mt-0.5">
                              {depSoldOut ? 'Lista de espera' : `${depSpots} ${depSpots === 1 ? 'cupo' : 'cupos'}`}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs sm:text-sm font-medium text-white">
                      {selectedDeparture.name} ·{' '}
                      <span className="text-[#c8a97e]">
                        {selectedDeparture.startDate} al {selectedDeparture.endDate}
                      </span>
                    </p>
                  )}
                </div>
              )}

              {/* Guest Counter + Breakdown (shown when available or in reference mode) */}
              {!soldOut ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Users className="w-4 h-4 text-[#c8a97e]" />
                      <span className="text-[11px] font-semibold tracking-[0.18em] uppercase text-white/90">
                        {hasLiveDeparture ? 'Seleccionar viajeros' : 'Simular reserva privada'}
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-2 bg-[#081320] border border-white/15 rounded-full p-1">
                      <button
                        type="button"
                        onClick={() => onChangeGuests(Math.max(1, clampedGuests - 1))}
                        disabled={clampedGuests <= 1}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
                        aria-label="Disminuir viajeros"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-3 text-xs font-bold tracking-[0.14em] uppercase text-[#c8a97e] min-w-[92px] text-center">
                        {clampedGuests} {clampedGuests === 1 ? 'viajero' : 'viajeros'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeGuests(Math.min(effectiveMaxGuests, clampedGuests + 1))}
                        disabled={clampedGuests >= effectiveMaxGuests}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
                        aria-label="Aumentar viajeros"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/10 grid grid-cols-3 gap-3 text-left">
                    <div>
                      <p className="text-[10px] tracking-[0.16em] uppercase text-white/50">Total</p>
                      <p className="brochure-display-black text-sm sm:text-base text-white mt-0.5 leading-tight">
                        {formatPrimary(primaryTotal)}
                      </p>
                      {showDualClpAndUsd && effectiveUsdPerPax > 0 && (
                        <p className="text-[10px] text-white/55 mt-0.5">~ {formatUsd(usdTotal)}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] tracking-[0.16em] uppercase text-[#c8a97e]/85">
                        Abono 50%
                      </p>
                      <p className="brochure-display-black text-sm sm:text-base text-[#c8a97e] mt-0.5 leading-tight">
                        {formatPrimary(primaryDeposit)}
                      </p>
                      {showDualClpAndUsd && effectiveUsdPerPax > 0 && (
                        <p className="text-[10px] text-[#c8a97e]/70 mt-0.5">~ {formatUsd(usdDeposit)}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] tracking-[0.16em] uppercase text-white/50">
                        Saldo 50%
                      </p>
                      <p className="brochure-display-black text-sm sm:text-base text-white/85 mt-0.5 leading-tight">
                        {formatPrimary(primaryBalance)}
                      </p>
                      {showDualClpAndUsd && effectiveUsdPerPax > 0 && (
                        <p className="text-[10px] text-white/55 mt-0.5">~ {formatUsd(usdBalance)}</p>
                      )}
                    </div>
                  </div>

                  {hasLiveDeparture ? (
                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenBookingModal(2)}
                        className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[#c8a97e] hover:bg-[#d7bc94] text-[#0d1c2e] text-xs font-bold tracking-[0.16em] uppercase inline-flex items-center justify-center gap-2.5 transition shadow-lg cursor-pointer"
                      >
                        <span>
                          Reservar Cupos ({clampedGuests} {clampedGuests === 1 ? 'persona' : 'personas'})
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={onConsultWhatsapp}
                        className="w-full py-2 text-[11px] font-medium tracking-[0.12em] uppercase text-white/75 hover:text-[#c8a97e] inline-flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5" />
                        <span>¿Prefieres consultar primero por WhatsApp?</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={onConsultWhatsapp}
                      className="mt-1 w-full min-h-[48px] px-5 py-3 rounded-full bg-[#c8a97e] hover:bg-[#d7bc94] text-[#0d1c2e] text-xs font-bold tracking-[0.16em] uppercase inline-flex items-center justify-center gap-2.5 transition shadow-lg cursor-pointer"
                    >
                      <WhatsAppIcon className="w-[17px] h-[17px]" />
                      <span>
                        Consultar disponibilidad ({clampedGuests} {clampedGuests === 1 ? 'persona' : 'personas'})
                      </span>
                    </button>
                  )}
                </>
              ) : (
                /* Sold-Out Waitlist Mode */
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                    Esta salida completó su capacidad máxima. Puedes inscribirte en nuestra lista de
                    espera prioritaria o consultar próximas fechas disponibles por WhatsApp.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenBookingModal(1)}
                    className="w-full min-h-[48px] px-5 py-3 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-300/40 text-xs font-bold tracking-[0.16em] uppercase inline-flex items-center justify-center gap-2.5 transition cursor-pointer"
                  >
                    <Clock className="w-4 h-4" />
                    <span>Unirme a Lista de Espera</span>
                  </button>
                  <button
                    type="button"
                    onClick={onConsultWhatsapp}
                    className="w-full py-2 text-[11px] font-medium tracking-[0.12em] uppercase text-white/75 hover:text-[#c8a97e] inline-flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                    <span>Consultar otras fechas por WhatsApp</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="relative z-10 hidden lg:flex items-center justify-between pt-8 text-[11px] text-white/45">
            <span className="brochure-meta">{data.pricingFooterMeta}</span>
            <span className="brochure-display font-semibold text-base text-white/85">
              {data.folio}
            </span>
          </div>
        </div>

        {/* MOBILE INTERMEDIATE PHOTOGRAPHIC BAND */}
        {data.mobileDividerMedia && (
          <div className="lg:hidden order-2 relative h-44 sm:h-56 w-full overflow-hidden">
            <img
              src={data.mobileDividerMedia.src}
              alt={data.mobileDividerMedia.alt}
              decoding="async"
              className="w-full h-full object-cover object-center"
            />
          </div>
        )}

        {/* LIGHT STONE POLICIES PANEL (Bottom on Mobile, Left on Desktop) */}
        <div className="order-3 lg:order-1 lg:col-span-6 bg-[#ecece7] text-[#142537] px-6 sm:px-10 lg:px-14 xl:px-16 py-12 sm:py-16 flex flex-col justify-between">
          <div>
            <SectionEyebrow text={data.policiesEyebrow} theme="light" />

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.4 }}
              className="mt-4"
            >
              <EditorialHeadline
                light={data.policiesTitleLight}
                bold={data.policiesTitleBold}
                inline
                theme="light"
                sizeClass="text-3xl sm:text-4xl xl:text-[2.65rem]"
              />
              <div className="w-11 h-[1.5px] bg-[#8e6b3e] mt-5 mb-7" aria-hidden="true" />
            </motion.div>

            <div className="space-y-5 text-[15px] sm:text-base text-[#334150] leading-[1.78] max-w-xl">
              {data.policiesParagraphs.map((p, idx) => (
                <p key={idx} className={p.emphasis ? 'text-[#142537]' : undefined}>
                  <RichTextSegments
                    segments={p.segments}
                    boldClassName="font-semibold text-[#142537]"
                  />
                </p>
              ))}
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-[#142537]/15">
            <SectionEyebrow text={data.operationEyebrow} theme="light" className="mb-5" />

            <div className="grid grid-cols-2 gap-6">
              {data.operationMetrics.map((metric, idx) => (
                <div
                  key={metric.label}
                  className={idx > 0 ? 'border-l border-[#142537]/15 pl-6' : ''}
                >
                  <div className="flex items-baseline gap-2">
                    <span className="brochure-display-black text-3xl sm:text-4xl text-[#142537] leading-none">
                      {metric.value}
                    </span>
                    <span className="brochure-display-light text-sm sm:text-base text-[#52606d]">
                      {metric.unit}
                    </span>
                  </div>
                  <p className="text-[10px] font-medium tracking-[0.18em] uppercase text-[#52606d] mt-2">
                    {metric.label}
                  </p>
                </div>
              ))}
            </div>

            <SectionFooterBar
              leftLabel={data.footerLabel}
              centerLabel={websiteDisplay}
              folio={data.folio}
              theme="light"
              className="lg:hidden mt-6"
            />
            <p className="hidden lg:block brochure-meta text-[10px] text-[#52606d]/75 mt-8">
              {data.footerLabel}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
