export interface BrochureMedia {
  src: string;
  mobileSrc?: string;
  alt: string;
  caption?: string;
  subcaption?: string;
  code?: string;
  objectPosition?: string;
}

export interface BrochureMetric {
  label: string;
  value: string;
  shortValue?: string;
}

export interface BrochureChapterMeta {
  id: string;
  folio: string;
  shortLabel: string;
  footerLabel: string;
}

export interface CoverSectionData extends BrochureChapterMeta {
  type: 'cover';
  eyebrow: string;
  titleLight: string;
  titleBold: string;
  locationLine: string;
  summary: string;
  coordinates: string;
  regionLine: string;
  brandTitle: string;
  brandSubtitle: string;
  metrics: BrochureMetric[];
  media: BrochureMedia;
}

export interface EditorialSplitSectionData extends BrochureChapterMeta {
  type: 'editorial-split';
  chapterNumber: string;
  eyebrow: string;
  titleLight: string;
  titleBold: string;
  paragraphs: Array<{
    segments: Array<{ text: string; bold?: boolean }>;
  }>;
  stats: Array<{
    value: string;
    label: string;
  }>;
  barcodeLabel: string;
  verticalWord: string;
  photoPill: string;
  media: BrochureMedia;
}

export interface VesselSpecItem {
  label: string;
  value: string;
  detail: string;
}

export interface VesselSpecSectionData extends BrochureChapterMeta {
  type: 'vessel-spec';
  chapterNumber: string;
  eyebrow: string;
  titleLight: string;
  titleBold: string;
  subtitle: string;
  intro: string;
  specs: VesselSpecItem[];
  highlightPrimary: string;
  highlightSecondary: string;
  highlightCaption: string;
  highlightDescription: Array<{ text: string; bold?: boolean }>;
  media: BrochureMedia;
}

export interface GalleryEditorialItem {
  number: string;
  title: string;
  description: Array<{ text: string; bold?: boolean }>;
  linkedPhotoIndex: number;
}

export interface GalleryEditorialSectionData extends BrochureChapterMeta {
  type: 'gallery-editorial';
  theme: 'dark' | 'light';
  chapterNumber: string;
  eyebrow: string;
  titleLight: string;
  titleBold: string;
  items: GalleryEditorialItem[];
  footnote?: string;
  footerMeta?: string;
  photos: [BrochureMedia, BrochureMedia, BrochureMedia];
}

export interface RouteStageItem {
  number: string;
  phase: string;
  title: string;
  description: string;
  coordinates: string;
  highlights: string[];
  featured?: boolean;
}

export interface RouteOverviewSectionData extends BrochureChapterMeta {
  type: 'route-overview';
  chapterNumber: string;
  eyebrow: string;
  titleLight: string;
  titleBold: string;
  intro: string;
  routeTrail: string[];
  regionBadge: string;
  bannerMedia: BrochureMedia;
  stages: RouteStageItem[];
  includesTitle: string;
  includes: string[];
  excludesTitle: string;
  excludes: string[];
}

export interface PricingStepItem {
  number: string;
  title: string;
  description: Array<{ text: string; bold?: boolean }>;
}

export interface PricingConditionsSectionData extends BrochureChapterMeta {
  type: 'pricing-conditions';
  chapterNumber: string;
  policiesEyebrow: string;
  policiesTitleLight: string;
  policiesTitleBold: string;
  policiesParagraphs: Array<{
    segments: Array<{ text: string; bold?: boolean }>;
    emphasis?: boolean;
  }>;
  operationEyebrow: string;
  operationMetrics: Array<{
    value: string;
    unit: string;
    label: string;
  }>;
  pricingEyebrow: string;
  pricingTitleLight: string;
  pricingTitleBold: string;
  priceAmount: number;
  usdReferenceAmount?: number;
  currencyPrefix: string;
  currencyCode: 'USD' | 'CLP';
  priceSubtitle: string;
  priceDescription: string;
  maxGuests: number;
  depositPercent: number;
  steps: PricingStepItem[];
  mobileDividerMedia?: BrochureMedia;
  pricingFooterMeta: string;
}

export interface BrochureContactPerson {
  name: string;
  email: string;
  phoneDisplay: string;
  whatsappDigits: string;
}

export interface ClosingContactSectionData extends BrochureChapterMeta {
  type: 'closing-contact';
  eyebrow: string;
  titleLight: string;
  titleBold: string;
  welcomeLine: string;
  contacts: BrochureContactPerson[];
  instagramHandle: string;
  instagramUrl: string;
  websiteDisplay: string;
  websiteUrl: string;
  coordinates: string;
  regionFooter: string;
  media: BrochureMedia;
}

export type BrochureSection =
  | CoverSectionData
  | EditorialSplitSectionData
  | VesselSpecSectionData
  | GalleryEditorialSectionData
  | RouteOverviewSectionData
  | PricingConditionsSectionData
  | ClosingContactSectionData;

export interface BrochureData {
  slug: string;
  name: string;
  shortTitle: string;
  vesselName: string;
  durationLabel: string;
  websiteDisplay: string;
  matchKeywords?: string[];
  seo: {
    title: string;
    description: string;
    canonicalPath: string;
    ogImage: string;
    ogImageAlt: string;
  };
  whatsappBaseMessage: string;
  sections: BrochureSection[];
}

export interface InteractiveBrochureCatalogItem {
  slug: string;
  name: string;
  subtitle: string;
  routePath: string;
  ogImage: string;
  vesselName: string;
  durationLabel: string;
}

export interface InteractiveBrochureConfig {
  slug: string;
  pdfDownloadEnabled: boolean;
  pdfUrl: string;
  pdfFileName?: string;
  usdReferencePerPax?: number;
  updatedAt?: string;
}
