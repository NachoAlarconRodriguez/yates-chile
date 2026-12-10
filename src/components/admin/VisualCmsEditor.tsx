import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Sparkles,
  Home,
  Sailboat,
  Ship,
  BedDouble,
  Compass,
  Save,
  RotateCcw,
  ExternalLink,
  Image as ImageIcon,
  Upload,
  X,
  MapPin,
  Mail,
  Share2,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Anchor,
  Clock,
  Key,
  Bot,
  CheckCircle,
  Wand2,
  BookOpen,
  Wind,
  Thermometer,
  UtensilsCrossed,
  Sun,
  Maximize2,
  Minimize2,
  Zap,
  FileText,
  Plus,
  Edit2,
  Trash2,
  Check,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  DEFAULT_CMS_CONTENT,
  MAX_HERO_BANNERS,
  isHeroBannerConfigured,
  normalizeExternalMediaUrl,
  normalizeBrochureUrl,
  isMediaVideo,
  diagnoseMediaUrl,
  getMediaFallbackUrl,
  cmsService,
  isValidDriveOrDropboxUrl,
  type SiteContent,
  type HeroBannerConfig,
  type ExpeditionCategory,
  DEFAULT_EXPEDITION_CATEGORIES,
} from '../../services/cmsService';
import { translationService } from '../../services/translationService';
import { useFleet } from '../../hooks/useFleet';
import { useLanguage } from '../../context/LanguageContext';
import { getVesselSlug, getVesselPath } from '../../services/fleetService';
import type { Vessel } from '../../types';
import { ExpeditionCalendar } from '../modules/ExpeditionCalendar';
import { EXPEDITIONS } from '../modules/ExpeditionCalendar';
import { LuxurySelect, type LuxurySelectOption } from './LuxurySelect';

interface VisualCmsEditorProps {
  content: Record<string, Partial<SiteContent>>;
  onSaveAllSections: (drafts: Record<string, Partial<SiteContent>>) => Promise<{ success: boolean; error?: string }>;
  onUploadMedia: (file: File) => Promise<{ success?: boolean; url?: string; error?: string }>;
  refreshContent: () => Promise<void> | void;
  onNavigate?: (path: string) => void;
}

const CmsContext = React.createContext<{
  getField: (sectionKey: string, field: string) => string;
  setField: (sectionKey: string, field: string, value: string) => void;
  editorLanguage: 'ES' | 'EN';
}>({
  getField: () => '',
  setField: () => {},
  editorLanguage: 'ES',
});

// =========================================================================
// STABLE INLINE EDITABLE COMPONENT (NO UNMOUNTING OR FLICKERING ON TYPING)
// =========================================================================
const InlineText: React.FC<{
  sectionKey: string;
  field: string;
  tag?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div' | 'strong';
  className?: string;
  fallback?: string;
  multiline?: boolean;
}> = ({ sectionKey, field, tag: Tag = 'div', className = '', fallback = '', multiline = false }) => {
  const { getField, setField, editorLanguage } = React.useContext(CmsContext);
  const rawVal = getField(sectionKey, field);
  const effectiveFallback = editorLanguage === 'EN' ? translationService.translateFallbackText(fallback) : fallback;
  const currentVal = rawVal || effectiveFallback;
  const [isEditing, setIsEditing] = useState(false);
  const [localVal, setLocalVal] = useState(currentVal);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isEditing) {
      setLocalVal(currentVal);
    }
  }, [currentVal, isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      const len = inputRef.current.value.length;
      inputRef.current.setSelectionRange(len, len);
    }
  }, [isEditing]);

  const handleCommit = () => {
    setIsEditing(false);
    if (localVal !== currentVal) {
      setField(sectionKey, field, localVal);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!multiline && e.key === 'Enter') {
      e.preventDefault();
      handleCommit();
    } else if (e.key === 'Escape') {
      setLocalVal(currentVal);
      setIsEditing(false);
    }
  };

  if (isEditing) {
    if (multiline) {
      return (
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          value={localVal}
          onChange={(e) => {
            setLocalVal(e.target.value);
            setField(sectionKey, field, e.target.value);
          }}
          onBlur={handleCommit}
          onKeyDown={handleKeyDown}
          rows={Math.max(2, (localVal || '').split('\n').length)}
          className={`w-full bg-sky-500/15 border-2 border-sky-400 text-inherit font-inherit rounded-xl p-2.5 outline-none shadow-xl resize-none transition-all ${className}`}
        />
      );
    }

    return (
      <input
        ref={inputRef as React.RefObject<HTMLInputElement>}
        type="text"
        value={localVal}
        onChange={(e) => {
          setLocalVal(e.target.value);
          setField(sectionKey, field, e.target.value);
        }}
        onBlur={handleCommit}
        onKeyDown={handleKeyDown}
        className={`w-full bg-sky-500/15 border-2 border-sky-400 text-inherit font-inherit rounded-lg px-2.5 py-1 outline-none shadow-xl transition-all ${className}`}
      />
    );
  }

  const displayText = localVal || fallback || 'Haz clic para escribir...';

  return (
    <Tag
      onClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
      className={`group/inline cursor-text select-text hover:ring-2 hover:ring-sky-400 hover:ring-offset-2 hover:bg-sky-400/10 rounded-md px-1 -mx-1 transition-all duration-150 relative ${className}`}
      title="Haz clic para editar este texto directamente"
    >
      <span>{displayText}</span>
      <span className="inline-block ml-1.5 opacity-0 group-hover/inline:opacity-100 transition-opacity text-sky-400 text-xs select-none">
        ✎
      </span>
    </Tag>
  );
};

export const VisualCmsEditor: React.FC<VisualCmsEditorProps> = ({
  content,
  onSaveAllSections,
  onUploadMedia,
  refreshContent,
  onNavigate,
}) => {
  // Fleet data for dynamic vessel pages & visual editing
  const { vessels, activeVessels } = useFleet();

  // Navigation State
  const [activePage, setActivePage] = useState<string>('home');
  const [activeHeroBannerIndex, setActiveHeroBannerIndex] = useState<number>(0);
  const [activeLogbookVessel, setActiveLogbookVessel] = useState<string>('vegvisir_logbook');
  const [activeLogbookEntry, setActiveLogbookEntry] = useState<string>('climatizacion');

  const otherActiveVessels = useMemo(() => {
    return activeVessels.filter((v) => {
      const id = v.id.toLowerCase();
      const name = (v.name || '').toLowerCase();
      return id !== 'vegvisir' && id !== 'terranova' && !name.includes('vegvisir') && !name.includes('terranova');
    });
  }, [activeVessels]);

  const activeLogbookVesselData = useMemo(() => {
    if (activeLogbookVessel === 'vegvisir_logbook') {
      return vessels.find((v) => v.id === 'vegvisir' || v.name.toLowerCase().includes('vegvisir')) || null;
    }
    if (activeLogbookVessel === 'terranova_logbook') {
      return vessels.find((v) => v.id === 'terranova' || v.name.toLowerCase().includes('terranova')) || null;
    }
    if (activeLogbookVessel === 'lodge_logbook') return null;
    const cleanSlug = activeLogbookVessel.replace('_logbook', '');
    return vessels.find((v) => v.id === cleanSlug || getVesselSlug(v) === cleanSlug) || null;
  }, [activeLogbookVessel, vessels]);

  const activeCustomVessel = useMemo(() => {
    if (activePage === 'vegvisir' || activePage === 'terranova') return null;
    if (activePage.startsWith('flota_')) {
      const rawId = activePage.replace('flota_', '');
      return vessels.find((v) => v.id === rawId || getVesselSlug(v) === rawId) || null;
    }
    return vessels.find((v) => v.id === activePage || getVesselSlug(v) === activePage) || null;
  }, [activePage, vessels]);

  const findVesselForSectionKey = (secKey: string): Vessel | null => {
    if (!secKey.startsWith('flota_')) return null;
    const cleanId = secKey.replace('flota_', '');
    return vessels.find((v) => v.id === cleanId || getVesselSlug(v) === cleanId) || null;
  };

  // Language Mode: 'ES' (Spanish base) or 'EN' (English AI review/edit)
  const { setLanguage: setGlobalLanguage } = useLanguage();
  const [editorLanguage, setEditorLanguage] = useState<'ES' | 'EN'>('ES');

  useEffect(() => {
    setGlobalLanguage(editorLanguage);
  }, [editorLanguage, setGlobalLanguage]);
  const [isTranslatingWithAi, setIsTranslatingWithAi] = useState<boolean>(false);
  const [translationProgress, setTranslationProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(false);
  const [apiKeyInput, setApiKeyInput] = useState<string>(() => translationService.getGeminiApiKey());
  const [apiKeySavedMsg, setApiKeySavedMsg] = useState<boolean>(false);

  // Fullscreen Preview State
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Drafts State
  const [drafts, setDrafts] = useState<Record<string, Partial<SiteContent>>>({});
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Media Edit Modal State (only for image/video URLs & uploads)
  const [mediaModal, setMediaModal] = useState<{
    sectionKey: string;
    entryId?: string;
    label: string;
    currentValue: string;
  } | null>(null);

  const [uploadingMedia, setUploadingMedia] = useState<boolean>(false);

  // Category management modals
  const [isCreateCategoryModalOpen, setIsCreateCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatTag, setNewCatTag] = useState('');
  const [newCatSubtitle, setNewCatSubtitle] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<'Compass' | 'Anchor' | 'MapPin' | 'Sailboat' | 'Ship'>('Compass');
  const [createCatError, setCreateCatError] = useState<string | null>(null);

  const [isManageCategoriesModalOpen, setIsManageCategoriesModalOpen] = useState(false);
  const [editingCategoryList, setEditingCategoryList] = useState<ExpeditionCategory[]>([]);
  const [manageSaveSuccess, setManageSaveSuccess] = useState(false);

  // ESC key listener to exit Fullscreen or close active modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isCreateCategoryModalOpen) {
          setIsCreateCategoryModalOpen(false);
        } else if (isManageCategoriesModalOpen) {
          setIsManageCategoriesModalOpen(false);
        } else if (mediaModal && !uploadingMedia) {
          setMediaModal(null);
        } else if (showApiKeyModal) {
          setShowApiKeyModal(false);
        } else if (isFullscreen) {
          setIsFullscreen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCreateCategoryModalOpen, isManageCategoriesModalOpen, mediaModal, uploadingMedia, showApiKeyModal, isFullscreen]);

  // Logbook Dynamic Data Helpers
  const getLogbookEntry = (vesselKey: string, entryId: string) => {
    const draftMeta = drafts[vesselKey]?.metadata as any;
    const contentMeta = content[vesselKey]?.metadata as any;
    const defaultMeta = DEFAULT_CMS_CONTENT[vesselKey]?.metadata as any;
    const existing =
      draftMeta?.entries?.[entryId] ||
      contentMeta?.entries?.[entryId] ||
      defaultMeta?.entries?.[entryId];

    if (existing) return existing;

    // Smart fallback for dynamic vessels if not yet saved in Supabase
    if (vesselKey !== 'lodge_logbook') {
      const cleanSlug = vesselKey.replace('_logbook', '');
      const currentVessel = vessels.find((v) => v.id === cleanSlug || getVesselSlug(v) === cleanSlug);
      const vesselName = currentVessel?.name || 'Embarcación';
      const vesselImg = currentVessel?.mainImage || '/velero-vegvisir.jpg';

      const dynamicFallbacks: Record<string, any> = {
        climatizacion: {
          nav_title: 'Climatización & Confort Térmico',
          nav_title_en: 'Climate Control & Thermal Comfort',
          nav_description: 'Sistema de calefacción marina controlable en cada camarote, garantizando noches de confort y abrigo térmico absoluto en aguas glaciales.',
          nav_description_en: 'Controllable marine heating system in every cabin, guaranteeing optimal thermal comfort and coziness in glacial waters.',
          day: 'Día 12 de Travesía',
          location: 'Canal Sarmiento',
          coordinates: "51°52' S, 73°40' W",
          wind: 'W 32 Nudos',
          temp: '2°C Ext',
          text: `El frío antártico cala hondo en cubierta, pero el ${vesselName} nos abraza en su interior. La climatización mantiene la cabina a unos constantes 21°C. Las tazas de café humean sobre la mesa mientras contemplamos la ventisca desde el ventanal templado.`,
          text_en: `The Antarctic chill penetrates deep on deck, but ${vesselName} warms us inside. Marine climate control keeps the salon at a steady 21°C. Coffee cups steam on the table as we take in the squall from heated panoramic windows.`,
          image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80',
        },
        gastronomia: {
          nav_title: 'Diseñado para Expediciones',
          nav_title_en: 'Engineered for Expeditions',
          nav_description: 'Cada travesía combina navegación a vela, exploración y tiempo para disfrutar del entorno. A bordo, la tripulación acompaña la experiencia y coordina las actividades según las condiciones de navegación.',
          nav_description_en: 'Every voyage pairs offshore sailing, remote exploration, and unhurried time in nature. On board, our seasoned crew tailors daily itineraries to the rhythm of the sea.',
          day: 'Día 15 de Travesía',
          location: 'Seno Ventisquero',
          coordinates: "54°30' S, 69°12' W",
          wind: 'Calma',
          temp: '4°C Ext',
          text: 'La alimentación durante nuestras travesías está pensada para acompañar la vida a bordo: comidas caseras, nutritivas y adecuadas a una navegación oceánica. La alimentación es parte de la experiencia de navegar: simple, abundante y adaptada al ritmo del mar.',
          text_en: 'Catering throughout our voyages is tailored for life at sea: hearty, wholesome, nourishing meals adapted to oceanic sailing rhythms. Food is an essential part of the sailing experience: simple, generous, and attuned to the ocean’s rhythm.',
          image: '/flota/vegvisir/vegvisir-gastronomia.jpg',
        },
        casco: {
          nav_title: 'Casco Reforzado',
          nav_title_en: 'Reinforced Heavy-Duty Hull',
          nav_description: 'Ingeniería de casco robusta y preparada para navegaciones oceánicas y zonas remotas, desde las aguas abiertas del Pacífico hasta los fiordos australes.',
          nav_description_en: 'Robust hull engineering prepared for oceanic routes and remote frontiers, from open Pacific crossings to extreme Patagonian fiord navigation.',
          day: 'Día 18 de Travesía',
          location: 'Paso del Indio',
          coordinates: "49°02' S, 74°24' W",
          wind: 'NW 45 Nudos',
          temp: '1°C Ext',
          text: `Navegando entre pequeños témpanos de hielo a la deriva bajo una tormenta austral. La solidez del casco reforzado del ${vesselName} infunde total confianza cuando el hielo roza suavemente la estructura.`,
          text_en: `Sailing among drifting ice floes under an austral storm. The solidity of ${vesselName}’s reinforced hull inspires total confidence as ice gently brushes against the structure.`,
          image: vesselImg,
        },
        desembarcos: {
          nav_title: 'Desembarcos Seguros',
          nav_title_en: 'Safe Coastal Landings',
          nav_description: 'Equipado con bote auxiliar semirrígido de alta flotabilidad, que permite realizar desembarcos y aproximaciones en sectores sin muelles portuarios.',
          nav_description_en: 'Equipped with a high-buoyancy auxiliary tender for safe landings and close approaches in remote bays without port infrastructure.',
          day: 'Día 20 de Travesía',
          location: 'Bahía Ainsworth',
          coordinates: "54°22' S, 69°38' W",
          wind: 'SW 15 Nudos',
          temp: '5°C Ext',
          text: 'Alistamos el bote auxiliar semirrígido de alta flotabilidad. La aproximación al frente glaciar y el desembarco en la playa de morrena para caminar hacia los bosques subantárticos transcurren sin contratiempos.',
          text_en: 'We ready the high-buoyancy rigid-inflatable auxiliary tender. The approach to the glacier front and the landing on the moraine beach to hike into subantarctic forests proceed smoothly.',
          image: '/flota/vegvisir/vegvisir-desembarcos.jpg',
        },
      };

      if (dynamicFallbacks[entryId]) return dynamicFallbacks[entryId];
    }

    return {};
  };

  const setLogbookEntryField = (
    vesselKey: string,
    entryId: string,
    field: string,
    value: string
  ) => {
    const existingMeta =
      (drafts[vesselKey]?.metadata as any) ||
      (content[vesselKey]?.metadata as any) ||
      (DEFAULT_CMS_CONTENT[vesselKey]?.metadata as any) ||
      {};
    const currentEntries = existingMeta.entries || {};
    const fallbackEntry = getLogbookEntry(vesselKey, entryId);
    const targetEntry = currentEntries[entryId] || fallbackEntry || {};

    const updatedEntries = {
      ...currentEntries,
      [entryId]: {
        ...targetEntry,
        [field]: value,
      },
    };

    setDrafts((prev) => ({
      ...prev,
      [vesselKey]: {
        section_key: vesselKey,
        ...(content[vesselKey] || DEFAULT_CMS_CONTENT[vesselKey] || {}),
        ...prev[vesselKey],
        metadata: {
          ...existingMeta,
          ...((prev[vesselKey]?.metadata as any) || {}),
          entries: updatedEntries,
        },
      },
    }));
  };

  // Footer & Social Channels Helper
  const getFooterField = (field: 'whatsapp' | 'instagram' | 'email' | 'address'): string => {
    const draftMeta = (drafts['footer_contact']?.metadata as any) || {};
    if (draftMeta[field] !== undefined && draftMeta[field] !== null) return draftMeta[field];

    const contentMeta = (content['footer_contact']?.metadata as any) || {};
    if (contentMeta[field] !== undefined && contentMeta[field] !== null) return contentMeta[field];

    const defMeta = (DEFAULT_CMS_CONTENT['footer_contact']?.metadata as any) || {};
    if (defMeta[field] !== undefined && defMeta[field] !== null) return defMeta[field];

    if (field === 'whatsapp') return '56981312920';
    if (field === 'instagram') return 'https://www.instagram.com/vegvisir_sailing';
    if (field === 'email') return 'pablo@yateschile.com, evelyn@yateschile.com';
    if (field === 'address') return 'Uberlindo Andaur 222, Isla Robinson Crusoe';
    return '';
  };

  const setFooterField = (field: 'whatsapp' | 'instagram' | 'email' | 'address', value: string) => {
    const existingMeta =
      (drafts['footer_contact']?.metadata as any) ||
      (content['footer_contact']?.metadata as any) ||
      (DEFAULT_CMS_CONTENT['footer_contact']?.metadata as any) ||
      {};

    setDrafts((prev) => ({
      ...prev,
      footer_contact: {
        section_key: 'footer_contact',
        title: 'Canales de Contacto & Redes',
        subtitle: 'Pie de Página Oficial',
        body_text: '',
        media_url: '',
        ...(content['footer_contact'] || DEFAULT_CMS_CONTENT['footer_contact'] || {}),
        ...prev.footer_contact,
        metadata: {
          ...existingMeta,
          ...((prev.footer_contact?.metadata as any) || {}),
          [field]: value,
        },
      },
    }));
  };

  // Hero Carousel Banners (4 Max) Helper
  const getHeroBanners = (): HeroBannerConfig[] => {
    const draftMeta = drafts['home_hero_banners']?.metadata as any;
    const contentMeta = content['home_hero_banners']?.metadata as any;
    const defMeta = DEFAULT_CMS_CONTENT['home_hero_banners']?.metadata as any;

    const list = draftMeta?.banners || contentMeta?.banners || defMeta?.banners;
    if (Array.isArray(list) && list.length > 0) {
      return list;
    }
    return (DEFAULT_CMS_CONTENT['home_hero_banners']?.metadata as any)?.banners || [];
  };

  const setHeroBannerField = <K extends keyof HeroBannerConfig>(
    bannerIndex: number,
    field: K,
    value: HeroBannerConfig[K]
  ) => {
    const currentBanners = [...getHeroBanners()];
    for (let i = 0; i <= bannerIndex; i++) {
      if (!currentBanners[i]) {
        currentBanners[i] = {
          id: `banner-${i + 1}`,
          title: '',
          subtitle: '',
          description: '',
          media_url: '',
          brochure_url: '',
          expedition_type: 'ruta-juan-fernandez',
          is_active: true,
        };
      }
    }
    currentBanners[bannerIndex] = {
      ...currentBanners[bannerIndex],
      [field]: value,
    };

    const existingMeta =
      (drafts['home_hero_banners']?.metadata as any) ||
      (content['home_hero_banners']?.metadata as any) ||
      (DEFAULT_CMS_CONTENT['home_hero_banners']?.metadata as any) ||
      {};

    setDrafts((prev) => ({
      ...prev,
      home_hero_banners: {
        section_key: 'home_hero_banners',
        title: 'Banners del Carrusel Principal',
        subtitle: 'VITRINA DE EXPEDICIONES',
        body_text: 'Configuración de hasta 4 banners del carrusel.',
        media_url: '',
        ...(content['home_hero_banners'] || DEFAULT_CMS_CONTENT['home_hero_banners'] || {}),
        ...prev.home_hero_banners,
        metadata: {
          ...existingMeta,
          ...((prev.home_hero_banners?.metadata as any) || {}),
          banners: currentBanners,
        },
      },
    }));
  };

  // Expedition Categories Helper (with drafts / content fallback)
  const getExpeditionCategories = (): ExpeditionCategory[] => {
    const draftMeta = drafts['home_hero_banners']?.metadata as any;
    const contentMeta = content['home_hero_banners']?.metadata as any;
    const defMeta = DEFAULT_CMS_CONTENT['home_hero_banners']?.metadata as any;

    const list = draftMeta?.categories || contentMeta?.categories || defMeta?.categories;
    if (Array.isArray(list) && list.length > 0) {
      return list;
    }
    return DEFAULT_EXPEDITION_CATEGORIES;
  };

  const saveExpeditionCategories = async (newCategories: ExpeditionCategory[]) => {
    const existingMeta =
      (drafts['home_hero_banners']?.metadata as any) ||
      (content['home_hero_banners']?.metadata as any) ||
      (DEFAULT_CMS_CONTENT['home_hero_banners']?.metadata as any) ||
      {};

    const updatedMetadata = {
      ...existingMeta,
      ...((drafts['home_hero_banners']?.metadata as any) || {}),
      categories: newCategories,
    };

    setDrafts((prev) => ({
      ...prev,
      home_hero_banners: {
        section_key: 'home_hero_banners',
        title: 'Banners del Carrusel Principal',
        subtitle: 'VITRINA DE EXPEDICIONES',
        body_text: 'Configuración de hasta 4 banners del carrusel.',
        media_url: '',
        ...(content['home_hero_banners'] || DEFAULT_CMS_CONTENT['home_hero_banners'] || {}),
        ...prev.home_hero_banners,
        metadata: updatedMetadata,
      },
    }));

    await cmsService.saveExpeditionCategories(newCategories);
  };

  const getCategoryIconComponent = (iconName?: string) => {
    switch (iconName) {
      case 'Anchor':
        return Anchor;
      case 'MapPin':
        return MapPin;
      case 'Sailboat':
        return Sailboat;
      case 'Ship':
        return Ship;
      case 'Compass':
      default:
        return Compass;
    }
  };

  const handleOpenCreateCategoryModal = () => {
    setNewCatName('');
    setNewCatTag('');
    setNewCatSubtitle('');
    setNewCatIcon('Compass');
    setCreateCatError(null);
    setIsCreateCategoryModalOpen(true);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) {
      setCreateCatError('El nombre de la categoría es obligatorio.');
      return;
    }

    const currentCats = getExpeditionCategories();
    const cleanSlug = 'ruta-' + newCatName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `ruta-${Date.now()}`;

    let finalId = cleanSlug;
    let counter = 1;
    while (currentCats.some((c) => c.id === finalId)) {
      finalId = `${cleanSlug}-${counter}`;
      counter++;
    }

    const newCategory: ExpeditionCategory = {
      id: finalId,
      name: newCatName.trim(),
      tag: newCatTag.trim() || undefined,
      subtitle: newCatSubtitle.trim() || undefined,
      icon: newCatIcon,
    };

    const updated = [...currentCats, newCategory];
    await saveExpeditionCategories(updated);

    // Auto-select for active hero banner
    setHeroBannerField(activeHeroBannerIndex, 'expedition_type', finalId);

    setIsCreateCategoryModalOpen(false);
    setSaveSuccessMsg(`¡Categoría "${newCategory.name}" creada y vinculada al banner!`);
    setTimeout(() => setSaveSuccessMsg(null), 4000);
  };

  const handleOpenManageCategoriesModal = () => {
    setEditingCategoryList(JSON.parse(JSON.stringify(getExpeditionCategories())));
    setManageSaveSuccess(false);
    setIsManageCategoriesModalOpen(true);
  };

  const handleSaveEditedCategories = async () => {
    const hasEmpty = editingCategoryList.some((c) => !c.name.trim());
    if (hasEmpty) {
      alert('Todas las categorías deben tener un nombre válido.');
      return;
    }

    await saveExpeditionCategories(editingCategoryList);
    setManageSaveSuccess(true);
    setTimeout(() => {
      setManageSaveSuccess(false);
      setIsManageCategoriesModalOpen(false);
    }, 1200);
  };

  const handleDeleteCategory = (catId: string) => {
    if (editingCategoryList.length <= 1) {
      alert('Debe existir al menos una categoría de expedición.');
      return;
    }
    if (confirm('¿Estás seguro de eliminar esta categoría de expedición?')) {
      const filtered = editingCategoryList.filter((c) => c.id !== catId);
      setEditingCategoryList(filtered);
    }
  };

  // Get field with draft priority and proper fallback respecting active editorLanguage
  const getField = (sectionKey: string, field: string): string => {
    const vesselMatch = findVesselForSectionKey(sectionKey);

    if (field === 'media_url') {
      if (drafts[sectionKey]?.media_url !== undefined && drafts[sectionKey]?.media_url !== null) {
        return drafts[sectionKey]!.media_url as string;
      }
      const sec = content[sectionKey];
      if (sec?.media_url) return sec.media_url;
      const def = DEFAULT_CMS_CONTENT[sectionKey];
      if (def?.media_url) return def.media_url;
      if (vesselMatch?.mainImage) return vesselMatch.mainImage;
      return '';
    }

    const isMetadataField = !['title', 'subtitle', 'body_text'].includes(field);

    // When editing in English mode:
    if (editorLanguage === 'EN') {
      const draftMeta = (drafts[sectionKey]?.metadata as Record<string, any>) || {};
      const enField = `${field}_en`;
      if (draftMeta[enField] !== undefined && draftMeta[enField] !== null) {
        return draftMeta[enField] as string;
      }
      const secMeta = (content[sectionKey]?.metadata as Record<string, any>) || {};
      if (secMeta[enField] !== undefined && secMeta[enField] !== null && secMeta[enField] !== '') {
        return secMeta[enField] as string;
      }
      const defMeta = (DEFAULT_CMS_CONTENT[sectionKey]?.metadata as Record<string, any>) || {};
      if (defMeta[enField] !== undefined && defMeta[enField] !== null) {
        return defMeta[enField] as string;
      }
      // If it's a custom metadata field (like spec_*), fallback to Spanish metadata value if no English yet
      if (isMetadataField) {
        const rawVal = (draftMeta[field] ?? secMeta[field] ?? defMeta[field] ?? '') as string;
        if (rawVal) return translationService.translateFallbackText(rawVal);
        return '';
      }
      // Fallback to Spanish field if no English exists yet
      const baseVal = (content[sectionKey]?.[field as 'title' | 'subtitle' | 'body_text'] || DEFAULT_CMS_CONTENT[sectionKey]?.[field as 'title' | 'subtitle' | 'body_text'] || '') as string;
      if (baseVal) return translationService.translateFallbackText(baseVal);
      if (vesselMatch) {
        if (field === 'title') return translationService.translateFallbackText(vesselMatch.name);
        if (field === 'subtitle') return translationService.translateFallbackText(`${vesselMatch.builder || vesselMatch.type} • ${vesselMatch.capacity || `${vesselMatch.maxPax || 10} Pasajeros`}`);
        if (field === 'body_text') return translationService.translateFallbackText(vesselMatch.description || vesselMatch.tagline || '');
      }
      return '';
    }

    // When editing in Spanish mode:
    if (isMetadataField) {
      const draftMeta = (drafts[sectionKey]?.metadata as Record<string, any>) || {};
      if (draftMeta[field] !== undefined && draftMeta[field] !== null) {
        return draftMeta[field] as string;
      }
      const secMeta = (content[sectionKey]?.metadata as Record<string, any>) || {};
      if (secMeta[field] !== undefined && secMeta[field] !== null && secMeta[field] !== '') {
        return secMeta[field] as string;
      }
      const defMeta = (DEFAULT_CMS_CONTENT[sectionKey]?.metadata as Record<string, any>) || {};
      if (defMeta[field] !== undefined && defMeta[field] !== null) {
        return defMeta[field] as string;
      }
      return '';
    }

    if (drafts[sectionKey] && (drafts[sectionKey] as any)[field] !== undefined && (drafts[sectionKey] as any)[field] !== null) {
      return (drafts[sectionKey] as any)[field] as string;
    }
    const sec = content[sectionKey];
    if (sec && (sec as any)[field] !== undefined && (sec as any)[field] !== null && (sec as any)[field] !== '') {
      return (sec as any)[field] as string;
    }
    const def = DEFAULT_CMS_CONTENT[sectionKey];
    if (def && (def as any)[field] !== undefined && (def as any)[field] !== null) {
      return (def as any)[field] as string;
    }
    if (vesselMatch) {
      if (field === 'title') return vesselMatch.name;
      if (field === 'subtitle') return `${vesselMatch.builder || vesselMatch.type} • ${vesselMatch.capacity || `${vesselMatch.maxPax || 10} Pasajeros`}`;
      if (field === 'body_text') return vesselMatch.description || vesselMatch.tagline || '';
    }
    return '';
  };

  // Set draft field respecting active editorLanguage
  const setField = (sectionKey: string, field: string, value: string) => {
    if (field === 'media_url') {
      setDrafts((prev) => ({
        ...prev,
        [sectionKey]: {
          ...prev[sectionKey],
          media_url: value,
        },
      }));
      return;
    }

    const isMetadataField = !['title', 'subtitle', 'body_text'].includes(field);

    if (editorLanguage === 'EN') {
      const enField = `${field}_en`;
      const currentMeta =
        (content[sectionKey]?.metadata as Record<string, any>) ||
        (DEFAULT_CMS_CONTENT[sectionKey]?.metadata as Record<string, any>) ||
        {};
      const draftMeta = (drafts[sectionKey]?.metadata as Record<string, any>) || {};

      setDrafts((prev) => ({
        ...prev,
        [sectionKey]: {
          ...prev[sectionKey],
          metadata: {
            ...currentMeta,
            ...draftMeta,
            [enField]: value,
          },
        },
      }));
      return;
    }

    if (isMetadataField) {
      const currentMeta =
        (content[sectionKey]?.metadata as Record<string, any>) ||
        (DEFAULT_CMS_CONTENT[sectionKey]?.metadata as Record<string, any>) ||
        {};
      const draftMeta = (drafts[sectionKey]?.metadata as Record<string, any>) || {};

      setDrafts((prev) => ({
        ...prev,
        [sectionKey]: {
          ...prev[sectionKey],
          metadata: {
            ...currentMeta,
            ...draftMeta,
            [field]: value,
          },
        },
      }));
      return;
    }

    setDrafts((prev) => ({
      ...prev,
      [sectionKey]: {
        ...prev[sectionKey],
        [field as 'title' | 'subtitle' | 'body_text']: value,
      },
    }));
  };

  // Check if there are unsaved drafts
  const hasUnsavedChanges = useMemo(() => {
    return Object.keys(drafts).length > 0;
  }, [drafts]);

  // Handle Save All with automatic AI translation for updated Spanish fields
  const handleSaveAll = async () => {
    if (!hasUnsavedChanges) return;
    setIsSaving(true);

    try {
      const finalDrafts: Record<string, Partial<SiteContent>> = { ...drafts };

      // If saving from Spanish mode, auto-generate English translations with AI
      for (const sectionKey of Object.keys(finalDrafts)) {
        const d = finalDrafts[sectionKey];
        const existingContentMeta =
          (content[sectionKey]?.metadata as Record<string, any>) ||
          (DEFAULT_CMS_CONTENT[sectionKey]?.metadata as Record<string, any>) ||
          {};
        const draftMeta = (d.metadata as Record<string, any>) || {};
        const combinedMeta = { ...existingContentMeta, ...draftMeta };

        if (sectionKey.endsWith('_logbook') || sectionKey === 'footer_contact' || sectionKey === 'home_hero_banners') {
          finalDrafts[sectionKey] = {
            ...d,
            metadata: combinedMeta,
          };
          continue;
        }

        // If Spanish texts were edited, translate them to English using Gemini if configured
        if (editorLanguage === 'ES' && translationService.hasGeminiKey() && (d.title !== undefined || d.subtitle !== undefined || d.body_text !== undefined)) {
          const currentSec = content[sectionKey] || DEFAULT_CMS_CONTENT[sectionKey] || {};
          const titleToTranslate = d.title ?? currentSec.title ?? '';
          const subtitleToTranslate = d.subtitle ?? currentSec.subtitle ?? '';
          const bodyToTranslate = d.body_text ?? currentSec.body_text ?? '';

          const translated = await translationService.translateSection({
            title: titleToTranslate,
            subtitle: subtitleToTranslate,
            body_text: bodyToTranslate,
          });

          finalDrafts[sectionKey] = {
            ...d,
            metadata: {
              ...combinedMeta,
              title_en: translated.title_en || combinedMeta.title_en,
              subtitle_en: translated.subtitle_en || combinedMeta.subtitle_en,
              body_text_en: translated.body_text_en || combinedMeta.body_text_en,
            },
          };
        } else {
          finalDrafts[sectionKey] = {
            ...d,
            metadata: combinedMeta,
          };
        }
      }

      const res = await onSaveAllSections(finalDrafts);
      setIsSaving(false);
      if (res.success) {
        setDrafts({});
        refreshContent();
        setSaveSuccessMsg(
          editorLanguage === 'EN'
            ? '¡Cambios en inglés guardados con éxito!'
            : '¡Contenido guardado y publicado en la web con éxito!'
        );
        setTimeout(() => setSaveSuccessMsg(null), 4500);
      }
    } catch {
      setIsSaving(false);
    }
  };

  // Auto-translate ALL sections of the ENTIRE website on demand
  const handleTranslateAllSiteWithAi = async () => {
    if (!translationService.hasGeminiKey()) {
      setApiKeyInput(translationService.getGeminiApiKey());
      setShowApiKeyModal(true);
      return;
    }

    setIsTranslatingWithAi(true);

    const allSections: Array<{ key: string; label: string; isLogbook?: boolean }> = [
      { key: 'home_hero', label: 'Portada: Portada Principal Hero' },
      { key: 'home_intro', label: 'Portada: Introducción a la Experiencia' },
      { key: 'flota_vegvisir', label: 'Flota: Velero Vegvisir' },
      { key: 'flota_terranova', label: 'Flota: Yate Terranova' },
      ...otherActiveVessels.map((v) => ({
        key: `flota_${v.id}`,
        label: `Flota: ${v.name}`,
      })),
      { key: 'lodge_info', label: 'Lodge: Información & Estadía' },
      { key: 'lodge_dining', label: 'Lodge: Gastronomía & Quincho' },
      { key: 'expeditions_hero', label: 'Expediciones: Travesías Australes' },
      { key: 'expeditions_selkirk', label: 'Expediciones: Isla Selkirk' },
      { key: 'contact_info', label: 'Contacto: Concierge & Asesoría' },
      { key: 'bank_details', label: 'Contacto: Datos Bancarios' },
      { key: 'vegvisir_logbook', label: 'Bitácora Náutica: Velero Vegvisir', isLogbook: true },
      { key: 'terranova_logbook', label: 'Bitácora Náutica: Yate Terranova', isLogbook: true },
      ...otherActiveVessels.map((v) => ({
        key: `${getVesselSlug(v)}_logbook`,
        label: `Bitácora Náutica: ${v.name}`,
        isLogbook: true,
      })),
      { key: 'lodge_logbook', label: 'Bitácora & Diseño: Lodge Rincón', isLogbook: true },
    ];

    const total = allSections.length;
    let newDrafts = { ...drafts };

    try {
      for (let i = 0; i < total; i++) {
        const { key, label, isLogbook } = allSections[i];
        setTranslationProgress({ current: i + 1, total, label });

        const currentSec = content[key] || DEFAULT_CMS_CONTENT[key] || {};
        const currentMeta =
          (newDrafts[key]?.metadata as Record<string, any>) ||
          (currentSec.metadata as Record<string, any>) ||
          (DEFAULT_CMS_CONTENT[key]?.metadata as Record<string, any>) ||
          {};

        if (isLogbook) {
          const entriesToTranslate = currentMeta.entries || {};
          const translatedEntries = await translationService.translateLogbookEntries(entriesToTranslate);
          newDrafts[key] = {
            ...currentSec,
            ...newDrafts[key],
            section_key: key,
            metadata: {
              ...currentMeta,
              ...((newDrafts[key]?.metadata as any) || {}),
              entries: translatedEntries,
            },
          };
        } else {
          const vMatch = findVesselForSectionKey(key);
          const titleEs = (newDrafts[key]?.title ?? currentSec.title ?? DEFAULT_CMS_CONTENT[key]?.title ?? vMatch?.name ?? '') as string;
          const subtitleEs = (newDrafts[key]?.subtitle ?? currentSec.subtitle ?? DEFAULT_CMS_CONTENT[key]?.subtitle ?? (vMatch ? `${vMatch.builder || vMatch.type} • ${vMatch.capacity || `${vMatch.maxPax || 10} Pasajeros`}` : '')) as string;
          const bodyEs = (newDrafts[key]?.body_text ?? currentSec.body_text ?? DEFAULT_CMS_CONTENT[key]?.body_text ?? vMatch?.description ?? vMatch?.tagline ?? '') as string;

          const trans = await translationService.translateSection({
            title: titleEs,
            subtitle: subtitleEs,
            body_text: bodyEs,
          });

          newDrafts[key] = {
            ...currentSec,
            ...newDrafts[key],
            section_key: key,
            metadata: {
              ...currentMeta,
              ...((newDrafts[key]?.metadata as any) || {}),
              title_en: trans.title_en,
              subtitle_en: trans.subtitle_en,
              body_text_en: trans.body_text_en,
            },
          };
        }
      }

      setDrafts(newDrafts);
      setIsTranslatingWithAi(false);
      setTranslationProgress(null);
      setEditorLanguage('EN');
      setSaveSuccessMsg('✨ ¡Todo el sitio web fue traducido al inglés con IA! Estás en modo de revisión en inglés.');
      setTimeout(() => setSaveSuccessMsg(null), 5500);
    } catch (err) {
      console.error('Error in translate all:', err);
      setIsTranslatingWithAi(false);
      setTranslationProgress(null);
    }
  };

  const handleSaveApiKey = () => {
    translationService.setGeminiApiKey(apiKeyInput);
    setApiKeySavedMsg(true);
    setTimeout(() => {
      setApiKeySavedMsg(false);
      setShowApiKeyModal(false);
    }, 1200);
  };

  const handleResetDrafts = () => {
    if (window.confirm('¿Deseas descartar todas las modificaciones no guardadas?')) {
      setDrafts({});
    }
  };

  // Handle Media File Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !mediaModal) return;
    const file = e.target.files[0];
    setUploadingMedia(true);
    const res = await onUploadMedia(file);
    setUploadingMedia(false);
    if (res.success && res.url) {
      if (mediaModal.entryId) {
        setLogbookEntryField(mediaModal.sectionKey as any, mediaModal.entryId, 'image', res.url);
      } else {
        setField(mediaModal.sectionKey, 'media_url', res.url);
      }
      setMediaModal((prev) => (prev ? { ...prev, currentValue: res.url! } : null));
    }
  };

  const [ingestingVideo, setIngestingVideo] = useState(false);

  return (
    <CmsContext.Provider value={{ getField, setField, editorLanguage }}>
      <div className="space-y-4">
      {/* ========================================================================= */}
      {/* TOP CONTROL TOOLBAR */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          
          {/* Left Title & Live Indicator */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0f2b48] text-white flex items-center justify-center shadow-md">
              <Sparkles className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-base sm:text-lg font-bold text-[#0f2b48]">
                  Editor CMS Visual en Vivo
                </h3>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  <span>Edición Directa en Pantalla</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 font-light">
                Haz clic y escribe directamente sobre los textos para editarlos en tiempo real.
              </p>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {hasUnsavedChanges && (
              <button
                type="button"
                onClick={handleResetDrafts}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-700 hover:bg-rose-50 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Descartar ({Object.keys(drafts).length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveAll}
              disabled={!hasUnsavedChanges || isSaving}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-2 shadow-md cursor-pointer ${
                hasUnsavedChanges
                  ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white shadow-emerald-600/25 ring-2 ring-emerald-400'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
              }`}
            >
              {isSaving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Publicando en Supabase...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>{hasUnsavedChanges ? `Guardar y Publicar en Vivo (${Object.keys(drafts).length})` : 'Sin cambios pendientes'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                const targetRoute =
                  activePage === 'home'
                    ? '/'
                    : activePage === 'vegvisir'
                    ? '/velero-vegvisir'
                    : activePage === 'terranova'
                    ? '/yate-terranova'
                    : activePage === 'lodge'
                    ? '/lodge'
                    : activePage === 'expeditions'
                    ? '/expediciones'
                    : activeCustomVessel
                    ? getVesselPath(activeCustomVessel)
                    : '/';
                if (onNavigate) onNavigate(targetRoute);
                else window.open(targetRoute, '_blank');
              }}
              className="bg-slate-50 hover:bg-slate-100 text-[#0f2b48] font-bold py-2 px-3 rounded-xl text-xs transition border border-slate-200/80 flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <span>Ver Web Pública</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#0f2b48]" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs (Single Line Horizontal Capsule Row) & Bilingual / AI Controls */}
        <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Capsule Sub-Tabs (Single Line with Horizontal Scroll) */}
          <div className="overflow-x-auto select-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] py-1 max-w-full">
            <div className="p-1 bg-slate-100/90 border border-slate-200/80 rounded-full inline-flex items-center gap-1 shadow-inner min-w-max">
              {[
                { id: 'home', label: 'Inicio (Home)', icon: Home },
                { id: 'hero_carousel', label: 'Carrusel Hero (4 Banners)', icon: Sparkles },
                { id: 'vegvisir', label: 'Velero Vegvisir', icon: Sailboat },
                { id: 'terranova', label: 'Yate Terranova', icon: Ship },
                ...otherActiveVessels.map((v) => ({
                  id: `flota_${v.id}`,
                  label: v.name,
                  icon: v.type?.toLowerCase().includes('velero') ? Sailboat : Ship,
                })),
                { id: 'lodge', label: 'Lodge Rincón', icon: BedDouble },
                { id: 'expeditions', label: 'Expediciones', icon: Compass },
                { id: 'logbook', label: 'Bitácoras & Book', icon: BookOpen },
                { id: 'footer', label: 'Footer & Redes', icon: Share2 },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activePage === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActivePage(tab.id as any)}
                    className={`px-4 py-2 rounded-full text-xs transition-all duration-200 flex items-center gap-2 cursor-pointer shrink-0 whitespace-nowrap select-none ${
                      isActive
                        ? 'bg-[#0f2b48] text-white shadow-md shadow-[#0f2b48]/25 font-bold scale-[1.02]'
                        : 'text-slate-600 hover:text-[#0f2b48] hover:bg-white/90 font-medium'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-sky-300' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bilingual Language Switcher & AI Actions (Capsule Style) */}
          <div className="flex items-center gap-2 shrink-0 self-end lg:self-auto">
            {/* Language Switcher in Public Site Style: ES · EN */}
            <div className="inline-flex items-center bg-slate-100/90 border border-slate-300/80 rounded-full p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setEditorLanguage('ES')}
                className={`px-3 py-1 rounded-full text-xs transition-all cursor-pointer ${
                  editorLanguage === 'ES'
                    ? 'bg-white text-slate-950 shadow-xs font-extrabold'
                    : 'text-slate-400 hover:text-slate-700 font-semibold'
                }`}
                title="Editar versión en Español"
              >
                ES
              </button>
              <span className="text-slate-300 px-0.5 select-none text-xs">·</span>
              <button
                type="button"
                onClick={() => setEditorLanguage('EN')}
                className={`px-3 py-1 rounded-full text-xs transition-all cursor-pointer ${
                  editorLanguage === 'EN'
                    ? 'bg-[#0f2b48] text-white shadow-xs font-extrabold ring-1 ring-sky-400'
                    : 'text-slate-400 hover:text-slate-700 font-semibold'
                }`}
                title="Editar versión en Inglés (IA)"
              >
                EN
              </button>
            </div>

            {/* Translate Entire Website with AI (Compact Icon-Only Button) */}
            <button
              type="button"
              onClick={handleTranslateAllSiteWithAi}
              disabled={isTranslatingWithAi}
              className="w-8 h-8 rounded-full bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 flex items-center justify-center transition cursor-pointer shadow-2xs hover:scale-105 duration-200 disabled:opacity-50 shrink-0"
              title="Traducir automáticamente TODO el sitio web al inglés con Inteligencia Artificial"
              aria-label="Traducir Todo con IA"
            >
              {isTranslatingWithAi ? (
                <div className="w-3.5 h-3.5 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4 text-purple-600" />
              )}
            </button>

            {/* Configure Gemini API Key Button */}
            <button
              type="button"
              onClick={() => {
                setApiKeyInput(translationService.getGeminiApiKey());
                setShowApiKeyModal(true);
              }}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 flex items-center justify-center transition cursor-pointer shadow-2xs hover:scale-105 duration-200 shrink-0"
              title="Configurar Google Gemini API Key"
              aria-label="Configurar API Key"
            >
              <Key className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

        {/* English Mode Information Banner */}
        {editorLanguage === 'EN' && (
          <div className="bg-sky-50 border border-sky-200 text-sky-950 p-3 rounded-2xl flex items-center justify-between gap-3 text-xs animate-fadeIn">
            <div className="flex items-center gap-2">
              <span className="text-base">🇬🇧</span>
              <div>
                <strong className="font-bold">Modo de Edición y Revisión en Inglés:</strong>
                <span className="ml-1 text-sky-800">
                  Estás visualizando los textos en inglés. Puedes hacer clic sobre cualquier texto para editarlo directamente y afinar la traducción de la IA.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditorLanguage('ES')}
              className="text-xs text-sky-700 underline font-bold hover:text-sky-900 shrink-0 cursor-pointer"
            >
              Volver a Español
            </button>
          </div>
        )}

        {/* SUCCESS NOTIFICATION TOAST */}
        {saveSuccessMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-2xl flex items-center gap-2 text-xs font-medium animate-fadeIn">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* VISUAL CANVAS VIEWPORT (EXACT PUBLIC SITE REPLICA / PANTALLA COMPLETA) */}
      {/* ========================================================================= */}
      <div className={`${isFullscreen ? 'fixed inset-0 z-50 overflow-y-auto bg-slate-950 p-0' : 'flex justify-center bg-slate-200/60 p-2 sm:p-4 rounded-3xl border border-slate-300/80 min-h-[700px] overflow-hidden'}`}>
        <div className={`w-full bg-white transition-all duration-300 relative ${isFullscreen ? 'min-h-screen rounded-none shadow-none border-none' : 'max-w-7xl rounded-2xl overflow-hidden shadow-2xl border border-slate-300'}`}>
          
          {/* SIMULATED PUBLIC BROWSER HEADER */}
          <header className={`bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-40 shadow-xs ${isFullscreen ? 'bg-white/95 backdrop-blur-md' : ''}`}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center">
                <Compass className="w-5 h-5 text-slate-800 animate-spin-slow" />
              </div>
              <div>
                <span className="font-serif font-bold text-sm tracking-wider text-slate-900 block uppercase">
                  Yates Chile
                </span>
                <span className="text-[9px] uppercase tracking-widest text-slate-500 font-mono block -mt-0.5">
                  Sailing & Lodge
                </span>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-700">
              <span className={`cursor-pointer pb-1 ${activePage === 'home' ? 'text-slate-900 border-b-2 border-slate-900 font-bold' : 'hover:text-slate-900'}`} onClick={() => setActivePage('home')}>
                Inicio
              </span>
              <span className={`cursor-pointer pb-1 ${activePage === 'hero_carousel' ? 'text-slate-900 border-b-2 border-slate-900 font-bold' : 'hover:text-slate-900'}`} onClick={() => setActivePage('hero_carousel')}>
                Carrusel Hero
              </span>
              <span className={`cursor-pointer pb-1 ${activePage === 'vegvisir' || activePage === 'terranova' || activePage.startsWith('flota_') ? 'text-slate-900 border-b-2 border-slate-900 font-bold' : 'hover:text-slate-900'}`} onClick={() => setActivePage('vegvisir')}>
                La Flota ▾
              </span>
              <span className={`cursor-pointer pb-1 ${activePage === 'lodge' ? 'text-slate-900 border-b-2 border-slate-900 font-bold' : 'hover:text-slate-900'}`} onClick={() => setActivePage('lodge')}>
                El Lodge
              </span>
              <span className={`cursor-pointer pb-1 ${activePage === 'expeditions' ? 'text-slate-900 border-b-2 border-slate-900 font-bold' : 'hover:text-slate-900'}`} onClick={() => setActivePage('expeditions')}>
                Expediciones
              </span>
            </nav>

            <div className="flex items-center gap-2">
              {/* If in Fullscreen and has drafts, quick save button */}
              {isFullscreen && hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={handleSaveAll}
                  disabled={isSaving}
                  className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar ({Object.keys(drafts).length})</span>
                </button>
              )}

              <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full border border-slate-200 text-slate-600 bg-slate-50">
                ES · EN
              </span>

              {/* Fullscreen Toggle Button */}
              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                className={`p-2 rounded-full border transition-all flex items-center justify-center cursor-pointer shadow-2xs hover:scale-105 ${
                  isFullscreen
                    ? 'bg-[#0f2b48] text-white border-[#0f2b48] shadow-md ring-2 ring-sky-400'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                }`}
                title={isFullscreen ? 'Salir de Pantalla Completa (ESC)' : 'Ver en Pantalla Completa'}
                aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ver en pantalla completa'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 text-sky-300" />
                ) : (
                  <Maximize2 className="w-4 h-4 text-slate-700" />
                )}
              </button>
            </div>
          </header>

          {/* ======================================================================= */}
          {/* 1. PÁGINA DE INICIO (HOME) - EXACT REPLICA */}
          {/* ======================================================================= */}
          {activePage === 'home' && (
            <div className="space-y-0">
              
              {/* HERO CAROUSEL SECTION (EXACT PUBLIC BOTTOM-LEFT LAYOUT) */}
              <section className="relative h-[460px] sm:h-[500px] flex items-end justify-start bg-slate-950 text-white overflow-hidden border-b border-slate-800 group/hero">
                {isMediaVideo(getField('home_hero', 'media_url')) ? (
                  <video
                    src={normalizeExternalMediaUrl(getField('home_hero', 'media_url'))}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover opacity-85"
                  />
                ) : (
                  <img
                    src={normalizeExternalMediaUrl(getField('home_hero', 'media_url')) || '/velero-vegvisir.jpg'}
                    alt="Hero Background"
                    className="absolute inset-0 w-full h-full object-cover opacity-85"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = getMediaFallbackUrl(getField('home_hero', 'media_url')) || '/velero-vegvisir.jpg';
                    }}
                  />
                )}
                
                {/* Ultra-Light Overlay Gradient */}
                <div className="absolute inset-0 bg-gradient-to-tr from-slate-950/90 via-slate-950/30 to-transparent z-0" />

                {/* Edit Media Trigger Button */}
                <button
                  type="button"
                  onClick={() =>
                    setMediaModal({
                      sectionKey: 'home_hero',
                      label: 'Imagen o Video de Fondo del Hero de Inicio',
                      currentValue: getField('home_hero', 'media_url'),
                    })
                  }
                  className="absolute top-4 right-4 bg-slate-950/80 hover:bg-slate-950 text-white border border-white/20 px-3 py-1.5 rounded-xl font-bold text-xs shadow-lg flex items-center gap-1.5 transition z-30 cursor-pointer backdrop-blur-md"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                  <span>Cambiar Fondo Hero</span>
                </button>

                {/* Slide Main Content — Exact Minimalist Bottom-Left Layout */}
                <div className="relative z-10 max-w-7xl mx-auto w-full px-6 sm:px-10 pb-7 sm:pb-9">
                  <div className="max-w-md text-left space-y-2 text-white">
                    
                    {/* Minimalist Badge (Direct Inline Editing) */}
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-950/40 border border-white/20 text-white text-[10px] font-semibold uppercase tracking-widest backdrop-blur-md shadow-md">
                      <Compass className="w-3 h-3 text-white shrink-0" />
                      <InlineText
                        sectionKey="home_hero"
                        field="subtitle"
                        tag="span"
                        fallback="Aventura en Territorios Inexplorados"
                        className="text-white font-semibold"
                      />
                    </div>

                    {/* Title in Pure White (Direct Inline Editing) */}
                    <InlineText
                      sectionKey="home_hero"
                      field="title"
                      tag="h1"
                      fallback="EXPEDICIONES PATAGONIA & JUAN FERNÁNDEZ"
                      className="text-base sm:text-lg lg:text-xl font-bold tracking-tight text-white leading-snug block"
                    />

                    {/* Description (Direct Inline Editing) */}
                    <InlineText
                      sectionKey="home_hero"
                      field="body_text"
                      tag="p"
                      fallback="Navegaciones exclusivas en velero y yate de expedición, junto a estadías íntimas en nuestro Lodge Rincón de Navegantes."
                      multiline={true}
                      className="text-slate-200 text-[11px] sm:text-xs font-normal leading-relaxed max-w-sm opacity-90 block"
                    />

                    {/* Single Primary Action CTA */}
                    <div className="pt-1">
                      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-950 font-bold text-xs hover:bg-slate-100 transition shadow-lg">
                        <Compass className="w-3.5 h-3.5 text-slate-950" />
                        <span>Explorar Expediciones</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom-right Carousel Controls Replica */}
                <div className="absolute bottom-6 right-6 sm:right-10 z-20 flex items-center gap-2 bg-slate-950/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-xs font-mono">
                  <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">BABOR</span>
                  <span className="text-white font-bold text-[10px]">01 / 03</span>
                  <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">ESTRIBOR</span>
                </div>
              </section>

              {/* GRID INMERSIVO: 3 CARDS (EXACT PUBLIC SECTION) */}
              <section className="py-16 bg-slate-50 border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  
                  <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
                    <div className="inline-block bg-slate-200/80 px-3 py-1 rounded-full border border-slate-300">
                      <InlineText
                        sectionKey="home_intro"
                        field="subtitle"
                        tag="span"
                        fallback="AVENTURA EN TERRITORIOS INEXPLORADOS & PRÍSTINOS"
                        className="text-slate-600 font-bold text-xs uppercase tracking-widest"
                      />
                    </div>

                    <InlineText
                      sectionKey="home_intro"
                      field="title"
                      tag="h2"
                      fallback="Tres Formas de Vivir la Aventura Austral"
                      className="font-serif text-2xl sm:text-4xl font-bold text-slate-900 block"
                    />

                    <InlineText
                      sectionKey="home_intro"
                      field="body_text"
                      tag="p"
                      fallback="Explora el Archipiélago Juan Fernández, Isla Alejandro Selkirk y los fiordos del Cabo de Hornos a través de nuestras tres experiencias exclusivas."
                      multiline={true}
                      className="text-slate-600 text-sm sm:text-base block max-w-2xl mx-auto"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    
                    {/* Card 1: Velero Vegvisir */}
                    <div className="group relative rounded-3xl overflow-hidden shadow-xl border border-slate-200 min-h-[440px] flex flex-col justify-end px-4 sm:px-5 py-8 text-white transition-all duration-500 hover:-translate-y-1">
                      <img
                        src={getField('flota_vegvisir', 'media_url') || '/velero-vegvisir.jpg'}
                        alt="Velero Vegvisir"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
                      
                      <button
                        type="button"
                        onClick={() =>
                          setMediaModal({
                            sectionKey: 'flota_vegvisir',
                            label: 'Foto del Velero Vegvisir',
                            currentValue: getField('flota_vegvisir', 'media_url'),
                          })
                        }
                        className="absolute top-4 right-4 bg-slate-950/70 hover:bg-slate-950 text-white p-2 rounded-xl text-xs z-20 cursor-pointer border border-white/20 backdrop-blur-xs"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-sky-300" />
                      </button>

                      <div className="relative z-10 h-[140px] flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <InlineText
                            sectionKey="flota_vegvisir"
                            field="title"
                            tag="h3"
                            fallback="Velero Vegvisir"
                            className="font-serif text-xl font-bold text-white block"
                          />
                          <InlineText
                            sectionKey="flota_vegvisir"
                            field="body_text"
                            tag="p"
                            fallback="Velero de Altamar Dufour 52.5 ft francés de expedición austral con Starlink 24/7 y autonomía total."
                            multiline={true}
                            className="text-slate-300 text-xs leading-relaxed opacity-95 line-clamp-3 block"
                          />
                        </div>
                        <div className="flex items-center gap-2 text-white font-bold text-xs uppercase tracking-wider">
                          <span>Explorar Velero</span>
                          <ArrowRight className="w-4 h-4 text-white" />
                        </div>
                      </div>
                    </div>

                    {/* Card 2: Yate Terranova */}
                    <div className="group relative rounded-3xl overflow-hidden shadow-xl border border-slate-200 min-h-[440px] flex flex-col justify-end px-4 sm:px-5 py-8 text-white transition-all duration-500 hover:-translate-y-1">
                      <img
                        src={getField('flota_terranova', 'media_url') || '/yate-terranova.jpg'}
                        alt="Yate Terranova"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
                      
                      <button
                        type="button"
                        onClick={() =>
                          setMediaModal({
                            sectionKey: 'flota_terranova',
                            label: 'Foto del Yate Terranova',
                            currentValue: getField('flota_terranova', 'media_url'),
                          })
                        }
                        className="absolute top-4 right-4 bg-slate-950/70 hover:bg-slate-950 text-white p-2 rounded-xl text-xs z-20 cursor-pointer border border-white/20 backdrop-blur-xs"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-sky-300" />
                      </button>

                      <div className="relative z-10 h-[140px] flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <InlineText
                            sectionKey="flota_terranova"
                            field="title"
                            tag="h3"
                            fallback="Yate Terranova"
                            className="font-serif text-xl font-bold text-white block"
                          />
                          <InlineText
                            sectionKey="flota_terranova"
                            field="body_text"
                            tag="p"
                            fallback="Yate Hatteras 65ft LRC americano de 3 cubiertas (20 PAX • 5 cabinas • 5 baños) con 3.000 MN de autonomía y Starlink 24/7."
                            multiline={true}
                            className="text-slate-300 text-xs leading-relaxed opacity-95 line-clamp-3 block"
                          />
                        </div>
                        <div className="flex items-center gap-2 text-white font-bold text-xs uppercase tracking-wider">
                          <span>Explorar Yate</span>
                          <ArrowRight className="w-4 h-4 text-white" />
                        </div>
                      </div>
                    </div>

                    {/* Cards dinámicas para otras embarcaciones activas (ej: Velero Punta Sur) */}
                    {otherActiveVessels.map((v) => {
                      const secKey = `flota_${v.id}`;
                      const vesselType = v.type?.toLowerCase().includes('velero') ? 'Velero' : 'Embarcación';
                      return (
                        <div key={v.id} className="group relative rounded-3xl overflow-hidden shadow-xl border border-slate-200 min-h-[440px] flex flex-col justify-end px-4 sm:px-5 py-8 text-white transition-all duration-500 hover:-translate-y-1">
                          <img
                            src={getField(secKey, 'media_url') || v.mainImage || '/velero-vegvisir.jpg'}
                            alt={v.name}
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = getMediaFallbackUrl(getField(secKey, 'media_url')) || v.mainImage || '/velero-vegvisir.jpg';
                            }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
                          
                          <button
                            type="button"
                            onClick={() =>
                              setMediaModal({
                                sectionKey: secKey,
                                label: `Foto de ${v.name}`,
                                currentValue: getField(secKey, 'media_url') || v.mainImage || '',
                              })
                            }
                            className="absolute top-4 right-4 bg-slate-950/70 hover:bg-slate-950 text-white p-2 rounded-xl text-xs z-20 cursor-pointer border border-white/20 backdrop-blur-xs"
                          >
                            <ImageIcon className="w-3.5 h-3.5 text-sky-300" />
                          </button>

                          <div className="relative z-10 h-[140px] flex flex-col justify-between">
                            <div className="space-y-1.5">
                              <InlineText
                                sectionKey={secKey}
                                field="title"
                                tag="h3"
                                fallback={v.name}
                                className="font-serif text-xl font-bold text-white block"
                              />
                              <InlineText
                                sectionKey={secKey}
                                field="body_text"
                                tag="p"
                                fallback={v.description || v.tagline || ''}
                                multiline={true}
                                className="text-slate-300 text-xs leading-relaxed opacity-95 line-clamp-3 block"
                              />
                            </div>
                            <div className="flex items-center gap-2 text-white font-bold text-xs uppercase tracking-wider">
                              <span>Explorar {vesselType}</span>
                              <ArrowRight className="w-4 h-4 text-white" />
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {/* Card 3: Lodge Rincón de Navegantes */}
                    <div className="group relative rounded-3xl overflow-hidden shadow-xl border border-slate-200 min-h-[440px] flex flex-col justify-end px-4 sm:px-5 py-8 text-white transition-all duration-500 hover:-translate-y-1">
                      <img
                        src={getField('lodge_info', 'media_url') || '/rincon-de-navegantes.jpg'}
                        alt="Lodge Rincón de Navegantes"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
                      
                      <button
                        type="button"
                        onClick={() =>
                          setMediaModal({
                            sectionKey: 'lodge_info',
                            label: 'Foto del Lodge Rincón',
                            currentValue: getField('lodge_info', 'media_url'),
                          })
                        }
                        className="absolute top-4 right-4 bg-slate-950/70 hover:bg-slate-950 text-white p-2 rounded-xl text-xs z-20 cursor-pointer border border-white/20 backdrop-blur-xs"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-sky-300" />
                      </button>

                      <div className="relative z-10 h-[140px] flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <InlineText
                            sectionKey="lodge_info"
                            field="title"
                            tag="h3"
                            fallback="Lodge Rincón de Navegantes"
                            className="font-serif text-xl font-bold text-white block"
                          />
                          <InlineText
                            sectionKey="lodge_info"
                            field="body_text"
                            tag="p"
                            fallback="Lodge frente al mar en Uberlindo Andaur 222 (11 PAX • 4 cabinas con baño privado), amplio quincho, terraza y exploraciones en Robinson Crusoe."
                            multiline={true}
                            className="text-slate-300 text-xs leading-relaxed opacity-95 line-clamp-3 block"
                          />
                        </div>
                        <div className="flex items-center gap-2 text-white font-bold text-xs uppercase tracking-wider">
                          <span>Conocer el Lodge</span>
                          <ArrowRight className="w-4 h-4 text-white" />
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              </section>

              {/* EXPEDITION CALENDAR COMPONENT (EXACT PUBLIC MODULE) */}
              <ExpeditionCalendar />
            </div>
          )}

          {/* ======================================================================= */}
          {/* NUEVO: CONFIGURACIÓN CARRUSEL HERO (HASTA 4 BANNERS VITRINA) */}
          {/* ======================================================================= */}
          {activePage === 'hero_carousel' && (() => {
            const banners = getHeroBanners();
            const bannerSlots = Array.from({ length: MAX_HERO_BANNERS }, (_, idx) => idx);
            const currentBanner: HeroBannerConfig = banners[activeHeroBannerIndex] || {
              id: `banner-${activeHeroBannerIndex + 1}`,
              title: '',
              subtitle: '',
              description: '',
              media_url: '',
              brochure_url: '',
              expedition_type: 'ruta-juan-fernandez',
              is_active: true,
            };

            const visiblePublicBannerIndices = bannerSlots.filter((idx) => {
              const b = banners[idx];
              return Boolean(b && b.is_active !== false && isHeroBannerConfigured(b));
            });
            const isCurrentBannerConfigured = isHeroBannerConfigured(currentBanner);
            const isCurrentBannerActive = currentBanner.is_active !== false;
            const isCurrentBannerVisiblePublic = isCurrentBannerConfigured && isCurrentBannerActive;
            const isLastVisibleBanner = isCurrentBannerVisiblePublic && visiblePublicBannerIndices.length <= 1;

            const isCurrentMediaValid = isValidDriveOrDropboxUrl(currentBanner.media_url);
            const normalizedMedia = normalizeExternalMediaUrl(currentBanner.media_url);
            const isVideo = isMediaVideo(currentBanner.media_url);

            const currentCategories = getExpeditionCategories();
            const expeditionTypeOptions: LuxurySelectOption[] = currentCategories.map((cat, idx) => {
              const IconComp = getCategoryIconComponent(cat.icon);
              const badgeColors = [
                'bg-sky-50 text-sky-800 border-sky-200',
                'bg-indigo-50 text-indigo-800 border-indigo-200',
                'bg-emerald-50 text-emerald-800 border-emerald-200',
                'bg-amber-50 text-amber-800 border-amber-200',
                'bg-purple-50 text-purple-800 border-purple-200',
                'bg-teal-50 text-teal-800 border-teal-200',
              ];
              const colorClass = badgeColors[idx % badgeColors.length];

              return {
                value: cat.id,
                label: cat.name,
                subtitle: cat.subtitle,
                icon: IconComp,
                badge: cat.tag ? { text: cat.tag, className: colorClass } : undefined,
              };
            });

            return (
              <div className="bg-slate-50 min-h-screen py-8 px-4 sm:px-8 space-y-8 max-w-6xl mx-auto">
                {/* Header informativo */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-200 text-[11px] font-bold tracking-wider uppercase">
                      <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                      <span>Vitrina de Marketing • Hasta {MAX_HERO_BANNERS} Banners</span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0b192c]">
                      Configuración del Carrusel Hero
                    </h2>
                    <p className="text-slate-500 text-xs sm:text-sm max-w-2xl leading-relaxed">
                      Personaliza hasta {MAX_HERO_BANNERS} banners para el inicio del sitio web. Cada banner incluye imagen o video de fondo (Google Drive o Dropbox), textos en español e inglés, brochure descargable, categoría de expedición y control de visibilidad para activarlo u ocultarlo sin perder su configuración.
                    </p>
                  </div>
                  <div className="shrink-0 flex items-center gap-2.5 bg-slate-50 border border-slate-200/90 rounded-2xl px-4 py-3 self-start md:self-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs" />
                    <div className="text-xs">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                        Visibles en Web
                      </div>
                      <div className="font-bold text-[#0b192c] font-mono">
                        {String(visiblePublicBannerIndices.length).padStart(2, '0')} / {String(MAX_HERO_BANNERS).padStart(2, '0')} Activos
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sub-Tabs: Selector de los 4 Banners */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {bannerSlots.map((idx) => {
                    const b = banners[idx];
                    const isSelected = activeHeroBannerIndex === idx;
                    const isConfigured = isHeroBannerConfigured(b);
                    const isBannerActive = b?.is_active !== false;
                    const matchedCategory = currentCategories.find((c) => c.id === b?.expedition_type);
                    const typeLabel = !isConfigured
                      ? 'Sin configurar'
                      : !isBannerActive
                      ? 'Oculto'
                      : matchedCategory?.tag || matchedCategory?.name || 'Expedición';

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveHeroBannerIndex(idx)}
                        className={`p-4 sm:p-5 rounded-2xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'bg-[#0b192c] text-white border-[#0b192c] shadow-lg scale-[1.01]'
                            : !isConfigured || !isBannerActive
                            ? 'bg-white/75 text-slate-500 border-dashed border-slate-300 hover:border-slate-400 hover:bg-white shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/50 shadow-2xs'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                            isSelected ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className={`inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full truncate max-w-[150px] ${
                            !isConfigured
                              ? isSelected
                                ? 'bg-white/10 text-slate-300'
                                : 'bg-slate-100 text-slate-500'
                              : !isBannerActive
                              ? isSelected
                                ? 'bg-amber-500/20 text-amber-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                              : isSelected
                              ? 'bg-white/10 text-sky-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                          }`}>
                            {isConfigured && !isBannerActive && <EyeOff className="w-2.5 h-2.5 shrink-0" />}
                            {isConfigured && isBannerActive && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                            )}
                            <span className="truncate">{typeLabel}</span>
                          </span>
                        </div>
                        <div>
                          <div className="text-xs font-mono uppercase tracking-wider opacity-70 mb-0.5">
                            Banner {String(idx + 1).padStart(2, '0')}
                          </div>
                          <div className={`font-bold text-sm truncate ${
                            isSelected ? 'text-white' : isConfigured ? 'text-slate-900' : 'text-slate-400 italic font-medium'
                          }`}>
                            {b?.title || b?.title_en || `Banner ${idx + 1} (vacío)`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Formulario del Banner Activo */}
                <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-8">
                  
                  {/* 0. Visibilidad del Banner (Activar / Ocultar) */}
                  <div className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    !isCurrentBannerActive
                      ? 'bg-amber-50/70 border-amber-200/90'
                      : isCurrentBannerConfigured
                      ? 'bg-emerald-50/50 border-emerald-200/80'
                      : 'bg-slate-50 border-slate-200/90'
                  }`}>
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        !isCurrentBannerActive
                          ? 'bg-amber-100 text-amber-700'
                          : isCurrentBannerConfigured
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}>
                        {isCurrentBannerActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                          <span>
                            {!isCurrentBannerActive
                              ? `Banner ${String(activeHeroBannerIndex + 1).padStart(2, '0')} oculto en el sitio web`
                              : isCurrentBannerConfigured
                              ? `Banner ${String(activeHeroBannerIndex + 1).padStart(2, '0')} activo y visible en el carrusel`
                              : `Banner ${String(activeHeroBannerIndex + 1).padStart(2, '0')} listo para configurar`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {isLastVisibleBanner
                            ? 'Debe permanecer al menos 1 banner activo y configurado para la portada del sitio.'
                            : !isCurrentBannerActive
                            ? 'Sus textos e imagen se conservan guardados, pero este slide no se mostrará a los visitantes hasta que vuelvas a activarlo.'
                            : !isCurrentBannerConfigured
                            ? 'Actualmente está vacío y oculto al público. Agrega al menos un título o una imagen/video de fondo y guarda para publicarlo.'
                            : 'Puedes ocultar temporalmente este banner sin perder sus textos, imagen ni brochure.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                      <span className={`text-xs font-bold ${
                        isCurrentBannerActive ? 'text-emerald-700' : 'text-amber-800'
                      }`}>
                        {isCurrentBannerActive ? 'Visible' : 'Oculto'}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isCurrentBannerActive}
                        aria-label={`Activar o ocultar Banner ${activeHeroBannerIndex + 1}`}
                        disabled={isLastVisibleBanner}
                        onClick={() =>
                          setHeroBannerField(activeHeroBannerIndex, 'is_active', !isCurrentBannerActive)
                        }
                        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 ${
                          isLastVisibleBanner
                            ? 'bg-emerald-500/60 cursor-not-allowed'
                            : isCurrentBannerActive
                            ? 'bg-emerald-500 cursor-pointer'
                            : 'bg-slate-300 cursor-pointer'
                        }`}
                        title={
                          isLastVisibleBanner
                            ? 'Debe existir al menos un banner visible en el carrusel'
                            : isCurrentBannerActive
                            ? 'Ocultar este banner en la web pública'
                            : 'Mostrar este banner en la web pública'
                        }
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                            isCurrentBannerActive ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* 1. Imagen o Video de Fondo */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-mono uppercase tracking-wider text-slate-700 font-bold flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-sky-600" />
                        <span>1. Imagen o Video de Fondo (Solo Google Drive / Dropbox)</span>
                      </label>
                      {currentBanner.media_url && (
                        isCurrentMediaValid ? (
                          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                            ✓ Enlace compatible
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                            ⚠️ Se recomienda usar enlace de Drive o Dropbox
                          </span>
                        )
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={currentBanner.media_url || ''}
                        onChange={(e) => setHeroBannerField(activeHeroBannerIndex, 'media_url', e.target.value)}
                        placeholder="https://drive.google.com/file/d/... o https://www.dropbox.com/..."
                        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono"
                      />
                    </div>

                    {/* Previsualización en miniatura */}
                    {currentBanner.media_url && (
                      <div className="relative h-48 sm:h-56 rounded-2xl overflow-hidden bg-slate-950 border border-slate-200">
                        {isVideo ? (
                          <video
                            src={normalizedMedia}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={normalizedMedia}
                            alt="Previsualización Banner"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/travesia-robinson.jpg';
                            }}
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-4">
                          <span className="text-white text-xs font-mono bg-black/50 px-2.5 py-1 rounded-lg backdrop-blur-sm">
                            Vista previa del fondo: {isVideo ? 'Video' : 'Imagen'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <hr className="border-slate-100" />

                  {/* 2. Textos del Banner */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-mono uppercase tracking-wider text-slate-700 font-bold flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-sky-600" />
                        <span>2. Textos del Banner {editorLanguage === 'EN' ? '(Versión Inglés)' : '(Versión Español)'}</span>
                      </label>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">
                        Modo: {editorLanguage === 'EN' ? 'Inglés (EN)' : 'Español (ES)'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Eyebrow / Subtitle */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-600 block">
                          Eyebrow / Etiqueta Superior
                        </label>
                        <input
                          type="text"
                          value={
                            editorLanguage === 'EN'
                              ? (currentBanner.subtitle_en ?? currentBanner.subtitle ?? '')
                              : (currentBanner.subtitle ?? '')
                          }
                          onChange={(e) =>
                            setHeroBannerField(
                              activeHeroBannerIndex,
                              editorLanguage === 'EN' ? 'subtitle_en' : 'subtitle',
                              e.target.value
                            )
                          }
                          placeholder="Ej: AVENTURA OCEÁNICA & PESCA DEPORTIVA"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
                        />
                      </div>

                      {/* Título */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-600 block">
                          Título Principal de la Expedición
                        </label>
                        <input
                          type="text"
                          value={
                            editorLanguage === 'EN'
                              ? (currentBanner.title_en ?? currentBanner.title ?? '')
                              : (currentBanner.title ?? '')
                          }
                          onChange={(e) =>
                            setHeroBannerField(
                              activeHeroBannerIndex,
                              editorLanguage === 'EN' ? 'title_en' : 'title',
                              e.target.value
                            )
                          }
                          placeholder="Ej: Expedición Archipiélago Juan Fernández"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold"
                        />
                      </div>
                    </div>

                    {/* Descripción */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 block">
                        Descripción o Resumen Editorial
                      </label>
                      <textarea
                        rows={3}
                        value={
                          editorLanguage === 'EN'
                            ? (currentBanner.description_en ?? currentBanner.description ?? '')
                            : (currentBanner.description ?? '')
                        }
                        onChange={(e) =>
                          setHeroBannerField(
                            activeHeroBannerIndex,
                            editorLanguage === 'EN' ? 'description_en' : 'description',
                            e.target.value
                          )
                        }
                        placeholder="Descripción atractiva de la experiencia..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 leading-relaxed font-normal"
                      />
                    </div>
                  </div>

                  <hr className="border-slate-100" />

                  {/* 3. Brochure PDF Adjunto */}
                  <div className="space-y-3">
                    <label className="text-xs font-mono uppercase tracking-wider text-slate-700 font-bold flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-sky-600" />
                      <span>3. Brochure Oficial (PDF / Google Drive / Dropbox)</span>
                    </label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <input
                        type="text"
                        value={currentBanner.brochure_url || ''}
                        onChange={(e) => setHeroBannerField(activeHeroBannerIndex, 'brochure_url', e.target.value)}
                        placeholder="https://drive.google.com/file/d/... o enlace directo al PDF"
                        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono"
                      />
                      {(() => {
                        const rawUrl = (currentBanner.brochure_url || '').trim();
                        const isLoaded = Boolean(
                          rawUrl && (
                            isValidDriveOrDropboxUrl(rawUrl) ||
                            rawUrl.startsWith('http://') ||
                            rawUrl.startsWith('https://') ||
                            rawUrl.startsWith('/') ||
                            rawUrl.endsWith('.pdf')
                          )
                        );
                        if (!isLoaded) return null;
                        return (
                          <a
                            href={normalizeBrochureUrl(rawUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/90 text-emerald-800 text-xs font-semibold shrink-0 shadow-2xs transition cursor-pointer"
                            title="Brochure cargado correctamente (Clic para abrir en nueva pestaña)"
                          >
                            <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                            <span>Brochure Cargado</span>
                          </a>
                        );
                      })()}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Si se deja en blanco, el botón en el banner ofrecerá contactar al Concierge por WhatsApp para solicitarlo.
                    </p>
                  </div>

                  <hr className="border-slate-100" />

                  {/* 4. Tipo de Expedición Vinculado (Para el Filtro) */}
                  <div className="space-y-3 relative z-20">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <label className="text-xs font-mono uppercase tracking-wider text-slate-700 font-bold flex items-center gap-1.5">
                        <Compass className="w-4 h-4 text-sky-600" />
                        <span>4. Tipo de Expedición Vinculado (Filtro al hacer clic en "Ver Fechas")</span>
                      </label>

                      {/* Botones de Gestión de Categorías (Minimalistas & Circulares) */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleOpenCreateCategoryModal}
                          className="w-8 h-8 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 hover:text-sky-800 border border-sky-200/90 shadow-2xs transition flex items-center justify-center cursor-pointer"
                          title="Nueva Categoría"
                          aria-label="Nueva Categoría"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleOpenManageCategoriesModal}
                          className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200/90 shadow-2xs transition flex items-center justify-center cursor-pointer"
                          title="Editar Categorías"
                          aria-label="Editar Categorías"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="w-full sm:max-w-xl">
                      <LuxurySelect
                        value={currentBanner.expedition_type || expeditionTypeOptions[0]?.value || 'ruta-juan-fernandez'}
                        onChange={(val) => setHeroBannerField(activeHeroBannerIndex, 'expedition_type', val)}
                        options={expeditionTypeOptions}
                        placeholder="Seleccionar tipo de expedición..."
                        onAddNew={handleOpenCreateCategoryModal}
                        addNewLabel="Crear nueva categoría de expedición..."
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Cuando el visitante pulse <strong>"Ver Fechas & Salidas"</strong> en este banner, será redirigido a la pestaña de Expediciones con este tipo ya filtrado automáticamente.
                    </p>
                  </div>

                  <hr className="border-slate-100" />

                  {/* 5. Vista Previa en Vivo del Slide */}
                  {(() => {
                    const previewSubtitle =
                      editorLanguage === 'EN' && currentBanner.subtitle_en
                        ? currentBanner.subtitle_en
                        : currentBanner.subtitle;
                    const previewTitle =
                      editorLanguage === 'EN' && currentBanner.title_en
                        ? currentBanner.title_en
                        : currentBanner.title;
                    const previewDescription =
                      editorLanguage === 'EN' && currentBanner.description_en
                        ? currentBanner.description_en
                        : currentBanner.description;
                    const publicPos = visiblePublicBannerIndices.indexOf(activeHeroBannerIndex);
                    const pagerCurrent = isCurrentBannerVisiblePublic
                      ? String(publicPos + 1).padStart(2, '0')
                      : String(activeHeroBannerIndex + 1).padStart(2, '0');
                    const pagerTotal = isCurrentBannerVisiblePublic
                      ? String(visiblePublicBannerIndices.length).padStart(2, '0')
                      : String(MAX_HERO_BANNERS).padStart(2, '0');

                    return (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
                            Vista Previa en Vivo (Render en el Carrusel • {editorLanguage})
                          </div>
                        </div>
                        
                        <div className={`relative min-h-[380px] rounded-3xl overflow-hidden bg-slate-950 text-white flex flex-col justify-end p-6 sm:p-10 border border-slate-800 shadow-xl ${!isCurrentBannerVisiblePublic ? 'ring-2 ring-amber-400/50' : ''}`}>
                          {/* Media de fondo */}
                          {isVideo ? (
                            <video
                              src={normalizedMedia}
                              autoPlay
                              loop
                              muted
                              playsInline
                              className={`absolute inset-0 w-full h-full object-cover ${isCurrentBannerVisiblePublic ? 'opacity-70' : 'opacity-40 grayscale-[35%]'}`}
                            />
                          ) : (
                            <img
                              src={normalizedMedia || '/travesia-robinson.jpg'}
                              alt={previewTitle || 'Banner preview'}
                              className={`absolute inset-0 w-full h-full object-cover ${isCurrentBannerVisiblePublic ? 'opacity-70' : 'opacity-40 grayscale-[35%]'}`}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = '/travesia-robinson.jpg';
                              }}
                            />
                          )}
                          
                          {/* Gradiente */}
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

                          {/* Estado si está oculto o sin configurar */}
                          {!isCurrentBannerVisiblePublic && (
                            <div className="absolute top-5 right-5 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/90 text-slate-950 text-[11px] font-bold shadow-lg backdrop-blur-md">
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>
                                {!isCurrentBannerActive
                                  ? 'Oculto en la web pública'
                                  : 'Sin configurar (no visible aún)'}
                              </span>
                            </div>
                          )}

                          {/* Contenido */}
                          <div className="relative z-10 max-w-xl space-y-3">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 border border-white/20 text-white text-[10px] font-bold uppercase tracking-widest backdrop-blur-md">
                              <Compass className="w-3 h-3 text-sky-400" />
                              <span>{previewSubtitle || 'AVENTURA OCEÁNICA'}</span>
                            </div>
                            
                            <h3 className="font-serif text-2xl sm:text-4xl font-bold text-white tracking-tight">
                              {previewTitle || 'Título de la Expedición'}
                            </h3>
                            
                            <p className="text-slate-300 text-xs sm:text-sm line-clamp-3 leading-relaxed">
                              {previewDescription || 'Descripción de la expedición...'}
                            </p>

                            <div className="pt-2 flex flex-wrap items-center gap-3">
                              <div className="inline-flex items-center gap-2 bg-white text-slate-950 px-4 py-2.5 rounded-xl font-bold text-xs shadow-lg">
                                <FileText className="w-4 h-4 text-slate-900" />
                                <span>{editorLanguage === 'EN' ? 'Download Brochure (PDF)' : 'Descargar Brochure (PDF)'}</span>
                              </div>
                              <div className="inline-flex items-center gap-2 bg-slate-900/80 text-white border border-white/20 px-4 py-2.5 rounded-xl font-bold text-xs backdrop-blur-md">
                                <span>{editorLanguage === 'EN' ? 'View Dates & Departures' : 'Ver Fechas & Salidas'}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-white" />
                              </div>
                            </div>
                          </div>

                          {/* Paginador náutico de muestra */}
                          <div className="absolute bottom-6 right-6 z-10 hidden sm:flex items-center gap-2 text-white/70 text-xs font-mono bg-slate-950/60 px-3 py-1.5 rounded-full border border-white/10 backdrop-blur-md">
                            <span>{editorLanguage === 'EN' ? '‹ PORT' : '‹ BABOR'}</span>
                            <span className="text-white font-bold">
                              {pagerCurrent} / {pagerTotal}
                            </span>
                            <span>{editorLanguage === 'EN' ? 'STARBOARD ›' : 'ESTRIBOR ›'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                </div>
              </div>
            );
          })()}

          {/* ======================================================================= */}
          {/* 2. VELERO VEGVISIR - EXACT REPLICA */}
          {/* ======================================================================= */}
          {activePage === 'vegvisir' && (
            <div className="bg-white text-slate-900 min-h-screen">
              {/* HERO SECTION */}
              <section className="relative h-[65vh] sm:h-[75vh] flex items-end justify-start overflow-hidden group/hero">
                {isMediaVideo(getField('flota_vegvisir', 'media_url')) ? (
                  <video
                    src={normalizeExternalMediaUrl(getField('flota_vegvisir', 'media_url'))}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={normalizeExternalMediaUrl(getField('flota_vegvisir', 'media_url')) || "/velero-vegvisir.jpg"}
                    alt="Velero Vegvisir"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = getMediaFallbackUrl(getField('flota_vegvisir', 'media_url')) || '/velero-vegvisir.jpg';
                    }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-transparent" />
                
                <button
                  type="button"
                  onClick={() =>
                    setMediaModal({
                      sectionKey: 'flota_vegvisir',
                      label: 'Fotografía o Video de Fondo del Velero Vegvisir',
                      currentValue: getField('flota_vegvisir', 'media_url'),
                    })
                  }
                  className="absolute top-6 right-6 bg-slate-950/80 hover:bg-slate-950 text-white border border-white/20 px-3 py-1.5 rounded-xl font-bold text-xs shadow-lg flex items-center gap-1.5 transition z-30 cursor-pointer backdrop-blur-md"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                  <span>Cambiar Foto Velero</span>
                </button>

                <div className="absolute top-6 left-6 sm:left-10 z-20">
                  <span className="inline-flex items-center gap-2 bg-slate-950/60 text-white font-semibold px-4 py-2.5 rounded-xl border border-white/10 text-xs">
                    <ArrowLeft className="w-4 h-4 text-white" />
                    <span>Volver a Inicio</span>
                  </span>
                </div>

                <div className="relative z-10 max-w-7xl mx-auto w-full px-6 sm:px-10 pb-8 sm:pb-12 space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <div className="bg-blue-900/80 backdrop-blur-md border border-blue-400/30 text-white font-mono text-[10px] sm:text-xs px-3 py-1 rounded-full uppercase font-bold tracking-wider">
                      <InlineText
                        sectionKey="flota_vegvisir"
                        field="subtitle"
                        tag="span"
                        fallback="VELERO OCEÁNICO FRANCÉS • 6 PASAJEROS + TRIPULACIÓN"
                        className="text-white font-bold"
                      />
                    </div>
                    <span className="bg-slate-900/80 backdrop-blur-md border border-white/20 text-emerald-300 font-mono text-[10px] sm:text-xs px-3 py-1 rounded-full uppercase font-bold tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      Starlink 24/7
                    </span>
                  </div>

                  <InlineText
                    sectionKey="flota_vegvisir"
                    field="title"
                    tag="h1"
                    fallback="Velero Vegvisir"
                    className="font-serif text-2xl sm:text-4xl font-bold text-white tracking-tight leading-tight block"
                  />

                  <InlineText
                    sectionKey="flota_vegvisir"
                    field="body_text"
                    tag="p"
                    fallback="Velero de Altamar Dufour 52.5 ft francés de expedición austral con Starlink 24/7 y autonomía total."
                    multiline={true}
                    className="text-slate-300 text-xs sm:text-sm font-normal leading-relaxed max-w-2xl block"
                  />
                </div>
              </section>

              {/* TECH SPECS GRID */}
              <section className="py-12 bg-white">
                <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      badgeField: 'spec_norte_badge',
                      titleField: 'spec_norte_title',
                      subField: 'spec_norte_sub',
                      defaultBadge: 'NORTE / ASTILLERO',
                      defaultTitle: 'Dufour 52.5 ft',
                      defaultSub: 'Francés • QUI 2718',
                    },
                    {
                      badgeField: 'spec_oeste_badge',
                      titleField: 'spec_oeste_title',
                      subField: 'spec_oeste_sub',
                      defaultBadge: 'OESTE / CAPACIDAD',
                      defaultTitle: '12 Pasajeros',
                      defaultSub: '5 Cabinas • 5 Baños',
                    },
                    {
                      badgeField: 'spec_sur_badge',
                      titleField: 'spec_sur_title',
                      subField: 'spec_sur_sub',
                      defaultBadge: 'SUR / TECNOLOGÍA',
                      defaultTitle: 'Starlink 24/7',
                      defaultSub: 'Raymarine + 140L Desalinizador',
                    },
                    {
                      badgeField: 'spec_este_badge',
                      titleField: 'spec_este_title',
                      subField: 'spec_este_sub',
                      defaultBadge: 'ESTE / DESEMBARCO',
                      defaultTitle: 'Zodiac Mercury 4T',
                      defaultSub: 'Motor 15hp Auxiliar',
                    },
                  ].map((c, i) => (
                    <div key={i} className="bg-slate-50 border border-slate-200 p-5 rounded-2xl text-center space-y-1">
                      <span className="text-[9px] uppercase font-mono font-bold text-slate-400 block">
                        <InlineText
                          sectionKey="flota_vegvisir"
                          field={c.badgeField}
                          fallback={c.defaultBadge}
                          className="text-slate-400 font-mono font-bold"
                        />
                      </span>
                      <strong className="text-sm font-bold text-slate-900 block">
                        <InlineText
                          sectionKey="flota_vegvisir"
                          field={c.titleField}
                          fallback={c.defaultTitle}
                          className="text-slate-900 font-bold"
                        />
                      </strong>
                      <span className="text-[11px] text-slate-500 block">
                        <InlineText
                          sectionKey="flota_vegvisir"
                          field={c.subField}
                          fallback={c.defaultSub}
                          className="text-slate-500 text-[11px]"
                        />
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ======================================================================= */}
          {/* 3. YATE TERRANOVA - EXACT REPLICA */}
          {/* ======================================================================= */}
          {activePage === 'terranova' && (
            <div className="bg-white text-slate-900 min-h-screen">
              {/* HERO SECTION */}
              <section className="relative h-[65vh] sm:h-[75vh] flex items-end justify-start overflow-hidden group/hero">
                {isMediaVideo(getField('flota_terranova', 'media_url')) ? (
                  <video
                    src={normalizeExternalMediaUrl(getField('flota_terranova', 'media_url'))}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={normalizeExternalMediaUrl(getField('flota_terranova', 'media_url')) || "/yate-terranova.jpg"}
                    alt="Yate Terranova"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = getMediaFallbackUrl(getField('flota_terranova', 'media_url')) || '/yate-terranova.jpg';
                    }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-transparent" />
                
                <button
                  type="button"
                  onClick={() =>
                    setMediaModal({
                      sectionKey: 'flota_terranova',
                      label: 'Fotografía o Video de Fondo del Yate Terranova',
                      currentValue: getField('flota_terranova', 'media_url'),
                    })
                  }
                  className="absolute top-6 right-6 bg-slate-950/80 hover:bg-slate-950 text-white border border-white/20 px-3 py-1.5 rounded-xl font-bold text-xs shadow-lg flex items-center gap-1.5 transition z-30 cursor-pointer backdrop-blur-md"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                  <span>Cambiar Foto Yate</span>
                </button>

                <div className="absolute top-6 left-6 sm:left-10 z-20">
                  <span className="inline-flex items-center gap-2 bg-slate-950/60 text-white font-semibold px-4 py-2.5 rounded-xl border border-white/10 text-xs">
                    <ArrowLeft className="w-4 h-4 text-white" />
                    <span>Volver a Inicio</span>
                  </span>
                </div>

                <div className="relative z-10 max-w-7xl mx-auto w-full px-6 sm:px-10 pb-8 sm:pb-12 space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <div className="bg-blue-900/80 backdrop-blur-md border border-blue-400/30 text-white font-mono text-[10px] sm:text-xs px-3 py-1 rounded-full uppercase font-bold tracking-wider">
                      <InlineText
                        sectionKey="flota_terranova"
                        field="subtitle"
                        tag="span"
                        fallback="YATE DE EXPEDICIÓN • AMERICANO • 3 CUBIERTAS"
                        className="text-white font-bold"
                      />
                    </div>
                    <span className="bg-slate-900/80 backdrop-blur-md border border-white/20 text-emerald-300 font-mono text-[10px] sm:text-xs px-3 py-1 rounded-full uppercase font-bold tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      Starlink 24/7
                    </span>
                  </div>

                  <InlineText
                    sectionKey="flota_terranova"
                    field="title"
                    tag="h1"
                    fallback="Yate Terranova"
                    className="font-serif text-2xl sm:text-4xl font-bold text-white tracking-tight leading-tight block"
                  />

                  <InlineText
                    sectionKey="flota_terranova"
                    field="body_text"
                    tag="p"
                    fallback="Yate de expedición oceánica Hatteras 65ft LRC (Astillero Americano, Matrícula PMO 6128) distribuido en 3 cubiertas con capacidad para 20 PAX (5 cabinas / 5 baños). Equipado con 2 motores Detroit de 450 HP (3.000 MN de autonomía con estanque de 10.000 L), doble navegación Raymarine + Garmin, Starlink 24/7, 2 desalinizadores y Zodiac semirrígido con motor Yamaha 70hp y grúa de 1 tonelada."
                    multiline={true}
                    className="text-slate-300 text-xs sm:text-sm font-normal leading-relaxed max-w-2xl block"
                  />
                </div>
              </section>

              {/* TECH SPECS GRID */}
              <section className="py-12 bg-white">
                <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      badgeField: 'spec_norte_badge',
                      titleField: 'spec_norte_title',
                      subField: 'spec_norte_sub',
                      defaultBadge: 'NORTE / ASTILLERO',
                      defaultTitle: 'Hatteras 65ft LRC',
                      defaultSub: 'Americano • PMO 6128',
                    },
                    {
                      badgeField: 'spec_oeste_badge',
                      titleField: 'spec_oeste_title',
                      subField: 'spec_oeste_sub',
                      defaultBadge: 'OESTE / CAPACIDAD',
                      defaultTitle: '20 Pasajeros',
                      defaultSub: '3 Cubiertas • 5 Cabinas / 5 Baños',
                    },
                    {
                      badgeField: 'spec_sur_badge',
                      titleField: 'spec_sur_title',
                      subField: 'spec_sur_sub',
                      defaultBadge: 'SUR / PROPULSIÓN',
                      defaultTitle: '3.000 MN Autonomía',
                      defaultSub: '2x Detroit 450hp • 10.000L Diésel',
                    },
                    {
                      badgeField: 'spec_este_badge',
                      titleField: 'spec_este_title',
                      subField: 'spec_este_sub',
                      defaultBadge: 'ESTE / AUXILIAR',
                      defaultTitle: 'Zodiac Yamaha 70hp',
                      defaultSub: 'Grúa de 1 Tonelada en Flybridge',
                    },
                  ].map((c, i) => (
                    <div key={i} className="bg-slate-50 border border-slate-200 p-5 rounded-2xl text-center space-y-1">
                      <span className="text-[9px] uppercase font-mono font-bold text-slate-400 block">
                        <InlineText
                          sectionKey="flota_terranova"
                          field={c.badgeField}
                          fallback={c.defaultBadge}
                          className="text-slate-400 font-mono font-bold"
                        />
                      </span>
                      <strong className="text-sm font-bold text-slate-900 block">
                        <InlineText
                          sectionKey="flota_terranova"
                          field={c.titleField}
                          fallback={c.defaultTitle}
                          className="text-slate-900 font-bold"
                        />
                      </strong>
                      <span className="text-[11px] text-slate-500 block">
                        <InlineText
                          sectionKey="flota_terranova"
                          field={c.subField}
                          fallback={c.defaultSub}
                          className="text-slate-500 text-[11px]"
                        />
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ======================================================================= */}
          {/* DYNAMIC VESSEL - EXACT LUXURY REPLICA (Velero Punta Sur & created fleet) */}
          {/* ======================================================================= */}
          {activeCustomVessel && (
            <div className="bg-white text-slate-900 min-h-screen">
              {/* HERO SECTION */}
              <section className="relative h-[65vh] sm:h-[75vh] flex items-end justify-start overflow-hidden group/hero">
                {isMediaVideo(getField(`flota_${activeCustomVessel.id}`, 'media_url')) ? (
                  <video
                    src={normalizeExternalMediaUrl(getField(`flota_${activeCustomVessel.id}`, 'media_url'))}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={normalizeExternalMediaUrl(getField(`flota_${activeCustomVessel.id}`, 'media_url')) || activeCustomVessel.mainImage || "/velero-vegvisir.jpg"}
                    alt={activeCustomVessel.name}
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = getMediaFallbackUrl(getField(`flota_${activeCustomVessel.id}`, 'media_url')) || activeCustomVessel.mainImage || '/velero-vegvisir.jpg';
                    }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-transparent" />
                
                <button
                  type="button"
                  onClick={() =>
                    setMediaModal({
                      sectionKey: `flota_${activeCustomVessel.id}`,
                      label: `Fotografía o Video de Fondo de ${activeCustomVessel.name}`,
                      currentValue: getField(`flota_${activeCustomVessel.id}`, 'media_url') || activeCustomVessel.mainImage || '',
                    })
                  }
                  className="absolute top-6 right-6 bg-slate-950/80 hover:bg-slate-950 text-white border border-white/20 px-3 py-1.5 rounded-xl font-bold text-xs shadow-lg flex items-center gap-1.5 transition z-30 cursor-pointer backdrop-blur-md"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                  <span>Cambiar Foto / Video Embarcación</span>
                </button>

                <div className="absolute top-6 left-6 sm:left-10 z-20">
                  <span 
                    onClick={() => setActivePage('home')}
                    className="inline-flex items-center gap-2 bg-slate-950/60 hover:bg-slate-950/90 text-white font-semibold px-4 py-2.5 rounded-xl border border-white/10 text-xs cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4 text-white" />
                    <span>Volver a Inicio</span>
                  </span>
                </div>

                <div className="relative z-10 max-w-7xl mx-auto w-full px-6 sm:px-10 pb-8 sm:pb-12 space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <div className="bg-blue-900/80 backdrop-blur-md border border-blue-400/30 text-white font-mono text-[10px] sm:text-xs px-3 py-1 rounded-full uppercase font-bold tracking-wider">
                      <InlineText
                        sectionKey={`flota_${activeCustomVessel.id}`}
                        field="subtitle"
                        tag="span"
                        fallback={`${activeCustomVessel.builder || activeCustomVessel.type} • ${activeCustomVessel.capacity || `${activeCustomVessel.maxPax || 10} Pasajeros`}`}
                        className="text-white font-bold"
                      />
                    </div>
                    <span className="bg-slate-900/80 backdrop-blur-md border border-white/20 text-emerald-300 font-mono text-[10px] sm:text-xs px-3 py-1 rounded-full uppercase font-bold tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      Starlink 24/7
                    </span>
                  </div>

                  <InlineText
                    sectionKey={`flota_${activeCustomVessel.id}`}
                    field="title"
                    tag="h1"
                    fallback={activeCustomVessel.name}
                    className="font-serif text-2xl sm:text-4xl font-bold text-white tracking-tight leading-tight block"
                  />

                  <InlineText
                    sectionKey={`flota_${activeCustomVessel.id}`}
                    field="body_text"
                    tag="p"
                    fallback={activeCustomVessel.description || activeCustomVessel.tagline || ''}
                    multiline={true}
                    className="text-slate-300 text-xs sm:text-sm font-normal leading-relaxed max-w-2xl block"
                  />
                </div>
              </section>

              {/* TECH SPECS GRID */}
              <section className="py-12 bg-white">
                <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      badgeField: 'spec_norte_badge',
                      titleField: 'spec_norte_title',
                      subField: 'spec_norte_sub',
                      defaultBadge: 'NORTE / ASTILLERO',
                      defaultTitle: activeCustomVessel.builder || activeCustomVessel.length || 'Astillero Naval',
                      defaultSub: activeCustomVessel.registration ? `Matrícula ${activeCustomVessel.registration}` : activeCustomVessel.type,
                    },
                    {
                      badgeField: 'spec_oeste_badge',
                      titleField: 'spec_oeste_title',
                      subField: 'spec_oeste_sub',
                      defaultBadge: 'OESTE / CAPACIDAD',
                      defaultTitle: `${activeCustomVessel.maxPax || 8} Pasajeros`,
                      defaultSub: `${activeCustomVessel.cabins || '4 Cabinas'} • ${activeCustomVessel.bathrooms || '4 Baños'}`,
                    },
                    {
                      badgeField: 'spec_sur_badge',
                      titleField: 'spec_sur_title',
                      subField: 'spec_sur_sub',
                      defaultBadge: 'SUR / TECNOLOGÍA',
                      defaultTitle: 'Starlink 24/7',
                      defaultSub: 'Conexión Satelital & Navegación',
                    },
                    {
                      badgeField: 'spec_este_badge',
                      titleField: 'spec_este_title',
                      subField: 'spec_este_sub',
                      defaultBadge: 'ESTE / SERVICIO',
                      defaultTitle: activeCustomVessel.crew || 'Patrón + Tripulación',
                      defaultSub: 'Servicio & Seguridad de Bordo',
                    },
                  ].map((c, i) => (
                    <div key={i} className="bg-slate-50 border border-slate-200 p-5 rounded-2xl text-center space-y-1">
                      <span className="text-[9px] uppercase font-mono font-bold text-slate-400 block">
                        <InlineText
                          sectionKey={`flota_${activeCustomVessel.id}`}
                          field={c.badgeField}
                          fallback={c.defaultBadge}
                          className="text-slate-400 font-mono font-bold"
                        />
                      </span>
                      <strong className="text-sm font-bold text-slate-900 block">
                        <InlineText
                          sectionKey={`flota_${activeCustomVessel.id}`}
                          field={c.titleField}
                          fallback={c.defaultTitle}
                          className="text-slate-900 font-bold"
                        />
                      </strong>
                      <span className="text-[11px] text-slate-500 block">
                        <InlineText
                          sectionKey={`flota_${activeCustomVessel.id}`}
                          field={c.subField}
                          fallback={c.defaultSub}
                          className="text-slate-500 text-[11px]"
                        />
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ======================================================================= */}
          {/* 4. LODGE RINCÓN DE NAVEGANTES - EXACT REPLICA */}
          {/* ======================================================================= */}
          {activePage === 'lodge' && (
            <div className="bg-white text-slate-900 min-h-screen">
              {/* HERO SECTION */}
              <section className="relative h-[65vh] sm:h-[75vh] flex items-end justify-start overflow-hidden group/hero">
                {isMediaVideo(getField('lodge_info', 'media_url')) ? (
                  <video
                    src={normalizeExternalMediaUrl(getField('lodge_info', 'media_url'))}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={normalizeExternalMediaUrl(getField('lodge_info', 'media_url')) || "/rincon-de-navegantes.jpg"}
                    alt="Lodge Rincón de Navegantes"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = getMediaFallbackUrl(getField('lodge_info', 'media_url')) || '/rincon-de-navegantes.jpg';
                    }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-transparent" />
                
                <button
                  type="button"
                  onClick={() =>
                    setMediaModal({
                      sectionKey: 'lodge_info',
                      label: 'Fotografía o Video de Fondo del Lodge Rincón',
                      currentValue: getField('lodge_info', 'media_url'),
                    })
                  }
                  className="absolute top-6 right-6 bg-slate-950/80 hover:bg-slate-950 text-white border border-white/20 px-3 py-1.5 rounded-xl font-bold text-xs shadow-lg flex items-center gap-1.5 transition z-30 cursor-pointer backdrop-blur-md"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                  <span>Cambiar Foto Lodge</span>
                </button>

                <div className="absolute top-6 left-6 sm:left-10 z-20">
                  <span className="inline-flex items-center gap-2 bg-slate-950/60 text-white font-semibold px-4 py-2.5 rounded-xl border border-white/10 text-xs">
                    <ArrowLeft className="w-4 h-4 text-white" />
                    <span>Volver a Inicio</span>
                  </span>
                </div>

                <div className="relative z-10 max-w-7xl mx-auto w-full px-6 sm:px-10 pb-8 sm:pb-12 space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <div className="bg-emerald-900/80 backdrop-blur-md border border-emerald-400/30 text-white font-mono text-[10px] sm:text-xs px-3 py-1 rounded-full uppercase font-bold tracking-wider">
                      <InlineText
                        sectionKey="lodge_info"
                        field="subtitle"
                        tag="span"
                        fallback="Lodge Frente al Mar • Uberlindo Andaur 222"
                        className="text-white font-bold"
                      />
                    </div>
                    <span className="bg-slate-900/80 backdrop-blur-md border border-white/20 text-emerald-300 font-mono text-[10px] sm:text-xs px-3 py-1 rounded-full uppercase font-bold tracking-wider flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-emerald-400" />
                      Isla Robinson Crusoe
                    </span>
                  </div>

                  <InlineText
                    sectionKey="lodge_info"
                    field="title"
                    tag="h1"
                    fallback="Lodge Rincón de Navegantes"
                    className="font-serif text-2xl sm:text-4xl font-bold text-white tracking-tight leading-tight block"
                  />

                  <InlineText
                    sectionKey="lodge_info"
                    field="body_text"
                    tag="p"
                    fallback="Ubicado en Uberlindo Andaur 222, justo en frente del mar en la Isla Robinson Crusoe. Diseñado en torno a 4 cabinas independientes (todas con baño privado y vista al océano para hasta 11 pasajeros), amplio quincho, terraza, áreas verdes y expediciones exclusivas guiadas por expertos locales."
                    multiline={true}
                    className="text-slate-300 text-xs sm:text-sm font-normal leading-relaxed max-w-2xl block"
                  />
                </div>
              </section>

              {/* QUINCHO & GASTRONOMÍA MODULE */}
              <section className="py-16 bg-slate-50 border-t border-slate-200">
                <div className="max-w-5xl mx-auto px-6 grid md:grid-cols-2 gap-8 items-center">
                  <div className="space-y-3">
                    <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                      Gastronomía & Encuentros
                    </span>
                    <InlineText
                      sectionKey="lodge_dining"
                      field="title"
                      tag="h3"
                      fallback="Gastronomía de Mar & Quincho de Navegantes"
                      className="font-serif text-2xl font-bold text-slate-900 block"
                    />
                    <InlineText
                      sectionKey="lodge_dining"
                      field="body_text"
                      tag="p"
                      fallback="Langosta de Juan Fernández fresca, vidriola, caracoles de roca y productos de la huerta local preparados por nuestros chefs anfitriones al calor de las brasas."
                      multiline={true}
                      className="text-xs sm:text-sm text-slate-600 leading-relaxed block"
                    />
                  </div>
                  <div className="rounded-3xl overflow-hidden shadow-lg border border-slate-200 h-64 relative group">
                    <img
                      src={getField('lodge_dining', 'media_url') || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=1200'}
                      alt="Quincho"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMediaModal({
                          sectionKey: 'lodge_dining',
                          label: 'Foto de Gastronomía / Quincho',
                          currentValue: getField('lodge_dining', 'media_url'),
                        })
                      }
                      className="absolute top-3 right-3 bg-slate-950/70 hover:bg-slate-950 text-white p-2 rounded-xl text-xs z-20 cursor-pointer border border-white/20"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-sky-300" />
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ======================================================================= */}
          {/* 5. EXPEDICIONES - EXACT REPLICA */}
          {/* ======================================================================= */}
          {activePage === 'expeditions' && (
            <div className="space-y-0 bg-white">
              {/* Header Banner */}
              <section className="bg-slate-900 text-white py-20 relative overflow-hidden border-b border-slate-800 group/hero">
                {getField('expeditions_hero', 'media_url') && (
                  <>
                    <img
                      src={getField('expeditions_hero', 'media_url')}
                      alt="Expediciones"
                      className="absolute inset-0 w-full h-full object-cover opacity-25"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/80 to-transparent" />
                  </>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setMediaModal({
                      sectionKey: 'expeditions_hero',
                      label: 'Fondo del Banner de Expediciones',
                      currentValue: getField('expeditions_hero', 'media_url'),
                    })
                  }
                  className="absolute top-4 right-4 bg-slate-950/80 hover:bg-slate-950 text-white border border-white/20 px-3 py-1.5 rounded-xl font-bold text-xs shadow-lg flex items-center gap-1.5 transition z-30 cursor-pointer backdrop-blur-md"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                  <span>Cambiar Fondo Banner</span>
                </button>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-4">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-400/10 border border-blue-400/30 text-blue-300 text-xs font-semibold uppercase tracking-wider">
                    <Compass className="w-4 h-4 text-blue-400 shrink-0" />
                    <InlineText
                      sectionKey="expeditions_hero"
                      field="subtitle"
                      tag="span"
                      fallback="Itinerarios de Navegación Austral"
                      className="text-blue-300 font-semibold"
                    />
                  </div>

                  <InlineText
                    sectionKey="expeditions_hero"
                    field="title"
                    tag="h1"
                    fallback="Expediciones & Rutas Marítimas"
                    className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-white block"
                  />

                  <InlineText
                    sectionKey="expeditions_hero"
                    field="body_text"
                    tag="p"
                    fallback="Descubre nuestras travesías disponibles para reserva inmediata. Explora las rutas del calendario y consulta por tu cupo a bordo."
                    multiline={true}
                    className="max-w-2xl mx-auto text-slate-300 text-base sm:text-lg block"
                  />
                </div>
              </section>

              {/* Grid of Expeditions */}
              <section className="py-16 bg-slate-50/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="text-center max-w-3xl mx-auto mb-12 space-y-2">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 font-mono">
                      Salidas Programadas 2026/2027
                    </span>
                    <h2 className="font-serif text-3xl font-bold text-slate-900">
                      Elige tu Travesía
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {EXPEDITIONS.slice(0, 3).map((exp) => (
                      <div key={exp.id} className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm flex flex-col justify-between">
                        <div className="h-44 relative">
                          <img src={exp.image} alt={exp.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="p-6 space-y-2">
                          <div className="flex items-center gap-1.5 text-blue-900 font-mono text-[10px] font-bold tracking-wider uppercase">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{exp.startDate} al {exp.endDate}</span>
                          </div>
                          <h3 className="font-serif text-lg font-bold text-slate-900">{exp.name}</h3>
                          <p className="text-slate-500 text-xs line-clamp-2">{exp.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}


          {/* ======================================================================= */}
          {/* 7. GESTOR DE CUADERNOS DE BITÁCORA (VELEROS, YATE & LODGE) */}
          {/* ======================================================================= */}
          {activePage === 'logbook' && (
            <div className="p-6 sm:p-8 space-y-8 bg-slate-100/70">
              
              {/* Header Banner */}
              <div className="bg-[#0f2b48] text-white p-6 sm:p-8 rounded-3xl shadow-xl space-y-4 relative overflow-hidden">
                <div className="absolute right-0 top-0 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/20 text-sky-200 text-xs font-bold uppercase tracking-wider border border-sky-400/30">
                      <BookOpen className="w-3.5 h-3.5 text-sky-300" />
                      <span>Gestor de Bitácoras & Relatos Náuticos</span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      Cuadernos de Bitácora y Características
                    </h2>
                    <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                      Modifica los textos, coordenadas, clima, relatos del capitán y fotografías de las 4 características interactivas. Todo cambio se guarda en Supabase y se publica de inmediato en el sitio web.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveAll}
                    disabled={!hasUnsavedChanges || isSaving}
                    className={`px-5 py-3 rounded-2xl text-xs font-extrabold flex items-center gap-2 transition-all shadow-lg cursor-pointer ${
                      hasUnsavedChanges
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 scale-105'
                        : 'bg-white/10 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Save className="w-4 h-4" />
                    <span>{hasUnsavedChanges ? `Guardar Cambios (${Object.keys(drafts).length})` : 'Sin Cambios Pendientes'}</span>
                  </button>
                </div>

                {/* Vessel Selector Capsules (Centered & Modern) */}
                <div className="pt-4 border-t border-white/10 flex justify-center">
                  <div className="p-1.5 bg-black/25 border border-white/15 rounded-full flex flex-wrap items-center justify-center gap-1.5 shadow-inner backdrop-blur-md max-w-full overflow-x-auto">
                    {[
                      { id: 'vegvisir_logbook', label: 'Velero Vegvisir (52.5 ft)', icon: Sailboat, defaultEntry: 'climatizacion' },
                      { id: 'terranova_logbook', label: 'Yate Terranova (65ft LRC)', icon: Ship, defaultEntry: 'climatizacion' },
                      ...otherActiveVessels.map((v) => ({
                        id: `${getVesselSlug(v)}_logbook`,
                        label: `${v.name} (${v.length || 'Eslora'})`,
                        icon: Sailboat,
                        defaultEntry: 'climatizacion',
                      })),
                      { id: 'lodge_logbook', label: 'Lodge Rincón de Navegantes', icon: BedDouble, defaultEntry: 'arquitectura' },
                    ].map((v) => {
                      const Icon = v.icon;
                      const isSelected = activeLogbookVessel === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setActiveLogbookVessel(v.id);
                            setActiveLogbookEntry(v.defaultEntry);
                          }}
                          className={`px-5 py-2.5 rounded-full text-xs transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                            isSelected
                              ? 'bg-white text-[#0f2b48] shadow-md shadow-black/20 font-extrabold scale-[1.03]'
                              : 'text-white/80 hover:text-white hover:bg-white/10 font-semibold'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-900' : 'text-slate-300'}`} />
                          <span>{v.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* SECCIÓN 1: VISTA PREVIA INTERACTIVA EN VIVO (4 TARJETAS HORIZONTALES) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-widest">
                      Vista Previa Interactiva en Tiempo Real
                    </span>
                    <span className="text-[11px] text-slate-400 font-normal">
                      (Haz clic sobre cualquiera de las 4 tarjetas para seleccionarla y editarla abajo)
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-blue-900 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                    {activeLogbookVessel === 'vegvisir_logbook'
                      ? '⛵ Velero Vegvisir'
                      : activeLogbookVessel === 'terranova_logbook'
                      ? '🚢 Yate Terranova'
                      : activeLogbookVessel === 'lodge_logbook'
                      ? '🏡 Lodge Rincón'
                      : `⛵ ${activeLogbookVesselData?.name || 'Embarcación'}`}
                  </span>
                </div>

                {/* 4 Cards arranged horizontally in a single row */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xl">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {activeLogbookVessel !== 'lodge_logbook' ? (
                      <>
                        {['climatizacion', 'gastronomia', 'casco', 'desembarcos'].map((key) => {
                          const eData = getLogbookEntry(activeLogbookVessel, key);
                          const isSelected = activeLogbookEntry === key;
                          return (
                            <div
                              key={key}
                              onClick={() => setActiveLogbookEntry(key)}
                              className={`p-5 rounded-2xl border cursor-pointer transition-all duration-300 flex flex-col justify-between gap-3 text-left ${
                                isSelected
                                  ? 'border-blue-900 bg-blue-50/25 shadow-md -translate-y-1 ring-2 ring-blue-900/20'
                                  : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-all ${
                                  isSelected ? 'bg-blue-900 text-white' : 'bg-slate-50 text-slate-600'
                                }`}>
                                  {key === 'climatizacion' ? <Thermometer className="w-5 h-5" /> : key === 'gastronomia' ? <Sparkles className="w-5 h-5" /> : key === 'casco' ? <Anchor className="w-5 h-5" /> : <MapPin className="w-5 h-5" />}
                                </div>
                                {isSelected && (
                                  <span className="text-[10px] font-bold text-blue-900 bg-blue-100/90 px-2.5 py-0.5 rounded-full">
                                    Editando
                                  </span>
                                )}
                              </div>
                              <div className="space-y-1">
                                <h4 className="font-bold text-sm text-slate-900 line-clamp-2">
                                  {editorLanguage === 'EN'
                                    ? (eData.nav_title_en || translationService.translateFallbackText(eData.nav_title || key))
                                    : (eData.nav_title || key)}
                                </h4>
                                <p className="text-slate-600 text-xs leading-relaxed line-clamp-3">
                                  {editorLanguage === 'EN'
                                    ? (eData.nav_description_en || translationService.translateFallbackText(eData.nav_description || ''))
                                    : (eData.nav_description || 'Descripción...')}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </>
                    ) : (
                      <>
                        {['arquitectura', 'quincho', 'exploraciones', 'atardeceres'].map((key) => {
                          const eData = getLogbookEntry('lodge_logbook', key);
                          const isSelected = activeLogbookEntry === key;
                          return (
                            <div
                              key={key}
                              onClick={() => setActiveLogbookEntry(key)}
                              className={`p-5 rounded-2xl border cursor-pointer transition-all duration-300 flex flex-col justify-between gap-3 text-left ${
                                isSelected
                                  ? 'border-emerald-800 bg-emerald-50/25 shadow-md -translate-y-1 ring-2 ring-emerald-800/20'
                                  : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-all ${
                                  isSelected ? 'bg-emerald-800 text-white' : 'bg-slate-50 text-slate-600'
                                }`}>
                                  {key === 'arquitectura' ? <Home className="w-5 h-5" /> : key === 'quincho' ? <UtensilsCrossed className="w-5 h-5" /> : key === 'exploraciones' ? <Compass className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                                </div>
                                {isSelected && (
                                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/90 px-2.5 py-0.5 rounded-full">
                                    Editando
                                  </span>
                                )}
                              </div>
                              <div className="space-y-1">
                                <h4 className="font-bold text-sm text-slate-900 line-clamp-2">
                                  {editorLanguage === 'EN'
                                    ? (eData.nav_title_en || translationService.translateFallbackText(eData.nav_title || key))
                                    : (eData.nav_title || key)}
                                </h4>
                                <p className="text-slate-600 text-xs leading-relaxed line-clamp-3">
                                  {editorLanguage === 'EN'
                                    ? (eData.nav_description_en || translationService.translateFallbackText(eData.nav_description || ''))
                                    : (eData.nav_description || 'Descripción...')}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* SECCIÓN 2: FORMULARIO DE EDICIÓN (ABAJO CON MÁXIMO ESPACIO) */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl">
                
                {/* 2 Wide Columns Grid for Form Inputs */}
                <div className="grid lg:grid-cols-2 gap-8 items-start">
                  
                  {/* Left Column: Botón Lateral y Fotografía */}
                  <div className="space-y-6">
                    
                    {/* Card A: Configuración del Botón */}
                    <div className="bg-slate-50/70 p-6 rounded-2xl border border-slate-200 space-y-4">
                      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2.5">
                        <div className="w-6 h-6 rounded-md bg-blue-900 text-white flex items-center justify-center font-bold text-xs">
                          1
                        </div>
                        <h4 className="font-bold text-sm text-slate-900">Tarjeta de Selección (Botón Lateral)</h4>
                      </div>

                      <div className="space-y-3.5">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                              {editorLanguage === 'EN' ? 'Título de la Característica (Inglés):' : 'Título de la Característica:'}
                            </label>
                            {editorLanguage === 'EN' && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900">
                                Modo EN
                              </span>
                            )}
                          </div>
                          <input
                            type="text"
                            value={
                              editorLanguage === 'EN'
                                ? (getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.nav_title_en ??
                                   translationService.translateFallbackText(getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.nav_title || ''))
                                : (getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.nav_title || '')
                            }
                            onChange={(e) =>
                              setLogbookEntryField(
                                activeLogbookVessel,
                                activeLogbookEntry,
                                editorLanguage === 'EN' ? 'nav_title_en' : 'nav_title',
                                e.target.value
                              )
                            }
                            placeholder={editorLanguage === 'EN' ? "Ex: Webasto Heating System" : "Ej: Climatización Sistema Webasto"}
                            className="w-full bg-white border border-slate-200 focus:border-blue-900 focus:ring-1 focus:ring-blue-900 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none transition shadow-2xs"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                              {editorLanguage === 'EN' ? 'Descripción Breve del Botón (Inglés):' : 'Descripción Breve del Botón:'}
                            </label>
                            {editorLanguage === 'EN' && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900">
                                Modo EN
                              </span>
                            )}
                          </div>
                          <textarea
                            rows={3}
                            value={
                              editorLanguage === 'EN'
                                ? (getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.nav_description_en ??
                                   translationService.translateFallbackText(getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.nav_description || ''))
                                : (getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.nav_description || '')
                            }
                            onChange={(e) =>
                              setLogbookEntryField(
                                activeLogbookVessel,
                                activeLogbookEntry,
                                editorLanguage === 'EN' ? 'nav_description_en' : 'nav_description',
                                e.target.value
                              )
                            }
                            placeholder={editorLanguage === 'EN' ? "Short summary visible on the button..." : "Breve resumen visible en el botón..."}
                            className="w-full bg-white border border-slate-200 focus:border-blue-900 focus:ring-1 focus:ring-blue-900 rounded-xl px-3.5 py-2 text-xs text-slate-700 leading-relaxed focus:outline-none transition resize-none shadow-2xs"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Card B: Fotografía de la Bitácora */}
                    <div className="bg-slate-50/70 p-6 rounded-2xl border border-slate-200 space-y-4">
                      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2.5">
                        <div className="w-6 h-6 rounded-md bg-blue-900 text-white flex items-center justify-center font-bold text-xs">
                          2
                        </div>
                        <h4 className="font-bold text-sm text-slate-900">Fotografía de la Bitácora (Snapshot)</h4>
                      </div>

                      <div className="space-y-4">
                        {/* Image Preview on Top */}
                        <div className="w-full h-44 sm:h-48 rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-sm relative group">
                          {getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.image ? (
                            <img
                              src={normalizeExternalMediaUrl(getLogbookEntry(activeLogbookVessel, activeLogbookEntry).image)}
                              alt="Preview"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1.5">
                              <ImageIcon className="w-8 h-8 opacity-40" />
                              <span className="text-xs text-slate-400">Sin fotografía seleccionada</span>
                            </div>
                          )}
                        </div>

                        {/* URL Field Below Image */}
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                            Enlace / URL de la Imagen:
                          </label>
                          <input
                            type="text"
                            value={getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.image || ''}
                            onChange={(e) => {
                              const formattedVal = normalizeExternalMediaUrl(e.target.value);
                              setLogbookEntryField(activeLogbookVessel, activeLogbookEntry, 'image', formattedVal);
                            }}
                            placeholder="https://dropbox.com/... o https://drive.google.com/... o URL directa"
                            className="w-full bg-white border border-slate-200 focus:border-blue-900 focus:ring-1 focus:ring-blue-900 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 font-mono focus:outline-none shadow-2xs"
                          />
                          <p className="text-[10.5px] text-slate-500 mt-1.5 leading-normal">
                            Pega el enlace de <strong>Compartir</strong> de Dropbox o Google Drive. Se adapta automáticamente para visualizarse.
                          </p>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* Right Column: Datos Geográficos y Relato del Capitán */}
                  <div className="space-y-6 h-full flex flex-col">
                    
                    {/* Card C: Metadatos y Narrativa */}
                    <div className="bg-slate-50/70 p-6 rounded-2xl border border-slate-200 space-y-4 flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2.5">
                          <div className="w-6 h-6 rounded-md bg-blue-900 text-white flex items-center justify-center font-bold text-xs">
                            3
                          </div>
                          <h4 className="font-bold text-sm text-slate-900">Panel de Bitácora (Metadatos & Relato)</h4>
                        </div>

                        <div className="space-y-4">
                          {/* Navigation Metadata Grid (Exact 2x2 like Public Site) */}
                          <div className="grid grid-cols-2 gap-3.5 bg-slate-100/60 p-3.5 rounded-2xl border border-slate-200/80">
                            <div>
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                Ubicación:
                              </label>
                              <input
                                type="text"
                                value={getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.location || ''}
                                onChange={(e) =>
                                  setLogbookEntryField(activeLogbookVessel, activeLogbookEntry, 'location', e.target.value)
                                }
                                placeholder="Ej: Canal Sarmiento"
                                className="w-full bg-white border border-slate-200 focus:border-blue-900 rounded-xl px-3 py-2 text-xs text-slate-900 font-extrabold focus:outline-none shadow-2xs"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                Coordenadas:
                              </label>
                              <input
                                type="text"
                                value={getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.coordinates || ''}
                                onChange={(e) =>
                                  setLogbookEntryField(activeLogbookVessel, activeLogbookEntry, 'coordinates', e.target.value)
                                }
                                placeholder="51°52' S, 73°40' W"
                                className="w-full bg-white border border-slate-200 focus:border-blue-900 rounded-xl px-3 py-2 text-xs font-mono text-blue-900 font-bold focus:outline-none shadow-2xs"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                                <Wind className="w-3 h-3 text-slate-500" />
                                <span>Viento:</span>
                              </label>
                              <input
                                type="text"
                                value={getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.wind || ''}
                                onChange={(e) =>
                                  setLogbookEntryField(activeLogbookVessel, activeLogbookEntry, 'wind', e.target.value)
                                }
                                placeholder="W 32 Nudos"
                                className="w-full bg-white border border-slate-200 focus:border-blue-900 rounded-xl px-3 py-2 text-xs text-slate-800 font-bold focus:outline-none shadow-2xs"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                                <Thermometer className="w-3 h-3 text-slate-500" />
                                <span>Clima:</span>
                              </label>
                              <input
                                type="text"
                                value={getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.temp || ''}
                                onChange={(e) =>
                                  setLogbookEntryField(activeLogbookVessel, activeLogbookEntry, 'temp', e.target.value)
                                }
                                placeholder="2°C Ext"
                                className="w-full bg-white border border-slate-200 focus:border-blue-900 rounded-xl px-3 py-2 text-xs text-slate-800 font-bold focus:outline-none shadow-2xs"
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                                {editorLanguage === 'EN' ? 'Relato del Capitán / Narrativa de Travesía (Inglés):' : 'Relato del Capitán / Narrativa de Travesía:'}
                              </label>
                              {editorLanguage === 'EN' && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900">
                                  Modo EN
                                </span>
                              )}
                            </div>
                            <textarea
                              rows={11}
                              value={
                                editorLanguage === 'EN'
                                  ? (getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.text_en ??
                                     translationService.translateFallbackText(getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.text || ''))
                                  : (getLogbookEntry(activeLogbookVessel, activeLogbookEntry)?.text || '')
                              }
                              onChange={(e) =>
                                setLogbookEntryField(
                                  activeLogbookVessel,
                                  activeLogbookEntry,
                                  editorLanguage === 'EN' ? 'text_en' : 'text',
                                  e.target.value
                                )
                              }
                              placeholder={editorLanguage === 'EN' ? "Write captain's story in English..." : "Escribe aquí el relato en primera persona..."}
                              className="w-full bg-white border border-slate-200 focus:border-blue-900 focus:ring-1 focus:ring-blue-900 rounded-xl px-3.5 py-3 text-xs text-slate-700 italic leading-relaxed focus:outline-none transition resize-none shadow-2xs"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>

                </div>

              </div>

            </div>
          )}

          {/* ======================================================================= */}
          {/* 7. PIE DE PÁGINA & CANALES DE CONTACTO (FOOTER) */}
          {/* ======================================================================= */}
          {activePage === 'footer' && (
            <div className="p-6 sm:p-8 space-y-8 bg-slate-100/70">
              
              {/* Header Banner */}
              <div className="bg-[#0f2b48] text-white p-6 sm:p-8 rounded-3xl shadow-xl space-y-4 relative overflow-hidden">
                <div className="absolute right-0 top-0 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/20 text-sky-200 text-xs font-bold uppercase tracking-wider border border-sky-400/30">
                      <Share2 className="w-3.5 h-3.5 text-sky-300" />
                      <span>Canales de Contacto & Pie de Página</span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      Configuración de Botones del Footer
                    </h2>
                    <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                      Personaliza los 4 enlaces y datos de contacto del pie de página público de Yates Chile: WhatsApp Concierge, perfil de Instagram, correo de reservas y dirección física de la base operacional.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveAll}
                    disabled={!hasUnsavedChanges || isSaving}
                    className={`px-5 py-3 rounded-2xl text-xs font-extrabold flex items-center gap-2 transition-all shadow-lg cursor-pointer ${
                      hasUnsavedChanges
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 scale-105'
                        : 'bg-white/10 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Save className="w-4 h-4" />
                    <span>{hasUnsavedChanges ? `Guardar Cambios (${Object.keys(drafts).length})` : 'Sin Cambios Pendientes'}</span>
                  </button>
                </div>
              </div>

              {/* Form Grid with 4 Contact Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* 1. WHATSAPP */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                        <MessageCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-serif text-base font-bold text-slate-900">WhatsApp Concierge</h3>
                        <p className="text-slate-500 text-xs">Chat directo con el servicio de concierge</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                      Botón 1
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Número Telefónico (código internacional sin espacios ni símbolos)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={getFooterField('whatsapp')}
                        onChange={(e) => setFooterField('whatsapp', e.target.value)}
                        placeholder="56981312920"
                        className="w-full bg-slate-50 border border-slate-200 focus:border-[#0f2b48] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono focus:outline-none transition shadow-2xs"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Ej: <span className="font-mono text-slate-600">56981312920</span> (genera <code className="text-[10px] bg-slate-100 px-1 py-0.5 rounded">https://wa.me/{getFooterField('whatsapp').replace(/[^0-9]/g, '')}</code>)
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <a
                      href={`https://wa.me/${getFooterField('whatsapp').replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 transition"
                    >
                      <span>Probar enlace de WhatsApp</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* 2. INSTAGRAM */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-pink-50 border border-pink-200 flex items-center justify-center text-pink-600">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-serif text-base font-bold text-slate-900">Instagram Oficial</h3>
                        <p className="text-slate-500 text-xs">Perfil público de expediciones y navegación</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono bg-pink-100 text-pink-800 font-bold px-2 py-0.5 rounded-full">
                      Botón 2
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      URL del Perfil o Usuario de Instagram
                    </label>
                    <input
                      type="text"
                      value={getFooterField('instagram')}
                      onChange={(e) => setFooterField('instagram', e.target.value)}
                      placeholder="https://www.instagram.com/vegvisir_sailing"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-[#0f2b48] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono focus:outline-none transition shadow-2xs"
                    />
                    <p className="text-[11px] text-slate-400">
                      Ej: <span className="font-mono text-slate-600">https://www.instagram.com/vegvisir_sailing</span> o <span className="font-mono text-slate-600">@vegvisir_sailing</span>
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <a
                      href={getFooterField('instagram').startsWith('http') ? getFooterField('instagram') : `https://www.instagram.com/${getFooterField('instagram').replace('@', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-pink-700 hover:text-pink-800 font-bold flex items-center gap-1 transition"
                    >
                      <span>Visitar perfil de Instagram</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* 3. CORREO ELECTRÓNICO */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                        <Mail className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-serif text-base font-bold text-slate-900">Correo Electrónico (Mail Concierge)</h3>
                        <p className="text-slate-500 text-xs">Atención a clientes y cotizaciones privadas</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full">
                      Botón 3
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Dirección de Correo Electrónico
                    </label>
                    <input
                      type="text"
                      value={getFooterField('email')}
                      onChange={(e) => setFooterField('email', e.target.value)}
                      placeholder="pablo@yateschile.com, evelyn@yateschile.com"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-[#0f2b48] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono focus:outline-none transition shadow-2xs"
                    />
                    <p className="text-[11px] text-slate-400">
                      Ej: <span className="font-mono text-slate-600">pablo@yateschile.com, evelyn@yateschile.com</span>
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <a
                      href={`mailto:${getFooterField('email').split(/[\s,;]+/).filter(Boolean).join(',')}`}
                      className="text-xs text-blue-700 hover:text-blue-800 font-bold flex items-center gap-1 transition"
                    >
                      <span>Probar redacción de correo</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* 4. DIRECCIÓN BASE OPERACIONAL */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-serif text-base font-bold text-slate-900">Ubicación (Base Operacional)</h3>
                        <p className="text-slate-500 text-xs">Texto que aparece en el tooltip del botón de ubicación</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full">
                      Botón 4
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Dirección o Descripción de la Base
                    </label>
                    <input
                      type="text"
                      value={getFooterField('address')}
                      onChange={(e) => setFooterField('address', e.target.value)}
                      placeholder="Uberlindo Andaur 222, Isla Robinson Crusoe"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-[#0f2b48] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-medium focus:outline-none transition shadow-2xs"
                    />
                    <p className="text-[11px] text-slate-400">
                      Ej: <span className="font-sans text-slate-600">Uberlindo Andaur 222, Isla Robinson Crusoe</span>
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center">
                    <span className="text-xs text-slate-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/80 inline-flex items-center gap-1.5">
                      <span className="text-rose-600 font-bold">📍 Tooltip:</span>
                      <span className="italic truncate max-w-xs">{getFooterField('address') || 'Sin dirección asignada'}</span>
                    </span>
                  </div>
                </div>

              </div>

              {/* LIVE REPLICA PREVIEW CARD */}
              <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 space-y-4 border border-slate-800 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span className="text-xs uppercase font-mono font-bold tracking-wider text-slate-300">
                      Previsualización Interactiva en Vivo del Pie de Página
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                    Pasa el cursor sobre los botones para ver sus efectos
                  </span>
                </div>

                <div className="bg-[#0B1528] rounded-2xl p-6 border border-white/5 flex flex-col md:flex-row items-center justify-between gap-6">
                  
                  {/* Left: Brand */}
                  <div className="flex items-center gap-3">
                    <img
                      src="/vegvisir-emblem-white.png"
                      alt="Logo Vegvisir"
                      className="w-9 h-9 object-contain drop-shadow-[0_0_6px_rgba(255,255,255,0.25)]"
                    />
                    <div className="flex flex-col text-left">
                      <span className="font-serif text-base font-bold tracking-wider text-white">
                        YATES CHILE
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono tracking-widest uppercase">
                        Sailing & Lodge
                      </span>
                    </div>
                  </div>

                  {/* Center: Simulated links */}
                  <div className="hidden lg:flex items-center gap-4 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <span>Inicio</span>
                    <span>La Flota</span>
                    <span>El Lodge</span>
                    <span>Expediciones</span>
                  </div>

                  {/* Right: The 4 buttons with live values */}
                  <div className="flex items-center gap-3">
                    {/* SERNATUR Seal */}
                    <div className="shrink-0 flex items-center justify-center p-1 rounded-xl bg-[#0B1528]">
                      <img
                        src="/sernatur-logo.png"
                        alt="SERNATUR"
                        className="h-10 w-auto object-contain mix-blend-screen drop-shadow-md"
                      />
                    </div>

                    {/* WhatsApp */}
                    <a
                      href={`https://wa.me/${getFooterField('whatsapp').replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-10 h-10 rounded-full bg-white/5 hover:bg-[#25D366] border border-white/10 hover:border-[#25D366]/20 flex items-center justify-center text-white transition-all duration-300 hover:scale-110 cursor-pointer shadow-md"
                      title="WhatsApp Concierge"
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4.5 h-4.5">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.005 5.278 5.286.002 11.793.002c3.148 0 6.112 1.229 8.342 3.46 2.23 2.23 3.456 5.196 3.456 8.349 0 6.518-5.28 11.794-11.785 11.794-1.996 0-3.957-.506-5.702-1.472L0 24zm6.49-4.22c1.688.995 3.328 1.547 5.244 1.547 5.28 0 9.584-4.298 9.584-9.584C21.32 6.46 17.02 2.16 11.74 2.16c-5.28 0-9.58 4.298-9.58 9.58 0 2.052.57 4.02 1.64 5.76l-.99 3.6 3.73-.972zm12.355-6.52c-.27-.135-1.602-.79-1.85-.88-.248-.09-.43-.135-.61.135-.18.27-.7.88-.857 1.06-.158.18-.315.2-.585.065-.27-.135-1.143-.42-2.176-1.34-.805-.718-1.348-1.608-1.507-1.878-.158-.27-.017-.417.118-.552.12-.12.27-.315.405-.47.135-.158.18-.27.27-.45.09-.18.045-.337-.02-.47-.068-.135-.61-1.47-.837-2.013-.22-.53-.442-.46-.61-.468-.16-.008-.344-.01-.527-.01-.18 0-.475.067-.723.337-.248.27-.948.924-.948 2.254 0 1.33.97 2.614 1.103 2.794.135.18 1.9 2.9 4.606 4.066.645.277 1.148.443 1.54.568.647.206 1.238.177 1.705.107.52-.078 1.602-.656 1.83-1.26.226-.605.226-1.125.158-1.235-.068-.11-.248-.18-.518-.315z" />
                      </svg>
                    </a>

                    {/* Instagram */}
                    <a
                      href={getFooterField('instagram').startsWith('http') ? getFooterField('instagram') : `https://www.instagram.com/${getFooterField('instagram').replace('@', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-10 h-10 rounded-full bg-white/5 hover:bg-[#E1306C] border border-white/10 hover:border-[#E1306C]/20 flex items-center justify-center text-white transition-all duration-300 hover:scale-110 cursor-pointer shadow-md"
                      title="Instagram"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4.5 h-4.5">
                        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                      </svg>
                    </a>

                    {/* Email */}
                    <a
                      href={`mailto:${getFooterField('email')}`}
                      className="w-10 h-10 rounded-full bg-white/5 hover:bg-[#1a73e8] border border-white/10 hover:border-[#1a73e8]/20 flex items-center justify-center text-white transition-all duration-300 hover:scale-110 cursor-pointer shadow-md"
                      title="Mail Concierge"
                    >
                      <Mail className="w-4.5 h-4.5" />
                    </a>

                    {/* Location */}
                    <span
                      className="w-10 h-10 rounded-full bg-white/5 hover:bg-[#EA4335] border border-white/10 hover:border-[#EA4335]/20 flex items-center justify-center text-white transition-all duration-300 hover:scale-110 cursor-help shadow-md relative group/preview-tooltip"
                      title={getFooterField('address')}
                    >
                      <MapPin className="w-4.5 h-4.5" />
                      <span className="absolute bottom-12 bg-slate-900 border border-white/10 px-3 py-1.5 rounded-md text-[10px] text-slate-300 tracking-wide whitespace-nowrap opacity-0 group-hover/preview-tooltip:opacity-100 transition-opacity duration-300 select-none pointer-events-none shadow-xl z-30">
                        {getFooterField('address')}
                      </span>
                    </span>
                  </div>

                </div>
              </div>

            </div>
          )}

        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL CONTEXTUAL DE MEDIOS (SOLO PARA FOTOS Y VIDEOS) */}
      {/* ========================================================================= */}
      {mediaModal && (
        <div
          className="fixed inset-0 z-70 bg-[#0a1e34]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn cursor-pointer"
          onClick={(e) => {
            if (e.target === e.currentTarget && !uploadingMedia) setMediaModal(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-3xl p-6 max-w-lg w-full shadow-[0_25px_60px_rgba(15,43,72,0.25)] space-y-4 animate-scale-in cursor-default"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#0f2b48] text-white flex items-center justify-center shadow-xs">
                  <ImageIcon className="w-4 h-4 text-sky-300" />
                </div>
                <div>
                  <span className="text-[9px] uppercase font-mono font-bold text-sky-700 block">
                    {mediaModal.sectionKey} • media_url
                  </span>
                  <h4 className="font-serif font-bold text-sm text-[#0f2b48]">
                    {mediaModal.label}
                  </h4>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMediaModal(null)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (mediaModal.entryId) {
                  setLogbookEntryField(mediaModal.sectionKey as any, mediaModal.entryId, 'image', mediaModal.currentValue);
                } else {
                  setField(mediaModal.sectionKey, 'media_url', mediaModal.currentValue);
                }
                setMediaModal(null);
              }}
              className="space-y-4"
            >
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-[#0f2b48] block mb-1">
                    URL de la Imagen o Video
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={mediaModal.currentValue}
                    onChange={(e) =>
                      setMediaModal({ ...mediaModal, currentValue: normalizeExternalMediaUrl(e.target.value) })
                    }
                    placeholder="https://... (Google Drive, Dropbox o URL directa)"
                    className="w-full bg-[#fbfcfd] border border-slate-200 focus:border-[#0f2b48] focus:bg-white rounded-xl px-3.5 py-2 text-xs text-[#0f2b48] font-mono focus:outline-none shadow-2xs"
                  />
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <label className="text-[10px] uppercase font-bold text-[#0f2b48] block mb-1.5">
                    O Subir Archivo Directo a Supabase Storage
                  </label>
                  <label className="border-2 border-dashed border-slate-200 hover:border-[#0f2b48] rounded-2xl p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer bg-slate-50/50 hover:bg-slate-50 transition">
                    <Upload className="w-5 h-5 text-slate-400" />
                    <span className="text-xs font-bold text-[#0f2b48]">
                      {uploadingMedia ? 'Subiendo archivo...' : 'Seleccionar fotografía o video'}
                    </span>
                    <span className="text-[10px] text-slate-400 font-light">
                      JPG, PNG, WebP o MP4 hasta 50MB
                    </span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileUpload}
                      disabled={uploadingMedia}
                      className="hidden"
                    />
                  </label>
                </div>

                {mediaModal.currentValue && (() => {
                  const diagnosis = diagnoseMediaUrl(mediaModal.currentValue);
                  const isVideo = isMediaVideo(mediaModal.currentValue);
                  const isExternalVideo = isVideo && (diagnosis.isDropbox || diagnosis.isGoogleDrive);

                  return (
                    <div className="space-y-2">
                      {diagnosis.warning && (
                        <div
                          className={`p-2.5 rounded-xl text-xs flex items-start gap-2 ${
                            diagnosis.warning.level === 'error'
                              ? 'bg-rose-50 border border-rose-100 text-rose-800'
                              : diagnosis.warning.level === 'warning'
                              ? 'bg-amber-50 border border-amber-100 text-amber-800'
                              : 'bg-emerald-50 border border-emerald-100 text-emerald-800'
                          }`}
                        >
                          <div>
                            <span className="font-bold">{diagnosis.warning.title}: </span>
                            <span>{diagnosis.warning.description}</span>
                          </div>
                        </div>
                      )}

                      {isExternalVideo && (
                        <div className="flex items-center justify-between gap-2 p-2.5 bg-sky-50 border border-sky-100 rounded-xl text-xs">
                          <div className="flex items-center gap-2 text-sky-800">
                            <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                            <span>Video externo detectado. ¿Deseas acelerarlo en CDN?</span>
                          </div>
                          <button
                            type="button"
                            disabled={ingestingVideo}
                            onClick={async () => {
                              setIngestingVideo(true);
                              try {
                                const res = await cmsService.ingestExternalVideo(mediaModal.currentValue);
                                if (res.success && res.url) {
                                  setMediaModal((prev) => (prev ? { ...prev, currentValue: res.url! } : null));
                                } else {
                                  alert('No se pudo transferir automáticamente: ' + (res.error || 'Error'));
                                }
                              } finally {
                                setIngestingVideo(false);
                              }
                            }}
                            className="px-3 py-1 bg-[#0f2b48] hover:bg-[#0a1e34] text-white rounded-lg font-bold text-[11px] transition shadow-xs disabled:opacity-50 cursor-pointer shrink-0"
                          >
                            {ingestingVideo ? 'Acelerando...' : 'Acelerar en Supabase CDN'}
                          </button>
                        </div>
                      )}

                      <div className="h-36 rounded-xl overflow-hidden border border-slate-200 relative bg-slate-900">
                        {isVideo ? (
                          <video
                            src={normalizeExternalMediaUrl(mediaModal.currentValue)}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={normalizeExternalMediaUrl(mediaModal.currentValue)}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                getMediaFallbackUrl(mediaModal.currentValue) || '/travesia-robinson.jpg';
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMediaModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0f2b48] hover:bg-[#0a1e34] text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-1.5"
                >
                  <span>Aplicar al Canvas</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI API KEY SETTINGS MODAL */}
      {showApiKeyModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowApiKeyModal(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4 cursor-default"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-serif text-base font-bold text-slate-900">
                    Conectar API de Inteligencia Artificial
                  </h4>
                  <p className="text-[11px] text-slate-500">Google Gemini API (100% Gratuito)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowApiKeyModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
              <p>
                El sitio cuenta con un <strong>motor de traducción náutico inteligente integrado</strong>. Si deseas conectar tu propia API Key de Google Gemini para traducciones avanzadas con IA generativa, puedes ingresarla a continuación.
              </p>
              <div className="flex items-center gap-1.5 text-emerald-700 font-semibold pt-1">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Estado: Motor de IA Activo y Listo</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Google Gemini API Key:
              </label>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-[10px] text-slate-400">
                La clave se almacena de forma segura en tu navegador y se utiliza para auto-traducir al presionar "Guardar".
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowApiKeyModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={handleSaveApiKey}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition flex items-center gap-1.5 shadow-md shadow-purple-600/20 cursor-pointer"
              >
                {apiKeySavedMsg ? (
                  <>
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>¡Guardada con éxito!</span>
                  </>
                ) : (
                  <>
                    <Key className="w-3.5 h-3.5" />
                    <span>Guardar Clave</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global AI Translation Progress Modal */}
      {translationProgress && (
        <div className="fixed inset-0 z-80 bg-[#0a1e34]/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl p-7 max-w-md w-full shadow-2xl space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center mx-auto shadow-xs">
              <Sparkles className="w-7 h-7 text-purple-600 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-lg text-slate-900">
                Traduciendo Todo el Sitio Web con IA
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Generando versión en inglés ({translationProgress.current} de {translationProgress.total})
              </p>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
                <div
                  className="bg-gradient-to-r from-purple-600 to-sky-500 h-full transition-all duration-300 rounded-full"
                  style={{ width: `${(translationProgress.current / translationProgress.total) * 100}%` }}
                />
              </div>
              <span className="text-[11px] font-mono text-purple-700 font-semibold block truncate">
                {translationProgress.label}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Crear Nueva Categoría de Expedición */}
      {isCreateCategoryModalOpen && (
        <div className="fixed inset-0 z-80 bg-[#0a1e34]/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shadow-2xs">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-slate-900">
                    Nueva Categoría de Expedición
                  </h3>
                  <p className="text-xs text-slate-500">
                    Define una nueva ruta o tipo de travesía para los banners y filtros del catálogo.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateCategoryModalOpen(false)}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createCatError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-2.5 rounded-2xl text-xs flex items-center gap-2">
                <span>⚠️ {createCatError}</span>
              </div>
            )}

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Nombre de la Expedición / Categoría <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="ej. Península Antártica & Islas Shetland"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500"
                  autoFocus
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 block">
                    Etiqueta / Badge (Opcional)
                  </label>
                  <input
                    type="text"
                    value={newCatTag}
                    onChange={(e) => setNewCatTag(e.target.value)}
                    placeholder="ej. Expedición Polar"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 block">
                    Ícono Náutico
                  </label>
                  <div className="flex items-center gap-1.5">
                    {(['Compass', 'Anchor', 'MapPin', 'Sailboat', 'Ship'] as const).map((ic) => {
                      const IconC = getCategoryIconComponent(ic);
                      const isSel = newCatIcon === ic;
                      return (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setNewCatIcon(ic)}
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                            isSel
                              ? 'bg-sky-600 border-sky-600 text-white shadow-2xs'
                              : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                          }`}
                          title={ic}
                        >
                          <IconC className="w-4 h-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 block">
                  Subtítulo / Breve Reseña (Opcional)
                </label>
                <input
                  type="text"
                  value={newCatSubtitle}
                  onChange={(e) => setNewCatSubtitle(e.target.value)}
                  placeholder="ej. Navegación extrema en el sexto continente y aguas glaciares"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {/* Vista Previa */}
              <div className="pt-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block mb-1.5">
                  Vista Previa de la Opción
                </span>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-sky-700 shadow-3xs">
                      {React.createElement(getCategoryIconComponent(newCatIcon), { className: 'w-4 h-4' })}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {newCatName || 'Nombre de la Expedición'}
                        </span>
                        {newCatTag && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full border bg-sky-50 text-sky-800 border-sky-200">
                            {newCatTag}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">
                        {newCatSubtitle || 'Breve descripción de la ruta o zona'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateCategoryModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#0b192c] hover:bg-[#142640] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Crear y Vincular al Banner</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Gestionar y Editar Categorías Existentes */}
      {isManageCategoriesModalOpen && (
        <div className="fixed inset-0 z-80 bg-[#0a1e34]/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl space-y-6 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 shadow-2xs">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-slate-900">
                    Editar Categorías de Expedición
                  </h3>
                  <p className="text-xs text-slate-500">
                    Modifica el nombre o etiqueta de las categorías existentes. Los cambios se actualizarán en los banners y en el catálogo público.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsManageCategoriesModalOpen(false)}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {manageSaveSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-fadeIn shrink-0">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>¡Categorías actualizadas y guardadas con éxito!</span>
              </div>
            )}

            <div className="overflow-y-auto space-y-4 pr-1 flex-1">
              {editingCategoryList.map((cat, idx) => {
                const IconComp = getCategoryIconComponent(cat.icon);
                return (
                  <div
                    key={cat.id}
                    className="border border-slate-200 rounded-2xl p-4 bg-slate-50/60 space-y-3 hover:border-slate-300 transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-sky-700 shadow-3xs">
                          <IconComp className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                          ID: {cat.id}
                        </span>
                      </div>

                      {editingCategoryList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                          title="Eliminar categoría"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700 block">
                        Nombre de la Expedición <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={cat.name}
                        onChange={(e) => {
                          const updated = [...editingCategoryList];
                          updated[idx] = { ...updated[idx], name: e.target.value };
                          setEditingCategoryList(updated);
                        }}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        placeholder="Nombre de la categoría"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-slate-600 block">
                          Etiqueta / Tag (Pill)
                        </label>
                        <input
                          type="text"
                          value={cat.tag || ''}
                          onChange={(e) => {
                            const updated = [...editingCategoryList];
                            updated[idx] = { ...updated[idx], tag: e.target.value };
                            setEditingCategoryList(updated);
                          }}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                          placeholder="ej. Aventura Insular"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-slate-600 block">
                          Subtítulo Descriptivo
                        </label>
                        <input
                          type="text"
                          value={cat.subtitle || ''}
                          onChange={(e) => {
                            const updated = [...editingCategoryList];
                            updated[idx] = { ...updated[idx], subtitle: e.target.value };
                            setEditingCategoryList(updated);
                          }}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                          placeholder="Breve reseña"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsManageCategoriesModalOpen(false);
                  handleOpenCreateCategoryModal();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-sky-700 hover:bg-sky-50 transition border border-sky-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Crear Nueva Categoría</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsManageCategoriesModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditedCategories}
                  className="px-5 py-2.5 rounded-xl bg-[#0b192c] hover:bg-[#142640] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Guardar Nombres y Cambios</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </CmsContext.Provider>
  );
};
