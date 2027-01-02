import { z } from "zod";

export const BlendModeSchema = z.enum([
  "normal",
  "multiply",
  "darken",
  "screen",
  "overlay",
  "soft-light",
  "color",
]);

export type BlendMode = z.infer<typeof BlendModeSchema>;

export const ShapeKindSchema = z.enum([
  "circle",
  "rounded-rect",
  "star",
  "shield",
  "crown",
  "lightning",
  "heart",
  "cross",
  "akatsuki-cloud",
  "sun-burst",
  "frame-border",
  "ribbon-banner",
]);

export type ShapeKind = z.infer<typeof ShapeKindSchema>;

export const ImageMaskShapeSchema = z.enum([
  "none",
  "circle",
  "rounded",
  "heart",
  "shield",
  "hexagon",
]);

export type ImageMaskShape = z.infer<typeof ImageMaskShapeSchema>;

export const ImageLayerSchema = z.object({
  id: z.string().min(1),
  type: z.literal("image"),
  name: z.string().min(1),
  src: z.string().min(1),
  naturalWidth: z.number().int().positive(),
  naturalHeight: z.number().int().positive(),
  x: z.number().min(-100).max(200),
  y: z.number().min(-100).max(200),
  scale: z.number().min(0.1).max(3),
  rotation: z.number().min(-180).max(180),
  opacity: z.number().min(0.1).max(1),
  blendMode: BlendModeSchema,
  flipX: z.boolean().default(false),
  flipY: z.boolean().default(false),
  brightness: z.number().min(50).max(160).default(100),
  contrast: z.number().min(50).max(160).default(100),
  saturate: z.number().min(0).max(200).default(100),
  grayscale: z.number().min(0).max(100).default(0),
  sepia: z.number().min(0).max(100).default(0),
  hueRotate: z.number().min(-180).max(180).default(0),
  glowColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#000000"),
  glowBlur: z.number().min(0).max(40).default(0),
  maskShape: ImageMaskShapeSchema.default("none"),
  visible: z.boolean(),
  locked: z.boolean().default(false),
});

export const ShapeLayerSchema = z.object({
  id: z.string().min(1),
  type: z.literal("shape"),
  name: z.string().min(1),
  shapeKind: ShapeKindSchema,
  fill: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  stroke: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  strokeWidth: z.number().min(0).max(16).default(4),
  x: z.number().min(-100).max(200),
  y: z.number().min(-100).max(200),
  scale: z.number().min(0.15).max(3).default(0.55),
  rotation: z.number().min(-180).max(180).default(0),
  opacity: z.number().min(0.1).max(1).default(1),
  visible: z.boolean(),
  locked: z.boolean().default(false),
});

export const TextLayerSchema = z.object({
  id: z.string().min(1),
  type: z.literal("text"),
  name: z.string().min(1),
  text: z.string().max(120),
  fontFamily: z.enum(["display", "sans", "serif", "mono", "street"]),
  fontSize: z.number().min(10).max(120),
  fontWeight: z.enum(["600", "700", "800", "900"]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  strokeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  strokeWidth: z.number().min(0).max(8).default(0),
  curveAmount: z.number().min(-100).max(100).default(0),
  letterSpacing: z.number().min(-2).max(16).default(1),
  uppercase: z.boolean().default(true),
  x: z.number().min(-100).max(200),
  y: z.number().min(-100).max(200),
  scale: z.number().min(0.2).max(3).default(1),
  rotation: z.number().min(-180).max(180).default(0),
  opacity: z.number().min(0.1).max(1).default(1),
  visible: z.boolean(),
  locked: z.boolean().default(false),
});

export const DesignLayerSchema = z.discriminatedUnion("type", [
  ImageLayerSchema,
  ShapeLayerSchema,
  TextLayerSchema,
]);

export type ImageLayer = z.infer<typeof ImageLayerSchema>;
export type ShapeLayer = z.infer<typeof ShapeLayerSchema>;
export type TextLayer = z.infer<typeof TextLayerSchema>;
export type DesignLayer = z.infer<typeof DesignLayerSchema>;

export const PrintSpecSchema = z.object({
  widthMm: z.number().positive(),
  heightMm: z.number().positive(),
  bleedMm: z.number().min(0),
  safeMarginMm: z.number().min(0),
  targetDpi: z.number().int().min(150).max(600).default(300),
});

export type PrintSpec = z.infer<typeof PrintSpecSchema>;

export const MasterLookSchema = z.object({
  id: z.string().default("natural"),
  name: z.string().default("Original"),
  tintColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#000000"),
  tintOpacity: z.number().min(0).max(0.6).default(0),
  tintBlend: BlendModeSchema.default("overlay"),
  grainOpacity: z.number().min(0).max(0.45).default(0),
  masterContrast: z.number().min(80).max(150).default(100),
  masterSaturate: z.number().min(0).max(180).default(100),
});

export type MasterLook = z.infer<typeof MasterLookSchema>;

export const DesignJsonV1Schema = z.object({
  version: z.literal("1.0"),
  designId: z.string().min(1),
  templateId: z.string().nullable(),
  skuId: z.string().min(1),
  colorId: z.string().min(1),
  sizeCode: z.string().min(1),
  printSpec: PrintSpecSchema,
  layers: z.array(DesignLayerSchema),
  masterLook: MasterLookSchema.optional(),
  aiMeta: z
    .object({
      prompt: z.string(),
      stylePreset: z.string(),
      generatedAt: z.string(),
      moderationPassed: z.boolean(),
    })
    .nullable()
    .default(null),
  updatedAt: z.string(),
});

export type DesignJsonV1 = z.infer<typeof DesignJsonV1Schema>;

export interface OrderAssetBundle {
  design_json: DesignJsonV1;
  preview_url: string;
  print_asset_url: string;
}

export type DpiStatus = "optimo" | "aceptable" | "riesgo_pixelado";

export interface DpiReport {
  effectiveDpi: number;
  status: DpiStatus;
  label: string;
  recommendation: string;
}

export const VOLUME_TIERS = [
  { minQty: 1, maxQty: 5, discountPct: 0, label: "1–5 uds (Detal)" },
  { minQty: 6, maxQty: 11, discountPct: 10, label: "6–11 uds (-10%)" },
  { minQty: 12, maxQty: 35, discountPct: 18, label: "12–35 uds (-18%)" },
  { minQty: 36, maxQty: Infinity, discountPct: 28, label: "36+ uds (-28% Mayorista)" },
] as const;

export function getVolumeTier(quantity: number) {
  const safeQty = Math.max(1, Math.floor(quantity));
  return (
    VOLUME_TIERS.find((t) => safeQty >= t.minQty && safeQty <= t.maxQty) ??
    VOLUME_TIERS[0]
  );
}

export function calculateVolumeUnitPrice(
  basePriceCop: number,
  quantity: number
): {
  unitPriceCop: number;
  discountPct: number;
  subtotalCop: number;
  tierLabel: string;
} {
  const safeQty = Math.max(1, Math.floor(quantity));
  const tier = getVolumeTier(safeQty);
  const unitPriceCop = Math.round(
    (basePriceCop * (100 - tier.discountPct)) / 100
  );
  return {
    unitPriceCop,
    discountPct: tier.discountPct,
    subtotalCop: unitPriceCop * safeQty,
    tierLabel: tier.label,
  };
}

export function calculatePrepressDimensionsPx(spec: PrintSpec): {
  widthPx: number;
  heightPx: number;
  bleedPx: number;
  safeMarginPx: number;
} {
  const mmPerInch = 25.4;
  const totalWidthMm = spec.widthMm + spec.bleedMm * 2;
  const totalHeightMm = spec.heightMm + spec.bleedMm * 2;

  return {
    widthPx: Math.round((totalWidthMm / mmPerInch) * spec.targetDpi),
    heightPx: Math.round((totalHeightMm / mmPerInch) * spec.targetDpi),
    bleedPx: Math.round((spec.bleedMm / mmPerInch) * spec.targetDpi),
    safeMarginPx: Math.round((spec.safeMarginMm / mmPerInch) * spec.targetDpi),
  };
}

export function calculateEffectiveDpi(params: {
  naturalWidthPx: number;
  naturalHeightPx: number;
  printWidthMm: number;
  printHeightMm: number;
  layerScale: number;
}): DpiReport {
  const mmPerInch = 25.4;
  const safeScale = Math.max(0.1, params.layerScale);
  const renderedWidthInches = (params.printWidthMm * safeScale) / mmPerInch;
  const renderedHeightInches = (params.printHeightMm * safeScale) / mmPerInch;

  const dpiX = params.naturalWidthPx / renderedWidthInches;
  const dpiY = params.naturalHeightPx / renderedHeightInches;
  const effectiveDpi = Math.round(Math.min(dpiX, dpiY));

  if (effectiveDpi >= 250) {
    return {
      effectiveDpi,
      status: "optimo",
      label: `Óptimo (${effectiveDpi} DPI)`,
      recommendation: "Nitidez profesional garantizada para sublimación / DTF.",
    };
  }
  if (effectiveDpi >= 150) {
    return {
      effectiveDpi,
      status: "aceptable",
      label: `Aceptable (${effectiveDpi} DPI)`,
      recommendation:
        "Buena calidad. Para bordes ultra finos reduce ligeramente la escala o sube una imagen mayor.",
    };
  }
  return {
    effectiveDpi,
    status: "riesgo_pixelado",
    label: `Riesgo pixelado (${effectiveDpi} DPI)`,
    recommendation:
      "Resolución baja para este tamaño de prenda. Reduce la escala o usa el Estudio IA / archivo HD.",
  };
}

export function formatCop(amount: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(amount);
}
