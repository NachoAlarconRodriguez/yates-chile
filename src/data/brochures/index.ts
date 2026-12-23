import type { BrochureData, InteractiveBrochureCatalogItem } from '../../types/brochure';
import { RUTA_GLACIARES_BROCHURE } from './rutaGlaciares';

export const BROCHURES_BY_SLUG: Record<string, BrochureData> = {
  [RUTA_GLACIARES_BROCHURE.slug]: RUTA_GLACIARES_BROCHURE,
};

export const BROCHURES_LIST: BrochureData[] = Object.values(BROCHURES_BY_SLUG);

export const INTERACTIVE_BROCHURES_CATALOG: InteractiveBrochureCatalogItem[] = BROCHURES_LIST.map((b) => ({
  slug: b.slug,
  name: b.name,
  subtitle: `${b.durationLabel} · ${b.vesselName}`,
  routePath: `/brochure/${b.slug}`,
  ogImage: b.seo.ogImage,
  vesselName: b.vesselName,
  durationLabel: b.durationLabel,
}));

export function getBrochureBySlug(slug?: string | null): BrochureData | null {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  return BROCHURES_BY_SLUG[clean] || null;
}
