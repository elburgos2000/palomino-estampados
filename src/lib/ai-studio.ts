import { z } from "zod";

export const AiStylePresetSchema = z.enum([
  "anime-ink",
  "jdm-poster",
  "momazo-retro",
  "varsity-papa",
  "familia-lineart",
  "religioso-dorado",
  "streetwear-cyber",
]);

export type AiStylePreset = z.infer<typeof AiStylePresetSchema>;

export const AiModeSchema = z.enum(["generate", "edit"]);
export type AiMode = z.infer<typeof AiModeSchema>;

export interface AiStyleDefinition {
  id: AiStylePreset;
  name: string;
  description: string;
  palette: [string, string, string];
  suggestedPrompt: string;
  englishArtDirection: string;
}

export const AI_STYLE_PRESETS: AiStyleDefinition[] = [
  {
    id: "anime-ink",
    name: "Anime Ink Streetwear",
    description: "Tinta manga en alto contraste con acento carmesí",
    palette: ["#09090B", "#DC2626", "#F8FAFC"],
    suggestedPrompt:
      "Guerrero samurai anime bajo luna roja con nubes carmesí y trazos de tinta japonesa",
    englishArtDirection:
      "bold Japanese dark anime manga streetwear t-shirt graphic illustration, dramatic ink linework, crimson red and deep black contrast, dynamic composition, crisp print-ready edges, isolated cleanly on a pure solid white background, no t-shirt mockup",
  },
  {
    id: "jdm-poster",
    name: "JDM / Moto Racing Spec",
    description: "Arte editorial japonés para carros deportivos y superbikes",
    palette: ["#0F172A", "#EC4899", "#FDE047"],
    suggestedPrompt:
      "Auto deportivo japonés estilo Tokyo Drift con pétalos de cerezo sakura y estética racing",
    englishArtDirection:
      "Japanese JDM motorsport graphic poster artwork for apparel printing, clean vector-photo hybrid aesthetic, cherry blossom accents, sharp automotive details, vibrant inks, centered composition on pure white background, no garment mockup",
  },
  {
    id: "momazo-retro",
    name: "Momazo Vintage CO",
    description: "Ilustración cómica retro de alto impacto para camisetas y mugs",
    palette: ["#18181B", "#F59E0B", "#FEF3C7"],
    suggestedPrompt:
      "Gato tomando tinto colombiano con gafas oscuras estilo cómic retro vintage",
    englishArtDirection:
      "retro 90s bootleg graphic tee illustration, bold comic halftone shading, expressive humorous character art, vibrant vintage screen-print colors, clean sticker silhouette isolated on solid white background",
  },
  {
    id: "varsity-papa",
    name: "Varsity Edición Papá",
    description: "Escudo universitario clásico en azul marino y oro",
    palette: ["#1E3A5F", "#D97706", "#FFFFFF"],
    suggestedPrompt:
      "Escudo clásico varsity con corona dorada y laureles celebrando al mejor papá",
    englishArtDirection:
      "classic vintage collegiate varsity crest emblem for sublimation print, deep navy blue and antique gold ink, crisp symmetrical vector badge, clean solid white background, no fabric texture",
  },
  {
    id: "familia-lineart",
    name: "Familia Line-Art",
    description: "Trazos orgánicos cálidos con paleta terracota y arena",
    palette: ["#7C2D12", "#EA580C", "#FFF7ED"],
    suggestedPrompt:
      "Ilustración minimalista de familia unida con hojas botánicas y sol cálido",
    englishArtDirection:
      "modern minimalist fine-line botanical graphic illustration for apparel and ceramic mugs, warm terracotta ochre and charcoal palette, balanced circular emblem, pure white background",
  },
  {
    id: "religioso-dorado",
    name: "Fe Editorial Dorado",
    description: "Geometría sacra minimalista con dorado antiguo y líneas finas",
    palette: ["#1C1917", "#CA8A04", "#FEF9C3"],
    suggestedPrompt:
      "Cruz geométrica luminosa con rayos sutiles y montañas en grabado fino dorado",
    englishArtDirection:
      "refined minimalist Christian streetwear emblem, faceted antique gold geometric cross with fine engraving rays and mountain linework, high-craft print graphic on pure solid white background",
  },
  {
    id: "streetwear-cyber",
    name: "Cyber Chrome Bogotá",
    description: "Gráfica futurista ácida para busos y camisetas oversize",
    palette: ["#09090B", "#06B6D4", "#A855F7"],
    suggestedPrompt:
      "Lobo cibernético liquid chrome con reflejos neón cian y púrpura estilo streetwear",
    englishArtDirection:
      "futuristic Y2K liquid chrome streetwear graphic design, electric cyan and violet highlights, sharp metallic speculars, centered apparel print graphic isolated on clean white background",
  },
];

export const QUICK_EDIT_PROMPTS = [
  "Combina los elementos en estilo anime oscuro con nubes rojas y fondo blanco limpio para estampar",
  "Transforma la imagen en ilustración estilo póster JDM japonés de alta definición",
  "Quita el fondo original y conviértelo en sticker/emblema limpio listo para camiseta o mug",
  "Aplica estilo cómic retro vintage con trazos gruesos y colores vibrantes de serigrafía",
];

const BLOCKED_TERMS = [
  "nsfw",
  "desnudo",
  "gore extremo",
  "nike swoosh oficial",
  "louis vuitton monogram oficial",
];

export function evaluatePromptModeration(prompt: string): {
  allowed: boolean;
  reason?: string;
} {
  const normalized = prompt.trim().toLowerCase();
  if (normalized.length < 4) {
    return {
      allowed: false,
      reason: "Describe tu diseño o edición con al menos 4 caracteres.",
    };
  }
  const hit = BLOCKED_TERMS.find((term) => normalized.includes(term));
  if (hit) {
    return {
      allowed: false,
      reason: `Solicitud bloqueada por moderación ("${hit}"). Ajusta la descripción a un arte apto y original.`,
    };
  }
  return { allowed: true };
}

export function buildPrintReadyPrompt(params: {
  userPrompt: string;
  stylePreset: AiStylePreset;
  mode: AiMode;
  referenceCount: number;
  blankLabel?: string;
  isDarkBlank?: boolean;
}): string {
  const preset =
    AI_STYLE_PRESETS.find((p) => p.id === params.stylePreset) ??
    AI_STYLE_PRESETS[0];

  const bgDirective = params.isDarkBlank
    ? "isolated cleanly on a pure solid jet-black background (#000000) for dark garment DTF printing, high contrast bright inks"
    : "isolated cleanly on a pure solid white background (#FFFFFF) for sublimation/DTF printing";

  const targetHint = params.blankLabel
    ? `Designed specifically as a centered print graphic for a ${params.blankLabel} (DO NOT draw the garment, mug, cap, or product itself — draw ONLY the standalone flat artwork).`
    : "Draw ONLY the standalone flat print artwork, NEVER draw a t-shirt, hoodie, or mug mockup.";

  if (params.mode === "edit" && params.referenceCount > 0) {
    const refs = Array.from(
      { length: params.referenceCount },
      (_, i) => `image${i}`
    ).join(" and ");
    return `Edit and combine the reference artwork (${refs}) following this instruction: ${params.userPrompt}. Visual style: ${preset.englishArtDirection}. ${bgDirective}. ${targetHint}`;
  }

  return `Create an original standalone print graphic artwork of: ${params.userPrompt}. Visual style: ${preset.englishArtDirection}. ${bgDirective}. ${targetHint}`;
}

export type ActiveAiProvider = "cloudflare" | "gemini" | "ollama" | "unconfigured";

export interface AiEngineStatus {
  configured: boolean;
  provider: ActiveAiProvider;
  label: string;
  model: string;
  supportsEdit: boolean;
  maxReferenceImages: number;
  freeTierInfo: string;
}

export function detectAiEngineStatus(
  env: Record<string, string | undefined> = process.env
): AiEngineStatus {
  if (env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN) {
    const model =
      env.CLOUDFLARE_IMAGE_MODEL || "@cf/black-forest-labs/flux-2-klein-4b";
    return {
      configured: true,
      provider: "cloudflare",
      label: "Cloudflare Workers AI (FLUX.2)",
      model,
      supportsEdit: model.includes("flux-2"),
      maxReferenceImages: model.includes("flux-2") ? 4 : 0,
      freeTierInfo: "10.000 Neurons/día gratis (~100–170 imágenes diarias)",
    };
  }

  if (env.GEMINI_API_KEY) {
    return {
      configured: true,
      provider: "gemini",
      label: "Google Gemini Image API",
      model: env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image",
      supportsEdit: true,
      maxReferenceImages: 4,
      freeTierInfo: "Pago por uso en Google AI Studio",
    };
  }

  if (env.OLLAMA_IMAGE_MODEL) {
    return {
      configured: true,
      provider: "ollama",
      label: "Ollama Local",
      model: env.OLLAMA_IMAGE_MODEL,
      supportsEdit: false,
      maxReferenceImages: 0,
      freeTierInfo: "100% local en tu equipo",
    };
  }

  return {
    configured: false,
    provider: "unconfigured",
    label: "Motor IA real sin configurar",
    model: "@cf/black-forest-labs/flux-2-klein-4b",
    supportsEdit: true,
    maxReferenceImages: 4,
    freeTierInfo:
      "Configura CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN en .env.local (Gratis, 10k neurons/día)",
  };
}
