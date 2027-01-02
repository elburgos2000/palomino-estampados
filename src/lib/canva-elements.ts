import type { ShapeKind, ShapeLayer, TextLayer } from "@/contracts/design";

export interface CanvaShapePreset {
  kind: ShapeKind;
  name: string;
  category: "Streetwear" | "Escudos" | "Básicos" | "Fe & Familia";
  defaultFill: string;
  defaultStroke: string;
  svgInner: (fill: string, stroke: string, strokeWidth: number) => string;
}

export const CANVA_SHAPE_PRESETS: CanvaShapePreset[] = [
  {
    kind: "akatsuki-cloud",
    name: "Nube Anime Roja",
    category: "Streetwear",
    defaultFill: "#DC2626",
    defaultStroke: "#FFFFFF",
    svgInner: (fill, stroke, sw) =>
      `<path d="M46 135 C22 135, 14 108, 34 94 C36 68, 66 56, 88 70 C102 48, 142 52, 150 78 C176 76, 190 104, 174 124 C166 134, 150 135, 134 135 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />
       <path d="M68 112 C74 102, 88 102, 92 112" fill="none" stroke="${stroke}" stroke-width="${Math.max(2, sw * 0.7)}" stroke-linecap="round" />
       <path d="M122 104 C128 95, 140 96, 142 106" fill="none" stroke="${stroke}" stroke-width="${Math.max(2, sw * 0.7)}" stroke-linecap="round" />`,
  },
  {
    kind: "sun-burst",
    name: "Luna / Sol Japonés",
    category: "Streetwear",
    defaultFill: "#DC2626",
    defaultStroke: "#09090B",
    svgInner: (fill, stroke, sw) =>
      `<circle cx="100" cy="100" r="68" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />
       <circle cx="100" cy="100" r="82" fill="none" stroke="${stroke}" stroke-width="${Math.max(2, sw * 0.6)}" stroke-dasharray="12 8" />`,
  },
  {
    kind: "lightning",
    name: "Rayo Racing",
    category: "Streetwear",
    defaultFill: "#F59E0B",
    defaultStroke: "#09090B",
    svgInner: (fill, stroke, sw) =>
      `<polygon points="116,18 46,108 94,108 82,182 154,90 106,90" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`,
  },
  {
    kind: "shield",
    name: "Escudo Varsity",
    category: "Escudos",
    defaultFill: "#1E3A5F",
    defaultStroke: "#D97706",
    svgInner: (fill, stroke, sw) =>
      `<path d="M100 20 L166 44 L158 124 C154 152, 128 172, 100 184 C72 172, 46 152, 42 124 L34 44 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`,
  },
  {
    kind: "crown",
    name: "Corona Edición Rey",
    category: "Escudos",
    defaultFill: "#D97706",
    defaultStroke: "#09090B",
    svgInner: (fill, stroke, sw) =>
      `<path d="M28 148 L22 66 L66 100 L100 44 L134 100 L178 66 L172 148 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />
       <rect x="28" y="148" width="144" height="18" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`,
  },
  {
    kind: "ribbon-banner",
    name: "Cinta / Banner",
    category: "Escudos",
    defaultFill: "#09090B",
    defaultStroke: "#F59E0B",
    svgInner: (fill, stroke, sw) =>
      `<path d="M18 72 L182 72 L168 100 L182 128 L18 128 L32 100 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`,
  },
  {
    kind: "star",
    name: "Estrella Clásica",
    category: "Básicos",
    defaultFill: "#EA580C",
    defaultStroke: "#09090B",
    svgInner: (fill, stroke, sw) =>
      `<polygon points="100,18 124,74 184,78 138,118 152,178 100,146 48,178 62,118 16,78 76,74" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`,
  },
  {
    kind: "frame-border",
    name: "Marco Editorial",
    category: "Básicos",
    defaultFill: "#FFFFFF",
    defaultStroke: "#09090B",
    svgInner: (_fill, stroke, sw) =>
      `<rect x="18" y="18" width="164" height="164" rx="14" fill="none" stroke="${stroke}" stroke-width="${Math.max(4, sw)}" />
       <rect x="30" y="30" width="140" height="140" rx="8" fill="none" stroke="${stroke}" stroke-width="${Math.max(2, sw * 0.45)}" stroke-dasharray="8 6" />`,
  },
  {
    kind: "circle",
    name: "Círculo / Sello",
    category: "Básicos",
    defaultFill: "#09090B",
    defaultStroke: "#EA580C",
    svgInner: (fill, stroke, sw) =>
      `<circle cx="100" cy="100" r="74" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`,
  },
  {
    kind: "rounded-rect",
    name: "Placa / Etiqueta",
    category: "Básicos",
    defaultFill: "#09090B",
    defaultStroke: "#FFFFFF",
    svgInner: (fill, stroke, sw) =>
      `<rect x="20" y="54" width="160" height="92" rx="22" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`,
  },
  {
    kind: "heart",
    name: "Corazón Familia",
    category: "Fe & Familia",
    defaultFill: "#E11D48",
    defaultStroke: "#09090B",
    svgInner: (fill, stroke, sw) =>
      `<path d="M100 174 C100 174, 24 128, 24 74 C24 46, 46 28, 72 28 C86 28, 95 36, 100 46 C105 36, 114 28, 128 28 C154 28, 176 46, 176 74 C176 128, 100 174, 100 174 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`,
  },
  {
    kind: "cross",
    name: "Cruz Geométrica Fe",
    category: "Fe & Familia",
    defaultFill: "#CA8A04",
    defaultStroke: "#1C1917",
    svgInner: (fill, stroke, sw) =>
      `<path d="M84 20 H116 V70 H164 V102 H116 V180 H84 V102 H36 V70 H84 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`,
  },
];

export function buildShapeSvgString(layer: Pick<ShapeLayer, "shapeKind" | "fill" | "stroke" | "strokeWidth">): string {
  const preset =
    CANVA_SHAPE_PRESETS.find((p) => p.kind === layer.shapeKind) ??
    CANVA_SHAPE_PRESETS[0];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400">${preset.svgInner(
    layer.fill,
    layer.stroke,
    layer.strokeWidth
  )}</svg>`;
}

export function buildShapeDataUrl(
  layer: Pick<ShapeLayer, "shapeKind" | "fill" | "stroke" | "strokeWidth">
): string {
  const svg = buildShapeSvgString(layer);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export interface TextStylePreset {
  id: string;
  label: string;
  sample: string;
  patch: Partial<TextLayer>;
}

export const CANVA_TEXT_PRESETS: TextStylePreset[] = [
  {
    id: "street-title",
    label: "Título Streetwear",
    sample: "BOGOTÁ STREET",
    patch: {
      text: "BOGOTÁ STREET",
      fontFamily: "street",
      fontSize: 22,
      fontWeight: "900",
      letterSpacing: 2,
      curveAmount: 0,
      uppercase: true,
    },
  },
  {
    id: "mug-arc",
    label: "Arco Curvo (Mug/Gorra)",
    sample: "EDICIÓN LIMITADA",
    patch: {
      text: "EDICIÓN LIMITADA",
      fontFamily: "display",
      fontSize: 17,
      fontWeight: "800",
      letterSpacing: 2,
      curveAmount: 28,
      uppercase: true,
    },
  },
  {
    id: "jdm-spec",
    label: "Ficha Técnica JDM",
    sample: "SPEC-R // 300 DPI",
    patch: {
      text: "SPEC-R // 300 DPI",
      fontFamily: "mono",
      fontSize: 14,
      fontWeight: "700",
      letterSpacing: 3,
      curveAmount: 0,
      uppercase: true,
    },
  },
  {
    id: "editorial-serif",
    label: "Elegante Fe / Familia",
    sample: "SIEMPRE JUNTOS",
    patch: {
      text: "SIEMPRE JUNTOS",
      fontFamily: "serif",
      fontSize: 18,
      fontWeight: "700",
      letterSpacing: 3,
      curveAmount: 0,
      uppercase: true,
    },
  },
];

/**
 * Browser-side utility: converts pure/near-white background pixels into transparent PNG alpha.
 * Essential when applying white-background artwork onto BLACK t-shirts or BLACK hoodies.
 */
export async function removeWhiteBackgroundDataUrl(
  src: string,
  threshold = 236
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = src;
  });

  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth || 1024;
  canvas.height = img.naturalHeight || 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo iniciar el procesador de fondo.");

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = (r + g + b) / 3;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);

    // Smooth anti-aliased edge transparency for near-white neutral pixels
    if (lum >= threshold && chroma < 24) {
      data[i + 3] = 0;
    } else if (lum >= threshold - 22 && chroma < 22) {
      const factor = (threshold - lum) / 22;
      data[i + 3] = Math.round(data[i + 3] * Math.max(0, Math.min(1, factor)));
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return {
    dataUrl: canvas.toDataURL("image/png"),
    width: canvas.width,
    height: canvas.height,
  };
}
