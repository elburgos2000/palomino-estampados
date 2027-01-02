import type {
  ImageLayer,
  ImageMaskShape,
  ShapeKind,
  ShapeLayer,
  TextLayer,
} from "@/contracts/design";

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

/**
 * Browser-side utility: converts pure/near-black background pixels into transparent PNG alpha.
 * Ideal for placing dark-background streetwear / meme graphics cleanly onto WHITE shirts or mugs.
 */
export async function removeDarkBackgroundDataUrl(
  src: string,
  threshold = 30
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
  if (!ctx) throw new Error("No se pudo iniciar el procesador de fondo oscuro.");

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = (r + g + b) / 3;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);

    if (lum <= threshold && chroma < 24) {
      data[i + 3] = 0;
    } else if (lum <= threshold + 22 && chroma < 22) {
      const factor = (lum - threshold) / 22;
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

/**
 * 100% FREE client-side AI Background Removal using WebAssembly/ONNX (@imgly/background-removal).
 * Works on ANY photo (people, motorcycles, cars, pets, complex scenes) with zero API keys or server cost.
 */
export async function removeBackgroundWithAiBrowser(
  src: string,
  onProgress?: (pct: number, stage: string) => void
): Promise<{ dataUrl: string; width: number; height: number }> {
  const { removeBackground } = await import("@imgly/background-removal");

  // Always pass a real Blob so @imgly never resolves relative paths like /samples/... against staticimgly.com
  const resolvedUrl =
    src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("http")
      ? src
      : new URL(src, window.location.origin).href;

  const sourceResp = await fetch(resolvedUrl);
  if (!sourceResp.ok) {
    throw new Error(`No se pudo cargar la imagen origen (HTTP ${sourceResp.status}).`);
  }
  const inputBlob = await sourceResp.blob();

  const blob = await removeBackground(inputBlob, {
    model: "isnet_quint8",
    device: "cpu",
    output: {
      format: "image/png",
      quality: 0.92,
    },
    progress: (key: string, current: number, total: number) => {
      if (onProgress && total > 0) {
        const pct = Math.min(99, Math.round((current / total) * 100));
        onProgress(pct, key);
      }
    },
  });

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  const dims = await new Promise<{ width: number; height: number }>(
    (resolve, reject) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          width: img.naturalWidth || 1024,
          height: img.naturalHeight || 1024,
        });
      img.onerror = reject;
      img.src = dataUrl;
    }
  );

  return { dataUrl, width: dims.width, height: dims.height };
}

/**
 * Adds a crisp die-cut white (or custom) sticker halo outline around a transparent PNG cutout.
 */
export async function applyStickerOutlineDataUrl(
  src: string,
  outlineColor = "#FFFFFF",
  thicknessPx = 14
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = src;
  });

  const pad = thicknessPx * 2;
  const w = (img.naturalWidth || 1024) + pad * 2;
  const h = (img.naturalHeight || 1024) + pad * 2;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo aplicar borde sticker.");

  // Solid silhouette canvas
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = img.naturalWidth || 1024;
  maskCanvas.height = img.naturalHeight || 1024;
  const mctx = maskCanvas.getContext("2d")!;
  mctx.drawImage(img, 0, 0);
  mctx.globalCompositeOperation = "source-in";
  mctx.fillStyle = outlineColor;
  mctx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);

  // Draw radial ring of silhouettes for smooth die-cut border
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const dx = Math.cos(angle) * thicknessPx;
    const dy = Math.sin(angle) * thicknessPx;
    ctx.drawImage(maskCanvas, pad + dx, pad + dy);
  }

  // Draw original image on top
  ctx.drawImage(img, pad, pad);

  return { dataUrl: canvas.toDataURL("image/png"), width: w, height: h };
}

export interface ImageMaskPreset {
  id: ImageMaskShape;
  label: string;
  cssClipPath?: string;
}

export const IMAGE_MASK_PRESETS: ImageMaskPreset[] = [
  { id: "none", label: "Original" },
  { id: "circle", label: "Círculo", cssClipPath: "circle(48% at 50% 50%)" },
  { id: "rounded", label: "Redondeado", cssClipPath: "inset(2% round 14%)" },
  {
    id: "hexagon",
    label: "Hexágono",
    cssClipPath: "polygon(50% 2%, 95% 26%, 95% 74%, 50% 98%, 5% 74%, 5% 26%)",
  },
  {
    id: "shield",
    label: "Escudo",
    cssClipPath: "polygon(50% 3%, 92% 18%, 85% 68%, 50% 97%, 15% 68%, 8% 18%)",
  },
  {
    id: "heart",
    label: "Corazón",
    cssClipPath:
      "polygon(50% 92%, 12% 54%, 6% 30%, 22% 10%, 40% 14%, 50% 26%, 60% 14%, 78% 10%, 94% 30%, 88% 54%)",
  },
];

export function getCssClipPathForMask(mask?: ImageMaskShape): string | undefined {
  return IMAGE_MASK_PRESETS.find((m) => m.id === mask)?.cssClipPath;
}

export function applyCanvasMaskClip(
  ctx: CanvasRenderingContext2D,
  mask: ImageMaskShape | undefined,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (!mask || mask === "none") return;

  ctx.beginPath();
  if (mask === "circle") {
    const r = Math.min(w, h) * 0.48;
    ctx.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2);
  } else if (mask === "rounded") {
    const r = Math.min(w, h) * 0.14;
    ctx.roundRect(x + w * 0.02, y + h * 0.02, w * 0.96, h * 0.96, r);
  } else if (mask === "hexagon") {
    const pts: [number, number][] = [
      [0.5, 0.02],
      [0.95, 0.26],
      [0.95, 0.74],
      [0.5, 0.98],
      [0.05, 0.74],
      [0.05, 0.26],
    ];
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(x + px * w, y + py * h);
      else ctx.lineTo(x + px * w, y + py * h);
    });
    ctx.closePath();
  } else if (mask === "shield") {
    const pts: [number, number][] = [
      [0.5, 0.03],
      [0.92, 0.18],
      [0.85, 0.68],
      [0.5, 0.97],
      [0.15, 0.68],
      [0.08, 0.18],
    ];
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(x + px * w, y + py * h);
      else ctx.lineTo(x + px * w, y + py * h);
    });
    ctx.closePath();
  } else if (mask === "heart") {
    ctx.moveTo(x + w * 0.5, y + h * 0.92);
    ctx.bezierCurveTo(
      x + w * 0.04,
      y + h * 0.62,
      x + w * 0.02,
      y + h * 0.16,
      x + w * 0.3,
      y + h * 0.14
    );
    ctx.bezierCurveTo(
      x + w * 0.43,
      y + h * 0.13,
      x + w * 0.48,
      y + h * 0.24,
      x + w * 0.5,
      y + h * 0.3
    );
    ctx.bezierCurveTo(
      x + w * 0.52,
      y + h * 0.24,
      x + w * 0.57,
      y + h * 0.13,
      x + w * 0.7,
      y + h * 0.14
    );
    ctx.bezierCurveTo(
      x + w * 0.98,
      y + h * 0.16,
      x + w * 0.96,
      y + h * 0.62,
      x + w * 0.5,
      y + h * 0.92
    );
    ctx.closePath();
  }
  ctx.clip();
}

export interface ImageFilterPreset {
  id: string;
  label: string;
  values: Pick<
    ImageLayer,
    "brightness" | "contrast" | "saturate" | "grayscale" | "sepia"
  >;
}

export const IMAGE_FILTER_PRESETS: ImageFilterPreset[] = [
  {
    id: "original",
    label: "Original",
    values: { brightness: 100, contrast: 100, saturate: 100, grayscale: 0, sepia: 0 },
  },
  {
    id: "dtf-vivid",
    label: "DTF Vibrante",
    values: { brightness: 104, contrast: 118, saturate: 135, grayscale: 0, sepia: 0 },
  },
  {
    id: "manga-bw",
    label: "Manga B&N",
    values: { brightness: 105, contrast: 138, saturate: 0, grayscale: 100, sepia: 0 },
  },
  {
    id: "vintage",
    label: "Vintage Retro",
    values: { brightness: 102, contrast: 108, saturate: 82, grayscale: 0, sepia: 45 },
  },
  {
    id: "high-contrast",
    label: "Alto Contraste",
    values: { brightness: 98, contrast: 145, saturate: 118, grayscale: 0, sepia: 0 },
  },
];
