import { cmsService, normalizeBrochureUrl, type SiteContent } from './cmsService';
import type { InteractiveBrochureConfig } from '../types/brochure';

export const getBrochureConfigSectionKey = (slug: string): string =>
  `interactive_brochure_${slug.trim().toLowerCase()}`;

export function extractBrochureConfig(
  slug: string,
  section?: Partial<SiteContent> | null
): InteractiveBrochureConfig {
  const meta = (section?.metadata as Record<string, any>) || {};
  const rawUrl = (meta.pdfUrl || meta.pdf_url || section?.media_url || '') as string;
  const rawUsd = meta.usdReferencePerPax ?? meta.usd_reference_per_pax;
  const parsedUsd = rawUsd !== undefined && rawUsd !== null && String(rawUsd).trim() !== ''
    ? Number(rawUsd)
    : undefined;

  return {
    slug,
    pdfDownloadEnabled: meta.pdfDownloadEnabled === true || meta.pdf_download_enabled === true,
    pdfUrl: rawUrl ? normalizeBrochureUrl(rawUrl) : '',
    pdfFileName: (meta.pdfFileName || meta.pdf_file_name || '') as string,
    usdReferencePerPax: parsedUsd && !isNaN(parsedUsd) && parsedUsd > 0 ? parsedUsd : undefined,
    updatedAt: section?.updated_at || undefined,
  };
}

export const brochureConfigService = {
  getConfigSync(slug: string): InteractiveBrochureConfig {
    const cache = cmsService.getCachedContentSync();
    const key = getBrochureConfigSectionKey(slug);
    return extractBrochureConfig(slug, cache[key]);
  },

  async getConfig(slug: string): Promise<InteractiveBrochureConfig> {
    const key = getBrochureConfigSectionKey(slug);
    const section = await cmsService.getContent(key);
    return extractBrochureConfig(slug, section);
  },

  async saveConfig(config: InteractiveBrochureConfig): Promise<{ success: boolean; error?: string }> {
    const key = getBrochureConfigSectionKey(config.slug);
    const cleanUrl = config.pdfUrl ? config.pdfUrl.trim() : '';
    const cleanUsd =
      config.usdReferencePerPax && !isNaN(Number(config.usdReferencePerPax)) && Number(config.usdReferencePerPax) > 0
        ? Math.round(Number(config.usdReferencePerPax))
        : undefined;

    return cmsService.updateContent(key, {
      title: `Brochure Interactivo: ${config.slug}`,
      subtitle: config.pdfDownloadEnabled ? 'Descarga PDF activa' : 'Descarga PDF desactivada',
      media_url: cleanUrl,
      metadata: {
        slug: config.slug,
        pdfDownloadEnabled: Boolean(config.pdfDownloadEnabled),
        pdfUrl: cleanUrl,
        pdfFileName: config.pdfFileName || '',
        usdReferencePerPax: cleanUsd,
        updatedAt: new Date().toISOString(),
      },
    });
  },
};
