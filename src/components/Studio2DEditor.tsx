"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  AlignCenterHorizontal,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Grid,
  ImagePlus,
  Layers,
  Lock,
  Redo2,
  RotateCw,
  Ruler,
  Shapes,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Unlock,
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
  type DesignLayer,
  type ImageLayer,
  type ShapeLayer,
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
  applyStickerOutlineDataUrl,
  buildShapeDataUrl,
  CANVA_SHAPE_PRESETS,
  CANVA_TEXT_PRESETS,
  getCssClipPathForMask,
  IMAGE_FILTER_PRESETS,
  IMAGE_MASK_PRESETS,
  removeBackgroundWithAiBrowser,
  removeDarkBackgroundDataUrl,
  removeWhiteBackgroundDataUrl,
  type CanvaShapePreset,
  type TextStylePreset,
} from "@/lib/canva-elements";
import {
  renderMockupPreviewDataUrl,
  renderPrepressAssetDataUrl,
} from "@/lib/prepress-renderer";
import { useCart } from "@/context/CartContext";
import { SizeGuideModal } from "@/components/SizeGuideModal";

type ViewMode = "cliente" | "plantilla";
type EditorTab = "plantillas" | "elementos" | "editar" | "ia" | "pedido";

const SWATCH_COLORS = [
  "#09090B",
  "#FFFFFF",
  "#DC2626",
  "#EA580C",
  "#D97706",
  "#15803D",
  "#1E3A5F",
  "#BE185D",
  "#7C3AED",
  "#06B6D4",
];

const FONT_CLASS_MAP: Record<TextLayer["fontFamily"], string> = {
  display: "font-display font-bold",
  sans: "font-sans font-bold",
  serif: "font-serif font-bold",
  mono: "font-mono font-bold",
  street: "font-black tracking-tight",
};

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function createInitialLayers(
  tpl: (typeof DESIGN_TEMPLATES)[number],
  isCurvedBlank: boolean,
  defaultCurve: number
): DesignLayer[] {
  const imgLayer: ImageLayer = {
    id: "layer-art-1",
    type: "image",
    name: tpl.title,
    src: tpl.artworkSrc,
    naturalWidth: tpl.naturalWidth,
    naturalHeight: tpl.naturalHeight,
    x: 50,
    y: 45,
    scale: 0.9,
    rotation: 0,
    opacity: 0.96,
    blendMode: "multiply",
    flipX: false,
    flipY: false,
    brightness: 100,
    contrast: 100,
    saturate: 100,
    grayscale: 0,
    sepia: 0,
    maskShape: "none",
    visible: true,
    locked: false,
  };

  const txtLayer: TextLayer = {
    id: "layer-text-1",
    type: "text",
    name: "Texto principal",
    text: tpl.defaultText,
    fontFamily: tpl.defaultFontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: tpl.defaultTextColor,
    strokeColor: "#FFFFFF",
    strokeWidth: 0,
    curveAmount: isCurvedBlank ? defaultCurve : tpl.defaultCurveAmount,
    letterSpacing: 1.5,
    uppercase: true,
    x: 50,
    y: 86,
    scale: 1,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
  };

  return [imgLayer, txtLayer];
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
    initialTabParam === "ia" ? "ia" : "elementos"
  );
  const [templateFilter, setTemplateFilter] = useState<CategorySlug | "all">(
    "all"
  );
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [showJsonInspector, setShowJsonInspector] = useState(false);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(
    initialTemplate.id
  );

  // Multi-layer stack + Undo/Redo history (Canva-grade!)
  const [layers, setLayers] = useState<DesignLayer[]>(() =>
    createInitialLayers(
      initialTemplate,
      initialBlank.productType === "mug" || initialBlank.productType === "gorra",
      initialBlank.defaultCurveAmount
    )
  );
  const [pastHistory, setPastHistory] = useState<DesignLayer[][]>([]);
  const [futureHistory, setFutureHistory] = useState<DesignLayer[][]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(
    "layer-art-1"
  );
  const [snapGuides, setSnapGuides] = useState<{ x: boolean; y: boolean }>({
    x: false,
    y: false,
  });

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

  // Export & feedback
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [bgAiProgress, setBgAiProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Direct Canvas Pointer Interaction (Move / Resize / Rotate)
  const printBoxRef = useRef<HTMLDivElement | null>(null);
  const interactionRef = useRef<{
    kind: "move" | "resize" | "rotate";
    layerId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origScale: number;
    origRotation: number;
    centerClientX: number;
    centerClientY: number;
    startAngleRad: number;
    snapshotBefore: DesignLayer[];
    changed: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/ai-design")
      .then((r) => r.json())
      .then((status: AiEngineStatus) => {
        if (active) setAiEngineStatus(status);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // History helpers
  const commitLayers = useCallback(
    (updater: (prev: DesignLayer[]) => DesignLayer[]) => {
      setLayers((prev) => {
        const next = updater(prev);
        setPastHistory((h) => [...h.slice(-29), prev]);
        setFutureHistory([]);
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setPastHistory((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setFutureHistory((f) => [layers, ...f.slice(0, 29)]);
      setLayers(previous);
      return past.slice(0, -1);
    });
  }, [layers]);

  const handleRedo = useCallback(() => {
    setFutureHistory((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setPastHistory((p) => [...p.slice(-29), layers]);
      setLayers(next);
      return future.slice(1);
    });
  }, [layers]);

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

  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) ?? null,
    [layers, selectedLayerId]
  );

  // Find active reference image for AI Edit mode
  const primaryImageLayer = useMemo(() => {
    if (selectedLayer?.type === "image") return selectedLayer;
    return layers.find((l): l is ImageLayer => l.type === "image") ?? null;
  }, [layers, selectedLayer]);

  // Live DPI Semaphore across ALL visible image layers (takes the strictest/lowest DPI)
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
          "Solo elementos vectoriales y texto: nitidez infinita a 300 DPI.",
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
      const report = calculateEffectiveDpi({
        naturalWidthPx: img.naturalWidth,
        naturalHeightPx: img.naturalHeight,
        printWidthMm: printSpec.widthMm,
        printHeightMm: printSpec.heightMm,
        layerScale: img.scale,
      });
      if (report.effectiveDpi < worst.effectiveDpi) worst = report;
    }
    return worst;
  }, [layers, printSpec]);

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
      layers,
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
    layers,
    aiMeta,
  ]);

  // Layer mutation helpers
  const updateLayer = useCallback(
    (id: string, patch: Partial<DesignLayer>, recordHistory = false) => {
      const apply = (prev: DesignLayer[]) =>
        prev.map((layer) =>
          layer.id === id ? ({ ...layer, ...patch } as DesignLayer) : layer
        );
      if (recordHistory) {
        commitLayers(apply);
      } else {
        setLayers(apply);
      }
    },
    [commitLayers]
  );

  const deleteLayer = useCallback(
    (id: string) => {
      commitLayers((prev) => prev.filter((l) => l.id !== id));
      if (selectedLayerId === id) setSelectedLayerId(null);
      setStatusMessage("Capa eliminada (puedes deshacer con Ctrl+Z).");
    },
    [commitLayers, selectedLayerId]
  );

  const duplicateLayer = useCallback(
    (id: string) => {
      const target = layers.find((l) => l.id === id);
      if (!target) return;
      const copy: DesignLayer = {
        ...target,
        id: uid(target.type),
        name: `${target.name} (copia)`,
        x: Math.min(90, target.x + 6),
        y: Math.min(90, target.y + 6),
        locked: false,
      };
      commitLayers((prev) => [...prev, copy]);
      setSelectedLayerId(copy.id);
      setStatusMessage(`Capa "${target.name}" duplicada.`);
    },
    [layers, commitLayers]
  );

  const moveLayerOrder = useCallback(
    (id: string, direction: "up" | "down") => {
      commitLayers((prev) => {
        const idx = prev.findIndex((l) => l.id === id);
        if (idx === -1) return prev;
        const swapIdx = direction === "up" ? idx + 1 : idx - 1;
        if (swapIdx < 0 || swapIdx >= prev.length) return prev;
        const next = [...prev];
        [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
        return next;
      });
    },
    [commitLayers]
  );

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Delete)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      } else if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedLayer &&
        !selectedLayer.locked
      ) {
        e.preventDefault();
        deleteLayer(selectedLayer.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo, selectedLayer, deleteLayer]);

  // Add new Canva elements (Shapes, Text Presets, Uploaded Images)
  const handleAddShape = (preset: CanvaShapePreset) => {
    const newShape: ShapeLayer = {
      id: uid("shape"),
      type: "shape",
      name: preset.name,
      shapeKind: preset.kind,
      fill: preset.defaultFill,
      stroke: preset.defaultStroke,
      strokeWidth: 5,
      x: 50,
      y: 50,
      scale: 0.55,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
    };
    commitLayers((prev) => [...prev, newShape]);
    setSelectedLayerId(newShape.id);
    setActiveTab("editar");
    setStatusMessage(`Elemento "${preset.name}" agregado al lienzo.`);
  };

  const handleAddTextPreset = (preset: TextStylePreset) => {
    const newText: TextLayer = {
      id: uid("txt"),
      type: "text",
      name: preset.label,
      text: preset.patch.text ?? "TU TEXTO",
      fontFamily: preset.patch.fontFamily ?? "display",
      fontSize: preset.patch.fontSize ?? 18,
      fontWeight: preset.patch.fontWeight ?? "800",
      color: colorVariant.isDarkBlank ? "#FFFFFF" : "#09090B",
      strokeColor: colorVariant.isDarkBlank ? "#09090B" : "#FFFFFF",
      strokeWidth: 0,
      curveAmount: preset.patch.curveAmount ?? 0,
      letterSpacing: preset.patch.letterSpacing ?? 1.5,
      uppercase: preset.patch.uppercase ?? true,
      x: 50,
      y: 22,
      scale: 1,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
    };
    commitLayers((prev) => [...prev, newText]);
    setSelectedLayerId(newText.id);
    setActiveTab("editar");
    setStatusMessage(`Texto "${preset.label}" agregado.`);
  };

  const handleFileUploadLayer = (
    e: React.ChangeEvent<HTMLInputElement>,
    replaceSelected = false
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const probe = new Image();
      probe.onload = () => {
        setActiveTemplateId(null);
        if (replaceSelected && selectedLayer?.type === "image") {
          updateLayer(
            selectedLayer.id,
            {
              name: file.name,
              src: dataUrl,
              naturalWidth: probe.naturalWidth,
              naturalHeight: probe.naturalHeight,
            },
            true
          );
          setStatusMessage(`Imagen reemplazada por "${file.name}".`);
        } else {
          const newImg: ImageLayer = {
            id: uid("img"),
            type: "image",
            name: file.name,
            src: dataUrl,
            naturalWidth: probe.naturalWidth,
            naturalHeight: probe.naturalHeight,
            x: 50,
            y: 50,
            scale: 0.78,
            rotation: 0,
            opacity: 1,
            blendMode: colorVariant.isDarkBlank ? "normal" : "multiply",
            flipX: false,
            flipY: false,
            brightness: 100,
            contrast: 100,
            saturate: 100,
            grayscale: 0,
            sepia: 0,
            maskShape: "none",
            visible: true,
            locked: false,
          };
          commitLayers((prev) => [...prev, newImg]);
          setSelectedLayerId(newImg.id);
          setActiveTab("editar");
          setStatusMessage(
            `Nueva capa "${file.name}" (${probe.naturalWidth}×${probe.naturalHeight} px) agregada.`
          );
        }
      };
      probe.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRemoveBgAi = async (layer: ImageLayer) => {
    setBusyAction("bg-ai");
    setBgAiProgress(5);
    setStatusMessage(
      "Cargando motor IA local en tu navegador para recortar el fondo de la foto..."
    );
    try {
      const cleaned = await removeBackgroundWithAiBrowser(
        layer.src,
        (pct) => setBgAiProgress(pct)
      );
      updateLayer(
        layer.id,
        {
          src: cleaned.dataUrl,
          naturalWidth: cleaned.width,
          naturalHeight: cleaned.height,
          blendMode: "normal",
        },
        true
      );
      setStatusMessage(
        "Fondo eliminado con IA (PNG transparente real listo para camisetas claras, oscuras y mugs)."
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "No se pudo recortar el fondo.";
      setStatusMessage(`Error al quitar fondo con IA: ${msg}`);
    } finally {
      setBusyAction(null);
      setBgAiProgress(0);
    }
  };

  const handleRemoveWhiteBg = async (layer: ImageLayer) => {
    setBusyAction("bg-remove");
    try {
      const cleaned = await removeWhiteBackgroundDataUrl(layer.src);
      updateLayer(
        layer.id,
        {
          src: cleaned.dataUrl,
          naturalWidth: cleaned.width,
          naturalHeight: cleaned.height,
          blendMode: "normal",
        },
        true
      );
      setStatusMessage(
        "Fondo blanco eliminado (PNG transparente listo para prendas oscuras y DTF)."
      );
    } catch {
      setStatusMessage("No se pudo procesar el fondo blanco de esta imagen.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveDarkBg = async (layer: ImageLayer) => {
    setBusyAction("bg-dark");
    try {
      const cleaned = await removeDarkBackgroundDataUrl(layer.src);
      updateLayer(
        layer.id,
        {
          src: cleaned.dataUrl,
          naturalWidth: cleaned.width,
          naturalHeight: cleaned.height,
          blendMode: "normal",
        },
        true
      );
      setStatusMessage(
        "Fondo negro eliminado (PNG transparente listo para camisetas blancas y mugs)."
      );
    } catch {
      setStatusMessage("No se pudo procesar el fondo oscuro de esta imagen.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleStickerOutline = async (layer: ImageLayer) => {
    setBusyAction("sticker-outline");
    try {
      const outlined = await applyStickerOutlineDataUrl(layer.src, "#FFFFFF", 14);
      updateLayer(
        layer.id,
        {
          src: outlined.dataUrl,
          naturalWidth: outlined.width,
          naturalHeight: outlined.height,
          blendMode: "normal",
        },
        true
      );
      setStatusMessage("Contorno sticker blanco aplicado alrededor del recorte.");
    } catch {
      setStatusMessage("No se pudo aplicar el contorno sticker.");
    } finally {
      setBusyAction(null);
    }
  };

  // Blank & Template handlers
  const handleSelectBlank = (nextBlankId: string) => {
    const next = getBlankById(nextBlankId);
    setBlankId(next.id);
    setColorId(next.colors[0].id);
    setSizeCode(
      next.sizes.find((s) => s.code === "M")?.code ?? next.sizes[0].code
    );
  };

  const handleApplyTemplate = (tplId: string, appendAsLayer = false) => {
    const tpl = getTemplateById(tplId);
    if (!tpl) return;

    if (appendAsLayer) {
      const addedImg: ImageLayer = {
        id: uid("tpl"),
        type: "image",
        name: tpl.title,
        src: tpl.artworkSrc,
        naturalWidth: tpl.naturalWidth,
        naturalHeight: tpl.naturalHeight,
        x: 50,
        y: 50,
        scale: 0.72,
        rotation: 0,
        opacity: 0.96,
        blendMode: colorVariant.isDarkBlank ? "normal" : "multiply",
        flipX: false,
        flipY: false,
        brightness: 100,
        contrast: 100,
        saturate: 100,
        grayscale: 0,
        sepia: 0,
        maskShape: "none",
        visible: true,
        locked: false,
      };
      commitLayers((prev) => [...prev, addedImg]);
      setSelectedLayerId(addedImg.id);
      setStatusMessage(`"${tpl.title}" agregado como nueva capa sobre tu diseño.`);
      return;
    }

    setActiveTemplateId(tpl.id);
    setAiMeta(null);
    const nextLayers = createInitialLayers(
      tpl,
      product.productType === "mug" || product.productType === "gorra",
      product.defaultCurveAmount
    );
    if (colorVariant.isDarkBlank && nextLayers[1]?.type === "text") {
      nextLayers[1].color = "#FFFFFF";
    }
    commitLayers(() => nextLayers);
    setSelectedLayerId(nextLayers[0].id);
    setStatusMessage(`Plantilla "${tpl.title}" cargada.`);
  };

  // AI handlers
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
              id: uid("ref"),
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
      if (aiUseCanvasAsRef && primaryImageLayer?.src) {
        referenceImages.push(primaryImageLayer.src);
      }
      for (const ref of aiUploadedRefs) {
        if (referenceImages.length < 4) referenceImages.push(ref.dataUrl);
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
      const newAiLayer: ImageLayer = {
        id: uid("ai"),
        type: "image",
        name: `IA ${aiMode === "edit" ? "Edit" : "Gen"} · ${aiStyle}`,
        src: data.artworkSrc,
        naturalWidth: data.naturalWidth,
        naturalHeight: data.naturalHeight,
        x: 50,
        y: 47,
        scale: 0.9,
        rotation: 0,
        opacity: 1,
        blendMode: colorVariant.isDarkBlank ? "normal" : "multiply",
        flipX: false,
        flipY: false,
        brightness: 100,
        contrast: 100,
        saturate: 100,
        grayscale: 0,
        sepia: 0,
        maskShape: "none",
        visible: true,
        locked: false,
      };
      commitLayers((prev) => [...prev, newAiLayer]);
      setSelectedLayerId(newAiLayer.id);
      setAiHistory((prev) =>
        [
          {
            id: uid("hist"),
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
        `Arte IA (${data.provider} · ${data.naturalWidth}×${data.naturalHeight} px) agregado como nueva capa editable.`
      );
    } catch {
      setAiError("Error de conexión con el Estudio IA.");
    } finally {
      setAiLoading(false);
    }
  };

  // Direct Canvas Pointer Interactions (Move / Resize Handle / Rotate Handle)
  const startInteraction = (
    e: React.PointerEvent,
    layer: DesignLayer,
    kind: "move" | "resize" | "rotate"
  ) => {
    e.stopPropagation();
    setSelectedLayerId(layer.id);
    if (layer.locked || !printBoxRef.current) return;

    const rect = printBoxRef.current.getBoundingClientRect();
    const centerClientX = rect.left + (layer.x / 100) * rect.width;
    const centerClientY = rect.top + (layer.y / 100) * rect.height;
    const startAngleRad = Math.atan2(
      e.clientY - centerClientY,
      e.clientX - centerClientX
    );

    interactionRef.current = {
      kind,
      layerId: layer.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: layer.x,
      origY: layer.y,
      origScale: layer.scale,
      origRotation: layer.rotation,
      centerClientX,
      centerClientY,
      startAngleRad,
      snapshotBefore: layers,
      changed: false,
    };

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleStagePointerMove = (e: React.PointerEvent) => {
    const active = interactionRef.current;
    if (!active || !printBoxRef.current) return;

    const rect = printBoxRef.current.getBoundingClientRect();
    active.changed = true;

    if (active.kind === "move") {
      const dxPct = ((e.clientX - active.startClientX) / rect.width) * 100;
      const dyPct = ((e.clientY - active.startClientY) / rect.height) * 100;
      let nextX = Math.max(4, Math.min(96, Math.round(active.origX + dxPct)));
      let nextY = Math.max(4, Math.min(96, Math.round(active.origY + dyPct)));

      // Smart center snap (Canva magnetic guides)
      const snappedX = Math.abs(nextX - 50) <= 2;
      const snappedY = Math.abs(nextY - 50) <= 2;
      if (snappedX) nextX = 50;
      if (snappedY) nextY = 50;
      setSnapGuides({ x: snappedX, y: snappedY });

      updateLayer(active.layerId, { x: nextX, y: nextY });
      return;
    }

    if (active.kind === "resize") {
      const startDist = Math.max(
        18,
        Math.hypot(
          active.startClientX - active.centerClientX,
          active.startClientY - active.centerClientY
        )
      );
      const currDist = Math.max(
        10,
        Math.hypot(
          e.clientX - active.centerClientX,
          e.clientY - active.centerClientY
        )
      );
      const nextScale = Number(
        Math.max(0.2, Math.min(2.4, active.origScale * (currDist / startDist))).toFixed(2)
      );
      updateLayer(active.layerId, { scale: nextScale });
      return;
    }

    if (active.kind === "rotate") {
      const currAngle = Math.atan2(
        e.clientY - active.centerClientY,
        e.clientX - active.centerClientX
      );
      const deltaDeg = ((currAngle - active.startAngleRad) * 180) / Math.PI;
      let nextRot = Math.round(active.origRotation + deltaDeg);
      while (nextRot > 180) nextRot -= 360;
      while (nextRot < -180) nextRot += 360;
      // Snap near 0°, 90°, -90°
      if (Math.abs(nextRot) <= 4) nextRot = 0;
      updateLayer(active.layerId, { rotation: nextRot });
    }
  };

  const handleStagePointerUp = () => {
    const active = interactionRef.current;
    if (active?.changed) {
      setPastHistory((h) => [...h.slice(-29), active.snapshotBefore]);
      setFutureHistory([]);
    }
    interactionRef.current = null;
    setSnapGuides({ x: false, y: false });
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

  const renderLiveTextSvg = (layer: TextLayer) => {
    if (!layer.text.trim()) return null;
    const displayContent = layer.uppercase
      ? layer.text.toUpperCase()
      : layer.text;

    const computedSize = Math.max(
      11,
      Math.min(
        layer.fontSize * layer.scale,
        Math.floor(270 / Math.max(8, displayContent.length * 0.62))
      )
    );

    if (Math.abs(layer.curveAmount) < 3) {
      return (
        <svg
          viewBox="0 0 320 60"
          className="w-full overflow-visible pointer-events-none select-none"
          style={{ opacity: layer.opacity }}
        >
          <text
            x="160"
            y="36"
            textAnchor="middle"
            fill={layer.color}
            fontSize={computedSize}
            fontWeight={layer.fontWeight}
            letterSpacing={layer.letterSpacing}
            stroke={layer.strokeWidth > 0 ? layer.strokeColor : "none"}
            strokeWidth={layer.strokeWidth * 0.4}
            className={FONT_CLASS_MAP[layer.fontFamily]}
          >
            {displayContent}
          </text>
        </svg>
      );
    }

    const sagitta = (layer.curveAmount / 100) * 58;
    const pathId = `curve-${layer.id}`;
    const pathD = `M 16,78 Q 160,${78 - sagitta} 304,78`;

    return (
      <svg
        viewBox="0 0 320 140"
        className="w-full overflow-visible pointer-events-none select-none"
        style={{ opacity: layer.opacity }}
      >
        <defs>
          <path id={pathId} d={pathD} fill="none" />
        </defs>
        <text
          fill={layer.color}
          fontSize={computedSize}
          fontWeight={layer.fontWeight}
          letterSpacing={layer.letterSpacing}
          stroke={layer.strokeWidth > 0 ? layer.strokeColor : "none"}
          strokeWidth={layer.strokeWidth * 0.4}
          className={FONT_CLASS_MAP[layer.fontFamily]}
        >
          <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
            {displayContent}
          </textPath>
        </text>
      </svg>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 lg:px-8">
      {/* TOP BAR: Blank Switcher + Undo/Redo + View Mode + DPI */}
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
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

        {/* Right Controls: Undo/Redo + Vista Cliente/Plantilla + DPI */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-zinc-50 p-1">
            <button
              type="button"
              disabled={pastHistory.length === 0}
              onClick={handleUndo}
              title="Deshacer (Ctrl+Z)"
              aria-label="Deshacer"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-700 hover:bg-white disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={futureHistory.length === 0}
              onClick={handleRedo}
              title="Rehacer (Ctrl+Y)"
              aria-label="Rehacer"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-700 hover:bg-white disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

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
              Preprensa
            </button>
          </div>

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

      {/* MAIN WORKBENCH */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: Interactive Canva-Style 2D Canvas */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-zinc-200 bg-white p-3.5 shadow-sm sm:p-5">
            {/* Contextual Floating Canva Toolbar for Selected Layer */}
            <div className="mb-3 flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-1.5 text-xs">
              {selectedLayer ? (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="rounded-md bg-orange-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-orange-800">
                      {selectedLayer.type}
                    </span>
                    <span className="truncate font-bold text-zinc-900">
                      {selectedLayer.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateLayer(selectedLayer.id, { x: 50, y: 50 }, true)
                      }
                      title="Centrar en área imprimible"
                      className="rounded-lg p-1.5 text-zinc-700 hover:bg-white hover:text-zinc-950"
                    >
                      <AlignCenterHorizontal className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLayerOrder(selectedLayer.id, "up")}
                      title="Traer al frente"
                      className="rounded-lg p-1.5 text-zinc-700 hover:bg-white hover:text-zinc-950"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLayerOrder(selectedLayer.id, "down")}
                      title="Enviar atrás"
                      className="rounded-lg p-1.5 text-zinc-700 hover:bg-white hover:text-zinc-950"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateLayer(selectedLayer.id)}
                      title="Duplicar capa"
                      className="rounded-lg p-1.5 text-zinc-700 hover:bg-white hover:text-zinc-950"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateLayer(
                          selectedLayer.id,
                          { locked: !selectedLayer.locked },
                          true
                        )
                      }
                      title={selectedLayer.locked ? "Desbloquear" : "Bloquear capa"}
                      className={`rounded-lg p-1.5 ${
                        selectedLayer.locked
                          ? "bg-amber-100 text-amber-800"
                          : "text-zinc-700 hover:bg-white"
                      }`}
                    >
                      {selectedLayer.locked ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={selectedLayer.locked}
                      onClick={() => deleteLayer(selectedLayer.id)}
                      title="Eliminar capa (Supr)"
                      className="rounded-lg p-1.5 text-zinc-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex w-full items-center justify-between text-zinc-500">
                  <span className="font-display font-bold text-zinc-900">
                    {product.name} · Talla {sizeOption.label}
                  </span>
                  <span className="font-mono text-[11px]">
                    Toca cualquier capa para mover, rotar o redimensionar
                  </span>
                </div>
              )}
            </div>

            {/* Interactive Canvas Stage */}
            <div
              onPointerDown={() => setSelectedLayerId(null)}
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
                <div
                  className="h-full w-full"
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

              {/* Printable Zone Container */}
              <div
                ref={printBoxRef}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                className={`absolute overflow-hidden transition-colors ${
                  viewMode === "plantilla"
                    ? "inset-[12%] border-2 border-red-400/90 bg-white/95 shadow-2xl"
                    : "border border-dashed border-orange-500/50 hover:border-orange-600"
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
                {/* Canva Magnetic Center Snap Guides */}
                {snapGuides.x && (
                  <div className="pointer-events-none absolute bottom-0 left-1/2 top-0 z-30 w-px -translate-x-1/2 bg-fuchsia-500" />
                )}
                {snapGuides.y && (
                  <div className="pointer-events-none absolute left-0 right-0 top-1/2 z-30 h-px -translate-y-1/2 bg-fuchsia-500" />
                )}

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

                {/* ALL DESIGN LAYERS IN Z-ORDER */}
                {layers.map((layer) => {
                  if (!layer.visible) return null;
                  const isSelected = selectedLayerId === layer.id;

                  const baseBoxStyle: React.CSSProperties =
                    layer.type === "image"
                      ? {
                          left: `${layer.x}%`,
                          top: `${layer.y}%`,
                          width: `${86 * layer.scale}%`,
                          height: `${86 * layer.scale}%`,
                          transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                          opacity: layer.opacity,
                          mixBlendMode:
                            viewMode === "plantilla"
                              ? "normal"
                              : colorVariant.isDarkBlank
                                ? "normal"
                                : layer.blendMode,
                        }
                      : layer.type === "shape"
                        ? {
                            left: `${layer.x}%`,
                            top: `${layer.y}%`,
                            width: `${65 * layer.scale}%`,
                            height: `${65 * layer.scale}%`,
                            transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                            opacity: layer.opacity,
                            mixBlendMode:
                              viewMode === "plantilla"
                                ? "normal"
                                : colorVariant.isDarkBlank
                                  ? "normal"
                                  : "multiply",
                          }
                        : {
                            left: `${layer.x}%`,
                            top: `${layer.y}%`,
                            width: "92%",
                            transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                          };

                  return (
                    <div
                      key={layer.id}
                      onPointerDown={(e) => startInteraction(e, layer, "move")}
                      className={`absolute touch-none select-none ${
                        layer.locked
                          ? "cursor-not-allowed"
                          : "cursor-grab active:cursor-grabbing"
                      } ${
                        isSelected
                          ? "z-20 ring-2 ring-sky-500 ring-offset-1 ring-offset-transparent"
                          : ""
                      }`}
                      style={baseBoxStyle}
                    >
                      {layer.type === "image" && (
                        <img
                          src={layer.src}
                          alt={layer.name}
                          draggable={false}
                          className="h-full w-full object-contain pointer-events-none"
                          style={{
                            transform: `scaleX(${layer.flipX ? -1 : 1}) scaleY(${
                              layer.flipY ? -1 : 1
                            })`,
                            filter: `brightness(${layer.brightness}%) contrast(${layer.contrast}%) saturate(${layer.saturate}%) grayscale(${layer.grayscale ?? 0}%) sepia(${layer.sepia ?? 0}%)`,
                            clipPath: getCssClipPathForMask(layer.maskShape),
                          }}
                        />
                      )}

                      {layer.type === "shape" && (
                        <img
                          src={buildShapeDataUrl(layer)}
                          alt={layer.name}
                          draggable={false}
                          className="h-full w-full object-contain pointer-events-none"
                        />
                      )}

                      {layer.type === "text" && renderLiveTextSvg(layer)}

                      {/* Direct Canva Resize & Rotate Handles on Selected Unlocked Layer */}
                      {isSelected && !layer.locked && (
                        <>
                          {/* Top Rotate Handle */}
                          <button
                            type="button"
                            aria-label="Rotar capa"
                            onPointerDown={(e) =>
                              startInteraction(e, layer, "rotate")
                            }
                            className="absolute -top-6 left-1/2 flex h-5 w-5 -translate-x-1/2 cursor-alias items-center justify-center rounded-full border border-sky-500 bg-white text-sky-600 shadow-sm hover:bg-sky-500 hover:text-white"
                          >
                            <RotateCw className="h-3 w-3" />
                          </button>

                          {/* Bottom-Right Resize Handle */}
                          <div
                            role="slider"
                            aria-label="Redimensionar capa"
                            aria-valuenow={Math.round(layer.scale * 100)}
                            onPointerDown={(e) =>
                              startInteraction(e, layer, "resize")
                            }
                            className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-sky-500 shadow-md hover:scale-125"
                          />
                        </>
                      )}
                    </div>
                  );
                })}

                {/* Cylindrical lighting reflection in Vista Cliente */}
                {viewMode === "cliente" &&
                  product.mockupPrintBox.cylindricalCurve && (
                    <div
                      className="pointer-events-none absolute inset-0 z-30"
                      style={{
                        background:
                          "linear-gradient(90deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.22) 18%, rgba(255,255,255,0.02) 52%, rgba(0,0,0,0.18) 100%)",
                      }}
                    />
                  )}
              </div>
            </div>

            {/* Bottom Swatches + Size Guide */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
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
                Guía de Tallas ({printSpec.widthMm / 10}×{printSpec.heightMm / 10}{" "}
                cm)
              </button>
            </div>

            {statusMessage && (
              <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-medium text-zinc-700">
                {statusMessage}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: 5-Tab Canva Studio Panel */}
        <div className="lg:col-span-5">
          <div className="flex flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">
            {/* Tabs Header */}
            <div className="grid grid-cols-5 border-b border-zinc-200 bg-zinc-50 p-1.5">
              {[
                { id: "elementos" as const, label: "Elementos", icon: Shapes },
                { id: "editar" as const, label: "Capas", icon: SlidersHorizontal },
                { id: "plantillas" as const, label: "Plantillas", icon: Layers },
                { id: "ia" as const, label: "IA", icon: Sparkles },
                { id: "pedido" as const, label: "Talla", icon: ShoppingBag },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-bold transition ${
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

            {/* Panel Content */}
            <div className="max-h-[680px] overflow-y-auto p-5">
              {/* TAB 1: ELEMENTOS TIPO CANVA (SUBIR, TEXTOS, STICKERS/FORMAS) */}
              {activeTab === "elementos" && (
                <div className="space-y-5">
                  {/* Upload Image as New Layer */}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                      1. Sube tus imágenes (Multi-capa)
                    </p>
                    <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-3.5 text-xs font-bold text-zinc-900 transition hover:border-orange-500 hover:bg-orange-50/40">
                      <ImagePlus className="h-4 w-4 text-orange-600" />
                      Agregar foto / logo PNG o JPG al lienzo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={(e) => handleFileUploadLayer(e, false)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Quick Text Presets */}
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-800">
                      <Type className="h-3.5 w-3.5 text-orange-600" />
                      2. Agregar texto estilizado
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {CANVA_TEXT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleAddTextPreset(preset)}
                          className="rounded-xl border border-zinc-200 bg-white p-2.5 text-left transition hover:border-zinc-950 hover:shadow-xs"
                        >
                          <p className="text-[10px] font-semibold text-zinc-500">
                            + {preset.label}
                          </p>
                          <p
                            className={`mt-0.5 truncate text-xs text-zinc-950 ${
                              FONT_CLASS_MAP[
                                preset.patch.fontFamily ?? "display"
                              ]
                            }`}
                          >
                            {preset.sample}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Vector Shapes & Stickers Library */}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                      3. Stickers, Escudos y Formas Vectoriales (300 DPI)
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      Haz clic en cualquier elemento para añadirlo al lienzo y editar sus colores.
                    </p>
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      {CANVA_SHAPE_PRESETS.map((shape) => (
                        <button
                          key={shape.kind}
                          type="button"
                          onClick={() => handleAddShape(shape)}
                          className="group flex flex-col items-center rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5 text-center transition hover:border-zinc-950 hover:bg-white"
                        >
                          <img
                            src={buildShapeDataUrl({
                              shapeKind: shape.kind,
                              fill: shape.defaultFill,
                              stroke: shape.defaultStroke,
                              strokeWidth: 6,
                            })}
                            alt={shape.name}
                            className="h-11 w-11 object-contain transition group-hover:scale-110"
                          />
                          <span className="mt-1.5 line-clamp-1 text-[10px] font-bold text-zinc-800">
                            {shape.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: EDITOR DE CAPA SELECCIONADA + GESTOR DE CAPAS */}
              {activeTab === "editar" && (
                <div className="space-y-5">
                  {/* Selected Layer Properties Inspector */}
                  {selectedLayer ? (
                    <div className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
                          Propiedades · {selectedLayer.name}
                        </h3>
                        <span className="rounded bg-zinc-950 px-2 py-0.5 font-mono text-[10px] text-white">
                          {selectedLayer.type}
                        </span>
                      </div>

                      {/* IMAGE INSPECTOR */}
                      {selectedLayer.type === "image" && (
                        <div className="space-y-3">
                          {/* Primary AI Background Removal (Free in-browser ONNX) */}
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() => handleRemoveBgAi(selectedLayer)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-3 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-700 disabled:opacity-60"
                          >
                            <Sparkles className="h-4 w-4" />
                            {busyAction === "bg-ai"
                              ? `Quitando fondo con IA (${bgAiProgress}%)...`
                              : "Quitar fondo con IA (Cualquier foto · Gratis)"}
                          </button>

                          {busyAction === "bg-ai" && (
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
                              <div
                                className="h-full bg-orange-600 transition-all duration-300"
                                style={{ width: `${Math.max(8, bgAiProgress)}%` }}
                              />
                            </div>
                          )}

                          {/* Fast 1-click Chroma & Sticker tools */}
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() => handleRemoveWhiteBg(selectedLayer)}
                              className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-300 bg-white px-2 py-2 text-[10px] font-bold text-zinc-900 hover:border-zinc-950 disabled:opacity-50"
                            >
                              <Eraser className="h-3 w-3 text-orange-600" />
                              Sin blanco
                            </button>
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() => handleRemoveDarkBg(selectedLayer)}
                              className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-300 bg-white px-2 py-2 text-[10px] font-bold text-zinc-900 hover:border-zinc-950 disabled:opacity-50"
                            >
                              <Eraser className="h-3 w-3 text-zinc-700" />
                              Sin negro
                            </button>
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() => handleStickerOutline(selectedLayer)}
                              className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-300 bg-white px-2 py-2 text-[10px] font-bold text-zinc-900 hover:border-zinc-950 disabled:opacity-50"
                            >
                              <Wand2 className="h-3 w-3 text-sky-600" />
                              + Sticker
                            </button>
                          </div>

                          {/* Shape Masking / Crop */}
                          <div>
                            <span className="text-[11px] font-semibold text-zinc-600">
                              Recorte en forma (Máscara)
                            </span>
                            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                              {IMAGE_MASK_PRESETS.map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() =>
                                    updateLayer(
                                      selectedLayer.id,
                                      { maskShape: m.id },
                                      true
                                    )
                                  }
                                  className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold transition ${
                                    (selectedLayer.maskShape ?? "none") === m.id
                                      ? "border-zinc-950 bg-zinc-950 text-white"
                                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                                  }`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* 1-Click Color Filter Presets */}
                          <div>
                            <span className="text-[11px] font-semibold text-zinc-600">
                              Filtros rápidos de estampado
                            </span>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {IMAGE_FILTER_PRESETS.map((preset) => (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() =>
                                    updateLayer(
                                      selectedLayer.id,
                                      preset.values,
                                      true
                                    )
                                  }
                                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[10px] font-bold text-zinc-700 hover:border-zinc-950 hover:text-zinc-950"
                                >
                                  {preset.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateLayer(
                                  selectedLayer.id,
                                  { flipX: !selectedLayer.flipX },
                                  true
                                )
                              }
                              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-semibold ${
                                selectedLayer.flipX
                                  ? "border-zinc-950 bg-zinc-950 text-white"
                                  : "border-zinc-200 bg-white text-zinc-700"
                              }`}
                            >
                              <FlipHorizontal2 className="h-3.5 w-3.5" />
                              Voltear H
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateLayer(
                                  selectedLayer.id,
                                  { flipY: !selectedLayer.flipY },
                                  true
                                )
                              }
                              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-semibold ${
                                selectedLayer.flipY
                                  ? "border-zinc-950 bg-zinc-950 text-white"
                                  : "border-zinc-200 bg-white text-zinc-700"
                              }`}
                            >
                              <FlipVertical2 className="h-3.5 w-3.5" />
                              Voltear V
                            </button>
                            <label className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-zinc-700 hover:border-zinc-950">
                              <ImagePlus className="h-3.5 w-3.5" />
                              Cambiar
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                onChange={(e) => handleFileUploadLayer(e, true)}
                                className="hidden"
                              />
                            </label>
                          </div>

                          {/* Image Filters (Brightness, Contrast, Saturation) */}
                          <div className="grid grid-cols-3 gap-2 pt-1">
                            <div>
                              <span className="text-[10px] font-semibold text-zinc-600">
                                Brillo {selectedLayer.brightness}%
                              </span>
                              <input
                                type="range"
                                min={60}
                                max={150}
                                value={selectedLayer.brightness}
                                onChange={(e) =>
                                  updateLayer(selectedLayer.id, {
                                    brightness: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-orange-600"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] font-semibold text-zinc-600">
                                Contraste {selectedLayer.contrast}%
                              </span>
                              <input
                                type="range"
                                min={60}
                                max={150}
                                value={selectedLayer.contrast}
                                onChange={(e) =>
                                  updateLayer(selectedLayer.id, {
                                    contrast: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-orange-600"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] font-semibold text-zinc-600">
                                Color {selectedLayer.saturate}%
                              </span>
                              <input
                                type="range"
                                min={0}
                                max={180}
                                value={selectedLayer.saturate}
                                onChange={(e) =>
                                  updateLayer(selectedLayer.id, {
                                    saturate: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-orange-600"
                              />
                            </div>
                          </div>

                          {!colorVariant.isDarkBlank && (
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-zinc-600">
                                Fusión sobre prenda
                              </span>
                              <select
                                value={selectedLayer.blendMode}
                                onChange={(e) =>
                                  updateLayer(
                                    selectedLayer.id,
                                    { blendMode: e.target.value as BlendMode },
                                    true
                                  )
                                }
                                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold"
                              >
                                <option value="multiply">Multiply (Realista)</option>
                                <option value="normal">Normal (DTF sólido)</option>
                                <option value="darken">Darken</option>
                              </select>
                            </div>
                          )}
                        </div>
                      )}

                      {/* SHAPE INSPECTOR */}
                      {selectedLayer.type === "shape" && (
                        <div className="space-y-3">
                          <div>
                            <span className="text-[11px] font-semibold text-zinc-600">
                              Color de relleno
                            </span>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {SWATCH_COLORS.map((hex) => (
                                <button
                                  key={hex}
                                  type="button"
                                  onClick={() =>
                                    updateLayer(
                                      selectedLayer.id,
                                      { fill: hex },
                                      true
                                    )
                                  }
                                  className={`h-6 w-6 rounded-full border ${
                                    selectedLayer.fill.toLowerCase() ===
                                    hex.toLowerCase()
                                      ? "scale-110 border-orange-500 ring-2 ring-orange-500/30"
                                      : "border-zinc-300"
                                  }`}
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                              <input
                                type="color"
                                value={selectedLayer.fill}
                                onChange={(e) =>
                                  updateLayer(selectedLayer.id, {
                                    fill: e.target.value,
                                  })
                                }
                                className="h-6 w-8 cursor-pointer rounded border border-zinc-300"
                              />
                            </div>
                          </div>

                          <div>
                            <span className="text-[11px] font-semibold text-zinc-600">
                              Color de borde ({selectedLayer.strokeWidth}px)
                            </span>
                            <div className="mt-1.5 flex items-center gap-2">
                              <input
                                type="color"
                                value={selectedLayer.stroke}
                                onChange={(e) =>
                                  updateLayer(selectedLayer.id, {
                                    stroke: e.target.value,
                                  })
                                }
                                className="h-7 w-10 cursor-pointer rounded border border-zinc-300"
                              />
                              <input
                                type="range"
                                min={0}
                                max={14}
                                value={selectedLayer.strokeWidth}
                                onChange={(e) =>
                                  updateLayer(selectedLayer.id, {
                                    strokeWidth: Number(e.target.value),
                                  })
                                }
                                className="flex-1 accent-orange-600"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TEXT INSPECTOR */}
                      {selectedLayer.type === "text" && (
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={selectedLayer.text}
                            maxLength={80}
                            onChange={(e) =>
                              updateLayer(selectedLayer.id, {
                                text: e.target.value,
                              })
                            }
                            placeholder="Escribe tu texto aquí..."
                            className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-950 focus:border-zinc-950 focus:outline-none"
                          />

                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={selectedLayer.fontFamily}
                              onChange={(e) =>
                                updateLayer(
                                  selectedLayer.id,
                                  {
                                    fontFamily: e.target
                                      .value as TextLayer["fontFamily"],
                                  },
                                  true
                                )
                              }
                              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold"
                            >
                              <option value="display">Editorial Modern</option>
                              <option value="street">Streetwear Heavy</option>
                              <option value="serif">Clásica Serif</option>
                              <option value="mono">Técnica JDM Mono</option>
                              <option value="sans">Limpia Sans</option>
                            </select>

                            <div>
                              <div className="flex justify-between text-[10px] font-semibold text-zinc-600">
                                <span>Tamaño</span>
                                <span>{selectedLayer.fontSize}px</span>
                              </div>
                              <input
                                type="range"
                                min={12}
                                max={42}
                                value={selectedLayer.fontSize}
                                onChange={(e) =>
                                  updateLayer(selectedLayer.id, {
                                    fontSize: Number(e.target.value),
                                  })
                                }
                                className="mt-1.5 w-full accent-orange-600"
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px] font-semibold text-zinc-600">
                              <span>Curvatura de arco (Mugs / Gorras)</span>
                              <span className="font-mono">
                                {selectedLayer.curveAmount}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={-80}
                              max={80}
                              step={2}
                              value={selectedLayer.curveAmount}
                              onChange={(e) =>
                                updateLayer(selectedLayer.id, {
                                  curveAmount: Number(e.target.value),
                                })
                              }
                              className="w-full accent-orange-600"
                            />
                          </div>

                          <div>
                            <span className="text-[11px] font-semibold text-zinc-600">
                              Color de tinta
                            </span>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {SWATCH_COLORS.map((hex) => (
                                <button
                                  key={hex}
                                  type="button"
                                  onClick={() =>
                                    updateLayer(
                                      selectedLayer.id,
                                      { color: hex },
                                      true
                                    )
                                  }
                                  className={`h-6 w-6 rounded-full border ${
                                    selectedLayer.color.toLowerCase() ===
                                    hex.toLowerCase()
                                      ? "scale-110 border-orange-500 ring-2 ring-orange-500/30"
                                      : "border-zinc-300"
                                  }`}
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                              <input
                                type="color"
                                value={selectedLayer.color}
                                onChange={(e) =>
                                  updateLayer(selectedLayer.id, {
                                    color: e.target.value,
                                  })
                                }
                                className="h-6 w-8 cursor-pointer rounded border border-zinc-300"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Common Transform Sliders (Scale, Rotation, Opacity) */}
                      <div className="grid grid-cols-3 gap-2 border-t border-zinc-200 pt-3">
                        <div>
                          <span className="text-[10px] font-semibold text-zinc-600">
                            Escala {Math.round(selectedLayer.scale * 100)}%
                          </span>
                          <input
                            type="range"
                            min={0.2}
                            max={2}
                            step={0.02}
                            value={selectedLayer.scale}
                            onChange={(e) =>
                              updateLayer(selectedLayer.id, {
                                scale: Number(e.target.value),
                              })
                            }
                            className="w-full accent-orange-600"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] font-semibold text-zinc-600">
                            Giro {selectedLayer.rotation}°
                          </span>
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            value={selectedLayer.rotation}
                            onChange={(e) =>
                              updateLayer(selectedLayer.id, {
                                rotation: Number(e.target.value),
                              })
                            }
                            className="w-full accent-orange-600"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] font-semibold text-zinc-600">
                            Opac. {Math.round(selectedLayer.opacity * 100)}%
                          </span>
                          <input
                            type="range"
                            min={0.15}
                            max={1}
                            step={0.05}
                            value={selectedLayer.opacity}
                            onChange={(e) =>
                              updateLayer(selectedLayer.id, {
                                opacity: Number(e.target.value),
                              })
                            }
                            className="w-full accent-orange-600"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-4 text-center text-xs text-zinc-500">
                      Selecciona una capa en el lienzo o en la lista de abajo para editarla.
                    </div>
                  )}

                  {/* VISUAL LAYER STACK (Top layer first, Canva/Photoshop order) */}
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                        Capas del diseño ({layers.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("elementos")}
                        className="text-[11px] font-bold text-orange-600 hover:underline"
                      >
                        + Añadir elemento
                      </button>
                    </div>

                    <div className="mt-2 space-y-1.5">
                      {[...layers].reverse().map((layer) => {
                        const active = selectedLayerId === layer.id;
                        return (
                          <div
                            key={layer.id}
                            onClick={() => setSelectedLayerId(layer.id)}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 transition ${
                              active
                                ? "border-zinc-950 bg-zinc-950 text-white"
                                : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
                            }`}
                          >
                            {/* Miniature preview */}
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
                              {layer.type === "image" ? (
                                <img
                                  src={layer.src}
                                  alt={layer.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : layer.type === "shape" ? (
                                <img
                                  src={buildShapeDataUrl(layer)}
                                  alt={layer.name}
                                  className="h-6 w-6 object-contain"
                                />
                              ) : (
                                <Type className="h-4 w-4 text-zinc-700" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold">
                                {layer.type === "text"
                                  ? layer.text || layer.name
                                  : layer.name}
                              </p>
                              <p
                                className={`font-mono text-[9px] uppercase ${
                                  active ? "text-zinc-400" : "text-zinc-500"
                                }`}
                              >
                                {layer.type} · {Math.round(layer.scale * 100)}%
                              </p>
                            </div>

                            <div
                              className="flex items-center gap-0.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  updateLayer(
                                    layer.id,
                                    { visible: !layer.visible },
                                    true
                                  )
                                }
                                title="Mostrar / ocultar"
                                className="rounded p-1 hover:bg-white/15"
                              >
                                {layer.visible ? (
                                  <Eye className="h-3.5 w-3.5" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5 opacity-50" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => moveLayerOrder(layer.id, "up")}
                                title="Subir"
                                className="rounded p-1 hover:bg-white/15"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveLayerOrder(layer.id, "down")}
                                title="Bajar"
                                className="rounded p-1 hover:bg-white/15"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={layer.locked}
                                onClick={() => deleteLayer(layer.id)}
                                title="Eliminar"
                                className="rounded p-1 hover:text-red-400 disabled:opacity-30"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: PLANTILLAS POR CLASIFICACIÓN */}
              {activeTab === "plantillas" && (
                <div>
                  <p className="text-xs text-zinc-600">
                    Reemplaza el diseño completo o presiona{" "}
                    <strong>+ Capa</strong> para combinar varias plantillas al
                    estilo Canva.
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
                      <div
                        key={tpl.id}
                        className={`overflow-hidden rounded-xl border bg-white transition ${
                          activeTemplateId === tpl.id
                            ? "border-orange-600 ring-2 ring-orange-500/20"
                            : "border-zinc-200 hover:border-zinc-950"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleApplyTemplate(tpl.id, false)}
                          className="block w-full text-left"
                        >
                          <div className="aspect-square overflow-hidden bg-zinc-100">
                            <img
                              src={tpl.artworkSrc}
                              alt={tpl.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="px-2.5 pt-2">
                            <p className="truncate text-xs font-bold text-zinc-950">
                              {tpl.title}
                            </p>
                          </div>
                        </button>
                        <div className="flex gap-1.5 p-2">
                          <button
                            type="button"
                            onClick={() => handleApplyTemplate(tpl.id, false)}
                            className="flex-1 rounded-lg bg-zinc-950 py-1 text-[10px] font-bold text-white hover:bg-orange-600"
                          >
                            Usar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApplyTemplate(tpl.id, true)}
                            className="rounded-lg border border-zinc-300 px-2 py-1 text-[10px] font-bold text-zinc-700 hover:border-zinc-950"
                          >
                            + Capa
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: ESTUDIO IA (GENERACIÓN + EDICIÓN MULTI-IMAGEN REAL) */}
              {activeTab === "ia" && (
                <div className="space-y-4">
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

                      {primaryImageLayer && (
                        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-200 bg-white p-2.5 text-xs">
                          <input
                            type="checkbox"
                            checked={aiUseCanvasAsRef}
                            onChange={(e) =>
                              setAiUseCanvasAsRef(e.target.checked)
                            }
                            className="accent-orange-600"
                          />
                          <img
                            src={primaryImageLayer.src}
                            alt="Arte actual"
                            className="h-9 w-9 rounded-lg border border-zinc-200 object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold text-zinc-900">
                              Usar capa imagen actual (image0)
                            </p>
                            <p className="truncate text-[10px] text-zinc-500">
                              {primaryImageLayer.name}
                            </p>
                          </div>
                        </label>
                      )}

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
                              img{aiUseCanvasAsRef && primaryImageLayer ? idx + 1 : idx}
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
                        ? "2. ¿Qué quieres editar o combinar?"
                        : "2. Describe la imagen que quieres crear"}
                    </label>
                    <textarea
                      rows={3}
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="Ej: Guerrero anime samurai junto a un Toyota Supra rosa con nubes rojas..."
                      className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white p-3 text-xs text-zinc-900 focus:border-zinc-950 focus:outline-none"
                    />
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
                      ? "Procesando con FLUX.2 (4–8 s)..."
                      : aiMode === "edit"
                        ? "Editar / Combinar como nueva capa"
                        : "Generar imagen real y añadir al lienzo"}
                  </button>

                  {aiHistory.length > 0 && (
                    <div className="border-t border-zinc-200 pt-2">
                      <p className="text-[11px] font-bold text-zinc-700">
                        Variaciones IA de esta sesión
                      </p>
                      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                        {aiHistory.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              const layer: ImageLayer = {
                                id: uid("ai-hist"),
                                type: "image",
                                name: "Variación IA",
                                src: item.src,
                                naturalWidth: 1024,
                                naturalHeight: 1024,
                                x: 50,
                                y: 47,
                                scale: 0.9,
                                rotation: 0,
                                opacity: 1,
                                blendMode: colorVariant.isDarkBlank
                                  ? "normal"
                                  : "multiply",
                                flipX: false,
                                flipY: false,
                                brightness: 100,
                                contrast: 100,
                                saturate: 100,
                                grayscale: 0,
                                sepia: 0,
                                maskShape: "none",
                                visible: true,
                                locked: false,
                              };
                              commitLayers((prev) => [...prev, layer]);
                              setSelectedLayerId(layer.id);
                            }}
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

              {/* TAB 5: TALLA, PREPRENSA & CARRITO */}
              {activeTab === "pedido" && (
                <div className="space-y-5">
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
                      {showJsonInspector ? "Ocultar" : "Inspeccionar"} contrato
                      design_json v1 ({layers.length} capas)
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

            {/* Persistent Bottom Action Bar */}
            <div className="border-t border-zinc-200 bg-zinc-50 p-4">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-600">
                  {product.shortName} · Talla {sizeOption.label} ({quantity} u)
                </span>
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
