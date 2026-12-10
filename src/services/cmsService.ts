import { supabase } from '../lib/supabase';
import type { Database } from '../types/database.types';

export type SiteContent = Database['public']['Tables']['site_content']['Row'];

export const MAX_HERO_BANNERS = 4;

export interface HeroBannerConfig {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  media_url: string;
  brochure_url: string;
  expedition_type: string;
  is_active?: boolean;
  title_en?: string;
  subtitle_en?: string;
  description_en?: string;
}

export const isHeroBannerConfigured = (banner?: Partial<HeroBannerConfig> | null): boolean => {
  return Boolean(
    banner &&
      (banner.title?.trim() || banner.title_en?.trim() || banner.media_url?.trim())
  );
};

export interface ExpeditionCategory {
  id: string;
  name: string;
  tag?: string;
  subtitle?: string;
  icon?: 'Compass' | 'Anchor' | 'MapPin' | 'Sailboat' | 'Ship';
  [key: string]: any;
}

export interface GlobalPoliciesConfig {
  expeditions_policy_url: string;
  lodge_policy_url: string;
}

export interface LodgePolicySection {
  id: string;
  title: string;
  content: string;
}

export const DEFAULT_LODGE_POLICIES: LodgePolicySection[] = [
  {
    id: 'lodge-pol-1',
    title: '1. Garantía y Abono de Reserva (Pie)',
    content: 'Para confirmar y asegurar su reserva en el lodge, se solicita el abono del 50% del total presupuestado vía transferencia bancaria. La habitación queda formalmente bloqueada y reservada una vez validado dicho abono por nuestro equipo.',
  },
  {
    id: 'lodge-pol-2',
    title: '2. Saldo Restante y Liquidación',
    content: 'El 50% restante del valor de la estadía y excursiones contratadas deberá ser cancelado antes de su llegada o directamente durante el Check-in en las dependencias del Lodge.',
  },
  {
    id: 'lodge-pol-3',
    title: '3. Horarios de Check-in & Check-out',
    content: '• Check-in: Desde las 15:00 hrs.\n• Check-out: Hasta las 11:00 hrs.\nEn caso de requerir horarios especiales por itinerario de vuelos o navegación por el Canal Beagle, se deberá coordinar previamente con nuestro equipo de Concierge.',
  },
  {
    id: 'lodge-pol-4',
    title: '4. Políticas de Cancelación y Reprogramación',
    content: '• Más de 15 días antes del ingreso: Permite reprogramar la estadía sin penalización dentro de la misma temporada, o solicitar reembolso con un cargo administrativo del 15%.\n• Menos de 15 días o No-show: El abono inicial (50%) no es reembolsable debido a los costos logísticos y al bloqueo exclusivo de habitaciones en territorio austral.',
  },
  {
    id: 'lodge-pol-5',
    title: '5. Excursiones y Condiciones Meteorológicas',
    content: 'Dada la naturaleza geográfica y climática de la Región de Magallanes y Cabo de Hornos, las excursiones marítimas y terrestres están supeditadas a las directrices de la Autoridad Marítima (DIRECTEMAR) y criterios de seguridad náutica. En caso de suspensión por condiciones climáticas adversas, la actividad será reprogramada o sustituida por otra experiencia equivalente.',
  },
  {
    id: 'lodge-pol-6',
    title: '6. Conservación del Territorio Austral',
    content: 'Exigimos un estricto compromiso con el cuidado de los ecosistemas prístinos australes, respetando senderos habilitados y la fauna y flora nativa de la reserva.',
  },
];

export const DEFAULT_EXPEDITION_CATEGORIES: ExpeditionCategory[] = [
  {
    id: 'ruta-juan-fernandez',
    name: 'Archipiélago Juan Fernández & Robinson Crusoe',
    tag: 'Aventura Insular',
    subtitle: 'Aventura oceánica & pesca de altura en el Pacífico salvaje',
    icon: 'Compass',
  },
  {
    id: 'ruta-cabo-hornos',
    name: 'Cabo de Hornos & Canal Beagle',
    tag: 'Patagonia Austral',
    subtitle: 'Navegación extrema en el fin del mundo y glaciares fueguinos',
    icon: 'Anchor',
  },
  {
    id: 'ruta-fiordos-glaciares',
    name: 'Fiordos Secretos & Glaciares Milenarios',
    tag: 'Canales & Glaciares',
    subtitle: 'Canales patagónicos, murallas de hielo y naturaleza virgen',
    icon: 'MapPin',
  },
];

export const isValidDriveOrDropboxUrl = (url?: string | null): boolean => {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('/') || trimmed.startsWith('data:')) return true; // Local asset fallbacks
  return (
    trimmed.includes('drive.google.com') ||
    trimmed.includes('lh3.googleusercontent.com') ||
    trimmed.includes('dropbox.com') ||
    trimmed.includes('dropboxusercontent.com')
  );
};

export const DEFAULT_CMS_CONTENT: Record<string, Partial<SiteContent>> = {
  // 1. INICIO / HOME
  home_hero_banners: {
    section_key: 'home_hero_banners',
    title: 'Banners del Carrusel Principal',
    subtitle: 'VITRINA DE EXPEDICIONES',
    body_text: 'Configuración de hasta 4 banners de alta gama para la vitrina de expediciones.',
    metadata: {
      banners: [
        {
          id: 'banner-1',
          title: 'Expedición Archipiélago Juan Fernández',
          subtitle: 'AVENTURA OCEÁNICA & PESCA DEPORTIVA',
          description: 'La expedición insular por excelencia hacia uno de los ecosistemas con mayor endemismo del planeta. Una experiencia náutica genuina a bordo del velero de expedición Vegvisir.',
          media_url: '/travesia-robinson.jpg',
          brochure_url: '',
          expedition_type: 'ruta-juan-fernandez',
          title_en: 'Juan Fernández Archipelago Expedition',
          subtitle_en: 'OCEANIC ADVENTURE & SPORT FISHING',
          description_en: 'The quintessential insular expedition to one of the planet\'s most endemic ecosystems. A genuine nautical experience aboard the Vegvisir expedition sailboat.',
        },
        {
          id: 'banner-2',
          title: 'Expedición Cabo de Hornos Exclusiva',
          subtitle: 'PATAGONIA AUSTRAL & CANAL BEAGLE',
          description: 'La cima de la aventura náutica mundial: circunvalar el mítico Cabo de Hornos en condiciones de máxima seguridad y confort a vela y motor.',
          media_url: '/cabo-de-hornos.png',
          brochure_url: '',
          expedition_type: 'ruta-cabo-hornos',
          title_en: 'Exclusive Cape Horn Expedition',
          subtitle_en: 'AUSTRAL PATAGONIA & BEAGLE CHANNEL',
          description_en: 'The pinnacle of world nautical adventure: circumnavigating mythical Cape Horn under maximum safety and comfort conditions.',
        },
        {
          id: 'banner-3',
          title: 'Fiordos Secretos & Glaciares Milenarios',
          subtitle: 'CHILOÉ • VENTISQUERO PÍO XI • CANALES AUSTRALES',
          description: 'Una travesía inolvidable ingresando por fiordos inexplorados donde las paredes de roca caen directo al mar turquesa y las aguas termales abrazan la naturaleza.',
          media_url: '/zarpe-archipielago.jpg',
          brochure_url: '',
          expedition_type: 'ruta-fiordos-glaciares',
          title_en: 'Secret Fjords & Ancient Glaciers',
          subtitle_en: 'CHILOÉ • PÍO XI GLACIER • AUSTRAL CHANNELS',
          description_en: 'An unforgettable voyage through unexplored fjords where sheer rock walls drop directly into turquoise waters and hot springs embrace wild nature.',
        },
      ],
      categories: DEFAULT_EXPEDITION_CATEGORIES,
    },
  },
  home_hero: {
    section_key: 'home_hero',
    title: 'EXPEDICIONES PATAGONIA & JUAN FERNÁNDEZ',
    subtitle: 'Aventura en Territorios Inexplorados & Prístinos',
    body_text: 'Navegaciones exclusivas en velero y yate de expedición, junto a estadías íntimas en nuestro Lodge Rincón de Navegantes.',
    media_url: '/velero-vegvisir.jpg',
    metadata: {
      title_en: 'PATAGONIA & JUAN FERNÁNDEZ EXPEDITIONS',
      subtitle_en: 'Adventure in Unexplored & Pristine Territories',
      body_text_en: 'Exclusive sailing and expedition yacht journeys, paired with intimate stays at our Rincón de Navegantes Lodge.',
    },
  },
  home_intro: {
    section_key: 'home_intro',
    title: 'Tres Formas de Vivir la Aventura Austral',
    subtitle: 'AVENTURA EN TERRITORIOS INEXPLORADOS & PRÍSTINOS',
    body_text: 'Explora el Archipiélago Juan Fernández, Isla Alejandro Selkirk y los fiordos del Cabo de Hornos a través de nuestras tres experiencias exclusivas.',
    media_url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&q=80&w=1200',
    metadata: {
      title_en: 'Three Ways to Experience the Austral Adventure',
      subtitle_en: 'ADVENTURE IN UNEXPLORED & PRISTINE TERRITORIES',
      body_text_en: 'Explore the Juan Fernández Archipelago, Alejandro Selkirk Island and Cape Horn fjords through our three signature experiences.',
    },
  },

  // 2. FLOTA NÁUTICA
  flota_hero: {
    section_key: 'flota_hero',
    title: 'Nuestra Flota de Expedición',
    subtitle: 'INGENIERÍA OCEÁNICA & CONFORT SUPREMO',
    body_text: 'Embarcaciones de alto tonelaje preparadas para los mares más desafiantes del Pacífico Sur y fiordos australes.',
    media_url: 'https://images.unsplash.com/photo-1500514966906-fe245eea9344?auto=format&fit=crop&q=80&w=1200',
    metadata: {
      title_en: 'Our Expedition Fleet',
      subtitle_en: 'OCEANIC ENGINEERING & SUPREME COMFORT',
      body_text_en: 'Heavy-tonnage vessels engineered for the most demanding seas of the South Pacific and austral fjords.',
    },
  },
  flota_vegvisir: {
    section_key: 'flota_vegvisir',
    title: 'Velero Vegvisir',
    subtitle: 'VELERO OCEÁNICO FRANCÉS • 12 PASAJEROS + TRIPULACIÓN',
    body_text: '52.5 pies de pura navegación a vela con casco oceánico reforzado, 5 cabinas triples y dobles con baño en suite, salón panorámico y equipamiento de navegación satelital de última generación.',
    media_url: '/velero-vegvisir.jpg',
    metadata: {
      title_en: 'Vegvisir Sailboat',
      subtitle_en: 'FRENCH OCEANIC SAILBOAT • 12 GUESTS + CREW',
      body_text_en: '52.5 ft pure ocean sailing with reinforced offshore hull, 5 triple and double en-suite cabins, panoramic salon, and next-gen satellite navigation.',
    },
  },
  flota_terranova: {
    section_key: 'flota_terranova',
    title: 'Yate Terranova',
    subtitle: 'CRUCERO EXPLORER • 8 PASAJEROS + TRIPULACIÓN',
    body_text: 'Yate oceánico 65ft de expedición con casco de desplazamiento pesado, doble motorización marina, estabilizadores giroscópicos, flybridge panorámico y Zodiac semirrígido de 5 mts de eslora con motor Yamaha 70 HP (4 tiempos) para desembarcos costeros.',
    media_url: '/yate-terranova.jpg',
    metadata: {
      title_en: 'Terranova Yacht',
      subtitle_en: 'EXPLORER CRUISER • 8 GUESTS + CREW',
      body_text_en: '65ft oceanic expedition yacht with heavy displacement hull, twin marine diesel engines, gyroscopic stabilizers, panoramic flybridge and 5m rigid-inflatable Zodiac tender with Yamaha 70 HP (4-stroke) engine for coastal landings.',
    },
  },

  // 3. LODGE RINCÓN DE NAVEGANTES
  lodge_info: {
    section_key: 'lodge_info',
    title: 'Lodge Rincón de Navegantes',
    subtitle: 'Uberlindo Andaur 222 • Isla Robinson Crusoe',
    body_text: 'Ubicado justo frente al mar en la Bahía Cumberland. Diseñado en torno a 4 cabinas independientes con baño privado cada una y vista al océano para hasta 11 pasajeros, amplio quincho, terraza y expediciones exclusivas.',
    media_url: '/rincon-de-navegantes.jpg',
    metadata: {
      title_en: 'Rincón de Navegantes Lodge',
      subtitle_en: 'Uberlindo Andaur 222 • Robinson Crusoe Island',
      body_text_en: 'Located directly oceanfront in Cumberland Bay. Designed around 4 independent en-suite cabins each with ocean views for up to 11 guests, expansive BBQ terrace and exclusive expeditions.',
    },
  },
  lodge_dining: {
    section_key: 'lodge_dining',
    title: 'Gastronomía de Mar & Quincho de Navegantes',
    subtitle: 'SABORES AUTÉNTICOS DEL ARCHIPIÉLAGO',
    body_text: 'Langosta de Juan Fernández fresca, vidriola, caracoles de roca y productos de la huerta local preparados por nuestros chefs anfitriones al calor de las brasas.',
    media_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=1200',
    metadata: {
      title_en: 'Ocean Gastronomy & Navigators BBQ',
      subtitle_en: 'AUTHENTIC ARCHIPELAGO FLAVORS',
      body_text_en: 'Fresh Juan Fernández lobster, yellowtail amberjack, sea snails and local organic garden produce grilled over embers by our host chefs.',
    },
  },

  // 4. EXPEDICIONES
  expeditions_hero: {
    section_key: 'expeditions_hero',
    title: 'Rutas & Expediciones Australes',
    subtitle: 'TRAVESÍAS DE ALTAMAR & RESERVAS DE LA BIOSFERA',
    body_text: 'Expediciones científicas y de aventura guiadas por capitanes expertos en Juan Fernández, Alejandro Selkirk y los canales patagónicos.',
    media_url: '/expediciones-hero.jpg',
    metadata: {
      title_en: 'Austral Routes & Expeditions',
      subtitle_en: 'OFFSHORE VOYAGES & BIOSPHERE RESERVES',
      body_text_en: 'Scientific and adventure expeditions guided by expert captains across Juan Fernández, Alejandro Selkirk and Patagonian channels.',
    },
  },
  expeditions_selkirk: {
    section_key: 'expeditions_selkirk',
    title: 'Expedición Extrema Selkirk & Robinson Crusoe',
    subtitle: '8 DÍAS / 7 NOCHES • BUCEO, FAUNA & NAUTICA',
    body_text: 'Navegación bordeando acantilados milenarios, buceo con lobos finos de dos pelos, avistamiento de aves endémicas y senderismo en el bosque de helechos gigantes.',
    media_url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&q=80&w=1200',
    metadata: {
      title_en: 'Extreme Selkirk & Robinson Crusoe Expedition',
      subtitle_en: '8 DAYS / 7 NIGHTS • DIVING, WILDLIFE & SAILING',
      body_text_en: 'Sailing along ancient sea cliffs, diving with fur seals, watching endemic birds and trekking in the giant fern rainforest.',
    },
  },

  // 5. CONTACTO & CONCIERGE
  contact_info: {
    section_key: 'contact_info',
    title: 'Concierge & Atención Personalizada',
    subtitle: 'ASESORÍA NÁUTICA & PLANIFICACIÓN A MEDIDA',
    body_text: 'Nuestro equipo de concierge está a su entera disposición para coordinar itinerarios privados, vuelos chárter a la isla y requerimientos especiales.',
    media_url: 'https://images.unsplash.com/photo-1534536281715-e28d76689b4d?auto=format&fit=crop&q=80&w=1200',
    metadata: {
      title_en: 'Concierge & Bespoke Assistance',
      subtitle_en: 'NAUTICAL ADVISORY & BESPOKE PLANNING',
      body_text_en: 'Our concierge team is at your complete disposal to coordinate private itineraries, island charter flights and bespoke requirements.',
    },
  },
  bank_details: {
    section_key: 'bank_details',
    title: 'Datos de Transferencia Bancaria',
    subtitle: 'Banco de Chile / Santander',
    body_text: 'Yates Chile SpA • RUT: 77.892.341-K • Cta Cte: 00-123456-78 • pagos@yateschile.cl',
    media_url: '',
    metadata: {
      title_en: 'Bank Transfer Details',
      subtitle_en: 'Banco de Chile / Santander',
      body_text_en: 'Yates Chile SpA • Tax ID: 77.892.341-K • Checking Acct: 00-123456-78 • payments@yateschile.cl',
    },
  },

  // 6. CUADERNOS DE BITÁCORA Y CARACTERÍSTICAS
  vegvisir_logbook: {
    section_key: 'vegvisir_logbook',
    title: 'Cuaderno de Bitácora & Relatos • Velero Vegvisir',
    subtitle: 'Relatos de altamar y especificaciones náuticas del Dufour 52.5 ft.',
    body_text: '4 entradas oficiales de navegación y confort oceánico.',
    media_url: '/velero-vegvisir.jpg',
    metadata: {
      entries: {
        climatizacion: {
          id: 'climatizacion',
          nav_title: 'Climatización Sistema Webasto',
          nav_description: 'Sistema de calefacción por radiadores de agua caliente controlable en cada camarote, garantizando noches de confort y abrigo térmico absoluto en aguas glaciales.',
          day: 'Día 12 de Travesía',
          location: 'Canal Sarmiento',
          coordinates: "51°52' S, 73°40' W",
          wind: 'W 32 Nudos',
          temp: '2°C Ext',
          text: 'El frío antártico cala hondo en cubierta, pero el Vegvisir nos abraza en su interior. La climatización con sistema Webasto mantiene la cabina a unos constantes 21°C. Las tazas de café humean sobre la mesa de roble mientras contemplamos la ventisca desde el ventanal templado.',
          image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80',
        },
        gastronomia: {
          id: 'gastronomia',
          nav_title: 'Gastronomía',
          nav_description: 'La alimentación durante nuestras travesías está pensada para acompañar la vida a bordo: comidas caseras, nutritivas y adecuadas a una navegación oceánica. La alimentación es parte de la experiencia de navegar: simple, abundante y adaptada al ritmo del mar.',
          day: 'Día 15 de Travesía',
          location: 'Seno Ventisquero',
          coordinates: "54°30' S, 69°12' W",
          wind: 'Calma',
          temp: '4°C Ext',
          text: 'La alimentación durante nuestras travesías está pensada para acompañar la vida a bordo: comidas caseras, nutritivas y adecuadas a una navegación oceánica. La alimentación es parte de la experiencia de navegar: simple, abundante y adaptada al ritmo del mar.',
          image: '/flota/vegvisir/vegvisir-gastronomia.jpg',
        },
        casco: {
          id: 'casco',
          nav_title: 'Casco Reforzado',
          nav_description: 'Ingeniería de casco robusta y preparada para navegaciones oceánicas y zonas remotas, desde las aguas abiertas del Pacífico hacia el Archipiélago Juan Fernández y Robinson Crusoe, hasta la geografía extrema de los fiordos, canales e islas del extremo sur de Chile.',
          day: 'Día 18 de Travesía',
          location: 'Paso del Indio',
          coordinates: "49°02' S, 74°24' W",
          wind: 'NW 45 Nudos',
          temp: '1°C Ext',
          text: 'Navegando entre pequeños témpanos de hielo a la deriva bajo una tormenta austral. La solidez del casco reforzado y la quilla de plomo del Vegvisir infunden total confianza cuando el hielo roza suavemente la estructura. La embarcación corta el mar embravecido con firmeza impecable.',
          image: '/velero-vegvisir.jpg',
        },
        desembarcos: {
          id: 'desembarcos',
          nav_title: 'Desembarcos Seguros',
          nav_description: 'Equipado con bote Zodiac auxiliar de alta flotabilidad, que permite realizar desembarcos y aproximaciones en sectores donde no existen muelles o infraestructura portuaria, facilitando el acceso desde el velero a playas, caletas y otros puntos de interés.',
          day: 'Día 20 de Travesía',
          location: 'Bahía Ainsworth',
          coordinates: "54°22' S, 69°38' W",
          wind: 'SW 15 Nudos',
          temp: '5°C Ext',
          text: 'Alistamos el bote Zodiac auxiliar semirrígido de alta flotabilidad. La aproximación al frente glaciar y el desembarco en la playa de morrena para caminar hacia los bosques subantárticos transcurren sin contratiempos. Una maniobra segura en un paraje de belleza salvaje.',
          image: '/flota/vegvisir/vegvisir-desembarcos.jpg',
        },
      },
    },
  },

  terranova_logbook: {
    section_key: 'terranova_logbook',
    title: 'Cuaderno de Bitácora & Relatos • Yate Terranova',
    subtitle: 'Relatos y capacidades oceánicas del Hatteras 65ft LRC.',
    body_text: '4 entradas oficiales de habitabilidad, autonomía y navegación.',
    media_url: '/yate-terranova.jpg',
    metadata: {
      entries: {
        climatizacion: {
          id: 'climatizacion',
          nav_title: 'Deck Superior & Flybridge',
          nav_description: 'Parrilla exterior y amplitud en el flybridge con segundo puente de gobierno, ofreciendo el espacio perfecto para compartir con vista panorámica de 360°.',
          day: 'Día 10 de Travesía',
          location: 'Glaciar Garibaldi',
          coordinates: "54°07' S, 69°57' W",
          wind: 'W 25 Nudos',
          temp: '3°C Ext',
          text: 'Fondeados frente al resguardo del glaciar Garibaldi, disfrutamos de la vista en 360° desde la Cubierta 3. La parrilla exterior y la amplitud del flybridge con su segundo puente de gobierno ofrecen el espacio perfecto para compartir al atardecer en los fiordos.',
          image: '/flota/terranova/terranova-cubiertas.jpg',
        },
        gastronomia: {
          id: 'gastronomia',
          nav_title: 'Salón Central & Gastronomía',
          nav_description: 'Cocina full equipo y amplio comedor en la Cubierta 2 para disfrutar de centolla y pesca fresca del día frente a ventanales panorámicos.',
          day: 'Día 14 de Travesía',
          location: 'Seno Eyre',
          coordinates: "48°58' S, 74°20' W",
          wind: 'Calma',
          temp: '5°C Ext',
          text: 'En el amplio comedor de la Cubierta 2, rodeados de ventanales panorámicos frente al glaciar Pío XI, la cocina full equipo permite preparar centolla fresca austral y pesca del día maridadas con vinos selectos en un ambiente de total calidez y confort.',
          image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1000&q=80',
        },
        casco: {
          id: 'casco',
          nav_title: 'Autonomía 3.000 MN & Motores Detroit',
          nav_description: 'Doble motorización Detroit de 450 HP c/u y estanque diésel de 10.000 L para navegar sin escalas los canales y fiordos más remotos de la Patagonia.',
          day: 'Día 17 de Travesía',
          location: 'Golfo de Penas',
          coordinates: "47°15' S, 74°50' W",
          wind: 'SW 38 Nudos',
          temp: '6°C Ext',
          text: 'Navegando a velocidad crucero de 10 nudos con el empuje firme de los 2 motores Detroit de 450 HP. Su estanque de 10.000 Litros de combustible brinda 3.000 millas náuticas de autonomía para explorar los canales y fiordos más remotos del extremo sur sin escalas.',
          image: '/zarpe-archipielago.jpg',
        },
        desembarcos: {
          id: 'desembarcos',
          nav_title: 'Zodiac Yamaha 70 HP & Grúa 1T',
          nav_description: 'Zodiac semirrígido de 5 metros con motor Yamaha 70 HP (4 tiempos) y grúa de 1 tonelada para desembarcos rápidos y seguros en cualquier costa.',
          day: 'Día 19 de Travesía',
          location: 'Fiordo Peel',
          coordinates: "50°55' S, 74°05' W",
          wind: 'Calma',
          temp: '4°C Ext',
          text: 'Operamos la grúa de 1 tonelada de la Cubierta 3 para arriar el bote Zodiac semirrígido con motor Yamaha 70 HP. La potencia y maniobrabilidad nos permiten realizar aproximaciones directas y desembarcos seguros en playas y ventisqueros de difícil acceso.',
          image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80',
        },
      },
    },
  },

  lodge_logbook: {
    section_key: 'lodge_logbook',
    title: 'Cuaderno de Bitácora & Relatos • Lodge Rincón de Navegantes',
    subtitle: 'Relatos y vivencias del refugio en Isla Robinson Crusoe.',
    body_text: '4 relatos de arquitectura, quincho, exploraciones y atardeceres.',
    media_url: '/rincon-de-navegantes.jpg',
    metadata: {
      entries: {
        arquitectura: {
          id: 'arquitectura',
          nav_title: 'Arquitectura & Aislación Térmica',
          nav_description: 'Arquitectura armónica con el entorno, altos estándares de calidad, excelente aislación térmica y materiales resistentes para un confort total.',
          day: 'Diseño & Calidad Constructiva',
          location: 'Uberlindo Andaur 222',
          coordinates: "33°38' S, 78°50' W",
          wind: 'Brisa Marina',
          temp: '16°C Ext',
          text: 'Rincón de Navegantes fue diseñado para integrarse de manera armónica al paisaje de Robinson Crusoe, privilegiando una arquitectura respetuosa con el entorno y preparada para las particulares condiciones de la isla. Su construcción incorpora altos estándares de calidad, excelente aislación térmica y materiales seleccionados por su resistencia y durabilidad, ofreciendo espacios confortables, eficientes y protegidos frente al viento, la humedad y las variaciones climáticas. Un diseño que combina calidad constructiva, funcionalidad y conexión con el paisaje, permitiendo disfrutar de la naturaleza de la isla con un alto nivel de confort.',
          image: '/jf-noviembre.jpg',
        },
        quincho: {
          id: 'quincho',
          nav_title: 'Amplio Quincho & Encuentros',
          nav_description: 'Quincho acogedor para compartir, cocinar y disfrutar de comidas al calor de las brasas frente al mar.',
          day: 'Momentos al Aire Libre',
          location: 'Quincho del Lodge',
          coordinates: "33°38' S, 78°50' W",
          wind: 'Calma',
          temp: '18°C Ext',
          text: 'El lodge cuenta con un amplio quincho, un espacio acogedor ideal para compartir, cocinar y disfrutar de encuentros al aire libre. Su entorno invita a reunirse después de una jornada recorriendo la isla y vivir momentos inolvidables frente al paisaje de Robinson Crusoe.',
          image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1000&q=80',
        },
        exploraciones: {
          id: 'exploraciones',
          nav_title: 'Exploraciones Exclusivas',
          nav_description: 'Cabalgatas, senderismo en bosques endémicos, buceo y snorkel con fauna marina, y navegaciones costeras.',
          day: 'Aventura con Expertos Locales',
          location: 'Isla Robinson Crusoe',
          coordinates: "33°39' S, 78°51' W",
          wind: 'SW 14 Nudos',
          temp: '15°C Ext',
          text: 'Guiados por expertos locales, exploramos la isla Robinson Crusoe a través de experiencias únicas: cabalgatas por paisajes de gran belleza, senderismo entre bosques de helechos gigantes y especies endémicas, buceo y snorkel en aguas de extraordinaria biodiversidad, y navegaciones que revelan acantilados, bahías y rincones inaccesibles por tierra. Cada aventura permite descubrir la historia, la naturaleza y el espíritu de una de las islas más fascinantes del mundo.',
          image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80',
        },
        atardeceres: {
          id: 'atardeceres',
          nav_title: 'Atardeceres Frente al Mar',
          nav_description: 'Ubicación privilegiada en Bahía Cumberland para contemplar la caída del sol sobre el océano.',
          day: 'Horizonte Infinito',
          location: 'Frente al Mar (Bahía Cumberland)',
          coordinates: "33°38' S, 78°50' W",
          wind: 'Calma',
          temp: '14°C Ext',
          text: 'Desde Rincón de Navegantes, el océano se convierte en parte del paisaje cotidiano. Su ubicación privilegiada frente al mar permite contemplar atardeceres inolvidables, mientras el cielo cambia de color y el sol se pierde en el horizonte. Un escenario único para descansar, compartir y dejarse envolver por la inmensidad de Robinson Crusoe.',
          image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80',
        },
      },
    },
  },

  // 7. FOOTER & CANALES DE CONTACTO
  footer_contact: {
    section_key: 'footer_contact',
    title: 'Canales de Contacto & Redes',
    subtitle: 'Pie de Página Oficial',
    body_text: '',
    media_url: '',
    metadata: {
      whatsapp: '56981312920',
      instagram: 'https://www.instagram.com/vegvisir_sailing',
      email: 'pablo@yateschile.com, evelyn@yateschile.com',
      address: 'Uberlindo Andaur 222, Isla Robinson Crusoe',
    },
  },

  // 8. POLÍTICAS GLOBALES Y DOCUMENTOS LEGALES
  general_policies: {
    section_key: 'general_policies',
    title: 'Políticas y Documentos Oficiales',
    subtitle: 'POLÍTICAS DE RESERVA LODGE Y EXPEDICIONES',
    body_text: 'Enlaces y documentos centralizados para las reservas y el sitio web público.',
    metadata: {
      expeditions_policy_url: 'https://drive.google.com/file/d/1XPI2uMtRvusGR_11OqpYBKTRiQgDqs0m/view?usp=sharing',
      lodge_policy_url: 'https://drive.google.com/file/d/13_JMKK0XXhbqv82hBrKzpWBq1wvVS46x/view?usp=sharing',
    },
  },
};

const LOCAL_STORAGE_CMS_KEY = 'yates_chile_cms_content_cache_v16';

function cleanMediaUrl(sectionKey: string, url?: string | null): string {
  const defaultUrl = DEFAULT_CMS_CONTENT[sectionKey]?.media_url || '';
  if (!url) return defaultUrl;
  
  // If the stored URL is an old Unsplash placeholder for these core vessels/lodge, override with the official image
  if (url.includes('images.unsplash.com')) {
    if (sectionKey === 'flota_vegvisir' || sectionKey === 'home_hero' || sectionKey === 'flota_terranova' || sectionKey === 'lodge_info' || sectionKey === 'expeditions_hero') {
      return defaultUrl;
    }
  }
  return url;
}

function getLocalCmsCache(): Record<string, Partial<SiteContent>> {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_CMS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore error
  }
  return {};
}

function saveLocalCmsCache(map: Record<string, Partial<SiteContent>>) {
  try {
    localStorage.setItem(LOCAL_STORAGE_CMS_KEY, JSON.stringify(map));
  } catch {
    // Ignore error
  }
}

export const cmsService = {
  getCachedContentSync(): Record<string, Partial<SiteContent>> {
    const local = getLocalCmsCache();
    const merged: Record<string, Partial<SiteContent>> = { ...DEFAULT_CMS_CONTENT, ...local };
    Object.keys(merged).forEach((k) => {
      if (merged[k]?.media_url) {
        merged[k].media_url = cleanMediaUrl(k, merged[k].media_url);
      }
      if (k === 'flota_vegvisir' && merged[k]?.title) {
        merged[k].title = merged[k].title.replace(/Vegvisiri/gi, 'Vegvisir');
      }
      if (k === 'flota_vegvisir' && merged[k]?.body_text) {
        merged[k].body_text = merged[k].body_text.replace(/3 cabinas dobles con baño en suite/gi, '5 cabinas triples y dobles con baño en suite');
      }
    });
    return merged;
  },

  async getContent(sectionKey: string): Promise<Partial<SiteContent>> {
    const local = getLocalCmsCache();
    if (local[sectionKey]) {
      const item = { ...local[sectionKey] };
      item.media_url = cleanMediaUrl(sectionKey, item.media_url);
      if (sectionKey === 'flota_vegvisir' && item.body_text) {
        item.body_text = item.body_text.replace(/3 cabinas dobles con baño en suite/gi, '5 cabinas triples y dobles con baño en suite');
      }
      return item;
    }
    try {
      const { data, error } = await supabase
        .from('site_content')
        .select('*')
        .eq('section_key', sectionKey)
        .single();

      if (error || !data) {
        return DEFAULT_CMS_CONTENT[sectionKey] || { section_key: sectionKey };
      }
      const item = {
        ...data,
        media_url: cleanMediaUrl(sectionKey, data.media_url),
      };
      if (sectionKey === 'flota_vegvisir' && item.body_text) {
        item.body_text = item.body_text.replace(/3 cabinas dobles con baño en suite/gi, '5 cabinas triples y dobles con baño en suite');
      }
      return item;
    } catch {
      return DEFAULT_CMS_CONTENT[sectionKey] || { section_key: sectionKey };
    }
  },

  async getAllContent(): Promise<Record<string, Partial<SiteContent>>> {
    const localCache = getLocalCmsCache();
    const map: Record<string, Partial<SiteContent>> = {};
    try {
      const { data, error } = await supabase.from('site_content').select('*');
      if (!error && data && data.length > 0) {
        data.forEach((item) => {
          map[item.section_key] = item;
        });
      }
    } catch {
      // Fallback
    }

    const merged: Record<string, Partial<SiteContent>> = { ...DEFAULT_CMS_CONTENT };

    // 1. Merge localCache on top of default
    Object.keys(localCache).forEach((k) => {
      merged[k] = { ...merged[k], ...localCache[k] };
    });

    // 2. Merge Supabase remote data (source of truth) on top
    Object.keys(map).forEach((k) => {
      const remoteItem = map[k];
      if (remoteItem) {
        const existingMeta = (merged[k]?.metadata as Record<string, any>) || {};
        const remoteMeta = (remoteItem.metadata as Record<string, any>) || {};
        merged[k] = {
          ...merged[k],
          ...remoteItem,
          title: remoteItem.title !== null && remoteItem.title !== undefined && remoteItem.title !== '' ? remoteItem.title : merged[k]?.title,
          subtitle: remoteItem.subtitle !== null && remoteItem.subtitle !== undefined && remoteItem.subtitle !== '' ? remoteItem.subtitle : merged[k]?.subtitle,
          body_text: remoteItem.body_text !== null && remoteItem.body_text !== undefined && remoteItem.body_text !== '' ? remoteItem.body_text : merged[k]?.body_text,
          media_url: cleanMediaUrl(k, remoteItem.media_url !== null && remoteItem.media_url !== undefined && remoteItem.media_url !== '' ? remoteItem.media_url : merged[k]?.media_url),
          metadata: {
            ...existingMeta,
            ...remoteMeta,
            ...(existingMeta.entries || remoteMeta.entries
              ? {
                  entries: {
                    ...(existingMeta.entries || {}),
                    ...(remoteMeta.entries || {}),
                  },
                }
              : {}),
          },
        };
      }
    });

    // Sanitize all media_urls and titles
    Object.keys(merged).forEach((k) => {
      if (merged[k]?.media_url) {
        merged[k].media_url = cleanMediaUrl(k, merged[k].media_url);
      }
      if (k === 'flota_vegvisir' && merged[k]?.title) {
        merged[k].title = merged[k].title.replace(/Vegvisiri/gi, 'Vegvisir');
      }
      if (k === 'flota_vegvisir' && merged[k]?.body_text) {
        merged[k].body_text = merged[k].body_text.replace(/3 cabinas dobles con baño en suite/gi, '5 cabinas triples y dobles con baño en suite');
      }
    });

    saveLocalCmsCache(merged);
    return merged;
  },

  async updateContent(
    sectionKey: string,
    updates: {
      title?: string;
      subtitle?: string;
      body_text?: string;
      media_url?: string;
      metadata?: any;
    }
  ): Promise<{ success: boolean; error?: string }> {
    const localCache = getLocalCmsCache();
    const existing = localCache[sectionKey] || DEFAULT_CMS_CONTENT[sectionKey] || {};
    const existingMeta = (existing.metadata as Record<string, any>) || {};
    const newMeta = updates.metadata !== undefined ? updates.metadata : existingMeta;

    const updatedItem: Partial<SiteContent> = {
      ...existing,
      section_key: sectionKey,
      title: updates.title !== undefined ? updates.title : existing.title,
      subtitle: updates.subtitle !== undefined ? updates.subtitle : existing.subtitle,
      body_text: updates.body_text !== undefined ? updates.body_text : existing.body_text,
      media_url: updates.media_url !== undefined ? updates.media_url : existing.media_url,
      metadata: newMeta,
      updated_at: new Date().toISOString(),
    };
    localCache[sectionKey] = updatedItem;
    saveLocalCmsCache(localCache);

    // Broadcast change to all listening components and pages
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cms_content_updated', { detail: { sectionKey, updatedItem } }));
    }

    try {
      // Check if row already exists in Supabase
      const { data: existingRow } = await supabase
        .from('site_content')
        .select('id')
        .eq('section_key', sectionKey)
        .maybeSingle();

      if (existingRow && existingRow.id) {
        const { error: updateError } = await supabase
          .from('site_content')
          .update({
            title: updates.title !== undefined ? updates.title : (existing.title || null),
            subtitle: updates.subtitle !== undefined ? updates.subtitle : (existing.subtitle || null),
            body_text: updates.body_text !== undefined ? updates.body_text : (existing.body_text || null),
            media_url: updates.media_url !== undefined ? updates.media_url : (existing.media_url || null),
            metadata: newMeta,
            updated_at: new Date().toISOString(),
          })
          .eq('section_key', sectionKey);

        if (updateError) {
          console.warn('Supabase update error:', updateError);
        }
      } else {
        const { error: insertError } = await supabase
          .from('site_content')
          .insert({
            section_key: sectionKey,
            title: updates.title || null,
            subtitle: updates.subtitle || null,
            body_text: updates.body_text || null,
            media_url: updates.media_url || null,
            metadata: newMeta,
            updated_at: new Date().toISOString(),
          });

        if (insertError) {
          console.warn('Supabase insert error:', insertError);
        }
      }
      return { success: true };
    } catch (err: unknown) {
      console.warn('Supabase network catch:', err);
      return { success: true };
    }
  },

  getExpeditionCategories(contentMap?: Record<string, Partial<SiteContent>>): ExpeditionCategory[] {
    const raw = contentMap?.home_hero_banners || this.getCachedContentSync()?.home_hero_banners;
    const meta = (raw?.metadata as Record<string, any>) || {};
    if (Array.isArray(meta.categories) && meta.categories.length > 0) {
      return meta.categories;
    }
    return DEFAULT_EXPEDITION_CATEGORIES;
  },

  async saveExpeditionCategories(categories: ExpeditionCategory[]): Promise<{ success: boolean; error?: string }> {
    const localCache = getLocalCmsCache();
    const existing = localCache['home_hero_banners'] || DEFAULT_CMS_CONTENT['home_hero_banners'] || {};
    const existingMeta = (existing.metadata as Record<string, any>) || {};
    return this.updateContent('home_hero_banners', {
      metadata: {
        ...existingMeta,
        categories,
      },
    });
  },


  async uploadMedia(file: File): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
      const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name);
      let fileToUpload = file;
      if (!isVideo) {
        const { compressImageFile } = await import('../lib/imageCompressor');
        fileToUpload = await compressImageFile(file, { maxWidth: 1920, quality: 0.82 });
      }
      const sanitizedName = fileToUpload.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const folder = isVideo ? 'videos' : 'cms';
      const path = `${folder}/${Date.now()}_${sanitizedName}`;

      const { data, error } = await supabase.storage
        .from('site-media')
        .upload(path, fileToUpload, { upsert: true, cacheControl: '31536000' });

      if (error) return { success: false, error: error.message };

      const { data: publicData } = supabase.storage.from('site-media').getPublicUrl(data.path);
      return { success: true, url: publicData.publicUrl };
    } catch (err: unknown) {
      return { success: false, error: (err as Error).message };
    }
  },

  async ingestExternalVideo(videoUrl: string): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
      const directUrl = normalizeExternalMediaUrl(videoUrl);
      const res = await fetch(directUrl);
      if (!res.ok) {
        throw new Error(`Error de descarga del video original (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const isMov = directUrl.includes('.mov') || blob.type.includes('quicktime');
      const ext = directUrl.includes('.webm') ? 'webm' : isMov ? 'mov' : 'mp4';
      const file = new File([blob], `video_${Date.now()}.${ext}`, { type: blob.type || 'video/mp4' });
      return await this.uploadMedia(file);
    } catch (err: unknown) {
      return { success: false, error: (err as Error).message };
    }
  },

  getGlobalPoliciesSync(): GlobalPoliciesConfig {
    const content = this.getCachedContentSync();
    const meta = (content['general_policies']?.metadata as any) || {};
    let lodgePdf = meta.lodge_policy_url || meta.lodgePolicyUrl || '';
    if (!lodgePdf && typeof window !== 'undefined') {
      lodgePdf = localStorage.getItem('yates_lodge_policy_pdf_url') || '';
    }
    if (!lodgePdf) {
      lodgePdf = (content['lodge_info']?.metadata as any)?.policy_pdf_url || '';
    }
    if (!lodgePdf) {
      lodgePdf = 'https://drive.google.com/file/d/13_JMKK0XXhbqv82hBrKzpWBq1wvVS46x/view?usp=sharing';
    }

    let expPdf = meta.expeditions_policy_url || meta.expeditionsPolicyUrl || '';
    if (!expPdf && typeof window !== 'undefined') {
      expPdf = localStorage.getItem('yates_expeditions_policy_pdf_url') || '';
    }
    if (!expPdf) {
      expPdf = 'https://drive.google.com/file/d/1XPI2uMtRvusGR_11OqpYBKTRiQgDqs0m/view?usp=sharing';
    }

    return {
      expeditions_policy_url: expPdf,
      lodge_policy_url: lodgePdf,
    };
  },

  async getGlobalPolicies(): Promise<GlobalPoliciesConfig> {
    const item = await this.getContent('general_policies');
    const meta = (item?.metadata as any) || {};
    let lodgePdf = meta.lodge_policy_url || meta.lodgePolicyUrl || '';
    if (!lodgePdf && typeof window !== 'undefined') {
      lodgePdf = localStorage.getItem('yates_lodge_policy_pdf_url') || '';
    }
    if (!lodgePdf) {
      lodgePdf = (item?.metadata as any)?.policy_pdf_url || '';
    }
    if (!lodgePdf) {
      lodgePdf = 'https://drive.google.com/file/d/13_JMKK0XXhbqv82hBrKzpWBq1wvVS46x/view?usp=sharing';
    }

    let expPdf = meta.expeditions_policy_url || meta.expeditionsPolicyUrl || '';
    if (!expPdf && typeof window !== 'undefined') {
      expPdf = localStorage.getItem('yates_expeditions_policy_pdf_url') || '';
    }
    if (!expPdf) {
      expPdf = 'https://drive.google.com/file/d/1XPI2uMtRvusGR_11OqpYBKTRiQgDqs0m/view?usp=sharing';
    }

    return {
      expeditions_policy_url: expPdf,
      lodge_policy_url: lodgePdf,
    };
  },

  async saveGlobalPolicies(policies: { expeditions_policy_url?: string; lodge_policy_url?: string }): Promise<{ success: boolean; error?: string }> {
    const current = await this.getGlobalPolicies();
    const newMeta = {
      expeditions_policy_url: policies.expeditions_policy_url !== undefined ? policies.expeditions_policy_url.trim() : current.expeditions_policy_url,
      lodge_policy_url: policies.lodge_policy_url !== undefined ? policies.lodge_policy_url.trim() : current.lodge_policy_url,
    };
    if (typeof window !== 'undefined') {
      if (newMeta.lodge_policy_url) {
        localStorage.setItem('yates_lodge_policy_pdf_url', newMeta.lodge_policy_url);
      }
      if (newMeta.expeditions_policy_url) {
        localStorage.setItem('yates_expeditions_policy_pdf_url', newMeta.expeditions_policy_url);
      }
      window.dispatchEvent(new CustomEvent('yates_policies_updated', { detail: newMeta }));
      window.dispatchEvent(new Event('storage'));
    }
    return this.updateContent('general_policies', {
      title: 'Políticas y Documentos Oficiales',
      metadata: newMeta,
    });
  },

  async uploadPolicyPdf(file: File, type: 'expeditions' | 'lodge'): Promise<{ success: boolean; url?: string; error?: string }> {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      return { success: false, error: 'El archivo seleccionado debe ser un documento en formato PDF (.pdf).' };
    }
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const path = `policies/${type}_${Date.now()}_${sanitizedName}`;
    try {
      const { data, error } = await supabase.storage
        .from('site-media')
        .upload(path, file, { contentType: 'application/pdf', upsert: true, cacheControl: '31536000' });
      if (!error && data) {
        const { data: publicData } = supabase.storage.from('site-media').getPublicUrl(data.path);
        return { success: true, url: publicData.publicUrl };
      }
    } catch (err) {
      console.warn('Supabase storage upload error, using fallback:', err);
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ success: true, url: reader.result as string });
      reader.onerror = () => resolve({ success: false, error: 'No se pudo leer el archivo PDF localmente.' });
      reader.readAsDataURL(file);
    });
  },
};

/**
 * Detailed diagnosis for external media URLs (Dropbox, Google Drive, OneDrive, etc.)
 */
export interface MediaUrlDiagnosis {
  isDropbox: boolean;
  isGoogleDrive: boolean;
  isDropboxFolder: boolean;
  isGoogleDriveFolder: boolean;
  isHeic: boolean;
  isVideo: boolean;
  isValidFormat: boolean;
  warning?: {
    level: 'error' | 'warning' | 'info';
    title: string;
    description: string;
    actionHint?: string;
  };
}

/**
 * Detects whether a URL represents a video asset based on extension or media stream indicators,
 * safely handling query parameters (e.g. ?raw=1, ?rlkey=...).
 */
export const isMediaVideo = (url?: string | null): boolean => {
  if (!url) return false;
  const clean = url.split(/[?#]/)[0].toLowerCase();
  return (
    clean.endsWith('.mp4') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.m4v') ||
    clean.endsWith('.ogv') ||
    clean.endsWith('.ogg') ||
    url.includes('/video/') ||
    url.includes('videos/') ||
    /\.(mp4|webm|mov|m4v)($|\?)/i.test(url)
  );
};

/**
 * Recovers the fallback origin URL in case a CDN proxy (like wsrv.nl) fails or is blocked.
 */
export const getMediaFallbackUrl = (url?: string | null): string => {
  if (!url) return '';
  if (url.includes('wsrv.nl/?url=')) {
    try {
      const parsed = new URL(url);
      const origin = parsed.searchParams.get('url');
      if (origin) return decodeURIComponent(origin);
    } catch (_) {}
  }
  return url;
};

/**
 * Diagnoses an external media URL to alert users in real time about folders,
 * unsupported Apple HEIC files, or private Google Drive permissions.
 */
export const diagnoseMediaUrl = (url?: string | null): MediaUrlDiagnosis => {
  if (!url || !url.trim()) {
    return {
      isDropbox: false,
      isGoogleDrive: false,
      isDropboxFolder: false,
      isGoogleDriveFolder: false,
      isHeic: false,
      isVideo: false,
      isValidFormat: true,
    };
  }

  const raw = url.trim();
  const lower = raw.toLowerCase();

  const isDropbox = lower.includes('dropbox.com') || lower.includes('dropboxusercontent.com');
  const isGoogleDrive = lower.includes('drive.google.com') || lower.includes('googleusercontent.com');
  const isVideo = isMediaVideo(raw);

  // Check for Apple iPhone HEIC/HEIF photo format (unsupported in web browsers)
  const isHeic = /\.heic($|\?)/i.test(raw);

  // Check for Dropbox folder links (/scl/fo/ or /sh/) without a direct image extension
  const hasImageExt = /\.(jpe?g|png|webp|avif|gif|mp4|mov|webm)($|\?)/i.test(raw);
  const isDropboxFolder = isDropbox && (raw.includes('/scl/fo/') || raw.includes('/sh/')) && !hasImageExt;

  // Check for Google Drive folder links (/drive/folders/ or /drive/u/X/folders/)
  const isGoogleDriveFolder = isGoogleDrive && /\/folders\/[a-zA-Z0-9_-]+/i.test(raw);

  let warning: MediaUrlDiagnosis['warning'] = undefined;

  if (isHeic) {
    warning = {
      level: 'error',
      title: 'Formato .HEIC de iPhone no compatible con la web',
      description: 'Los navegadores web (Google Chrome, Edge, Firefox, Brave) no pueden decodificar fotos en formato .HEIC de manera nativa.',
      actionHint: 'En tu iPhone o Mac, abre la foto y elígela como "Exportar como JPG" o conviértela a JPG/PNG antes de subirla o copiar su enlace.',
    };
  } else if (isDropboxFolder) {
    warning = {
      level: 'warning',
      title: 'Enlace de Carpeta de Dropbox detectado (/scl/fo/)',
      description: 'Has pegado el enlace de una CARPETA compartida en lugar del archivo directo. El navegador no puede cargar una carpeta como un archivo multimedia.',
      actionHint: 'Entra a Dropbox, haz clic en la foto o video específico y selecciona "Copiar vínculo" (debe contener /scl/fi/ o terminar en el nombre del archivo con extensión).',
    };
  } else if (isGoogleDriveFolder) {
    warning = {
      level: 'warning',
      title: 'Enlace de Carpeta de Google Drive detectado',
      description: 'Has pegado el enlace de una carpeta de Google Drive. Se requiere el enlace directo a un archivo individual.',
      actionHint: 'Dentro de Google Drive, haz clic derecho sobre el archivo específico > "Compartir" > "Copiar enlace".',
    };
  } else if (isDropbox && isVideo) {
    warning = {
      level: 'info',
      title: 'Video de Dropbox detectado',
      description: 'El enlace se configuró para streaming directo (?raw=1). Si deseas máxima velocidad, puedes usar el botón de Acelerar Video.',
    };
  } else if (isDropbox && !isVideo) {
    warning = {
      level: 'info',
      title: 'Imagen de Dropbox optimizada automáticamente',
      description: 'El enlace se convertirá en WebP de carga rápida con caché en Cloudflare (1 año), protegiendo tu cuenta de Dropbox de límites de descarga.',
    };
  } else if (isGoogleDrive && !isVideo) {
    warning = {
      level: 'info',
      title: 'Imagen de Google Drive conectada con CDN Fife',
      description: 'Se optimizará automáticamente en WebP hasta 1920px. Recuerda que el archivo debe tener permiso "Cualquier persona con el enlace".',
    };
  }

  const isValidFormat = !isHeic && !isDropboxFolder && !isGoogleDriveFolder;

  return {
    isDropbox,
    isGoogleDrive,
    isDropboxFolder,
    isGoogleDriveFolder,
    isHeic,
    isVideo,
    isValidFormat,
    warning,
  };
};

/**
 * Normalizes and automatically optimizes image and media URLs from third-party hosting services
 * (Dropbox, Google Drive, etc.) into high-speed, CDN-cached, embeddable asset links.
 *
 * For Images:
 * - Google Drive: Upgrades to Google's Fife CDN (lh3.googleusercontent.com/d/{ID}=w1920-rw) for instant WebP delivery.
 * - Dropbox: Converts to raw stream and proxies via Cloudflare edge optimizer (wsrv.nl?output=webp&w=1920&q=82)
 *   with 1-year cache headers, shielding Dropbox from HTTP 429 rate limit errors.
 *
 * For Videos:
 * - Dropbox: Configures direct binary streaming link (?raw=1) and bypasses image proxies.
 * - Google Drive: Prepares direct download/stream link.
 */
export const normalizeExternalMediaUrl = (url?: string | null): string => {
  if (!url) return '';
  let trimmed = url.trim();

  // Local assets: auto-upgrade local images to high-performance WebP if present
  if (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('/icons') &&
    !trimmed.startsWith('/favicon') &&
    (trimmed.endsWith('.jpg') || trimmed.endsWith('.jpeg') || trimmed.endsWith('.png'))
  ) {
    trimmed = trimmed.replace(/\.(jpg|jpeg|png)$/i, '.webp');
  }

  // If protocol is missing
  if (trimmed.startsWith('www.dropbox.com') || trimmed.startsWith('dropbox.com') || trimmed.startsWith('drive.google.com')) {
    trimmed = `https://${trimmed}`;
  }

  // If already proxied via wsrv.nl
  if (trimmed.includes('wsrv.nl/?url=')) {
    return trimmed;
  }

  const isVideo = isMediaVideo(trimmed);

  // 1. Google Drive & Google Fife CDN handling
  const driveMatch = trimmed.match(/drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/|open\?id=|uc\?(?:export=view&)?id=)([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    const fileId = driveMatch[1];
    if (isVideo) {
      return `https://drive.google.com/uc?export=download&id=${fileId}`;
    }
    // High-performance Cloudflare Edge proxy over Google Fife CDN (bypasses 429 rate-limiting, caches WebP)
    const fifeUrl = `https://lh3.googleusercontent.com/d/${fileId}=w1920-rw`;
    return `https://wsrv.nl/?url=${encodeURIComponent(fifeUrl)}&w=1920&q=82&output=webp`;
  }

  if (trimmed.includes('lh3.googleusercontent.com/d/')) {
    const fifeUrl = trimmed.includes('=') ? trimmed : `${trimmed}=w1920-rw`;
    return `https://wsrv.nl/?url=${encodeURIComponent(fifeUrl)}&w=1920&q=82&output=webp`;
  }

  // 2. Dropbox handling
  if (/dropbox\.com/.test(trimmed) || /dropboxusercontent\.com/.test(trimmed)) {
    let rawStreamUrl = trimmed;
    if (rawStreamUrl.includes('dl=0')) {
      rawStreamUrl = rawStreamUrl.replace(/([?&])dl=0/g, '$1raw=1');
    } else if (rawStreamUrl.includes('dl=1')) {
      rawStreamUrl = rawStreamUrl.replace(/([?&])dl=1/g, '$1raw=1');
    } else if (!rawStreamUrl.includes('raw=1')) {
      rawStreamUrl = rawStreamUrl.includes('?') ? `${rawStreamUrl}&raw=1` : `${rawStreamUrl}?raw=1`;
    }

    // If it's a video file, return direct stream URL (image proxy wsrv.nl cannot process video)
    if (isVideo) {
      return rawStreamUrl;
    }

    // For images, route through Cloudflare Edge image proxy with WebP compression and 1-year cache
    return `https://wsrv.nl/?url=${encodeURIComponent(rawStreamUrl)}&w=1920&q=82&output=webp`;
  }

  return trimmed;
};

/**
 * Normaliza enlaces de documentos y brochures (PDF, Google Drive, Dropbox)
 * Asegura que los enlaces de Google Drive abran el visor interactivo de documentos
 * con soporte para múltiples páginas, scroll, zoom y descarga, en vez de miniaturas de imagen.
 */
export const normalizeBrochureUrl = (url?: string | null): string => {
  if (!url || typeof url !== 'string') return '';
  let trimmed = url.trim();
  if (!trimmed) return '';

  // Asegurar protocolo
  if (
    trimmed.startsWith('www.dropbox.com') ||
    trimmed.startsWith('dropbox.com') ||
    trimmed.startsWith('drive.google.com')
  ) {
    trimmed = `https://${trimmed}`;
  }

  // Revertir miniatura Fife CDN si se guardó previamente como imagen
  const lh3Match = trimmed.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
  if (lh3Match && lh3Match[1]) {
    return `https://drive.google.com/file/d/${lh3Match[1]}/view?usp=sharing`;
  }

  // Google Drive: convertir cualquier variante (open?id=, uc?id=, etc.) al visor oficial de documentos
  const driveMatch = trimmed.match(
    /drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/|open\?id=|uc\?(?:export=(?:view|download)&)?id=)([a-zA-Z0-9_-]+)/
  );
  if (driveMatch && driveMatch[1]) {
    const fileId = driveMatch[1];
    return `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
  }

  // Dropbox: asegurar enlace accesible
  if (/dropbox\.com/.test(trimmed)) {
    if (trimmed.includes('dl=1')) {
      return trimmed.replace(/([?&])dl=1/g, '$1dl=0');
    }
    return trimmed;
  }

  return trimmed;
};

