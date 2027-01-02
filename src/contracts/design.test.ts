import { describe, expect, it } from "vitest";
import {
  calculateEffectiveDpi,
  calculatePrepressDimensionsPx,
  calculateVolumeUnitPrice,
  DesignJsonV1Schema,
} from "@/contracts/design";
import {
  BLANK_PRODUCTS,
  DESIGN_CATEGORIES,
  DESIGN_TEMPLATES,
  getEffectivePrintSpec,
} from "@/data/catalog";
import { buildShapeDataUrl, CANVA_SHAPE_PRESETS } from "@/lib/canva-elements";

describe("Contratos de Preprensa 300 DPI y Semáforo", () => {
  it("calcula dimensiones exactas en píxeles a 300 DPI incluyendo sangrado para mug 11 oz", () => {
    const mug = BLANK_PRODUCTS.find((p) => p.id === "sku-mug-11oz")!;
    const dims = calculatePrepressDimensionsPx(mug.printSpec);
    // (200 + 6) / 25.4 * 300 = 2433 px ; (95 + 6) / 25.4 * 300 = 1193 px
    expect(dims.widthPx).toBe(2433);
    expect(dims.heightPx).toBe(1193);
    expect(dims.safeMarginPx).toBeGreaterThan(150);
  });

  it("ajusta el área imprimible dinámicamente según la talla de camiseta (Infantil vs XL)", () => {
    const tee = BLANK_PRODUCTS.find((p) => p.id === "sku-tee-oversize")!;
    const kidSpec = getEffectivePrintSpec(tee, "8-KID");
    const xlSpec = getEffectivePrintSpec(tee, "XL");

    expect(kidSpec.widthMm).toBeLessThan(xlSpec.widthMm);
    expect(kidSpec.heightMm).toBeLessThan(xlSpec.heightMm);
  });

  it("detecta riesgo de pixelado cuando una imagen pequeña se escala sobre prenda grande", () => {
    const lowRes = calculateEffectiveDpi({
      naturalWidthPx: 400,
      naturalHeightPx: 400,
      printWidthMm: 280,
      printHeightMm: 360,
      layerScale: 1,
    });
    expect(lowRes.status).toBe("riesgo_pixelado");
    expect(lowRes.effectiveDpi).toBeLessThan(150);

    const highRes = calculateEffectiveDpi({
      naturalWidthPx: 2400,
      naturalHeightPx: 2400,
      printWidthMm: 200,
      printHeightMm: 95,
      layerScale: 0.9,
    });
    expect(highRes.status).toBe("optimo");
    expect(highRes.effectiveDpi).toBeGreaterThanOrEqual(250);
  });
});

describe("Precios por volumen B2B y Validación de Catálogo", () => {
  it("aplica descuentos escalonados (detal, 6+, 12+, 36+)", () => {
    const base = 50000;
    expect(calculateVolumeUnitPrice(base, 1).discountPct).toBe(0);
    expect(calculateVolumeUnitPrice(base, 6).discountPct).toBe(10);
    expect(calculateVolumeUnitPrice(base, 12).discountPct).toBe(18);
    expect(calculateVolumeUnitPrice(base, 36).discountPct).toBe(28);
    expect(calculateVolumeUnitPrice(base, 36).unitPriceCop).toBe(36000);
  });

  it("incluye todas las clasificaciones clave solicitadas y 5 blanks de producto", () => {
    const slugs = DESIGN_CATEGORIES.map((c) => c.slug);
    expect(slugs).toEqual(
      expect.arrayContaining([
        "anime",
        "motos-carros",
        "momazos",
        "dia-del-padre",
        "familia",
        "religioso",
      ])
    );
    expect(BLANK_PRODUCTS.length).toBeGreaterThanOrEqual(5);
    expect(DESIGN_TEMPLATES.length).toBeGreaterThanOrEqual(7);
  });

  it("valida estrictamente el contrato design_json v1 con Zod", () => {
    const payload = {
      version: "1.0" as const,
      designId: "dsn-test-01",
      templateId: "tpl-supra-sakura",
      skuId: "sku-tee-oversize",
      colorId: "blanco",
      sizeCode: "L",
      printSpec: {
        widthMm: 300,
        heightMm: 380,
        bleedMm: 5,
        safeMarginMm: 10,
        targetDpi: 300,
      },
      layers: [
        {
          id: "img-1",
          type: "image" as const,
          name: "Supra JDM",
          src: "/samples/sample-supra-jdm.jpg",
          naturalWidth: 1080,
          naturalHeight: 1920,
          x: 50,
          y: 50,
          scale: 0.9,
          rotation: 0,
          opacity: 1,
          blendMode: "multiply" as const,
          visible: true,
        },
        {
          id: "shape-1",
          type: "shape" as const,
          name: "Nube Anime Roja",
          shapeKind: "akatsuki-cloud" as const,
          fill: "#DC2626",
          stroke: "#FFFFFF",
          strokeWidth: 4,
          x: 24,
          y: 26,
          scale: 0.45,
          rotation: -8,
          opacity: 1,
          visible: true,
        },
        {
          id: "txt-1",
          type: "text" as const,
          name: "Subtítulo",
          text: "BOGOTÁ JDM",
          fontFamily: "display" as const,
          fontSize: 24,
          fontWeight: "800" as const,
          color: "#09090B",
          strokeWidth: 0,
          curveAmount: 18,
          letterSpacing: 2,
          uppercase: true,
          x: 50,
          y: 85,
          scale: 1,
          rotation: 0,
          opacity: 1,
          visible: true,
        },
      ],
      aiMeta: null,
      updatedAt: new Date().toISOString(),
    };

    const parsed = DesignJsonV1Schema.safeParse(payload);
    expect(parsed.success).toBe(true);
  });

  it("genera SVGs vectoriales válidos para todos los elementos tipo Canva", () => {
    expect(CANVA_SHAPE_PRESETS.length).toBeGreaterThanOrEqual(12);
    for (const preset of CANVA_SHAPE_PRESETS) {
      const url = buildShapeDataUrl({
        shapeKind: preset.kind,
        fill: preset.defaultFill,
        stroke: preset.defaultStroke,
        strokeWidth: 5,
      });
      expect(url.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
    }
  });
});
