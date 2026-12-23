import React from 'react';
import { motion } from 'framer-motion';
import { Users, Minus, Plus } from 'lucide-react';
import type { PricingConditionsSectionData } from '../../../types/brochure';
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
  onConsultWhatsapp: () => void;
}

const formatCurrency = (amount: number, prefix: string) => {
  const formatted = amount.toLocaleString('es-CL');
  return `${prefix} ${formatted}`;
};

export const PricingConditionsSection: React.FC<PricingConditionsSectionProps> = ({
  data,
  websiteDisplay,
  guests,
  onChangeGuests,
  onConsultWhatsapp,
}) => {
  const totalAmount = data.priceAmount * guests;
  const depositAmount = Math.round((totalAmount * data.depositPercent) / 100);
  const balanceAmount = totalAmount - depositAmount;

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
          {/* Subtle Vegvisir watermark in top-right corner (exact match to Horizontal & Vertical p.07) */}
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

            <div className="border-y border-white/15 py-7 my-7">
              <p className="brochure-display-black text-5xl sm:text-6xl xl:text-[4.25rem] text-white leading-none tracking-tight">
                {formatCurrency(data.priceAmount, data.currencyPrefix)}
              </p>
              <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#c8a97e] mt-3">
                {data.priceSubtitle}
              </p>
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

            {/* Interactive Discreet Guest Estimator (1–6 travelers) */}
            <div className="mt-8 p-5 rounded-2xl bg-white/[0.04] border border-[#c8a97e]/30 backdrop-blur-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-[#c8a97e]" />
                  <span className="text-[11px] font-semibold tracking-[0.18em] uppercase text-white/90">
                    Simular reserva privada
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 bg-[#081320] border border-white/15 rounded-full p-1">
                  <button
                    type="button"
                    onClick={() => onChangeGuests(Math.max(1, guests - 1))}
                    disabled={guests <= 1}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
                    aria-label="Disminuir viajeros"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-3 text-xs font-bold tracking-[0.14em] uppercase text-[#c8a97e] min-w-[92px] text-center">
                    {guests} {guests === 1 ? 'viajero' : 'viajeros'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeGuests(Math.min(data.maxGuests, guests + 1))}
                    disabled={guests >= data.maxGuests}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
                    aria-label="Aumentar viajeros"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-3 gap-3 text-left">
                <div>
                  <p className="text-[10px] tracking-[0.16em] uppercase text-white/50">Total</p>
                  <p className="brochure-display-black text-base sm:text-lg text-white mt-0.5">
                    {formatCurrency(totalAmount, data.currencyPrefix)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] tracking-[0.16em] uppercase text-[#c8a97e]/85">
                    Abono 50%
                  </p>
                  <p className="brochure-display-black text-base sm:text-lg text-[#c8a97e] mt-0.5">
                    {formatCurrency(depositAmount, data.currencyPrefix)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] tracking-[0.16em] uppercase text-white/50">
                    Saldo 50%
                  </p>
                  <p className="brochure-display-black text-base sm:text-lg text-white/85 mt-0.5">
                    {formatCurrency(balanceAmount, data.currencyPrefix)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onConsultWhatsapp}
                className="mt-5 w-full min-h-[48px] px-5 py-3 rounded-full bg-[#c8a97e] hover:bg-[#d7bc94] text-[#0d1c2e] text-xs font-bold tracking-[0.16em] uppercase inline-flex items-center justify-center gap-2.5 transition shadow-lg cursor-pointer"
              >
                <WhatsAppIcon className="w-[17px] h-[17px]" />
                <span>
                  Consultar disponibilidad ({guests} {guests === 1 ? 'persona' : 'personas'})
                </span>
              </button>
            </div>
          </div>

          <div className="relative z-10 hidden lg:flex items-center justify-between pt-8 text-[11px] text-white/45">
            <span className="brochure-meta">{data.pricingFooterMeta}</span>
            <span className="brochure-display font-semibold text-base text-white/85">
              {data.folio}
            </span>
          </div>
        </div>

        {/* MOBILE INTERMEDIATE PHOTOGRAPHIC BAND (Exact feature from Vertical PDF p.07) */}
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
                <p
                  key={idx}
                  className={p.emphasis ? 'text-[#142537]' : undefined}
                >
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
