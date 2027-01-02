import type {
  BlendMode,
  DesignLayer,
  ImageLayer,
  MasterLook,
} from "@/contracts/design";

export interface MatchStylePreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  swatches: [string, string, string];
  /** CSS preview filter used for instant live mini-cards */
  previewCssFilter: string;
  /** Non-destructive recipe applied to the layers + global Master Look */
  masterLook: MasterLook;
  upperImagePatch: Partial<
    Pick<
      ImageLayer,
      | "blendMode"
      | "brightness"
      | "contrast"
      | "saturate"
      | "grayscale"
      | "sepia"
      | "hueRotate"
      | "glowColor"
      | "glowBlur"
    >
  >;
  baseImagePatch: Partial<
    Pick<
      ImageLayer,
      | "brightness"
      | "contrast"
      | "saturate"
      | "grayscale"
      | "sepia"
      | "hueRotate"
    >
  >;
  textAccentColor: string;
  textStrokeColor: string;
  textStrokeWidth: number;
}

export const DEFAULT_MASTER_LOOK: MasterLook = {
  id: "natural",
  name: "Original",
  tintColor: "#000000",
  tintOpacity: 0,
  tintBlend: "overlay",
  grainOpacity: 0,
  masterContrast: 100,
  masterSaturate: 100,
};

export const MATCH_STYLE_PRESETS: MatchStylePreset[] = [
  {
    id: "streetwear-crimson",
    name: "Crimson Dark Anime",
    badge: "Top Match",
    description: "Aura carmesí + alto contraste + grano urbano",
    swatches: ["#09090B", "#DC2626", "#FCA5A5"],
    previewCssFilter: "contrast(124%) saturate(118%)",
    masterLook: {
      id: "streetwear-crimson",
      name: "Crimson Dark Anime",
      tintColor: "#DC2626",
      tintOpacity: 0.16,
      tintBlend: "overlay",
      grainOpacity: 0.14,
      masterContrast: 118,
      masterSaturate: 112,
    },
    upperImagePatch: {
      blendMode: "normal",
      brightness: 102,
      contrast: 122,
      saturate: 108,
      grayscale: 0,
      sepia: 0,
      hueRotate: 0,
      glowColor: "#DC2626",
      glowBlur: 18,
    },
    baseImagePatch: {
      brightness: 94,
      contrast: 118,
      saturate: 105,
      grayscale: 0,
      sepia: 0,
      hueRotate: -8,
    },
    textAccentColor: "#DC2626",
    textStrokeColor: "#FFFFFF",
    textStrokeWidth: 2,
  },
  {
    id: "bootleg-90s",
    name: "Vintage Bootleg 90s",
    badge: "Streetwear",
    description: "Tono retro cálido + grano analógico + fusión suave",
    swatches: ["#27272A", "#D97706", "#FEF3C7"],
    previewCssFilter: "contrast(112%) saturate(85%) sepia(32%)",
    masterLook: {
      id: "bootleg-90s",
      name: "Vintage Bootleg 90s",
      tintColor: "#D97706",
      tintOpacity: 0.15,
      tintBlend: "soft-light",
      grainOpacity: 0.22,
      masterContrast: 112,
      masterSaturate: 86,
    },
    upperImagePatch: {
      blendMode: "normal",
      brightness: 102,
      contrast: 114,
      saturate: 88,
      grayscale: 0,
      sepia: 22,
      hueRotate: 0,
      glowColor: "#09090B",
      glowBlur: 14,
    },
    baseImagePatch: {
      brightness: 100,
      contrast: 110,
      saturate: 82,
      grayscale: 0,
      sepia: 28,
      hueRotate: 0,
    },
    textAccentColor: "#F59E0B",
    textStrokeColor: "#09090B",
    textStrokeWidth: 3,
  },
  {
    id: "sakura-jdm",
    name: "Sakura JDM Harmony",
    badge: "JDM / Rosa",
    description: "Armoniza tonos rosados y cian con brillo editorial",
    swatches: ["#BE185D", "#F472B6", "#FDF2F8"],
    previewCssFilter: "contrast(110%) saturate(128%) hue-rotate(-8deg)",
    masterLook: {
      id: "sakura-jdm",
      name: "Sakura JDM Harmony",
      tintColor: "#EC4899",
      tintOpacity: 0.14,
      tintBlend: "soft-light",
      grainOpacity: 0.08,
      masterContrast: 110,
      masterSaturate: 122,
    },
    upperImagePatch: {
      blendMode: "normal",
      brightness: 104,
      contrast: 112,
      saturate: 120,
      grayscale: 0,
      sepia: 0,
      hueRotate: -6,
      glowColor: "#EC4899",
      glowBlur: 16,
    },
    baseImagePatch: {
      brightness: 102,
      contrast: 108,
      saturate: 125,
      grayscale: 0,
      sepia: 0,
      hueRotate: 0,
    },
    textAccentColor: "#BE185D",
    textStrokeColor: "#FFFFFF",
    textStrokeWidth: 2,
  },
  {
    id: "cyber-neon",
    name: "Cyber Neon Night",
    badge: "Prenda Negra",
    description: "Aura cian/violeta vibrante ideal para busos oscuros",
    swatches: ["#09090B", "#06B6D4", "#A855F7"],
    previewCssFilter: "contrast(126%) saturate(140%) hue-rotate(14deg)",
    masterLook: {
      id: "cyber-neon",
      name: "Cyber Neon Night",
      tintColor: "#7C3AED",
      tintOpacity: 0.18,
      tintBlend: "overlay",
      grainOpacity: 0.1,
      masterContrast: 122,
      masterSaturate: 132,
    },
    upperImagePatch: {
      blendMode: "normal",
      brightness: 106,
      contrast: 124,
      saturate: 130,
      grayscale: 0,
      sepia: 0,
      hueRotate: 12,
      glowColor: "#06B6D4",
      glowBlur: 22,
    },
    baseImagePatch: {
      brightness: 95,
      contrast: 120,
      saturate: 128,
      grayscale: 0,
      sepia: 0,
      hueRotate: 15,
    },
    textAccentColor: "#06B6D4",
    textStrokeColor: "#09090B",
    textStrokeWidth: 2,
  },
  {
    id: "manga-ink-mono",
    name: "Manga Tinta Pura",
    badge: "B&N + Acento",
    description: "Unifica todas las fotos en tinta manga con texto rojo",
    swatches: ["#09090B", "#FFFFFF", "#DC2626"],
    previewCssFilter: "grayscale(100%) contrast(142%)",
    masterLook: {
      id: "manga-ink-mono",
      name: "Manga Tinta Pura",
      tintColor: "#09090B",
      tintOpacity: 0,
      tintBlend: "normal",
      grainOpacity: 0.16,
      masterContrast: 128,
      masterSaturate: 0,
    },
    upperImagePatch: {
      blendMode: "multiply",
      brightness: 106,
      contrast: 138,
      saturate: 0,
      grayscale: 100,
      sepia: 0,
      hueRotate: 0,
      glowColor: "#FFFFFF",
      glowBlur: 8,
    },
    baseImagePatch: {
      brightness: 104,
      contrast: 132,
      saturate: 0,
      grayscale: 100,
      sepia: 0,
      hueRotate: 0,
    },
    textAccentColor: "#DC2626",
    textStrokeColor: "#FFFFFF",
    textStrokeWidth: 2,
  },
  {
    id: "dtf-pop-sticker",
    name: "DTF Pop Editorial",
    badge: "Alta Nitidez",
    description: "Colores vivos + sombra flotante limpia para DTF y mugs",
    swatches: ["#EA580C", "#0EA5E9", "#18181B"],
    previewCssFilter: "contrast(116%) saturate(134%)",
    masterLook: {
      id: "dtf-pop-sticker",
      name: "DTF Pop Editorial",
      tintColor: "#000000",
      tintOpacity: 0,
      tintBlend: "normal",
      grainOpacity: 0,
      masterContrast: 114,
      masterSaturate: 126,
    },
    upperImagePatch: {
      blendMode: "normal",
      brightness: 104,
      contrast: 116,
      saturate: 130,
      grayscale: 0,
      sepia: 0,
      hueRotate: 0,
      glowColor: "#09090B",
      glowBlur: 14,
    },
    baseImagePatch: {
      brightness: 103,
      contrast: 114,
      saturate: 124,
      grayscale: 0,
      sepia: 0,
      hueRotate: 0,
    },
    textAccentColor: "#09090B",
    textStrokeColor: "#FFFFFF",
    textStrokeWidth: 3,
  },
  {
    id: "natural",
    name: "Original (Sin estilo)",
    badge: "Reset",
    description: "Restaura colores y luces originales manteniendo capas",
    swatches: ["#FFFFFF", "#E4E4E7", "#18181B"],
    previewCssFilter: "none",
    masterLook: DEFAULT_MASTER_LOOK,
    upperImagePatch: {
      blendMode: "normal",
      brightness: 100,
      contrast: 100,
      saturate: 100,
      grayscale: 0,
      sepia: 0,
      hueRotate: 0,
      glowColor: "#000000",
      glowBlur: 0,
    },
    baseImagePatch: {
      brightness: 100,
      contrast: 100,
      saturate: 100,
      grayscale: 0,
      sepia: 0,
      hueRotate: 0,
    },
    textAccentColor: "#09090B",
    textStrokeColor: "#FFFFFF",
    textStrokeWidth: 0,
  },
];

/**
 * Applies a chosen Match Style non-destructively across all current layers so the user
 * can keep moving, scaling, erasing, and fine-tuning every layer afterward!
 */
export function applyMatchStyleToLayers(
  layers: DesignLayer[],
  preset: MatchStylePreset
): { layers: DesignLayer[]; masterLook: MasterLook } {
  let imageSeenCount = 0;

  const nextLayers = layers.map((layer): DesignLayer => {
    if (layer.type === "image") {
      const isBase = imageSeenCount === 0;
      imageSeenCount += 1;
      return {
        ...layer,
        ...(isBase ? preset.baseImagePatch : preset.upperImagePatch),
      };
    }
    if (layer.type === "text") {
      return {
        ...layer,
        color: preset.textAccentColor,
        strokeColor: preset.textStrokeColor,
        strokeWidth: preset.textStrokeWidth,
      };
    }
    return layer;
  });

  return {
    layers: nextLayers,
    masterLook: { ...preset.masterLook },
  };
}

/**
 * Ranks Match Style presets dynamically based on the layers currently on the user's artboard
 * (e.g. if user has 2+ images or anime/JDM keywords, prioritizes Crimson/Sakura/Bootleg at top).
 */
export function getContextualMatchStyles(
  layers: DesignLayer[],
  designTitle: string
): MatchStylePreset[] {
  const haystack = [
    designTitle,
    ...layers.map((l) => (l.type === "text" ? `${l.name} ${l.text}` : l.name)),
  ]
    .join(" ")
    .toLowerCase();

  const imageCount = layers.filter((l) => l.type === "image" && l.visible).length;

  const score = (p: MatchStylePreset): number => {
    if (p.id === "natural") return -100;
    let pts = 0;
    if (imageCount >= 2 && (p.id === "streetwear-crimson" || p.id === "bootleg-90s")) {
      pts += 25;
    }
    if (
      (haystack.includes("supra") ||
        haystack.includes("jdm") ||
        haystack.includes("sakura") ||
        haystack.includes("moto")) &&
      p.id === "sakura-jdm"
    ) {
      pts += 35;
    }
    if (
      (haystack.includes("anime") ||
        haystack.includes("blood") ||
        haystack.includes("dark") ||
        haystack.includes("akatsuki") ||
        haystack.includes("manga")) &&
      (p.id === "streetwear-crimson" || p.id === "manga-ink-mono")
    ) {
      pts += 35;
    }
    if (
      (haystack.includes("cacique") ||
        haystack.includes("momazo") ||
        haystack.includes("papá") ||
        haystack.includes("papa")) &&
      p.id === "bootleg-90s"
    ) {
      pts += 30;
    }
    return pts;
  };

  return [...MATCH_STYLE_PRESETS].sort((a, b) => score(b) - score(a));
}

export function buildImageCssFilter(layer: ImageLayer): string {
  const parts = [
    `brightness(${layer.brightness ?? 100}%)`,
    `contrast(${layer.contrast ?? 100}%)`,
    `saturate(${layer.saturate ?? 100}%)`,
    `grayscale(${layer.grayscale ?? 0}%)`,
    `sepia(${layer.sepia ?? 0}%)`,
    `hue-rotate(${layer.hueRotate ?? 0}deg)`,
  ];
  if ((layer.glowBlur ?? 0) > 0) {
    parts.push(
      `drop-shadow(0px 0px ${layer.glowBlur}px ${layer.glowColor ?? "#000000"})`
    );
  }
  return parts.join(" ");
}

export function blendModeToCanvasOp(mode: BlendMode): GlobalCompositeOperation {
  if (mode === "normal") return "source-over";
  return mode as GlobalCompositeOperation;
}
