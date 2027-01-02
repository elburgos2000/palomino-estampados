"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Download,
  Eye,
  Grid,
  ImagePlus,
  Layers,
  Move,
  RotateCcw,
  Ruler,
  ShoppingBag,
  Sparkles,
  Type,
  Wand2,
  X,
} from "lucide-react";
import {
  BLANK_PRODUCTS,
  DESIGN_CATEGORIES,
  DESIGN_TEMPLATES,
  getBlankById,
  getEffectivePrintSpec,
  getTemplateById,
  type CategorySlug,
} from "@/data/catalog";
import {
  calculateEffectiveDpi,
  calculatePrepressDimensionsPx,
  calculateVolumeUnitPrice,
  DesignJsonV1Schema,
  formatCop,
  type BlendMode,
  type DesignJsonV1,
  type ImageLayer,
  type TextLayer,
} from "@/contracts/design";
import {
  AI_STYLE_PRESETS,
  QUICK_EDIT_PROMPTS,
  type AiEngineStatus,
  type AiMode,
  type AiStylePreset,
} from "@/lib/ai-studio";
import {
  renderMockupPreviewDataUrl,
  renderPrepressAssetDataUrl,
} from "@/lib/prepress-renderer";
import { useCart } from "@/context/CartContext";
import { SizeGuideModal } from "@/components/SizeGuideModal";

type ViewMode = "cliente" | "plantilla";
type EditorTab = "plantillas" | "capas" | "ia" | "pedido";

const TEXT_COLORS = [
  "#09090B",
  "#FFFFFF",
  "#DC2626",
  "#EA580C",
  "#D97706",
  "#15803D",
  "#1E3A5F",
  "#BE185D",
  "#7C3AED",
];

const FONT_CLASS_MAP: Record<TextLayer["fontFamily"], string> = {
  display: "font-display font-bold",
  sans: "font-sans font-bold",
  serif: "font-serif font-bold",
  mono: "font-mono font-bold",
  street: "font-black tracking-tight",
};

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function Studio2DEditor() {
  const searchParams = useSearchParams();
  const { addItem } = useCart();

  const initialBlank = getBlankById(
    searchParams.get("blank") ?? "sku-tee-oversize"
  );
  const initialTemplate =
    getTemplateById(searchParams.get("template") ?? "") ?? DESIGN_TEMPLATES[0];
  const initialTabParam = searchParams.get("tab");
  const initialColorParam = searchParams.get("color");

  // Product & variant state
  const [blankId, setBlankId] = useState<string>(initialBlank.id);
  const [colorId, setColorId] = useState<string>(
    initialBlank.colors.find((c) => c.id === initialColorParam)?.id ??
      initialBlank.colors[0].id
  );
  const [sizeCode, setSizeCode] = useState<string>(
    initialBlank.sizes.find((s) => s.code === "M")?.code ??
      initialBlank.sizes[0].code
  );
  const [quantity, setQuantity] = useState<number>(1);

  // Studio UI state
  const [viewMode, setViewMode] = useState<ViewMode>("cliente");
  const [activeTab, setActiveTab] = useState<EditorTab>(
    initialTabParam === "ia" ? "ia" : "capas"
  );
  const [templateFilter, setTemplateFilter] = useState<CategorySlug | "all">(
    "all"
  );
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [showJsonInspector, setShowJsonInspector] = useState(false);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(
    initialTemplate.id
  );

  // Layers state
  const [imageLayer, setImageLayer] = useState<ImageLayer>({
    id: "layer-art-1",
    type: "image",
    name: initialTemplate.title,
    src: initialTemplate.artworkSrc,
    naturalWidth: initialTemplate.naturalWidth,
    naturalHeight: initialTemplate.naturalHeight,
    x: 50,
    y: 46,
    scale: 0.92,
    rotation: 0,
    opacity: 0.96,
    blendMode: "multiply",
    visible: true,
  });

  const [textLayer, setTextLayer] = useState<TextLayer>({
    id: "layer-text-1",
    type: "text",
    name: "Texto personalizable",
    text: initialTemplate.defaultText,
    fontFamily: initialTemplate.defaultFontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: initialTemplate.defaultTextColor,
    strokeColor: "#FFFFFF",
    strokeWidth: 0,
    curveAmount:
      initialBlank.productType === "mug" || initialBlank.productType === "gorra"
        ? initialBlank.defaultCurveAmount
        : initialTemplate.defaultCurveAmount,
    letterSpacing: 1.5,
    uppercase: true,
    x: 50,
    y: 86,
    scale: 1,
    rotation: 0,
    opacity: 1,
    visible: true,
  });

  const [selectedLayer, setSelectedLayer] = useState<"image" | "text">("image");

  // AI Studio state (real generation + multi-image editing)
  const [aiMode, setAiMode] = useState<AiMode>("generate");
  const [aiStyle, setAiStyle] = useState<AiStylePreset>("anime-ink");
  const [aiPrompt, setAiPrompt] = useState<string>(
    AI_STYLE_PRESETS[0].suggestedPrompt
  );
  const [aiUseCanvasAsRef, setAiUseCanvasAsRef] = useState<boolean>(true);
  const [aiUploadedRefs, setAiUploadedRefs] = useState<
    Array<{ id: string; name: string; dataUrl: string }>
  >([]);
  const [aiEngineStatus, setAiEngineStatus] = useState<AiEngineStatus | null>(
    null
  );
  const [aiHistory, setAiHistory] = useState<
    Array<{ id: string; src: string; prompt: string; mode: AiMode }>
  >([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiQuotaLeft, setAiQuotaLeft] = useState(10);
  const [aiMeta, setAiMeta] = useState<DesignJsonV1["aiMeta"]>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/ai-design")
      .then((r) => r.json())
      .then((status: AiEngineStatus) => {
        if (active) setAiEngineStatus(status);
      })
      .catch(() => {
        // ignore network status probe errors
      });
    return () => {
      active = false;
    };
  }, []);

  // Export & Cart feedback
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Dragging state
  const printBoxRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    target: "image" | "text";
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Derived active blank, color, size, and print spec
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

  // Live DPI Semaphore
  const dpiReport = useMemo(() => {
    if (!imageLayer.visible) {
      return {
        effectiveDpi: 300,
        status: "optimo" as const,
        label: "Vector / Texto (300+ DPI)",
        recommendation: "Texto vectorial escalable sin pérdida de calidad.",
      };
    }
    return calculateEffectiveDpi({
      naturalWidthPx: imageLayer.naturalWidth,
      naturalHeightPx: imageLayer.naturalHeight,
      printWidthMm: printSpec.widthMm,
      printHeightMm: printSpec.heightMm,
      layerScale: imageLayer.scale,
    });
  }, [imageLayer, printSpec]);

  // Live pricing with size delta + volume tiers
  const unitBaseWithSize = product.basePriceCop + sizeOption.priceDeltaCop;
  const pricing = useMemo(
    () => calculateVolumeUnitPrice(unitBaseWithSize, quantity),
    [unitBaseWithSize, quantity]
  );

  // Validated design_json v1 contract
  const designJson: DesignJsonV1 = useMemo(() => {
    const draft: DesignJsonV1 = {
      version: "1.0",
      designId: `dsn-${product.productType}-${activeTemplateId ?? "custom"}`,
      templateId: activeTemplateId,
      skuId: product.id,
      colorId: colorVariant.id,
      sizeCode: sizeOption.code,
      printSpec,
      layers: [imageLayer, textLayer],
      aiMeta,
      updatedAt: new Date().toISOString(),
    };
    return DesignJsonV1Schema.parse(draft);
  }, [
    product.id,
    product.productType,
    activeTemplateId,
    colorVariant.id,
    sizeOption.code,
    printSpec,
    imageLayer,
    textLayer,
    aiMeta,
  ]);

  // Handlers
  const handleSelectBlank = (nextBlankId: string) => {
    const next = getBlankById(nextBlankId);
    setBlankId(next.id);
    setColorId(next.colors[0].id);
    setSizeCode(
      next.sizes.find((s) => s.code === "M")?.code ?? next.sizes[0].code
    );
    setTextLayer((prev) => ({
      ...prev,
      curveAmount:
        next.productType === "mug" || next.productType === "gorra"
          ? next.defaultCurveAmount
          : prev.curveAmount,
    }));
  };

  const handleApplyTemplate = (tplId: string) => {
    const tpl = getTemplateById(tplId);
    if (!tpl) return;
    setActiveTemplateId(tpl.id);
    setAiMeta(null);
    setImageLayer((prev) => ({
      ...prev,
      name: tpl.title,
      src: tpl.artworkSrc,
      naturalWidth: tpl.naturalWidth,
      naturalHeight: tpl.naturalHeight,
      x: 50,
      y: 46,
      scale: 0.92,
      rotation: 0,
      visible: true,
    }));
    setTextLayer((prev) => ({
      ...prev,
      text: tpl.defaultText,
      color: colorVariant.isDarkBlank ? "#FFFFFF" : tpl.defaultTextColor,
      fontFamily: tpl.defaultFontFamily,
      curveAmount:
        product.productType === "mug" || product.productType === "gorra"
          ? Math.max(12, tpl.defaultCurveAmount)
          : tpl.defaultCurveAmount,
      x: 50,
      y: 86,
      visible: true,
    }));
    setStatusMessage(`Plantilla "${tpl.title}" cargada y lista para editar.`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const probe = new Image();
      probe.onload = () => {
        setActiveTemplateId(null);
        setImageLayer((prev) => ({
          ...prev,
          name: file.name,
          src: dataUrl,
          naturalWidth: probe.naturalWidth,
          naturalHeight: probe.naturalHeight,
          x: 50,
          y: 48,
          scale: 0.9,
          rotation: 0,
          visible: true,
        }));
        setStatusMessage(
          `Imagen "${file.name}" (${probe.naturalWidth}×${probe.naturalHeight} px) cargada.`
        );
      };
      probe.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleAiReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 3);
    if (files.length === 0) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result);
        setAiUploadedRefs((prev) =>
          [
            ...prev,
            {
              id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: file.name,
              dataUrl,
            },
          ].slice(0, 3)
        );
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handleGenerateAi = async () => {
    if (aiQuotaLeft <= 0) {
      setAiError("Alcanzaste la cuota de prueba de esta sesión (10/10).");
      return;
    }

    const referenceImages: string[] = [];
    if (aiMode === "edit") {
      if (aiUseCanvasAsRef && imageLayer.src) {
        referenceImages.push(imageLayer.src);
      }
      for (const ref of aiUploadedRefs) {
        if (referenceImages.length < 4) {
          referenceImages.push(ref.dataUrl);
        }
      }
      if (referenceImages.length === 0) {
        setAiError(
          "En modo Editar activa el arte del lienzo o sube al menos 1 imagen de referencia."
        );
        return;
      }
    }

    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: aiPrompt,
          stylePreset: aiStyle,
          mode: aiMode,
          blankName: product.name,
          isDarkBlank: colorVariant.isDarkBlank,
          referenceImages,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error ?? "No se pudo generar el diseño.");
        return;
      }

      setActiveTemplateId(null);
      setImageLayer((prev) => ({
        ...prev,
        name: `IA ${aiMode === "edit" ? "Edit" : "Gen"} · ${aiStyle}`,
        src: data.artworkSrc,
        naturalWidth: data.naturalWidth,
        naturalHeight: data.naturalHeight,
        x: 50,
        y: 47,
        scale: 0.94,
        rotation: 0,
        visible: true,
      }));
      setAiHistory((prev) =>
        [
          {
            id: `ai-${Date.now()}`,
            src: data.artworkSrc,
            prompt: aiPrompt,
            mode: aiMode,
          },
          ...prev,
        ].slice(0, 6)
      );
      setAiMeta({
        prompt: aiPrompt,
        stylePreset: aiStyle,
        generatedAt: data.generatedAt,
        moderationPassed: true,
      });
      setAiQuotaLeft((q) => Math.max(0, q - 1));
      setStatusMessage(
        `Arte IA (${data.provider} · ${data.naturalWidth}×${data.naturalHeight} px) aplicado al ${product.shortName}.`
      );
    } catch {
      setAiError("Error de conexión con el Estudio IA.");
    } finally {
      setAiLoading(false);
    }
  };

  // Dragging inside printable zone (mouse + touch via Pointer Events)
  const handlePointerDown = (
    e: React.PointerEvent,
    target: "image" | "text"
  ) => {
    e.stopPropagation();
    setSelectedLayer(target);
    const current = target === "image" ? imageLayer : textLayer;
    dragRef.current = {
      target,
      startX: e.clientX,
      startY: e.clientY,
      origX: current.x,
      origY: current.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current || !printBoxRef.current) return;
    const rect = printBoxRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragRef.current.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragRef.current.startY) / rect.height) * 100;
    const nextX = Math.max(5, Math.min(95, Math.round(dragRef.current.origX + dxPct)));
    const nextY = Math.max(5, Math.min(95, Math.round(dragRef.current.origY + dyPct)));

    if (dragRef.current.target === "image") {
      setImageLayer((prev) => ({ ...prev, x: nextX, y: nextY }));
    } else {
      setTextLayer((prev) => ({ ...prev, x: nextX, y: nextY }));
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  // Export & Cart actions
  const handleDownloadMockup = async () => {
    setBusyAction("mockup");
    try {
      const previewUrl = await renderMockupPreviewDataUrl(
        designJson,
        product,
        colorVariant
      );
      downloadDataUrl(
        previewUrl,
        `mockup-${product.slug}-${sizeOption.code.toLowerCase()}.jpg`
      );
      setStatusMessage("Mockup de vista cliente descargado (preview_url).");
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
      setStatusMessage(
        `Preprensa limpia exportada (${res.targetWidthPx}×${res.targetHeightPx} px @ 300 DPI — sin sombras de mockup).`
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
      setStatusMessage("Diseño agregado al carrito con contrato design_json v1.");
    } finally {
      setBusyAction(null);
    }
  };

  const filteredTemplates = useMemo(() => {
    if (templateFilter === "all") return DESIGN_TEMPLATES;
    return DESIGN_TEMPLATES.filter((t) => t.category === templateFilter);
  }, [templateFilter]);

  // Proportional SVG preview for both straight and curved text so it scales cleanly on mobile & desktop without edge clipping
  const renderLiveTextElement = () => {
    if (!textLayer.visible || !textLayer.text.trim()) return null;
    const displayContent = textLayer.uppercase
      ? textLayer.text.toUpperCase()
      : textLayer.text;

    const computedSize = Math.max(
      11,
      Math.min(
        textLayer.fontSize * textLayer.scale,
        Math.floor(270 / Math.max(8, displayContent.length * 0.62))
      )
    );

    if (Math.abs(textLayer.curveAmount) < 3) {
      return (
        <svg
          viewBox="0 0 320 60"
          className="w-full overflow-visible pointer-events-none select-none"
          style={{ opacity: textLayer.opacity }}
        >
          <text
            x="160"
            y="36"
            textAnchor="middle"
            fill={textLayer.color}
            fontSize={computedSize}
            fontWeight={textLayer.fontWeight}
            letterSpacing={textLayer.letterSpacing}
            stroke={textLayer.strokeWidth > 0 ? textLayer.strokeColor : "none"}
            strokeWidth={textLayer.strokeWidth * 0.4}
            className={FONT_CLASS_MAP[textLayer.fontFamily]}
          >
            {displayContent}
          </text>
        </svg>
      );
    }

    // Smooth SVG arc for live curved text (mugs, trucker caps, varsity)
    const sagitta = (textLayer.curveAmount / 100) * 58;
    const pathD = `M 16,78 Q 160,${78 - sagitta} 304,78`;

    return (
      <svg
        viewBox="0 0 320 140"
        className="w-full overflow-visible pointer-events-none select-none"
        style={{ opacity: textLayer.opacity }}
      >
        <defs>
          <path id="liveCurvePath" d={pathD} fill="none" />
        </defs>
        <text
          fill={textLayer.color}
          fontSize={computedSize}
          fontWeight={textLayer.fontWeight}
          letterSpacing={textLayer.letterSpacing}
          stroke={textLayer.strokeWidth > 0 ? textLayer.strokeColor : "none"}
          strokeWidth={textLayer.strokeWidth * 0.4}
          className={FONT_CLASS_MAP[textLayer.fontFamily]}
        >
          <textPath
            href="#liveCurvePath"
            startOffset="50%"
            textAnchor="middle"
          >
            {displayContent}
          </textPath>
        </text>
      </svg>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 lg:px-8">
      {/* Top Studio Bar: Blank Switcher + View Mode Toggle */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        {/* Blank Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {BLANK_PRODUCTS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => handleSelectBlank(b.id)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                product.id === b.id
                  ? "bg-zinc-950 text-white shadow-xs"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              {b.shortName}
            </button>
          ))}
        </div>

        {/* Vista Cliente vs Vista Plantilla Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode("cliente")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === "cliente"
                  ? "bg-white text-zinc-950 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <Eye className="h-3.5 w-3.5 text-orange-600" />
              Vista Cliente
            </button>
            <button
              type="button"
              onClick={() => setViewMode("plantilla")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === "plantilla"
                  ? "bg-zinc-950 text-white shadow-xs"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <Grid className="h-3.5 w-3.5 text-sky-400" />
              Vista Plantilla (Preprensa)
            </button>
          </div>

          {/* DPI Live Pill */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-[11px] font-bold ${
              dpiReport.status === "optimo"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : dpiReport.status === "aceptable"
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {dpiReport.status === "riesgo_pixelado" ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            {dpiReport.label}
          </div>
        </div>
      </div>

      {/* Main Split Workbench (Responsive: stacked on phone, 7/5 on desktop) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: Interactive 2D Stage */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-zinc-200 bg-white p-3.5 shadow-sm sm:p-5">
            {/* Stage Info Bar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-zinc-950">
                  {product.name}
                </span>
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-700">
                  Talla {sizeOption.label}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                <Move className="h-3 w-3" />
                Arrastra arte o texto dentro del área
              </span>
            </div>

            {/* Canvas Stage */}
            <div
              className={`relative aspect-square w-full overflow-hidden rounded-2xl border ${
                viewMode === "plantilla"
                  ? "border-sky-300 bg-slate-950"
                  : "border-zinc-200 bg-[#F3F4F6]"
              }`}
            >
              {viewMode === "cliente" ? (
                <img
                  src={colorVariant.blankImage}
                  alt={product.name}
                  className="h-full w-full object-cover select-none pointer-events-none"
                />
              ) : (
                /* Technical Blueprint Background for Vista Plantilla */
                <div
                  className="h-full w-full"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.12) 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                  }}
                >
                  <div className="absolute left-3 top-3 rounded-lg bg-sky-500/20 px-2.5 py-1 font-mono text-[10px] font-bold text-sky-300">
                    PREPRENSA LIMPIA · {prepressDims.widthPx} × {prepressDims.heightPx} PX @ 300 DPI
                  </div>
                  <div className="absolute bottom-3 left-3 flex flex-wrap gap-2 font-mono text-[10px]">
                    <span className="rounded bg-red-500/20 px-2 py-0.5 text-red-300">
                      — Sangrado {printSpec.bleedMm} mm
                    </span>
                    <span className="rounded bg-sky-500/20 px-2 py-0.5 text-sky-300">
                      --- Zona segura {printSpec.safeMarginMm} mm
                    </span>
                  </div>
                </div>
              )}

              {/* Interactive Printable Box */}
              <div
                ref={printBoxRef}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className={`absolute overflow-hidden transition-all ${
                  viewMode === "plantilla"
                    ? "inset-[12%] border-2 border-red-400/90 bg-white/95 shadow-2xl"
                    : "border border-dashed border-orange-500/55 hover:border-orange-600"
                }`}
                style={
                  viewMode === "cliente"
                    ? {
                        left: `${product.mockupPrintBox.leftPct}%`,
                        top: `${product.mockupPrintBox.topPct}%`,
                        width: `${product.mockupPrintBox.widthPct}%`,
                        height: `${product.mockupPrintBox.heightPct}%`,
                        borderRadius: product.mockupPrintBox.borderRadiusPct
                          ? `${product.mockupPrintBox.borderRadiusPct}%`
                          : undefined,
                      }
                    : undefined
                }
              >
                {/* Safe Margin Guide in Plantilla mode */}
                {viewMode === "plantilla" && (
                  <div className="pointer-events-none absolute inset-4 border border-dashed border-sky-500/80">
                    <span className="absolute -top-4 left-1 font-mono text-[9px] font-bold text-sky-700">
                      ÁREA SEGURA ({printSpec.widthMm} × {printSpec.heightMm} mm)
                    </span>
                  </div>
                )}

                {/* Handle Exclusion Zone Warning for Mug 11 oz */}
                {product.mockupPrintBox.handleWarningSide === "right" &&
                  viewMode === "plantilla" && (
                    <div className="pointer-events-none absolute bottom-0 right-0 top-0 flex w-7 items-center justify-center border-l border-amber-500 bg-amber-400/25">
                      <span className="-rotate-90 whitespace-nowrap font-mono text-[9px] font-bold text-amber-900">
                        ZONA ASA · 15 MM
                      </span>
                    </div>
                  )}

                {/* Image Layer */}
                {imageLayer.visible && (
                  <div
                    onPointerDown={(e) => handlePointerDown(e, "image")}
                    className={`absolute cursor-grab touch-none active:cursor-grabbing ${
                      selectedLayer === "image"
                        ? "ring-1 ring-orange-500/70"
                        : ""
                    }`}
                    style={{
                      left: `${imageLayer.x}%`,
                      top: `${imageLayer.y}%`,
                      width: `${86 * imageLayer.scale}%`,
                      height: `${86 * imageLayer.scale}%`,
                      transform: `translate(-50%, -50%) rotate(${imageLayer.rotation}deg)`,
                      opacity: imageLayer.opacity,
                      mixBlendMode:
                        viewMode === "plantilla"
                          ? "normal"
                          : colorVariant.isDarkBlank
                            ? "normal"
                            : imageLayer.blendMode,
                    }}
                  >
                    <img
                      src={imageLayer.src}
                      alt={imageLayer.name}
                      draggable={false}
                      className="h-full w-full object-contain select-none"
                    />
                  </div>
                )}

                {/* Text Layer */}
                {textLayer.visible && textLayer.text.trim() && (
                  <div
                    onPointerDown={(e) => handlePointerDown(e, "text")}
                    className={`absolute w-[92%] cursor-grab touch-none active:cursor-grabbing ${
                      selectedLayer === "text"
                        ? "rounded px-1 ring-1 ring-sky-500"
                        : ""
                    }`}
                    style={{
                      left: `${textLayer.x}%`,
                      top: `${textLayer.y}%`,
                      transform: `translate(-50%, -50%) rotate(${textLayer.rotation}deg)`,
                    }}
                  >
                    {renderLiveTextElement()}
                  </div>
                )}

                {/* Specular cylindrical reflection in Vista Cliente */}
                {viewMode === "cliente" &&
                  product.mockupPrintBox.cylindricalCurve && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(90deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.22) 18%, rgba(255,255,255,0.02) 52%, rgba(0,0,0,0.18) 100%)",
                      }}
                    />
                  )}
              </div>
            </div>

            {/* Quick Bottom Stage Specs & Swatches */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              {/* Color Swatches */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-zinc-500">
                  Color base:
                </span>
                {product.colors.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColorId(c.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                      colorVariant.id === c.id
                        ? "border-zinc-950 bg-zinc-950 text-white"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-zinc-400/50"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-800 hover:border-zinc-950"
              >
                <Ruler className="h-3.5 w-3.5 text-orange-600" />
                Guía de Tallas ({printSpec.widthMm / 10}×{printSpec.heightMm / 10} cm)
              </button>
            </div>

            {statusMessage && (
              <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-medium text-zinc-700">
                {statusMessage}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: 4-Tab Tool Workbench */}
        <div className="lg:col-span-5">
          <div className="flex flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">
            {/* Tabs Header */}
            <div className="grid grid-cols-4 border-b border-zinc-200 bg-zinc-50 p-1.5">
              {[
                { id: "capas" as const, label: "Editar", icon: Layers },
                { id: "plantillas" as const, label: "Plantillas", icon: ImagePlus },
                { id: "ia" as const, label: "Estudio IA", icon: Sparkles },
                { id: "pedido" as const, label: "Talla & Fin", icon: ShoppingBag },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] font-bold transition ${
                      active
                        ? "bg-white text-zinc-950 shadow-xs"
                        : "text-zinc-500 hover:text-zinc-900"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        active ? "text-orange-600" : "text-zinc-400"
                      }`}
                    />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Panels */}
            <div className="max-h-[680px] overflow-y-auto p-5">
              {/* TAB 1: EDITAR CAPAS */}
              {activeTab === "capas" && (
                <div className="space-y-5">
                  {/* Upload Custom Image */}
                  <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                        1. Arte / Imagen Principal
                      </h3>
                      <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                        <input
                          type="checkbox"
                          checked={imageLayer.visible}
                          onChange={(e) =>
                            setImageLayer((p) => ({
                              ...p,
                              visible: e.target.checked,
                            }))
                          }
                          className="accent-orange-600"
                        />
                        Visible
                      </label>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-400 bg-white px-3 py-2.5 text-xs font-bold text-zinc-800 hover:border-zinc-950">
                        <ImagePlus className="h-4 w-4 text-orange-600" />
                        Subir tu PNG / JPG
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setImageLayer((p) => ({
                            ...p,
                            x: 50,
                            y: 46,
                            scale: 0.92,
                            rotation: 0,
                          }))
                        }
                        title="Centrar imagen"
                        className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-zinc-600 hover:text-zinc-950"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div>
                        <div className="flex justify-between text-[11px] font-semibold text-zinc-600">
                          <span>Escala del arte</span>
                          <span className="font-mono">
                            {Math.round(imageLayer.scale * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.35}
                          max={1.6}
                          step={0.02}
                          value={imageLayer.scale}
                          onChange={(e) =>
                            setImageLayer((p) => ({
                              ...p,
                              scale: Number(e.target.value),
                            }))
                          }
                          className="mt-1 w-full accent-orange-600"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] font-semibold text-zinc-600">
                          <span>Rotación</span>
                          <span className="font-mono">{imageLayer.rotation}°</span>
                        </div>
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          step={1}
                          value={imageLayer.rotation}
                          onChange={(e) =>
                            setImageLayer((p) => ({
                              ...p,
                              rotation: Number(e.target.value),
                            }))
                          }
                          className="mt-1 w-full accent-orange-600"
                        />
                      </div>

                      {!colorVariant.isDarkBlank && (
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] font-semibold text-zinc-600">
                            Fusión sobre tela/cerámica
                          </span>
                          <select
                            value={imageLayer.blendMode}
                            onChange={(e) =>
                              setImageLayer((p) => ({
                                ...p,
                                blendMode: e.target.value as BlendMode,
                              }))
                            }
                            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800"
                          >
                            <option value="multiply">Multiply (Realista)</option>
                            <option value="darken">Darken</option>
                            <option value="normal">Normal (DTF sólido)</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Editable Text + Curved Text */}
                  <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-800">
                        <Type className="h-3.5 w-3.5 text-orange-600" />
                        2. Texto & Curvatura
                      </h3>
                      <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                        <input
                          type="checkbox"
                          checked={textLayer.visible}
                          onChange={(e) =>
                            setTextLayer((p) => ({
                              ...p,
                              visible: e.target.checked,
                            }))
                          }
                          className="accent-orange-600"
                        />
                        Activo
                      </label>
                    </div>

                    <input
                      type="text"
                      value={textLayer.text}
                      maxLength={80}
                      onChange={(e) =>
                        setTextLayer((p) => ({
                          ...p,
                          text: e.target.value,
                          visible: true,
                        }))
                      }
                      placeholder="Ej: PAPÁ CAMILO · MOTOCLUB BOGOTÁ"
                      className="mt-3 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-950 focus:border-zinc-950 focus:outline-none"
                    />

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-semibold text-zinc-600">
                          Tipografía
                        </label>
                        <select
                          value={textLayer.fontFamily}
                          onChange={(e) =>
                            setTextLayer((p) => ({
                              ...p,
                              fontFamily: e.target.value as TextLayer["fontFamily"],
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold"
                        >
                          <option value="display">Editorial Modern</option>
                          <option value="street">Streetwear Heavy</option>
                          <option value="serif">Clásica Serif</option>
                          <option value="mono">Técnica JDM Mono</option>
                          <option value="sans">Limpia Sans</option>
                        </select>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] font-semibold text-zinc-600">
                          <span>Tamaño</span>
                          <span className="font-mono">{textLayer.fontSize}px</span>
                        </div>
                        <input
                          type="range"
                          min={12}
                          max={44}
                          value={textLayer.fontSize}
                          onChange={(e) =>
                            setTextLayer((p) => ({
                              ...p,
                              fontSize: Number(e.target.value),
                            }))
                          }
                          className="mt-3 w-full accent-orange-600"
                        />
                      </div>
                    </div>

                    {/* Curve Slider */}
                    <div className="mt-3">
                      <div className="flex justify-between text-[11px] font-semibold text-zinc-600">
                        <span>Curvatura de arco (Mugs / Gorras / Varsity)</span>
                        <span className="font-mono">{textLayer.curveAmount}%</span>
                      </div>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        step={2}
                        value={textLayer.curveAmount}
                        onChange={(e) =>
                          setTextLayer((p) => ({
                            ...p,
                            curveAmount: Number(e.target.value),
                          }))
                        }
                        className="mt-1 w-full accent-orange-600"
                      />
                    </div>

                    {/* Text Color Swatches */}
                    <div className="mt-3">
                      <span className="text-[11px] font-semibold text-zinc-600">
                        Color de tinta
                      </span>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {TEXT_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              setTextLayer((p) => ({ ...p, color: hex }))
                            }
                            aria-label={`Color texto ${hex}`}
                            className={`h-6 w-6 rounded-full border transition ${
                              textLayer.color.toLowerCase() === hex.toLowerCase()
                                ? "scale-110 border-orange-500 ring-2 ring-orange-500/30"
                                : "border-zinc-300"
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                        <input
                          type="color"
                          value={textLayer.color}
                          onChange={(e) =>
                            setTextLayer((p) => ({ ...p, color: e.target.value }))
                          }
                          aria-label="Selector de color personalizado"
                          className="h-6 w-8 cursor-pointer rounded border border-zinc-300"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PLANTILLAS POR CLASIFICACIÓN */}
              {activeTab === "plantillas" && (
                <div>
                  <p className="text-xs text-zinc-600">
                    Aplica cualquier plantilla sobre tu{" "}
                    <strong>{product.shortName}</strong> y sigue editando el
                    texto o la posición.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTemplateFilter("all")}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                        templateFilter === "all"
                          ? "bg-zinc-950 text-white"
                          : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      Todas
                    </button>
                    {DESIGN_CATEGORIES.map((c) => (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => setTemplateFilter(c.slug)}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          templateFilter === c.slug
                            ? "bg-zinc-950 text-white"
                            : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {c.shortName}
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {filteredTemplates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleApplyTemplate(tpl.id)}
                        className={`group overflow-hidden rounded-xl border text-left transition ${
                          activeTemplateId === tpl.id
                            ? "border-orange-600 ring-2 ring-orange-500/20"
                            : "border-zinc-200 hover:border-zinc-950"
                        }`}
                      >
                        <div className="aspect-square overflow-hidden bg-zinc-100">
                          <img
                            src={tpl.artworkSrc}
                            alt={tpl.title}
                            className="h-full w-full object-cover transition group-hover:scale-105"
                          />
                        </div>
                        <div className="p-2.5">
                          <p className="truncate text-xs font-bold text-zinc-950">
                            {tpl.title}
                          </p>
                          <p className="mt-0.5 text-[10px] text-zinc-500">
                            Click para cargar
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: ESTUDIO IA (GENERACIÓN + EDICIÓN MULTI-IMAGEN REAL) */}
              {activeTab === "ia" && (
                <div className="space-y-4">
                  {/* Live Engine Status Banner */}
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                      aiEngineStatus?.configured
                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                        : "border-amber-200 bg-amber-50/80 text-amber-950"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">
                        {aiEngineStatus?.configured
                          ? `Motor activo: ${aiEngineStatus.label}`
                          : "Conecta Cloudflare Workers AI (Gratis)"}
                      </span>
                      <span className="font-mono text-[11px] font-bold">
                        Cuota: {aiQuotaLeft}/10
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] opacity-85">
                      {aiEngineStatus?.configured
                        ? `${aiEngineStatus.freeTierInfo} · Modelo ${aiEngineStatus.model}`
                        : "Agrega CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN en .env.local (10.000 neurons/día gratis, genera y edita hasta 4 imágenes con FLUX.2 Klein 4B)."}
                    </p>
                  </div>

                  {/* Mode Switch: Generate vs Edit/Combine */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100 p-1">
                    <button
                      type="button"
                      onClick={() => setAiMode("generate")}
                      className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                        aiMode === "generate"
                          ? "bg-white text-zinc-950 shadow-xs"
                          : "text-zinc-600 hover:text-zinc-950"
                      }`}
                    >
                      Crear desde cero
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiMode("edit")}
                      className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                        aiMode === "edit"
                          ? "bg-zinc-950 text-white shadow-xs"
                          : "text-zinc-600 hover:text-zinc-950"
                      }`}
                    >
                      Editar / Combinar
                    </button>
                  </div>

                  {/* Multi-Image Reference Panel (Edit Mode) */}
                  {aiMode === "edit" && (
                    <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3.5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-900">
                          Imágenes de referencia (máx. 4)
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500">
                          FLUX.2 image0..image3
                        </span>
                      </div>

                      <label className="flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white p-2.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={aiUseCanvasAsRef}
                          onChange={(e) => setAiUseCanvasAsRef(e.target.checked)}
                          className="accent-orange-600"
                        />
                        {imageLayer.src && (
                          <img
                            src={imageLayer.src}
                            alt="Arte actual"
                            className="h-9 w-9 rounded-lg border border-zinc-200 object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-zinc-900">
                            Usar diseño actual del lienzo (image0)
                          </p>
                          <p className="truncate text-[10px] text-zinc-500">
                            {imageLayer.name}
                          </p>
                        </div>
                      </label>

                      {/* Uploaded Additional Reference Images */}
                      <div className="flex flex-wrap items-center gap-2">
                        {aiUploadedRefs.map((ref, idx) => (
                          <div
                            key={ref.id}
                            className="relative h-14 w-14 overflow-hidden rounded-xl border border-zinc-300 bg-white"
                          >
                            <img
                              src={ref.dataUrl}
                              alt={ref.name}
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute bottom-0 left-0 bg-zinc-950/80 px-1 font-mono text-[8px] text-white">
                              img{aiUseCanvasAsRef ? idx + 1 : idx}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setAiUploadedRefs((prev) =>
                                  prev.filter((r) => r.id !== ref.id)
                                )
                              }
                              aria-label="Quitar referencia"
                              className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-zinc-950/85 text-white hover:bg-red-600"
                            >
                              <X className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        ))}

                        {aiUploadedRefs.length < 3 && (
                          <label className="flex h-14 cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-zinc-400 bg-white px-3 text-[11px] font-bold text-zinc-700 hover:border-zinc-950">
                            <ImagePlus className="h-4 w-4 text-orange-600" />
                            + Subir imagen
                            <input
                              type="file"
                              multiple
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleAiReferenceUpload}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>

                      {/* Quick Edit Suggestion Chips */}
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_EDIT_PROMPTS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setAiPrompt(chip)}
                            className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-left text-[10px] font-medium text-zinc-700 hover:border-zinc-950"
                          >
                            {chip.slice(0, 44)}...
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-bold text-zinc-800">
                      1. Estilo gráfico de estampado
                    </label>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {AI_STYLE_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setAiStyle(preset.id);
                            if (aiMode === "generate") {
                              setAiPrompt(preset.suggestedPrompt);
                            }
                          }}
                          className={`rounded-xl border p-2.5 text-left transition ${
                            aiStyle === preset.id
                              ? "border-zinc-950 bg-zinc-950 text-white"
                              : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">
                              {preset.name}
                            </span>
                            <div className="flex gap-1">
                              {preset.palette.map((c) => (
                                <span
                                  key={c}
                                  className="h-2.5 w-2.5 rounded-full border border-white/40"
                                  style={{ backgroundColor: c }}
                                />
                              ))}
                            </div>
                          </div>
                          <p
                            className={`mt-1 text-[10px] ${
                              aiStyle === preset.id
                                ? "text-zinc-300"
                                : "text-zinc-500"
                            }`}
                          >
                            {preset.description}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-zinc-800">
                      {aiMode === "edit"
                        ? "2. ¿Qué quieres editar o combinar en las imágenes?"
                        : "2. Describe la imagen que quieres crear"}
                    </label>
                    <textarea
                      rows={3}
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder={
                        aiMode === "edit"
                          ? "Ej: Agrega nubes rojas estilo Akatsuki detrás del carro y deja el fondo blanco limpio para camiseta..."
                          : "Ej: Guerrero anime samurai junto a un Toyota Supra rosa con cerezos, fondo limpio para estampar..."
                      }
                      className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white p-3 text-xs text-zinc-900 focus:border-zinc-950 focus:outline-none"
                    />
                    <p className="mt-1 text-[10px] text-zinc-500">
                      Tu descripción en español se traduce y optimiza automáticamente para generar arte limpio sin fondo de prenda listo para tu {product.shortName}.
                    </p>
                  </div>

                  {aiError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                      {aiError}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleGenerateAi}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-50"
                  >
                    <Wand2 className="h-4 w-4" />
                    {aiLoading
                      ? aiMode === "edit"
                        ? "Editando con FLUX.2 (4–8 s)..."
                        : "Generando imagen real (4–8 s)..."
                      : aiMode === "edit"
                        ? "Editar / Combinar y aplicar al lienzo"
                        : "Generar imagen real y aplicar"}
                  </button>

                  {/* Session AI Generation History */}
                  {aiHistory.length > 0 && (
                    <div className="pt-2 border-t border-zinc-200">
                      <p className="text-[11px] font-bold text-zinc-700">
                        Variaciones generadas en esta sesión
                      </p>
                      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                        {aiHistory.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              setImageLayer((prev) => ({
                                ...prev,
                                src: item.src,
                                visible: true,
                              }))
                            }
                            title={item.prompt}
                            className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-zinc-300 bg-white hover:border-orange-600"
                          >
                            <img
                              src={item.src}
                              alt={item.prompt}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: TALLA, PREPRENSA & CARRITO */}
              {activeTab === "pedido" && (
                <div className="space-y-5">
                  {/* Size Selector */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-zinc-900">
                        Talla / Presentación
                      </label>
                      <button
                        type="button"
                        onClick={() => setSizeGuideOpen(true)}
                        className="text-xs font-semibold text-orange-600 underline"
                      >
                        Ver tabla en cm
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
                              ? "border-zinc-950 bg-zinc-950 text-white"
                              : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-zinc-600">
                      {sizeOption.fitNote} · Stock disponible:{" "}
                      <strong className="text-emerald-700">
                        {sizeOption.stockAvailable} uds
                      </strong>
                    </p>
                  </div>

                  {/* Quantity & Volume Tier */}
                  <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-900">
                        Cantidad (descuento automático)
                      </span>
                      <span className="rounded-full bg-orange-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-orange-800">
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
                      <span className="font-mono text-lg font-bold text-zinc-950">
                        {formatCop(pricing.subtotalCop)}
                      </span>
                    </div>
                  </div>

                  {/* DPI Warning & Prepress Export (Principle #2) */}
                  <div className="rounded-2xl border border-zinc-200 p-4">
                    <p className="text-xs font-bold text-zinc-950">
                      Salidas Separadas (Vista Cliente vs. Preprensa)
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-600">
                      {dpiReport.recommendation}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={handleDownloadMockup}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-[11px] font-bold text-zinc-800 hover:border-zinc-950"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Mockup (preview_url)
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
                      {showJsonInspector ? "Ocultar" : "Inspeccionar"} contrato design_json v1
                    </button>

                    {showJsonInspector && (
                      <pre className="mt-2 max-h-44 overflow-auto rounded-xl bg-zinc-950 p-3 font-mono text-[10px] text-emerald-300">
                        {JSON.stringify(designJson, null, 2)}
                      </pre>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Persistent Bottom Action Bar (Always reachable on Mobile & Desktop) */}
            <div className="border-t border-zinc-200 bg-zinc-50 p-4">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-zinc-600">
                    {product.shortName} · Talla {sizeOption.label} ({quantity} u)
                  </span>
                </div>
                <span className="font-mono text-base font-bold text-zinc-950">
                  {formatCop(pricing.subtotalCop)}
                </span>
              </div>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleAddToCart}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:opacity-60"
              >
                <ShoppingBag className="h-4 w-4 text-orange-400" />
                {busyAction === "cart"
                  ? "Renderizando vista previa..."
                  : "Agregar diseño al carrito"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Size Guide Modal */}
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
