import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Download,
  Upload,
  FileText,
  Trash2,
  Save,
  Share2,
  Link2,
} from 'lucide-react';
import { INTERACTIVE_BROCHURES_CATALOG } from '../../data/brochures';
import { brochureConfigService } from '../../services/brochureConfigService';
import { expeditionService } from '../../services/expeditionService';
import type { InteractiveBrochureConfig } from '../../types/brochure';

interface InteractiveBrochureAdminCardProps {
  departureId?: string;
  departurePdfUrl?: string;
  enabled: boolean;
  selectedSlug: string;
  onChangeEnabled: (enabled: boolean) => void;
  onChangeSlug: (slug: string) => void;
  onNotify?: (message: string, type?: 'info' | 'warning' | 'error') => void;
}

export const InteractiveBrochureAdminCard: React.FC<InteractiveBrochureAdminCardProps> = ({
  departureId,
  departurePdfUrl = '',
  enabled,
  selectedSlug,
  onChangeEnabled,
  onChangeSlug,
  onNotify,
}) => {
  const effectiveSlug = selectedSlug || INTERACTIVE_BROCHURES_CATALOG[0]?.slug || 'ruta-de-los-glaciares';
  const catalogItem =
    INTERACTIVE_BROCHURES_CATALOG.find((item) => item.slug === effectiveSlug) ||
    INTERACTIVE_BROCHURES_CATALOG[0];

  const [config, setConfig] = useState<InteractiveBrochureConfig>(() =>
    brochureConfigService.getConfigSync(effectiveSlug)
  );
  const [isLoadingConfig, setIsLoadingConfig] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let mounted = true;
    setIsLoadingConfig(true);
    brochureConfigService
      .getConfig(effectiveSlug)
      .then((loaded) => {
        if (mounted) setConfig(loaded);
      })
      .finally(() => {
        if (mounted) setIsLoadingConfig(false);
      });
    return () => {
      mounted = false;
    };
  }, [effectiveSlug]);

  const publicUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${catalogItem.routePath}`
      : `https://yateschile.com${catalogItem.routePath}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      onNotify?.('No se pudo copiar el enlace al portapapeles.', 'warning');
    }
  };

  const handleSaveBrochureConfig = async (nextConfig?: InteractiveBrochureConfig) => {
    const toSave = nextConfig || config;
    setIsSavingConfig(true);
    const res = await brochureConfigService.saveConfig({
      ...toSave,
      slug: effectiveSlug,
    });
    setIsSavingConfig(false);

    if (res.success) {
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2800);
      onNotify?.('Configuración del brochure interactivo guardada correctamente.', 'info');
    } else {
      onNotify?.(`Error al guardar la configuración del brochure: ${res.error || 'Desconocido'}`, 'error');
    }
  };

  const handleUploadBrochurePdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      onNotify?.('Por favor selecciona un archivo en formato PDF (.pdf).', 'warning');
      return;
    }

    setIsUploadingPdf(true);
    try {
      const res = await expeditionService.uploadBrochurePdf(
        file,
        `interactive-${effectiveSlug}-${departureId || 'global'}`
      );
      if (res.success && res.url) {
        const updated: InteractiveBrochureConfig = {
          ...config,
          slug: effectiveSlug,
          pdfDownloadEnabled: true,
          pdfUrl: res.url,
          pdfFileName: file.name,
        };
        setConfig(updated);
        await handleSaveBrochureConfig(updated);
      } else {
        onNotify?.(`No se pudo subir el PDF: ${res.error || 'Error desconocido'}`, 'error');
      }
    } finally {
      setIsUploadingPdf(false);
      e.target.value = '';
    }
  };

  const handleSyncFromDeparturePdf = async () => {
    if (!departurePdfUrl) return;
    const updated: InteractiveBrochureConfig = {
      ...config,
      slug: effectiveSlug,
      pdfDownloadEnabled: true,
      pdfUrl: departurePdfUrl,
      pdfFileName: `Brochure_${effectiveSlug}.pdf`,
    };
    setConfig(updated);
    await handleSaveBrochureConfig(updated);
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0d1c2e] via-[#132537] to-[#1d344c] p-4 rounded-2xl text-white flex items-start gap-3.5 shadow-sm border border-[#c8a97e]/30">
        <div className="w-10 h-10 rounded-xl bg-[#c8a97e]/20 flex items-center justify-center border border-[#c8a97e]/40 shrink-0 text-[#c8a97e]">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h4 className="font-serif font-bold text-sm text-white">
            Brochure Digital Interactivo (Web Responsivo)
          </h4>
          <p className="text-[11px] text-slate-200/85 font-light mt-0.5 leading-relaxed">
            Activa el botón <strong>«Ver Brochure Interactivo»</strong> en la ficha pública de esta
            expedición y configura el archivo PDF descargable dentro del link compartible.
          </p>
        </div>
      </div>

      {/* Part A: Per-expedition toggle & brochure selector */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-slate-900">
              Mostrar botón en página de Expediciones
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Recuerda hacer clic en <strong>«Guardar Cambios»</strong> al final del editor para aplicar el switch en esta salida.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => {
              const next = !enabled;
              onChangeEnabled(next);
              if (next && !selectedSlug && catalogItem) {
                onChangeSlug(catalogItem.slug);
              }
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              enabled ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Brochure Digital Vinculado
            </label>
            <select
              value={effectiveSlug}
              onChange={(e) => onChangeSlug(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
            >
              {INTERACTIVE_BROCHURES_CATALOG.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name} ({item.routePath})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Link Compartible Directo
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex-1 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">¡Link Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-600" />
                    <span>Copiar Link</span>
                  </>
                )}
              </button>

              <a
                href={catalogItem.routePath}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 rounded-xl bg-[#0d1c2e] hover:bg-slate-800 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#c8a97e]" />
                <span>Abrir</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Part B: Interactive Brochure PDF Download Config (persisted directly in site_content) */}
      <div className="bg-slate-50/90 border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0d1c2e] text-[#c8a97e] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h5 className="text-xs font-bold text-slate-900">
                Botón «Descargar PDF» dentro del Brochure Interactivo
              </h5>
              <p className="text-[11px] text-slate-500">
                Configura si el botón PDF aparece en la barra superior y cierre de{' '}
                <span className="font-mono text-slate-700">{catalogItem.routePath}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={config.pdfDownloadEnabled}
            disabled={isLoadingConfig}
            onClick={() =>
              setConfig((prev) => ({ ...prev, pdfDownloadEnabled: !prev.pdfDownloadEnabled }))
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              config.pdfDownloadEnabled ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                config.pdfDownloadEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <input
          type="file"
          ref={pdfInputRef}
          accept="application/pdf,.pdf"
          onChange={handleUploadBrochurePdf}
          className="hidden"
        />

        <div className="space-y-2.5">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Archivo PDF o Enlace (Google Drive / PDF directo)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={config.pdfUrl}
                onChange={(e) => setConfig((prev) => ({ ...prev, pdfUrl: e.target.value }))}
                placeholder="https://drive.google.com/file/d/... o sube un PDF"
                className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 font-mono focus:outline-none focus:ring-2 focus:ring-slate-900/20"
              />
            </div>

            <button
              type="button"
              disabled={isUploadingPdf}
              onClick={() => pdfInputRef.current?.click()}
              className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-slate-600" />
              <span>{isUploadingPdf ? 'Subiendo...' : 'Subir PDF'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {departurePdfUrl && (
                <button
                  type="button"
                  onClick={handleSyncFromDeparturePdf}
                  className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-semibold text-[11px] inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-700" />
                  <span>Usar mismo PDF de esta expedición</span>
                </button>
              )}

              {config.pdfUrl && (
                <button
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, pdfUrl: '', pdfFileName: '' }))}
                  className="px-2.5 py-1.5 rounded-lg hover:bg-rose-50 text-rose-600 font-semibold text-[11px] inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Limpiar URL</span>
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={isSavingConfig}
              onClick={() => handleSaveBrochureConfig()}
              className="px-4 py-2 rounded-xl bg-[#0d1c2e] hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
            >
              {savedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Guardado</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-[#c8a97e]" />
                  <span>{isSavingConfig ? 'Guardando...' : 'Guardar Config. Brochure'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* USD Reference Price for dual CLP/USD display */}
        <div className="pt-3 border-t border-slate-200/80 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Tarifa Referencial en USD por Persona (Opcional)
              </label>
              <p className="text-[11px] text-slate-500 mt-0.5">
                El valor oficial de reserva en <strong>CLP</strong> se sincroniza en vivo desde el precio de cada salida vinculada; aquí puedes ajustar la referencia en dólares.
              </p>
            </div>
            <div className="relative w-full sm:w-44 shrink-0">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                US$
              </span>
              <input
                type="number"
                min={0}
                step={50}
                value={config.usdReferencePerPax ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setConfig((prev) => ({
                    ...prev,
                    usdReferencePerPax: val === '' ? undefined : Number(val),
                  }));
                }}
                placeholder="5000"
                className="w-full pl-11 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
              />
            </div>
          </div>
        </div>

        {/* Social Share Card Preview (WhatsApp / RRSS) */}
        <div className="pt-3 border-t border-slate-200/80">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            <Share2 className="w-3.5 h-3.5 text-slate-600" />
            <span>Vista Previa al Compartir en WhatsApp y Redes Sociales (1200 × 630 px)</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs max-w-md">
            <img
              src={catalogItem.ogImage.replace(/^https?:\/\/[^/]+/, '')}
              alt={`Vista previa social de ${catalogItem.name}`}
              className="w-full aspect-[1200/630] object-cover"
            />
            <div className="p-3 bg-slate-50 border-t border-slate-100">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                yateschile.com{catalogItem.routePath}
              </p>
              <p className="text-xs font-bold text-slate-900 mt-0.5">{catalogItem.name} — Yates Chile</p>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{catalogItem.subtitle}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
