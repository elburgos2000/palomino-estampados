"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Code2,
  Download,
  Eye,
  Grid,
  Ruler,
  ShoppingBag,
} from "lucide-react";
import {
  BLANK_PRODUCTS,
  getBlankById,
  getEffectivePrintSpec,
} from "@/data/catalog";
import {
  calculateEffectiveDpi,
  calculatePrepressDimensionsPx,
  calculateVolumeUnitPrice,
  DesignJsonV1Schema,
  formatCop,
  type DesignJsonV1,
  type DesignLayer,
  type ImageLayer,
  type MasterLook,
} from "@/contracts/design";
import {
  renderMockupPreviewDataUrl,
  renderPrepressAssetDataUrl,
} from "@/lib/prepress-renderer";
import { useCart } from "@/context/CartContext";
import { SizeGuideModal } from "@/components/SizeGuideModal";

interface ApplyToProductViewProps {
  designTitle: string;
  layers: DesignLayer[];
  masterLook?: MasterLook;
  templateId: string | null;
  aiMeta: DesignJsonV1["aiMeta"];
  initialBlankId: string;
  initialColorId?: string;
  renderedArtDataUrl: string | null;
  onBackToCanvas: () => void;
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function ApplyToProductView({
  designTitle,
  layers,
  masterLook,
  templateId,
  aiMeta,
  initialBlankId,
  initialColorId,
  renderedArtDataUrl,
  onBackToCanvas,
}: ApplyToProductViewProps) {
  const { addItem } = useCart();

  const initialProduct = getBlankById(initialBlankId);
  const [blankId, setBlankId] = useState<string>(initialProduct.id);
  const [colorId, setColorId] = useState<string>(
    initialProduct.colors.find((c) => c.id === initialColorId)?.id ??
      initialProduct.colors[0].id
  );
  const [sizeCode, setSizeCode] = useState<string>(
    initialProduct.sizes.find((s) => s.code === "M")?.code ??
      initialProduct.sizes[0].code
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [viewMode, setViewMode] = useState<"cliente" | "plantilla">("cliente");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [showJsonInspector, setShowJsonInspector] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const product = useMemo(() => getBlankById(blankId), [blankId]);
  const colorVariant = useMemo(
    () => product.colors.find((c) => c.id === colorId) ?? product.colors[0],
    [product, colorId]
  );
  const sizeOption = useMemo(
    () => product.sizes.find((s) => s.code === sizeCode) ?? product.sizes[0],
    [product, sizeCode]
  );
  const printSpec = useMemo(
    () => getEffectivePrintSpec(product, sizeOption.code),
    [product, sizeOption.code]
  );
  const prepressDims = useMemo(
    () => calculatePrepressDimensionsPx(printSpec),
    [printSpec]
  );

  // Strictest DPI check across visible image layers for the selected blank & size
  const dpiReport = useMemo(() => {
    const visibleImages = layers.filter(
      (l): l is ImageLayer => l.type === "image" && l.visible
    );
    if (visibleImages.length === 0) {
      return {
        effectiveDpi: 300,
        status: "optimo" as const,
        label: "Vector / Texto (300+ DPI)",
        recommendation:
          "Solo elementos vectoriales y texto: nitidez perfecta a 300 DPI.",
      };
    }
    let worst = calculateEffectiveDpi({
      naturalWidthPx: visibleImages[0].naturalWidth,
      naturalHeightPx: visibleImages[0].naturalHeight,
      printWidthMm: printSpec.widthMm,
      printHeightMm: printSpec.heightMm,
      layerScale: visibleImages[0].scale,
    });
    for (const img of visibleImages.slice(1)) {
      const r = calculateEffectiveDpi({
        naturalWidthPx: img.naturalWidth,
        naturalHeightPx: img.naturalHeight,
        printWidthMm: printSpec.widthMm,
        printHeightMm: printSpec.heightMm,
        layerScale: img.scale,
      });
      if (r.effectiveDpi < worst.effectiveDpi) worst = r;
    }
    return worst;
  }, [layers, printSpec]);

  const unitBaseWithSize = product.basePriceCop + sizeOption.priceDeltaCop;
  const pricing = useMemo(
    () => calculateVolumeUnitPrice(unitBaseWithSize, quantity),
    [unitBaseWithSize, quantity]
  );

  const designJson: DesignJsonV1 = useMemo(() => {
    return DesignJsonV1Schema.parse({
      version: "1.0",
      designId: `dsn-${product.productType}-${Date.now().toString(36)}`,
      templateId,
      skuId: product.id,
      colorId: colorVariant.id,
      sizeCode: sizeOption.code,
      printSpec,
      layers,
      masterLook,
      aiMeta,
      updatedAt: new Date().toISOString(),
    });
  }, [
    product.id,
    product.productType,
    templateId,
    colorVariant.id,
    sizeOption.code,
    printSpec,
    layers,
    masterLook,
    aiMeta,
  ]);

  const handleSelectProduct = (nextBlankId: string) => {
    const next = getBlankById(nextBlankId);
    setBlankId(next.id);
    setColorId(next.colors[0].id);
    setSizeCode(
      next.sizes.find((s) => s.code === "M")?.code ?? next.sizes[0].code
    );
    setFeedback(null);
  };

  const handleDownloadMockup = async () => {
    setBusyAction("mockup");
    try {
      const url = await renderMockupPreviewDataUrl(
        designJson,
        product,
        colorVariant
      );
      downloadDataUrl(
        url,
        `mockup-${product.slug}-${sizeOption.code.toLowerCase()}.jpg`
      );
      setFeedback("Mockup realista descargado (preview_url).");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadPrepress = async () => {
    setBusyAction("prepress");
    try {
      const res = await renderPrepressAssetDataUrl(designJson, {
        includeCropMarks: true,
      });
      downloadDataUrl(
        res.dataUrl,
        `preprensa-300dpi-${product.slug}-${sizeOption.code.toLowerCase()}.png`
      );
      setFeedback(
        `Preprensa limpia 300 DPI exportada (${res.targetWidthPx}×${res.targetHeightPx} px sin sombras).`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddToCart = async () => {
    setBusyAction("cart");
    try {
      const previewDataUrl = await renderMockupPreviewDataUrl(
        designJson,
        product,
        colorVariant,
        512
      );
      addItem({
        skuId: product.id,
        productName: product.name,
        colorId: colorVariant.id,
        colorName: colorVariant.name,
        sizeCode: sizeOption.code,
        sizeLabel: sizeOption.label,
        fitNote: sizeOption.fitNote,
        technique: colorVariant.recommendedTechnique,
        baseUnitPriceCop: unitBaseWithSize,
        quantity,
        previewDataUrl,
        designJson,
        dpiLabel: dpiReport.label,
      });
      setFeedback(
        `"${designTitle}" agregado sobre ${product.shortName} (${sizeOption.label}). Puedes elegir otro producto para estampar el mismo diseño.`
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F4F5F7] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Step 2 Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <button
              type="button"
              onClick={onBackToCanvas}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a editar tu diseño en el lienzo
            </button>
            <h1 className="mt-1 font-display text-2xl font-bold text-zinc-950 sm:text-3xl">
              Elige dónde estampar &ldquo;{designTitle}&rdquo;
            </h1>
            <p className="mt-0.5 text-xs text-zinc-600 sm:text-sm">
              Tu diseño ya está aplicado en todos los productos. Selecciona
              camiseta, buso, mug, gorra o termo, elige talla y agrega al carrito.
            </p>
          </div>
          <div
            className={`inline-flex self-start items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold ${
              dpiReport.status === "optimo"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : dpiReport.status === "aceptable"
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {dpiReport.status === "riesgo_pixelado" ? (
              <AlertTriangle className="h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {dpiReport.label}
          </div>
        </div>

        {/* Visual Multi-Product Carousel — YOUR DESIGN LIVE ON ALL 5 PRODUCTS! */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {BLANK_PRODUCTS.map((item) => {
            const active = item.id === product.id;
            const c0 = item.colors[0];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectProduct(item.id)}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition ${
                  active
                    ? "border-violet-600 ring-2 ring-violet-500/25 shadow-md"
                    : "border-zinc-200 hover:border-zinc-400"
                }`}
              >
                <div className="relative aspect-square w-full overflow-hidden bg-[#F3F4F6]">
                  <img
                    src={c0.blankImage}
                    alt={item.shortName}
                    className="h-full w-full object-cover"
                  />
                  {renderedArtDataUrl && (
                    <div
                      className="pointer-events-none absolute overflow-hidden"
                      style={{
                        left: `${item.mockupPrintBox.leftPct}%`,
                        top: `${item.mockupPrintBox.topPct}%`,
                        width: `${item.mockupPrintBox.widthPct}%`,
                        height: `${item.mockupPrintBox.heightPct}%`,
                      }}
                    >
                      <img
                        src={renderedArtDataUrl}
                        alt="Tu diseño"
                        className="h-full w-full object-contain"
                        style={{
                          mixBlendMode: c0.isDarkBlank ? "normal" : "multiply",
                        }}
                      />
                    </div>
                  )}
                  {active && (
                    <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-violet-600 text-white shadow">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <p className="truncate text-xs font-bold text-zinc-950">
                    {item.shortName}
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-violet-700">
                    Desde {formatCop(item.basePriceCop)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Product Detail Stage + Sizing / Prepress / Checkout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Large Preview (Vista Cliente vs Vista Preprensa) */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-zinc-950">
                    {product.name}
                  </h2>
                  <p className="text-xs text-zinc-500">
                    {colorVariant.recommendedTechnique} · {product.productionDays}
                  </p>
                </div>

                <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode("cliente")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      viewMode === "cliente"
                        ? "bg-white text-zinc-950 shadow-xs"
                        : "text-zinc-600"
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5 text-violet-600" />
                    Vista Cliente
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("plantilla")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      viewMode === "plantilla"
                        ? "bg-zinc-950 text-white shadow-xs"
                        : "text-zinc-600"
                    }`}
                  >
                    <Grid className="h-3.5 w-3.5 text-sky-400" />
                    Preprensa 300 DPI
                  </button>
                </div>
              </div>

              <div
                className={`relative aspect-square w-full overflow-hidden rounded-2xl border ${
                  viewMode === "plantilla"
                    ? "border-sky-300 bg-slate-950"
                    : "border-zinc-200 bg-[#F3F4F6]"
                }`}
              >
                {viewMode === "cliente" ? (
                  <>
                    <img
                      src={colorVariant.blankImage}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                    {renderedArtDataUrl && (
                      <div
                        className="pointer-events-none absolute overflow-hidden"
                        style={{
                          left: `${product.mockupPrintBox.leftPct}%`,
                          top: `${product.mockupPrintBox.topPct}%`,
                          width: `${product.mockupPrintBox.widthPct}%`,
                          height: `${product.mockupPrintBox.heightPct}%`,
                          borderRadius: product.mockupPrintBox.borderRadiusPct
                            ? `${product.mockupPrintBox.borderRadiusPct}%`
                            : undefined,
                        }}
                      >
                        <img
                          src={renderedArtDataUrl}
                          alt={designTitle}
                          className="h-full w-full object-contain"
                          style={{
                            mixBlendMode: colorVariant.isDarkBlank
                              ? "normal"
                              : "multiply",
                          }}
                        />
                        {product.mockupPrintBox.cylindricalCurve && (
                          <div
                            className="absolute inset-0"
                            style={{
                              background:
                                "linear-gradient(90deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.22) 18%, rgba(255,255,255,0.02) 52%, rgba(0,0,0,0.18) 100%)",
                            }}
                          />
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div
                    className="relative flex h-full w-full items-center justify-center p-10"
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.12) 1px, transparent 1px)",
                      backgroundSize: "24px 24px",
                    }}
                  >
                    <div className="absolute left-3 top-3 rounded-lg bg-sky-500/20 px-2.5 py-1 font-mono text-[10px] font-bold text-sky-300">
                      PREPRENSA LIMPIA · {prepressDims.widthPx} ×{" "}
                      {prepressDims.heightPx} PX @ 300 DPI
                    </div>
                    <div className="relative flex h-[78%] w-[78%] items-center justify-center border-2 border-red-400 bg-white/95 p-5 shadow-2xl">
                      <div className="pointer-events-none absolute inset-3 border border-dashed border-sky-500/80">
                        <span className="absolute -top-4 left-1 font-mono text-[9px] font-bold text-sky-700">
                          ÁREA SEGURA ({printSpec.widthMm} × {printSpec.heightMm}{" "}
                          mm)
                        </span>
                      </div>
                      {product.mockupPrintBox.handleWarningSide === "right" && (
                        <div className="pointer-events-none absolute bottom-0 right-0 top-0 flex w-7 items-center justify-center border-l border-amber-500 bg-amber-400/25">
                          <span className="-rotate-90 whitespace-nowrap font-mono text-[9px] font-bold text-amber-900">
                            ZONA ASA · 15 MM
                          </span>
                        </div>
                      )}
                      {renderedArtDataUrl && (
                        <img
                          src={renderedArtDataUrl}
                          alt="Preprensa limpia"
                          className="max-h-full max-w-full object-contain"
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Configuration, Size, Volume Tiers, Export & Add to Cart */}
          <div className="lg:col-span-5">
            <div className="space-y-5 rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
              {/* Color Variant */}
              <div>
                <span className="text-xs font-bold text-zinc-900">
                  1. Color del producto
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColorId(c.id)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                        colorVariant.id === c.id
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-zinc-400/50"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Selector */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-900">
                    2. Talla / Presentación
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:underline"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    Guía de tallas (cm)
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.sizes.map((s) => (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => setSizeCode(s.code)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        sizeOption.code === s.code
                          ? "border-violet-600 bg-violet-600 text-white"
                          : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-zinc-600">
                  {sizeOption.fitNote} · Área calibrada:{" "}
                  <strong className="font-mono text-zinc-900">
                    {printSpec.widthMm / 10} × {printSpec.heightMm / 10} cm
                  </strong>{" "}
                  · Stock:{" "}
                  <strong className="text-emerald-700">
                    {sizeOption.stockAvailable} uds
                  </strong>
                </p>
              </div>

              {/* Quantity & Volume Tier */}
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-900">
                    3. Cantidad (descuentos B2B)
                  </span>
                  <span className="rounded-full bg-violet-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-violet-800">
                    {pricing.tierLabel}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  {[1, 6, 12, 36].map((presetQty) => (
                    <button
                      key={presetQty}
                      type="button"
                      onClick={() => setQuantity(presetQty)}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold ${
                        quantity === presetQty
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-700"
                      }`}
                    >
                      {presetQty} u
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(Math.max(1, Number(e.target.value) || 1))
                    }
                    aria-label="Cantidad exacta"
                    className="w-20 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-center font-mono text-xs font-bold"
                  />
                </div>
                <div className="mt-3 flex items-baseline justify-between border-t border-zinc-200 pt-3">
                  <span className="text-xs text-zinc-600">
                    Unitario: {formatCop(pricing.unitPriceCop)}
                  </span>
                  <span className="font-mono text-xl font-bold text-zinc-950">
                    {formatCop(pricing.subtotalCop)}
                  </span>
                </div>
              </div>

              {/* Primary Add to Cart */}
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleAddToCart}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:brightness-110 disabled:opacity-60"
              >
                <ShoppingBag className="h-4 w-4" />
                {busyAction === "cart"
                  ? "Renderizando vista previa..."
                  : `Agregar ${product.shortName} al carrito`}
              </button>

              {feedback && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                  {feedback}
                </div>
              )}

              {/* Separate Downloads (Principle #2) */}
              <div className="rounded-2xl border border-zinc-200 p-4">
                <p className="text-xs font-bold text-zinc-950">
                  Descargas Separadas (Taller vs. Cliente)
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {dpiReport.recommendation}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleDownloadMockup}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-[11px] font-bold text-zinc-800 hover:border-zinc-950"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Mockup JPG
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleDownloadPrepress}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-[11px] font-bold text-sky-900 hover:bg-sky-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Preprensa 300 DPI
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowJsonInspector((v) => !v)}
                  className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-zinc-500 hover:text-zinc-900"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  {showJsonInspector ? "Ocultar" : "Ver"} contrato design_json
                  v1 ({layers.length} capas)
                </button>
                {showJsonInspector && (
                  <pre className="mt-2 max-h-40 overflow-auto rounded-xl bg-zinc-950 p-3 font-mono text-[10px] text-emerald-300">
                    {JSON.stringify(designJson, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <SizeGuideModal
        product={product}
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        selectedSizeCode={sizeOption.code}
        onSelectSize={(code) => setSizeCode(code)}
      />
    </div>
  );
}
