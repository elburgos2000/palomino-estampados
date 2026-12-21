import type { PrintSpec } from "@/contracts/design";

export type CategorySlug =
  | "anime"
  | "motos-carros"
  | "momazos"
  | "dia-del-padre"
  | "familia"
  | "religioso"
  | "minimalista";

export interface DesignCategory {
  slug: CategorySlug;
  name: string;
  shortName: string;
  tagline: string;
  badgeColor: string;
}

export interface ProductColorVariant {
  id: string;
  name: string;
  hex: string;
  blankImage: string;
  isDarkBlank: boolean;
  recommendedTechnique: "Sublimación HD" | "DTF Premium";
}

export interface ProductSizeOption {
  code: string;
  label: string;
  segment: "Adulto" | "Infantil" | "Única";
  fitNote: string;
  measurementsCm: {
    chest?: number;
    length?: number;
    shoulder?: number;
    diameter?: number;
    height?: number;
    circumference?: string;
  };
  priceDeltaCop: number;
  stockAvailable: number;
  printSpecOverride?: Partial<PrintSpec>;
}

export interface BlankProduct {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  productType: "camiseta" | "buso" | "mug" | "gorra" | "termo";
  description: string;
  material: string;
  fitSummary: string;
  productionDays: string;
  basePriceCop: number;
  rating: number;
  reviewCount: number;
  colors: ProductColorVariant[];
  sizes: ProductSizeOption[];
  printSpec: PrintSpec;
  /** Normalized bounding box (%) over the 1:1 studio blank photo */
  mockupPrintBox: {
    leftPct: number;
    topPct: number;
    widthPct: number;
    heightPct: number;
    borderRadiusPct?: number;
    cylindricalCurve?: boolean;
    handleWarningSide?: "right" | "left";
  };
  supportsCurvedText: boolean;
  defaultCurveAmount: number;
}

export interface DesignTemplate {
  id: string;
  title: string;
  category: CategorySlug;
  tags: string[];
  artworkSrc: string;
  naturalWidth: number;
  naturalHeight: number;
  recommendedBlankIds: string[];
  preferredColorId: string;
  defaultText: string;
  defaultTextColor: string;
  defaultFontFamily: "display" | "sans" | "serif" | "mono" | "street";
  defaultCurveAmount: number;
  aiPromptSeed: string;
  popularity: number;
}

export const DESIGN_CATEGORIES: DesignCategory[] = [
  {
    slug: "anime",
    name: "Anime & Manga",
    shortName: "Anime",
    tagline: "Paneles dark, shonen, cyber-ink y streetwear japonés",
    badgeColor: "bg-rose-500/10 text-rose-700 border-rose-500/20",
  },
  {
    slug: "motos-carros",
    name: "Motos & Carros",
    shortName: "Motos / JDM",
    tagline: "Cultura JDM, superbikes, clubes moteros y fichas técnicas",
    badgeColor: "bg-amber-500/10 text-amber-800 border-amber-500/20",
  },
  {
    slug: "momazos",
    name: "Momazos & Cultura",
    shortName: "Momazos",
    tagline: "Humor colombiano, memes virales y frases icónicas",
    badgeColor: "bg-violet-500/10 text-violet-700 border-violet-500/20",
  },
  {
    slug: "dia-del-padre",
    name: "Día del Padre",
    shortName: "Día del Padre",
    tagline: "Escudos varsity, ediciones limitadas y regalos personalizados",
    badgeColor: "bg-sky-500/10 text-sky-800 border-sky-500/20",
  },
  {
    slug: "familia",
    name: "Familia & Parejas",
    shortName: "Familia",
    tagline: "Sets coordinados, line-art minimalista y recuerdos con nombres",
    badgeColor: "bg-emerald-500/10 text-emerald-800 border-emerald-500/20",
  },
  {
    slug: "religioso",
    name: "Religioso & Fe",
    shortName: "Religioso",
    tagline: "Tipografía editorial de fe, salmos y diseños sobrios de alta gama",
    badgeColor: "bg-yellow-500/10 text-yellow-800 border-yellow-500/20",
  },
  {
    slug: "minimalista",
    name: "Tu Arte / Corporativo",
    shortName: "Libre / B2B",
    tagline: "Sube tu logo o crea desde cero con tipografía e IA",
    badgeColor: "bg-zinc-500/10 text-zinc-700 border-zinc-500/20",
  },
];

export const BLANK_PRODUCTS: BlankProduct[] = [
  {
    id: "sku-tee-oversize",
    slug: "camiseta-oversize-heavyweight",
    name: "Camiseta Oversize Heavyweight 240g",
    shortName: "Camiseta Oversize",
    productType: "camiseta",
    description:
      "Algodón peinado 240g de caída estructurada y cuello rib grueso. Ideal para estampado DTF de alta elasticidad o sublimación en base clara.",
    material: "100% Algodón Peinado 240 g/m² (Negro) / Tacto Algodón Sublimable (Blanco)",
    fitSummary: "Oversize Boxy (Adulto) · Corte Regular (Infantil)",
    productionDays: "24–48 h en Bogotá",
    basePriceCop: 58000,
    rating: 4.9,
    reviewCount: 184,
    colors: [
      {
        id: "blanco",
        name: "Blanco Puro",
        hex: "#F8F8F8",
        blankImage: "/blanks/tshirt-white.jpg",
        isDarkBlank: false,
        recommendedTechnique: "Sublimación HD",
      },
      {
        id: "negro",
        name: "Negro Carbón",
        hex: "#18181B",
        blankImage: "/blanks/tshirt-black.jpg",
        isDarkBlank: true,
        recommendedTechnique: "DTF Premium",
      },
    ],
    sizes: [
      {
        code: "8-KID",
        label: "Infantil 8",
        segment: "Infantil",
        fitNote: "Corte regular infantil (6–8 años)",
        measurementsCm: { chest: 38, length: 52, shoulder: 34 },
        priceDeltaCop: -10000,
        stockAvailable: 16,
        printSpecOverride: { widthMm: 200, heightMm: 250 },
      },
      {
        code: "12-KID",
        label: "Infantil 12",
        segment: "Infantil",
        fitNote: "Corte regular juvenil (10–12 años)",
        measurementsCm: { chest: 43, length: 58, shoulder: 38 },
        priceDeltaCop: -8000,
        stockAvailable: 14,
        printSpecOverride: { widthMm: 220, heightMm: 280 },
      },
      {
        code: "S",
        label: "S",
        segment: "Adulto",
        fitNote: "Oversize controlado · Hombro caído",
        measurementsCm: { chest: 54, length: 70, shoulder: 50 },
        priceDeltaCop: 0,
        stockAvailable: 28,
        printSpecOverride: { widthMm: 270, heightMm: 340 },
      },
      {
        code: "M",
        label: "M",
        segment: "Adulto",
        fitNote: "Oversize estándar · Más vendida",
        measurementsCm: { chest: 57, length: 73, shoulder: 52 },
        priceDeltaCop: 0,
        stockAvailable: 42,
        printSpecOverride: { widthMm: 280, heightMm: 360 },
      },
      {
        code: "L",
        label: "L",
        segment: "Adulto",
        fitNote: "Oversize amplio streetwear",
        measurementsCm: { chest: 60, length: 76, shoulder: 55 },
        priceDeltaCop: 0,
        stockAvailable: 31,
        printSpecOverride: { widthMm: 300, heightMm: 380 },
      },
      {
        code: "XL",
        label: "XL",
        segment: "Adulto",
        fitNote: "Oversize extra amplio",
        measurementsCm: { chest: 64, length: 79, shoulder: 58 },
        priceDeltaCop: 4000,
        stockAvailable: 19,
        printSpecOverride: { widthMm: 310, heightMm: 400 },
      },
      {
        code: "XXL",
        label: "XXL",
        segment: "Adulto",
        fitNote: "Corte amplio especial",
        measurementsCm: { chest: 68, length: 82, shoulder: 61 },
        priceDeltaCop: 7000,
        stockAvailable: 9,
        printSpecOverride: { widthMm: 320, heightMm: 410 },
      },
    ],
    printSpec: {
      widthMm: 280,
      heightMm: 360,
      bleedMm: 5,
      safeMarginMm: 10,
      targetDpi: 300,
    },
    mockupPrintBox: {
      leftPct: 31,
      topPct: 26,
      widthPct: 38,
      heightPct: 47,
    },
    supportsCurvedText: true,
    defaultCurveAmount: 0,
  },
  {
    id: "sku-hoodie-heavy",
    slug: "buso-hoodie-heavyweight",
    name: "Buso Hoodie Oversize 340g",
    shortName: "Buso Hoodie",
    productType: "buso",
    description:
      "Algodón perchado pesado 340g perfecto para el clima de Bogotá. Capota doble forrada, bolsillo canguro reforzado y zona frontal libre de costuras.",
    material: "Algodón Perchado Heavyweight 340 g/m² · Costura reforzada",
    fitSummary: "Oversize Drop-Shoulder · Unisex",
    productionDays: "48 h en Bogotá",
    basePriceCop: 118000,
    rating: 4.9,
    reviewCount: 129,
    colors: [
      {
        id: "hueso",
        name: "Hueso / Crudo",
        hex: "#EFECE6",
        blankImage: "/blanks/hoodie-white.jpg",
        isDarkBlank: false,
        recommendedTechnique: "DTF Premium",
      },
      {
        id: "negro",
        name: "Negro Mate",
        hex: "#151518",
        blankImage: "/blanks/hoodie-black.jpg",
        isDarkBlank: true,
        recommendedTechnique: "DTF Premium",
      },
    ],
    sizes: [
      {
        code: "S",
        label: "S",
        segment: "Adulto",
        fitNote: "Caída amplia · Largo hasta cadera",
        measurementsCm: { chest: 58, length: 68, shoulder: 55 },
        priceDeltaCop: 0,
        stockAvailable: 14,
        printSpecOverride: { widthMm: 260, heightMm: 230 },
      },
      {
        code: "M",
        label: "M",
        segment: "Adulto",
        fitNote: "Oversize ideal Bogotá",
        measurementsCm: { chest: 61, length: 71, shoulder: 58 },
        priceDeltaCop: 0,
        stockAvailable: 26,
        printSpecOverride: { widthMm: 280, heightMm: 245 },
      },
      {
        code: "L",
        label: "L",
        segment: "Adulto",
        fitNote: "Oversize holgado",
        measurementsCm: { chest: 64, length: 74, shoulder: 61 },
        priceDeltaCop: 0,
        stockAvailable: 22,
        printSpecOverride: { widthMm: 290, heightMm: 255 },
      },
      {
        code: "XL",
        label: "XL",
        segment: "Adulto",
        fitNote: "Extra oversize streetwear",
        measurementsCm: { chest: 68, length: 77, shoulder: 64 },
        priceDeltaCop: 8000,
        stockAvailable: 11,
        printSpecOverride: { widthMm: 300, heightMm: 265 },
      },
      {
        code: "XXL",
        label: "XXL",
        segment: "Adulto",
        fitNote: "Talla especial amplia",
        measurementsCm: { chest: 72, length: 80, shoulder: 67 },
        priceDeltaCop: 12000,
        stockAvailable: 6,
        printSpecOverride: { widthMm: 310, heightMm: 270 },
      },
    ],
    printSpec: {
      widthMm: 280,
      heightMm: 245,
      bleedMm: 5,
      safeMarginMm: 10,
      targetDpi: 300,
    },
    mockupPrintBox: {
      leftPct: 33,
      topPct: 31,
      widthPct: 34,
      heightPct: 28,
    },
    supportsCurvedText: true,
    defaultCurveAmount: 0,
  },
  {
    id: "sku-mug-11oz",
    slug: "mug-ceramica-11oz-sublimacion",
    name: "Mug Cerámica AAA 11 oz (Sublimación HD)",
    shortName: "Mug 11 oz",
    productType: "mug",
    description:
      "Pocillo blanco brillante calidad AAA con recubrimiento polimérico de alto brillo. Apto para microondas y lavavajillas con zona segura calibrada respecto al asa.",
    material: "Cerámica Orca AAA · Recubrimiento sublimable 360°",
    fitSummary: "Capacidad 325 ml (11 oz) · Zona segura a 15 mm del asa",
    productionDays: "Mismo día / 24 h",
    basePriceCop: 24000,
    rating: 5.0,
    reviewCount: 312,
    colors: [
      {
        id: "blanco",
        name: "Blanco Gloss",
        hex: "#FFFFFF",
        blankImage: "/blanks/mug-white.jpg",
        isDarkBlank: false,
        recommendedTechnique: "Sublimación HD",
      },
    ],
    sizes: [
      {
        code: "11OZ",
        label: "11 oz (Estándar)",
        segment: "Única",
        fitNote: "Área panorámica 200 × 95 mm con margen seguro al asa",
        measurementsCm: { diameter: 8.2, height: 9.5 },
        priceDeltaCop: 0,
        stockAvailable: 140,
      },
    ],
    printSpec: {
      widthMm: 200,
      heightMm: 95,
      bleedMm: 3,
      safeMarginMm: 15,
      targetDpi: 300,
    },
    mockupPrintBox: {
      leftPct: 23,
      topPct: 28,
      widthPct: 42,
      heightPct: 49,
      cylindricalCurve: true,
      handleWarningSide: "right",
    },
    supportsCurvedText: true,
    defaultCurveAmount: 18,
  },
  {
    id: "sku-cap-trucker",
    slug: "gorra-trucker-sublimable",
    name: "Gorra Trucker Frente Blanco Sublimable",
    shortName: "Gorra Trucker",
    productType: "gorra",
    description:
      "Panel frontal acolchado de poliéster de alta densidad para colores vibrantes, malla trasera transpirable y broche snapback regulable.",
    material: "Frente espuma poliéster HD + Malla nylon",
    fitSummary: "Talla única ajustable (54–61 cm)",
    productionDays: "24 h en Bogotá",
    basePriceCop: 32000,
    rating: 4.8,
    reviewCount: 96,
    colors: [
      {
        id: "blanco-negro",
        name: "Blanco / Negro",
        hex: "#27272A",
        blankImage: "/blanks/cap-white-black.jpg",
        isDarkBlank: false,
        recommendedTechnique: "Sublimación HD",
      },
    ],
    sizes: [
      {
        code: "AJUSTABLE",
        label: "Snapback Ajustable",
        segment: "Única",
        fitNote: "Circunferencia 54 a 61 cm · Visera curva",
        measurementsCm: { circumference: "54–61 cm", height: 11.5 },
        priceDeltaCop: 0,
        stockAvailable: 68,
      },
    ],
    printSpec: {
      widthMm: 120,
      heightMm: 65,
      bleedMm: 3,
      safeMarginMm: 6,
      targetDpi: 300,
    },
    mockupPrintBox: {
      leftPct: 29,
      topPct: 27,
      widthPct: 42,
      heightPct: 29,
      borderRadiusPct: 14,
    },
    supportsCurvedText: true,
    defaultCurveAmount: 24,
  },
  {
    id: "sku-tumbler-20oz",
    slug: "termo-skinny-20oz-sublimable",
    name: "Termo Skinny 20 oz Acero Inoxidable",
    shortName: "Termo 20 oz",
    productType: "termo",
    description:
      "Doble pared al vacío que conserva frío hasta 12 h y calor 6 h. Cuerpo cilíndrico recto para sublimación de borde a borde sin distorsión.",
    material: "Acero Inoxidable 304 · Tapa hermética libre de BPA",
    fitSummary: "590 ml (20 oz) · Sublimación envolvente",
    productionDays: "24–48 h en Bogotá",
    basePriceCop: 54000,
    rating: 4.9,
    reviewCount: 74,
    colors: [
      {
        id: "blanco-mate",
        name: "Blanco Mate",
        hex: "#F4F4F5",
        blankImage: "/blanks/tumbler-white.jpg",
        isDarkBlank: false,
        recommendedTechnique: "Sublimación HD",
      },
    ],
    sizes: [
      {
        code: "20OZ",
        label: "20 oz (590 ml)",
        segment: "Única",
        fitNote: "Cilindro recto 235 × 205 mm",
        measurementsCm: { diameter: 7.3, height: 21 },
        priceDeltaCop: 0,
        stockAvailable: 35,
      },
    ],
    printSpec: {
      widthMm: 235,
      heightMm: 205,
      bleedMm: 4,
      safeMarginMm: 8,
      targetDpi: 300,
    },
    mockupPrintBox: {
      leftPct: 38,
      topPct: 21,
      widthPct: 24,
      heightPct: 63,
      cylindricalCurve: true,
    },
    supportsCurvedText: true,
    defaultCurveAmount: 0,
  },
];

export const DESIGN_TEMPLATES: DesignTemplate[] = [
  {
    id: "tpl-supra-sakura",
    title: "Supra MK4 Sakura JDM",
    category: "motos-carros",
    tags: ["JDM", "Toyota Supra", "Tuning", "Sakura", "Póster"],
    artworkSrc: "/samples/sample-supra-jdm.jpg",
    naturalWidth: 1080,
    naturalHeight: 1920,
    recommendedBlankIds: ["sku-tee-oversize", "sku-hoodie-heavy", "sku-tumbler-20oz"],
    preferredColorId: "blanco",
    defaultText: "SAKURA LEGEND · BOGOTÁ",
    defaultTextColor: "#BE185D",
    defaultFontFamily: "display",
    defaultCurveAmount: 0,
    aiPromptSeed:
      "Póster técnico JDM estilo revista japonesa con auto deportivo, cerezos sakura y especificaciones limpias",
    popularity: 99,
  },
  {
    id: "tpl-anime-dark",
    title: "Blood Moon Dark Anime",
    category: "anime",
    tags: ["Anime", "Dark Streetwear", "Manga", "Luna Roja", "Oversize"],
    artworkSrc: "/samples/sample-anime-dark.jpg",
    naturalWidth: 1080,
    naturalHeight: 1920,
    recommendedBlankIds: ["sku-hoodie-heavy", "sku-tee-oversize", "sku-mug-11oz"],
    preferredColorId: "negro",
    defaultText: "MIDNIGHT EDITION",
    defaultTextColor: "#EF4444",
    defaultFontFamily: "street",
    defaultCurveAmount: 0,
    aiPromptSeed:
      "Collage streetwear dark manga con luna roja carmesí, tinta en alto contraste y tipografía urbana",
    popularity: 97,
  },
  {
    id: "tpl-cacique-momazo",
    title: "El Cacique · Cédula Clásica",
    category: "momazos",
    tags: ["Momazos", "Colombia", "Vallenato", "Humor", "Viral"],
    artworkSrc: "/samples/sample-cacique-momazo.jpg",
    naturalWidth: 1000,
    naturalHeight: 920,
    recommendedBlankIds: ["sku-tee-oversize", "sku-mug-11oz", "sku-hoodie-heavy"],
    preferredColorId: "negro",
    defaultText: "CON TO' Y PESCAO",
    defaultTextColor: "#F59E0B",
    defaultFontFamily: "display",
    defaultCurveAmount: 0,
    aiPromptSeed:
      "Diseño gráfico vintage colombiano tipo documento retro con tipografía desgastada y frase popular",
    popularity: 98,
  },
  {
    id: "tpl-zoro-perdido",
    title: "Zoro Perdido en Konoha",
    category: "momazos",
    tags: ["Anime", "Momazos", "One Piece", "Crossover", "Humor"],
    artworkSrc: "/samples/sample-zoro-meme.jpg",
    naturalWidth: 1200,
    naturalHeight: 960,
    recommendedBlankIds: ["sku-mug-11oz", "sku-tee-oversize", "sku-cap-trucker"],
    preferredColorId: "blanco",
    defaultText: "¿ESTO NO ES EL BARCO?",
    defaultTextColor: "#15803D",
    defaultFontFamily: "street",
    defaultCurveAmount: 14,
    aiPromptSeed:
      "Escena cómica crossover estilo anime clásico con expresión exagerada y tipografía de cómic",
    popularity: 95,
  },
  {
    id: "tpl-mejor-papa",
    title: "El Mejor Papá · Edición Limitada",
    category: "dia-del-padre",
    tags: ["Día del Padre", "Varsity", "Escudo", "Regalo", "Personalizable"],
    artworkSrc: "/samples/sample-papa.jpg",
    naturalWidth: 1024,
    naturalHeight: 1024,
    recommendedBlankIds: ["sku-mug-11oz", "sku-tee-oversize", "sku-cap-trucker"],
    preferredColorId: "blanco",
    defaultText: "PAPÁ CAMILO · DESDE 1988",
    defaultTextColor: "#1E3A5F",
    defaultFontFamily: "serif",
    defaultCurveAmount: 20,
    aiPromptSeed:
      "Escudo varsity retro dorado y azul marino para Día del Padre con corona, laureles y nombre personalizable",
    popularity: 96,
  },
  {
    id: "tpl-familia-juntos",
    title: "Familia · Siempre Juntos",
    category: "familia",
    tags: ["Familia", "Line-Art", "Parejas", "Minimalista", "Regalo"],
    artworkSrc: "/samples/sample-familia.jpg",
    naturalWidth: 1024,
    naturalHeight: 1024,
    recommendedBlankIds: ["sku-tee-oversize", "sku-mug-11oz", "sku-tumbler-20oz"],
    preferredColorId: "blanco",
    defaultText: "FAMILIA PALOMINO",
    defaultTextColor: "#9A3412",
    defaultFontFamily: "serif",
    defaultCurveAmount: 0,
    aiPromptSeed:
      "Ilustración minimalista line-art de familia dentro de sol terracota con hojas botánicas finas",
    popularity: 93,
  },
  {
    id: "tpl-fe-montanas",
    title: "Fe Que Mueve Montañas",
    category: "religioso",
    tags: ["Religioso", "Fe", "Cristiano", "Minimalista", "Dorado"],
    artworkSrc: "/samples/sample-religioso.jpg",
    naturalWidth: 1024,
    naturalHeight: 1024,
    recommendedBlankIds: ["sku-hoodie-heavy", "sku-tee-oversize", "sku-mug-11oz"],
    preferredColorId: "hueso",
    defaultText: "MATEO 17:20",
    defaultTextColor: "#92400E",
    defaultFontFamily: "serif",
    defaultCurveAmount: 0,
    aiPromptSeed:
      "Arte editorial cristiano minimalista con cruz geométrica dorada, rayos sutiles y serif elegante",
    popularity: 94,
  },
];

export function getBlankById(id: string): BlankProduct {
  return BLANK_PRODUCTS.find((p) => p.id === id) ?? BLANK_PRODUCTS[0];
}

export function getTemplateById(id: string): DesignTemplate | undefined {
  return DESIGN_TEMPLATES.find((t) => t.id === id);
}

export function getEffectivePrintSpec(
  product: BlankProduct,
  sizeCode: string
): PrintSpec {
  const size = product.sizes.find((s) => s.code === sizeCode);
  return {
    ...product.printSpec,
    ...(size?.printSpecOverride ?? {}),
  };
}
