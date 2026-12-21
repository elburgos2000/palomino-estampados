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

export interface AiStyleDefinition {
  id: AiStylePreset;
  name: string;
  description: string;
  palette: [string, string, string];
  suggestedPrompt: string;
}

export const AI_STYLE_PRESETS: AiStyleDefinition[] = [
  {
    id: "anime-ink",
    name: "Anime Ink Streetwear",
    description: "Tinta manga en alto contraste con acento carmesí",
    palette: ["#09090B", "#DC2626", "#F8FAFC"],
    suggestedPrompt: "Guerrero samurai cyberpunk bajo luna roja con trazos de tinta japonesa",
  },
  {
    id: "jdm-poster",
    name: "JDM / Moto Racing Spec",
    description: "Ficha técnica editorial tipo revista japonesa de motor",
    palette: ["#0F172A", "#EC4899", "#FDE047"],
    suggestedPrompt: "Moto superbike deportiva estilo Tokyo Drift con kanji y ficha técnica",
  },
  {
    id: "momazo-retro",
    name: "Momazo Vintage CO",
    description: "Sello retro colombiano de alto impacto y humor viral",
    palette: ["#18181B", "#F59E0B", "#FEF3C7"],
    suggestedPrompt: "Frase icónica de café colombiano con sello vintage de humor",
  },
  {
    id: "varsity-papa",
    name: "Varsity Edición Papá",
    description: "Escudo universitario clásico en azul marino y oro",
    palette: ["#1E3A5F", "#D97706", "#FFFFFF"],
    suggestedPrompt: "Escudo clásico El Mejor Papá del Universo edición limitada 2026",
  },
  {
    id: "familia-lineart",
    name: "Familia Line-Art",
    description: "Trazos orgánicos cálidos con paleta terracota y arena",
    palette: ["#7C2D12", "#EA580C", "#FFF7ED"],
    suggestedPrompt: "Familia unida bajo un atardecer botánico minimalista",
  },
  {
    id: "religioso-dorado",
    name: "Fe Editorial Dorado",
    description: "Geometría sacra minimalista con dorado antiguo y serif",
    palette: ["#1C1917", "#CA8A04", "#FEF9C3"],
    suggestedPrompt: "Cruz geométrica luminosa con verso Todo lo puedo en Cristo",
  },
  {
    id: "streetwear-cyber",
    name: "Cyber Chrome Bogotá",
    description: "Gráfica futurista ácida para busos y camisetas oversize",
    palette: ["#09090B", "#06B6D4", "#A855F7"],
    suggestedPrompt: "Tipografía chrome futurista Bogotá Street Club 2600 metros",
  },
];

const BLOCKED_COPYRIGHT_TERMS = [
  "disney",
  "nike swoosh",
  "adidas logo",
  "louis vuitton",
  "gucci logo",
  "coca-cola logo",
  "marvel official logo",
];

export function evaluatePromptModeration(prompt: string): {
  allowed: boolean;
  reason?: string;
} {
  const normalized = prompt.trim().toLowerCase();
  if (normalized.length < 4) {
    return {
      allowed: false,
      reason: "Describe tu idea con al menos 4 caracteres para generar el diseño.",
    };
  }
  const hit = BLOCKED_COPYRIGHT_TERMS.find((term) => normalized.includes(term));
  if (hit) {
    return {
      allowed: false,
      reason: `Política de propiedad intelectual: evita solicitar logotipos registrados exactos ("${hit}"). Describe una estética inspirada original.`,
    };
  }
  return { allowed: true };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function splitHeadline(prompt: string): [string, string] {
  const clean = prompt
    .replace(/[^\p{L}\p{N}\s·\-!¡¿?]/gu, "")
    .trim()
    .toUpperCase();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= 2) {
    return [words.join(" ") || "PALOMINO STUDIO", "EDICIÓN ESPECIAL"];
  }
  const mid = Math.min(3, Math.ceil(words.length / 2));
  return [
    words.slice(0, mid).join(" ").slice(0, 24),
    words.slice(mid, mid + 4).join(" ").slice(0, 28),
  ];
}

/**
 * Generates a crisp, high-resolution 1200x1200 print-ready SVG Data URL tailored to the user's
 * prompt & chosen style. Used seamlessly when GEMINI_API_KEY is not configured or as instant studio mode.
 */
export function buildProceduralStudioArtSvg(
  prompt: string,
  style: AiStylePreset
): {
  dataUrl: string;
  headline: string;
  subline: string;
  naturalWidth: number;
  naturalHeight: number;
} {
  const preset =
    AI_STYLE_PRESETS.find((p) => p.id === style) ?? AI_STYLE_PRESETS[0];
  const [primary, accent, highlight] = preset.palette;
  const [line1, line2] = splitHeadline(prompt);
  const safe1 = escapeXml(line1);
  const safe2 = escapeXml(line2);
  const safeBadge = escapeXml(preset.name.toUpperCase());

  let centerMotif = "";

  if (style === "anime-ink") {
    centerMotif = `
      <circle cx="600" cy="460" r="245" fill="${accent}" opacity="0.92" />
      <circle cx="600" cy="460" r="265" fill="none" stroke="${primary}" stroke-width="10" stroke-dasharray="28 14" />
      <path d="M360 540 L600 220 L840 540 L735 540 L600 355 L465 540 Z" fill="${primary}" />
      <path d="M430 610 L770 610" stroke="${primary}" stroke-width="14" />
      <text x="600" y="310" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="62" fill="${highlight}" letter-spacing="10">東京 · 魂</text>
    `;
  } else if (style === "jdm-poster") {
    centerMotif = `
      <rect x="170" y="170" width="860" height="520" rx="22" fill="${primary}" />
      <line x1="210" y1="260" x2="990" y2="260" stroke="${accent}" stroke-width="6" />
      <path d="M260 560 Q450 380 650 410 T940 520 L920 585 L270 585 Z" fill="${accent}" opacity="0.9" />
      <circle cx="400" cy="585" r="54" fill="${primary}" stroke="${highlight}" stroke-width="14" />
      <circle cx="805" cy="585" r="54" fill="${primary}" stroke="${highlight}" stroke-width="14" />
      <text x="220" y="232" font-family="monospace" font-weight="700" font-size="34" fill="${highlight}">SPEC-R // TURBO 300 DPI</text>
      <text x="980" y="232" text-anchor="end" font-family="sans-serif" font-weight="800" font-size="34" fill="${accent}">伝説 JDM</text>
    `;
  } else if (style === "religioso-dorado") {
    centerMotif = `
      <g stroke="${accent}" stroke-width="4" opacity="0.75">
        <line x1="600" y1="140" x2="600" y2="740" />
        <line x1="340" y1="420" x2="860" y2="420" />
        <line x1="415" y1="235" x2="785" y2="605" />
        <line x1="785" y1="235" x2="415" y2="605" />
      </g>
      <rect x="562" y="200" width="76" height="440" rx="8" fill="${accent}" stroke="${primary}" stroke-width="8" />
      <rect x="445" y="315" width="310" height="76" rx="8" fill="${accent}" stroke="${primary}" stroke-width="8" />
      <circle cx="600" cy="353" r="24" fill="${highlight}" />
    `;
  } else if (style === "familia-lineart") {
    centerMotif = `
      <circle cx="600" cy="430" r="220" fill="${accent}" opacity="0.22" />
      <circle cx="600" cy="430" r="175" fill="none" stroke="${primary}" stroke-width="8" />
      <path d="M470 530 C470 430, 560 410, 600 475 C640 410, 730 430, 730 530" fill="none" stroke="${primary}" stroke-width="12" stroke-linecap="round" />
      <circle cx="535" cy="365" r="36" fill="none" stroke="${primary}" stroke-width="10" />
      <circle cx="665" cy="375" r="32" fill="none" stroke="${primary}" stroke-width="10" />
      <path d="M360 580 Q600 660 840 580" fill="none" stroke="${accent}" stroke-width="10" stroke-linecap="round" />
    `;
  } else {
    centerMotif = `
      <polygon points="600,150 870,290 830,610 600,720 370,610 330,290" fill="${primary}" stroke="${accent}" stroke-width="18" />
      <polygon points="600,195 825,310 792,580 600,672 408,580 375,310" fill="none" stroke="${highlight}" stroke-width="5" stroke-dasharray="14 10" />
      <polygon points="600,285 636,390 748,390 656,456 690,562 600,498 510,562 544,456 452,390 564,390" fill="${accent}" />
    `;
  }

  const headlineSize = Math.max(
    30,
    Math.min(50, Math.floor(820 / Math.max(10, line1.length * 0.68)))
  );
  const sublineSize = Math.max(
    24,
    Math.min(36, Math.floor(840 / Math.max(12, line2.length * 0.62)))
  );

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200">
    <rect width="1200" height="1200" fill="#FFFFFF" />
    <rect x="44" y="44" width="1112" height="1112" rx="40" fill="none" stroke="${primary}" stroke-width="8" opacity="0.16" />
    ${centerMotif}
    <rect x="120" y="758" width="960" height="106" rx="18" fill="${primary}" />
    <text x="600" y="826" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="${headlineSize}" fill="${highlight}" letter-spacing="3">${safe1}</text>
    <text x="600" y="940" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="${sublineSize}" fill="${primary}" letter-spacing="4">${safe2}</text>
    <line x1="250" y1="985" x2="950" y2="985" stroke="${accent}" stroke-width="8" stroke-linecap="round" />
    <text x="600" y="1055" text-anchor="middle" font-family="monospace" font-weight="700" font-size="26" fill="${primary}" opacity="0.72" letter-spacing="5">${safeBadge} · PALOMINO AI STUDIO</text>
  </svg>`;

  const base64 =
    typeof Buffer !== "undefined"
      ? Buffer.from(svg, "utf-8").toString("base64")
      : btoa(unescape(encodeURIComponent(svg)));

  return {
    dataUrl: `data:image/svg+xml;base64,${base64}`,
    headline: line1,
    subline: line2,
    naturalWidth: 1200,
    naturalHeight: 1200,
  };
}
