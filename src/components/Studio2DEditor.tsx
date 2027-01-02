"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlignCenterHorizontal,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  Combine,
  Copy,
  Crop,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Home,
  ImagePlus,
  Layers,
  LayoutGrid,
  Lock,
  Redo2,
  RotateCw,
  Shapes,
  ShoppingBag,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Unlock,
  UploadCloud,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  DESIGN_CATEGORIES,
  DESIGN_TEMPLATES,
  getBlankById,
  getTemplateById,
  type CategorySlug,
} from "@/data/catalog";
import {
  DesignJsonV1Schema,
  type BlendMode,
  type DesignJsonV1,
  type DesignLayer,
  type ImageLayer,
  type ImageMaskShape,
  type MasterLook,
  type ShapeLayer,
  type TextLayer,
} from "@/contracts/design";
import {
  applyMatchStyleToLayers,
  buildImageCssFilter,
  DEFAULT_MASTER_LOOK,
  getContextualMatchStyles,
  type MatchStylePreset,
} from "@/lib/match-styles";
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
import { renderPrepressAssetDataUrl } from "@/lib/prepress-renderer";
import { useCart } from "@/context/CartContext";
import { ApplyToProductView } from "@/components/ApplyToProductView";
import { ImageCropEraseModal } from "@/components/ImageCropEraseModal";

type StudioStep = "design" | "products";
type RailTool = "diseno" | "elementos" | "texto" | "subidos" | "ia" | "capas";
type CanvasBg = "white" | "transparent" | "dark";
type ArtboardRatio = "1:1" | "3:4" | "2:1";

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

const RATIO_META: Record<
  ArtboardRatio,
  { label: string; aspectClass: string; widthMm: number; heightMm: number }
> = {
  "1:1": {
    label: "Cuadrado 1:1 (Estándar)",
    aspectClass: "aspect-square",
    widthMm: 280,
    heightMm: 280,
  },
  "3:4": {
    label: "Vertical 3:4 (Camisetas / Busos)",
    aspectClass: "aspect-[3/4]",
    widthMm: 280,
    heightMm: 360,
  },
  "2:1": {
    label: "Panorámico 2:1 (Mugs / Gorras)",
    aspectClass: "aspect-[2/1]",
    widthMm: 200,
    heightMm: 95,
  },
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
  tpl: (typeof DESIGN_TEMPLATES)[number]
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
    scale: 0.86,
    rotation: 0,
    opacity: 1,
    blendMode: "normal",
    flipX: false,
    flipY: false,
    brightness: 100,
    contrast: 100,
    saturate: 100,
    grayscale: 0,
    sepia: 0,
    hueRotate: 0,
    glowColor: "#000000",
    glowBlur: 0,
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
    curveAmount: tpl.defaultCurveAmount,
    letterSpacing: 1.5,
    uppercase: true,
    x: 50,
    y: 88,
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
  const { totalUnits, openCart } = useCart();

  const initialBlank = getBlankById(
    searchParams.get("blank") ?? "sku-tee-oversize"
  );
  const initialTemplate =
    getTemplateById(searchParams.get("template") ?? "") ?? DESIGN_TEMPLATES[0];
  const initialTabParam = searchParams.get("tab");
  const initialColorParam = searchParams.get("color") ?? undefined;

  // 2-Step Canva Flow: 1. Design freely on clean Canva artboard -> 2. Apply to any product
  const [step, setStep] = useState<StudioStep>("design");
  const [designTitle, setDesignTitle] = useState<string>(initialTemplate.title);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(
    initialTemplate.id
  );
  const [renderedArtDataUrl, setRenderedArtDataUrl] = useState<string | null>(
    null
  );

  // Canva Left Rail, Drawer & Live Match Styles Panel
  const [activeRail, setActiveRail] = useState<RailTool>(
    initialTabParam === "ia" ? "ia" : "elementos"
  );
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [matchPanelOpen, setMatchPanelOpen] = useState<boolean>(true);
  const [masterLook, setMasterLook] = useState<MasterLook>(DEFAULT_MASTER_LOOK);
  const [templateFilter, setTemplateFilter] = useState<CategorySlug | "all">(
    "all"
  );

  // Artboard settings
  const [canvasBg, setCanvasBg] = useState<CanvasBg>("white");
  const [artboardRatio, setArtboardRatio] = useState<ArtboardRatio>("1:1");
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [uploadedLibrary, setUploadedLibrary] = useState<
    Array<{ id: string; name: string; src: string; width: number; height: number }>
  >([]);

  // Multi-layer stack + Undo/Redo history
  const [layers, setLayers] = useState<DesignLayer[]>(() =>
    createInitialLayers(initialTemplate)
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

  // AI Studio state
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

  // Busy & status
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [bgAiProgress, setBgAiProgress] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [cropEraseLayerId, setCropEraseLayerId] = useState<string | null>(null);

  // Direct Canvas Pointer Interaction
  const artboardRef = useRef<HTMLDivElement | null>(null);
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

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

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

  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) ?? null,
    [layers, selectedLayerId]
  );

  const primaryImageLayer = useMemo(() => {
    if (selectedLayer?.type === "image") return selectedLayer;
    return layers.find((l): l is ImageLayer => l.type === "image") ?? null;
  }, [layers, selectedLayer]);

  const updateLayer = useCallback(
    (id: string, patch: Partial<DesignLayer>, recordHistory = false) => {
      const apply = (prev: DesignLayer[]) =>
        prev.map((layer) =>
          layer.id === id ? ({ ...layer, ...patch } as DesignLayer) : layer
        );
      if (recordHistory) commitLayers(apply);
      else setLayers(apply);
    },
    [commitLayers]
  );

  const deleteLayer = useCallback(
    (id: string) => {
      commitLayers((prev) => prev.filter((l) => l.id !== id));
      if (selectedLayerId === id) setSelectedLayerId(null);
      showToast("Capa eliminada (Ctrl+Z para deshacer).");
    },
    [commitLayers, selectedLayerId, showToast]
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
      showToast(`Capa "${target.name}" duplicada.`);
    },
    [layers, commitLayers, showToast]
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

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (step !== "design") return;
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
  }, [step, handleUndo, handleRedo, selectedLayer, deleteLayer]);

  // Render composite artboard PNG and open Step 2 (Choose Camiseta / Buso / Mug / Gorra / Termo)
  const handleProceedToProducts = async () => {
    setBusyAction("render-artboard");
    try {
      const ratioSpec = RATIO_META[artboardRatio];
      const tempDesign = DesignJsonV1Schema.parse({
        version: "1.0",
        designId: `dsn-artboard-${Date.now().toString(36)}`,
        templateId: activeTemplateId,
        skuId: initialBlank.id,
        colorId: initialBlank.colors[0].id,
        sizeCode: initialBlank.sizes[0].code,
        printSpec: {
          widthMm: ratioSpec.widthMm,
          heightMm: ratioSpec.heightMm,
          bleedMm: 0,
          safeMarginMm: 0,
          targetDpi: 300,
        },
        layers,
        masterLook,
        aiMeta,
        updatedAt: new Date().toISOString(),
      });
      const rendered = await renderPrepressAssetDataUrl(tempDesign, {
        includeCropMarks: false,
        maxDimensionPx: 1200,
      });
      setRenderedArtDataUrl(rendered.dataUrl);
      setStep("products");
    } catch {
      showToast("No se pudo compilar la vista previa del lienzo.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleQuickDownloadPng = async () => {
    setBusyAction("quick-png");
    try {
      const ratioSpec = RATIO_META[artboardRatio];
      const tempDesign = DesignJsonV1Schema.parse({
        version: "1.0",
        designId: `dsn-png-${Date.now().toString(36)}`,
        templateId: activeTemplateId,
        skuId: initialBlank.id,
        colorId: initialBlank.colors[0].id,
        sizeCode: initialBlank.sizes[0].code,
        printSpec: {
          widthMm: ratioSpec.widthMm,
          heightMm: ratioSpec.heightMm,
          bleedMm: 0,
          safeMarginMm: 0,
          targetDpi: 300,
        },
        layers,
        masterLook,
        aiMeta,
        updatedAt: new Date().toISOString(),
      });
      const rendered = await renderPrepressAssetDataUrl(tempDesign, {
        includeCropMarks: false,
        maxDimensionPx: 2400,
      });
      downloadDataUrl(
        rendered.dataUrl,
        `${designTitle.toLowerCase().replace(/\s+/g, "-")}-300dpi.png`
      );
      showToast("PNG transparente de alta resolución descargado.");
    } finally {
      setBusyAction(null);
    }
  };

  // Add Shapes, Text, Uploads, Templates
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
      scale: 0.45,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
    };
    commitLayers((prev) => [...prev, newShape]);
    setSelectedLayerId(newShape.id);
    showToast(`Elemento "${preset.name}" añadido.`);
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
      color: canvasBg === "dark" ? "#FFFFFF" : "#09090B",
      strokeColor: canvasBg === "dark" ? "#09090B" : "#FFFFFF",
      strokeWidth: 0,
      curveAmount: preset.patch.curveAmount ?? 0,
      letterSpacing: preset.patch.letterSpacing ?? 1.5,
      uppercase: preset.patch.uppercase ?? true,
      x: 50,
      y: 20,
      scale: 1,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
    };
    commitLayers((prev) => [...prev, newText]);
    setSelectedLayerId(newText.id);
    showToast(`Texto "${preset.label}" añadido.`);
  };

  const addImageToCanvas = (item: {
    name: string;
    src: string;
    width: number;
    height: number;
  }) => {
    const newImg: ImageLayer = {
      id: uid("img"),
      type: "image",
      name: item.name,
      src: item.src,
      naturalWidth: item.width,
      naturalHeight: item.height,
      x: 50,
      y: 50,
      scale: 0.78,
      rotation: 0,
      opacity: 1,
      blendMode: "normal",
      flipX: false,
      flipY: false,
      brightness: 100,
      contrast: 100,
      saturate: 100,
      grayscale: 0,
      sepia: 0,
      hueRotate: 0,
      glowColor: "#000000",
      glowBlur: 0,
      maskShape: "none",
      visible: true,
      locked: false,
    };
    commitLayers((prev) => [...prev, newImg]);
    setSelectedLayerId(newImg.id);
    showToast(`"${item.name}" añadido al lienzo.`);
  };

  const handleFileUploadLayer = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result);
        const probe = new Image();
        probe.onload = () => {
          const entry = {
            id: uid("up"),
            name: file.name,
            src: dataUrl,
            width: probe.naturalWidth || 1024,
            height: probe.naturalHeight || 1024,
          };
          setUploadedLibrary((prev) => [entry, ...prev]);
          addImageToCanvas(entry);
        };
        probe.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handleApplyTemplate = (tplId: string, appendAsLayer = false) => {
    const tpl = getTemplateById(tplId);
    if (!tpl) return;

    if (appendAsLayer) {
      addImageToCanvas({
        name: tpl.title,
        src: tpl.artworkSrc,
        width: tpl.naturalWidth,
        height: tpl.naturalHeight,
      });
      return;
    }

    setActiveTemplateId(tpl.id);
    setDesignTitle(tpl.title);
    setAiMeta(null);
    const nextLayers = createInitialLayers(tpl);
    commitLayers(() => nextLayers);
    setSelectedLayerId(nextLayers[0].id);
    showToast(`Plantilla "${tpl.title}" cargada en tu mesa de trabajo.`);
  };

  // Photo Editing Actions
  const handleRemoveBgAi = async (layer: ImageLayer) => {
    setBusyAction("bg-ai");
    setBgAiProgress(5);
    showToast("Quitando fondo con IA local en tu navegador...");
    try {
      const cleaned = await removeBackgroundWithAiBrowser(layer.src, (pct) =>
        setBgAiProgress(pct)
      );
      updateLayer(
        layer.id,
        {
          src: cleaned.dataUrl,
          naturalWidth: cleaned.width,
          naturalHeight: cleaned.height,
        },
        true
      );
      showToast("Fondo eliminado con IA (PNG transparente listo).");
    } catch (err) {
      showToast(
        `Error al quitar fondo IA: ${
          err instanceof Error ? err.message : "intenta de nuevo"
        }`
      );
    } finally {
      setBusyAction(null);
      setBgAiProgress(0);
    }
  };

  const handleRemoveWhiteBg = async (layer: ImageLayer) => {
    setBusyAction("bg-white");
    try {
      const cleaned = await removeWhiteBackgroundDataUrl(layer.src);
      updateLayer(
        layer.id,
        {
          src: cleaned.dataUrl,
          naturalWidth: cleaned.width,
          naturalHeight: cleaned.height,
        },
        true
      );
      showToast("Fondo blanco eliminado.");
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
        },
        true
      );
      showToast("Fondo negro eliminado.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleStickerOutline = async (layer: ImageLayer) => {
    setBusyAction("sticker");
    try {
      const outlined = await applyStickerOutlineDataUrl(
        layer.src,
        "#FFFFFF",
        14
      );
      updateLayer(
        layer.id,
        {
          src: outlined.dataUrl,
          naturalWidth: outlined.width,
          naturalHeight: outlined.height,
        },
        true
      );
      showToast("Contorno sticker blanco aplicado.");
    } finally {
      setBusyAction(null);
    }
  };

  /**
   * Flattens all visible layers into 1 unified transparent PNG so the user can apply
   * a single unified filter/color-match or sticker outline across the whole composition.
   */
  const handleMergeAllLayers = async () => {
    if (layers.length < 2) {
      showToast("Necesitas al menos 2 capas para fusionarlas en una sola.");
      return;
    }
    setBusyAction("merge");
    try {
      const ratioSpec = RATIO_META[artboardRatio];
      const tempDesign = DesignJsonV1Schema.parse({
        version: "1.0",
        designId: `dsn-merged-${Date.now().toString(36)}`,
        templateId: null,
        skuId: initialBlank.id,
        colorId: initialBlank.colors[0].id,
        sizeCode: initialBlank.sizes[0].code,
        printSpec: {
          widthMm: ratioSpec.widthMm,
          heightMm: ratioSpec.heightMm,
          bleedMm: 0,
          safeMarginMm: 0,
          targetDpi: 300,
        },
        layers,
        masterLook,
        aiMeta,
        updatedAt: new Date().toISOString(),
      });
      const rendered = await renderPrepressAssetDataUrl(tempDesign, {
        includeCropMarks: false,
        maxDimensionPx: 1600,
      });

      const mergedLayer: ImageLayer = {
        id: uid("merged"),
        type: "image",
        name: `${designTitle} (Fusionado)`,
        src: rendered.dataUrl,
        naturalWidth: rendered.exportedWidthPx,
        naturalHeight: rendered.exportedHeightPx,
        x: 50,
        y: 50,
        scale: 1,
        rotation: 0,
        opacity: 1,
        blendMode: "normal",
        flipX: false,
        flipY: false,
        brightness: 100,
        contrast: 100,
        saturate: 100,
        grayscale: 0,
        sepia: 0,
        hueRotate: 0,
        glowColor: "#000000",
        glowBlur: 0,
        maskShape: "none",
        visible: true,
        locked: false,
      };
      commitLayers(() => [mergedLayer]);
      setMasterLook(DEFAULT_MASTER_LOOK);
      setSelectedLayerId(mergedLayer.id);
      showToast(
        "Capas fusionadas en 1 sola imagen. Ahora puedes aplicar un filtro unificado o + Sticker (Ctrl+Z para separar)."
      );
    } catch {
      showToast("No se pudieron fusionar las capas.");
    } finally {
      setBusyAction(null);
    }
  };

  // AI Generation / Multi-Image Edit
  const handleAiReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 3);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setAiUploadedRefs((prev) =>
          [
            ...prev,
            { id: uid("ref"), name: file.name, dataUrl: String(reader.result) },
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
          "En modo Editar activa la imagen del lienzo o sube al menos 1 imagen."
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
          blankName: "print graphic",
          isDarkBlank: canvasBg === "dark",
          referenceImages,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error ?? "No se pudo generar el diseño.");
        return;
      }

      addImageToCanvas({
        name: `IA ${aiMode === "edit" ? "Edit" : "Gen"} · ${aiStyle}`,
        src: data.artworkSrc,
        width: data.naturalWidth,
        height: data.naturalHeight,
      });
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
    } catch {
      setAiError("Error de conexión con el motor IA.");
    } finally {
      setAiLoading(false);
    }
  };

  // Pointer Drag / Resize / Rotate on Canva Artboard
  const startInteraction = (
    e: React.PointerEvent,
    layer: DesignLayer,
    kind: "move" | "resize" | "rotate"
  ) => {
    e.stopPropagation();
    setSelectedLayerId(layer.id);
    if (layer.locked || !artboardRef.current) return;

    const rect = artboardRef.current.getBoundingClientRect();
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
    if (!active || !artboardRef.current) return;

    const rect = artboardRef.current.getBoundingClientRect();
    active.changed = true;

    if (active.kind === "move") {
      const dxPct = ((e.clientX - active.startClientX) / rect.width) * 100;
      const dyPct = ((e.clientY - active.startClientY) / rect.height) * 100;
      let nextX = Math.max(4, Math.min(96, Math.round(active.origX + dxPct)));
      let nextY = Math.max(4, Math.min(96, Math.round(active.origY + dyPct)));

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
        Math.max(
          0.18,
          Math.min(2.4, active.origScale * (currDist / startDist))
        ).toFixed(2)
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

  const contextualMatchStyles = useMemo(
    () => getContextualMatchStyles(layers, designTitle),
    [layers, designTitle]
  );

  const handleApplyMatchStyle = (preset: MatchStylePreset) => {
    const result = applyMatchStyleToLayers(layers, preset);
    commitLayers(() => result.layers);
    setMasterLook(result.masterLook);
    showToast(
      `Estilo Match "${preset.name}" aplicado. Puedes seguir moviendo capas y afinando el estilo.`
    );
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

  const railItems: Array<{
    id: RailTool;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "diseno", label: "Diseño", icon: LayoutGrid },
    { id: "elementos", label: "Elementos", icon: Shapes },
    { id: "texto", label: "Texto", icon: Type },
    { id: "subidos", label: "Subidos", icon: UploadCloud },
    { id: "ia", label: "IA Mágica", icon: Sparkles },
    { id: "capas", label: "Capas", icon: Layers },
  ];

  const handleSelectRail = (id: RailTool) => {
    if (activeRail === id && drawerOpen) {
      setDrawerOpen(false);
    } else {
      setActiveRail(id);
      setDrawerOpen(true);
    }
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#EBECF0]">
      {/* CANVA SUITE SIGNATURE TOP HEADER BAR */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-[#00C4CC] via-[#5E3BEE] to-[#7D2AE8] px-3 text-white shadow-md sm:px-4">
        {/* Left: Home + Title + Undo/Redo */}
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/"
            title="Volver a la tienda Palomino Studio"
            className="flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-2.5 text-xs font-bold text-white backdrop-blur transition hover:bg-white/25"
          >
            <Home className="h-4 w-4" />
            <span className="hidden sm:inline">Inicio</span>
          </Link>

          <div className="hidden h-5 w-px bg-white/25 md:block" />

          <input
            type="text"
            value={designTitle}
            onChange={(e) => setDesignTitle(e.target.value)}
            aria-label="Nombre de tu diseño"
            className="hidden w-40 rounded-lg border border-transparent bg-white/10 px-2.5 py-1 text-xs font-bold text-white placeholder:text-white/70 focus:border-white/50 focus:bg-white/20 focus:outline-none md:block lg:w-52"
          />

          {step === "design" && (
            <div className="flex items-center gap-0.5 rounded-lg bg-white/10 p-0.5">
              <button
                type="button"
                disabled={pastHistory.length === 0}
                onClick={handleUndo}
                title="Deshacer (Ctrl+Z)"
                aria-label="Deshacer"
                className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-white/20 disabled:opacity-35"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={futureHistory.length === 0}
                onClick={handleRedo}
                title="Rehacer (Ctrl+Y)"
                aria-label="Rehacer"
                className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-white/20 disabled:opacity-35"
              >
                <Redo2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Center: 2-Step Pill Switcher */}
        <div className="hidden items-center rounded-full bg-black/20 p-1 backdrop-blur md:flex">
          <button
            type="button"
            onClick={() => setStep("design")}
            className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
              step === "design"
                ? "bg-white text-zinc-950 shadow-sm"
                : "text-white/85 hover:text-white"
            }`}
          >
            1. Crear Diseño
          </button>
          <button
            type="button"
            onClick={handleProceedToProducts}
            className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
              step === "products"
                ? "bg-white text-zinc-950 shadow-sm"
                : "text-white/85 hover:text-white"
            }`}
          >
            2. Elegir Camiseta / Mug / Buso
          </button>
        </div>

        {/* Right: Download PNG + Cart + Primary Step CTA */}
        <div className="flex items-center gap-2">
          {step === "design" && (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleQuickDownloadPng}
              title="Descargar PNG transparente"
              className="hidden h-9 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
              PNG
            </button>
          )}

          <button
            type="button"
            onClick={openCart}
            aria-label="Abrir carrito"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25"
          >
            <ShoppingBag className="h-4 w-4" />
            {totalUnits > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 font-mono text-[10px] font-bold text-white">
                {totalUnits}
              </span>
            )}
          </button>

          {step === "design" ? (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleProceedToProducts}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3.5 text-xs font-extrabold text-zinc-950 shadow-sm transition hover:bg-zinc-100 disabled:opacity-60"
            >
              <span>
                {busyAction === "render-artboard"
                  ? "Preparando..."
                  : "Elegir Producto"}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-violet-700" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStep("design")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3.5 text-xs font-extrabold text-zinc-950 shadow-sm hover:bg-zinc-100"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-violet-700" />
              Volver al Lienzo
            </button>
          )}
        </div>
      </header>

      {/* BODY: STEP 1 (CANVA SUITE WORKSPACE) vs STEP 2 (APPLY TO PRODUCTS) */}
      {step === "products" ? (
        <ApplyToProductView
          designTitle={designTitle}
          layers={layers}
          masterLook={masterLook}
          templateId={activeTemplateId}
          aiMeta={aiMeta}
          initialBlankId={initialBlank.id}
          initialColorId={initialColorParam}
          renderedArtDataUrl={renderedArtDataUrl}
          onBackToCanvas={() => setStep("design")}
        />
      ) : (
        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          {/* 1. FAR-LEFT CANVA DARK ICON RAIL (Desktop) */}
          <aside className="hidden w-[74px] shrink-0 flex-col items-center gap-1 bg-[#18191B] py-3 text-zinc-400 lg:flex">
            {railItems.map((item) => {
              const Icon = item.icon;
              const active = drawerOpen && activeRail === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectRail(item.id)}
                  className={`flex w-14 flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-[10px] font-semibold transition ${
                    active
                      ? "bg-[#252627] text-white"
                      : "text-zinc-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${active ? "text-cyan-400" : ""}`}
                  />
                  {item.label}
                </button>
              );
            })}
          </aside>

          {/* 2. COLLAPSIBLE CANVA SIDE DRAWER (Desktop left / Mobile overlay sheet) */}
          {drawerOpen && (
            <aside className="absolute inset-x-0 bottom-14 z-20 flex max-h-[55vh] flex-col border-t border-zinc-200 bg-white shadow-2xl lg:static lg:max-h-none lg:w-[310px] lg:shrink-0 lg:border-r lg:border-t-0 lg:shadow-none">
              <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
                <h2 className="font-display text-sm font-bold text-zinc-950 capitalize">
                  {railItems.find((r) => r.id === activeRail)?.label}
                </h2>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Cerrar panel lateral"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
                >
                  <ChevronLeft className="hidden h-4 w-4 lg:block" />
                  <X className="h-4 w-4 lg:hidden" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {/* DRAWER: DISEÑO (PLANTILLAS) */}
                {activeRail === "diseno" && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTemplateFilter("all")}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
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
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            templateFilter === c.slug
                              ? "bg-zinc-950 text-white"
                              : "bg-zinc-100 text-zinc-700"
                          }`}
                        >
                          {c.shortName}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {filteredTemplates.map((tpl) => (
                        <div
                          key={tpl.id}
                          className="overflow-hidden rounded-xl border border-zinc-200 bg-white transition hover:border-violet-500"
                        >
                          <button
                            type="button"
                            onClick={() => handleApplyTemplate(tpl.id, false)}
                            className="block w-full text-left"
                          >
                            <div className="aspect-square bg-zinc-100">
                              <img
                                src={tpl.artworkSrc}
                                alt={tpl.title}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <p className="truncate px-2 pt-1.5 text-[11px] font-bold text-zinc-900">
                              {tpl.title}
                            </p>
                          </button>
                          <div className="flex gap-1 p-1.5">
                            <button
                              type="button"
                              onClick={() => handleApplyTemplate(tpl.id, false)}
                              className="flex-1 rounded-md bg-zinc-950 py-1 text-[10px] font-bold text-white hover:bg-violet-600"
                            >
                              Usar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyTemplate(tpl.id, true)}
                              className="rounded-md border border-zinc-300 px-2 py-1 text-[10px] font-bold text-zinc-700 hover:border-zinc-950"
                            >
                              + Capa
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* DRAWER: ELEMENTOS (FORMAS & STICKERS VECTORIALES) */}
                {activeRail === "elementos" && (
                  <div className="space-y-4">
                    <p className="text-xs text-zinc-500">
                      Toca cualquier sticker o forma vectorial para añadirlo al
                      lienzo. Cambia sus colores en la barra superior.
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {CANVA_SHAPE_PRESETS.map((shape) => (
                        <button
                          key={shape.kind}
                          type="button"
                          onClick={() => handleAddShape(shape)}
                          className="group flex flex-col items-center rounded-xl border border-zinc-200 bg-zinc-50 p-2 text-center transition hover:border-violet-500 hover:bg-violet-50/40"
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
                          <span className="mt-1 line-clamp-1 text-[10px] font-bold text-zinc-800">
                            {shape.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* DRAWER: TEXTO */}
                {activeRail === "texto" && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => handleAddTextPreset(CANVA_TEXT_PRESETS[0])}
                      className="w-full rounded-xl bg-violet-600 px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-violet-700"
                    >
                      + Añadir caja de texto
                    </button>
                    <p className="pt-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Estilos rápidos de tipografía
                    </p>
                    <div className="space-y-2">
                      {CANVA_TEXT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleAddTextPreset(preset)}
                          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-left transition hover:border-violet-500 hover:bg-white"
                        >
                          <p className="text-[10px] font-semibold text-zinc-500">
                            {preset.label}
                          </p>
                          <p
                            className={`mt-0.5 text-base text-zinc-950 ${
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
                )}

                {/* DRAWER: SUBIDOS */}
                {activeRail === "subidos" && (
                  <div className="space-y-4">
                    <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-violet-700">
                      <ImagePlus className="h-4 w-4" />
                      Subir archivos (PNG / JPG / WebP)
                      <input
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleFileUploadLayer}
                        className="hidden"
                      />
                    </label>
                    <p className="text-[11px] text-zinc-500">
                      Sube tus fotos, logos o memes. Luego usa{" "}
                      <strong>Quitar fondo IA</strong> en la barra superior para
                      recortarlos automáticamente.
                    </p>

                    {uploadedLibrary.length > 0 && (
                      <div className="grid grid-cols-2 gap-2">
                        {uploadedLibrary.map((up) => (
                          <button
                            key={up.id}
                            type="button"
                            onClick={() => addImageToCanvas(up)}
                            className="group overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 hover:border-violet-500"
                          >
                            <div className="aspect-square">
                              <img
                                src={up.src}
                                alt={up.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <p className="truncate px-2 py-1 text-[10px] font-bold text-zinc-700">
                              {up.name}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* DRAWER: IA MÁGICA */}
                {activeRail === "ia" && (
                  <div className="space-y-3.5">
                    <div
                      className={`rounded-xl border p-3 text-xs ${
                        aiEngineStatus?.configured
                          ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                          : "border-amber-200 bg-amber-50 text-amber-950"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">
                          {aiEngineStatus?.configured
                            ? aiEngineStatus.label
                            : "Cloudflare FLUX.2 (Gratis)"}
                        </span>
                        <span className="font-mono text-[10px] font-bold">
                          {aiQuotaLeft}/10
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] opacity-85">
                        {aiEngineStatus?.configured
                          ? aiEngineStatus.freeTierInfo
                          : "Agrega CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN en .env.local para activar 10k neurons/día gratis."}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1">
                      <button
                        type="button"
                        onClick={() => setAiMode("generate")}
                        className={`rounded-lg py-1.5 text-xs font-bold ${
                          aiMode === "generate"
                            ? "bg-white text-zinc-950 shadow-xs"
                            : "text-zinc-600"
                        }`}
                      >
                        Crear imagen
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiMode("edit")}
                        className={`rounded-lg py-1.5 text-xs font-bold ${
                          aiMode === "edit"
                            ? "bg-zinc-950 text-white shadow-xs"
                            : "text-zinc-600"
                        }`}
                      >
                        Editar / Unir
                      </button>
                    </div>

                    {aiMode === "edit" && (
                      <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5">
                        {primaryImageLayer && (
                          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-bold text-zinc-800">
                            <input
                              type="checkbox"
                              checked={aiUseCanvasAsRef}
                              onChange={(e) =>
                                setAiUseCanvasAsRef(e.target.checked)
                              }
                              className="accent-violet-600"
                            />
                            Usar imagen actual (image0)
                          </label>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          {aiUploadedRefs.map((ref) => (
                            <div
                              key={ref.id}
                              className="relative h-12 w-12 overflow-hidden rounded-lg border border-zinc-300"
                            >
                              <img
                                src={ref.dataUrl}
                                alt={ref.name}
                                className="h-full w-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setAiUploadedRefs((p) =>
                                    p.filter((x) => x.id !== ref.id)
                                  )
                                }
                                className="absolute right-0.5 top-0.5 rounded-full bg-black/80 p-0.5 text-white"
                              >
                                <X className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          ))}
                          {aiUploadedRefs.length < 3 && (
                            <label className="flex h-12 cursor-pointer items-center gap-1 rounded-lg border border-dashed border-zinc-400 bg-white px-2.5 text-[10px] font-bold text-zinc-700">
                              <ImagePlus className="h-3.5 w-3.5 text-violet-600" />
                              + Foto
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
                        <div className="flex flex-wrap gap-1">
                          {QUICK_EDIT_PROMPTS.slice(0, 2).map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => setAiPrompt(chip)}
                              className="rounded border border-zinc-200 bg-white px-2 py-1 text-left text-[9px] text-zinc-600 hover:border-violet-500"
                            >
                              {chip.slice(0, 38)}...
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <select
                      value={aiStyle}
                      onChange={(e) => {
                        const next = e.target.value as AiStylePreset;
                        setAiStyle(next);
                        const found = AI_STYLE_PRESETS.find((p) => p.id === next);
                        if (found && aiMode === "generate") {
                          setAiPrompt(found.suggestedPrompt);
                        }
                      }}
                      className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-bold text-zinc-900"
                    >
                      {AI_STYLE_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          Estilo: {p.name}
                        </option>
                      ))}
                    </select>

                    <textarea
                      rows={3}
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="Describe qué imagen crear o cómo editar..."
                      className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-xs text-zinc-900 focus:border-violet-600 focus:outline-none"
                    />

                    {aiError && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-[11px] font-medium text-red-700">
                        {aiError}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={handleGenerateAi}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-3 text-xs font-bold text-white shadow-sm hover:brightness-110 disabled:opacity-50"
                    >
                      <Wand2 className="h-4 w-4" />
                      {aiLoading
                        ? "Generando con FLUX.2..."
                        : aiMode === "edit"
                          ? "Editar / Combinar con IA"
                          : "Generar imagen con IA"}
                    </button>

                    {aiHistory.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto pt-1">
                        {aiHistory.map((h) => (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() =>
                              addImageToCanvas({
                                name: "Variación IA",
                                src: h.src,
                                width: 1024,
                                height: 1024,
                              })
                            }
                            className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-zinc-300"
                          >
                            <img
                              src={h.src}
                              alt={h.prompt}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* DRAWER: CAPAS (STACK MANAGER) */}
                {activeRail === "capas" && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-zinc-500">
                      Reordena el frente y fondo de cada elemento ({layers.length}{" "}
                      capas) o únelas en 1 sola imagen para igualar filtros y color.
                    </p>
                    {layers.length >= 2 && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={handleMergeAllLayers}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-violet-600 disabled:opacity-50"
                      >
                        <Combine className="h-3.5 w-3.5 text-cyan-400" />
                        {busyAction === "merge"
                          ? "Fusionando capas..."
                          : "Unir todas las capas en 1 imagen"}
                      </button>
                    )}
                    {[...layers].reverse().map((layer) => {
                      const active = selectedLayerId === layer.id;
                      return (
                        <div
                          key={layer.id}
                          onClick={() => setSelectedLayerId(layer.id)}
                          className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2 transition ${
                            active
                              ? "border-violet-600 bg-violet-50"
                              : "border-zinc-200 bg-white hover:border-zinc-400"
                          }`}
                        >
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
                            <p className="truncate text-xs font-bold text-zinc-900">
                              {layer.type === "text"
                                ? layer.text || layer.name
                                : layer.name}
                            </p>
                            <p className="font-mono text-[9px] uppercase text-zinc-500">
                              {layer.type}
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
                              className="rounded p-1 text-zinc-600 hover:bg-zinc-200"
                            >
                              {layer.visible ? (
                                <Eye className="h-3.5 w-3.5" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5 opacity-40" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => moveLayerOrder(layer.id, "up")}
                              className="rounded p-1 text-zinc-600 hover:bg-zinc-200"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveLayerOrder(layer.id, "down")}
                              className="rounded p-1 text-zinc-600 hover:bg-zinc-200"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={layer.locked}
                              onClick={() => deleteLayer(layer.id)}
                              className="rounded p-1 text-zinc-500 hover:text-red-600 disabled:opacity-30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </aside>
          )}

          {/* 3. CENTER CANVA WORKSPACE (CONTEXT BAR + ARTBOARD + BOTTOM BAR) */}
          <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
            {/* CANVA CONTEXTUAL WHITE FORMATTING BAR */}
            <div className="z-10 flex min-h-12 shrink-0 items-center gap-2 overflow-x-auto border-b border-zinc-200 bg-white px-3 py-1.5 text-xs shadow-2xs">
              {selectedLayer?.type === "image" && (
                <>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleRemoveBgAi(selectedLayer)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-violet-700 disabled:opacity-60"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {busyAction === "bg-ai"
                      ? `Quitando fondo (${bgAiProgress}%)...`
                      : "Quitar fondo IA"}
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => setCropEraseLayerId(selectedLayer.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-zinc-950 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-orange-600"
                  >
                    <Crop className="h-3.5 w-3.5 text-cyan-400" />
                    Recortar / Borrar
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleRemoveWhiteBg(selectedLayer)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-100"
                  >
                    <Eraser className="h-3 w-3 text-orange-600" />
                    Sin blanco
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleRemoveDarkBg(selectedLayer)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-100"
                  >
                    <Eraser className="h-3 w-3 text-zinc-700" />
                    Sin negro
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleStickerOutline(selectedLayer)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-100"
                  >
                    <Wand2 className="h-3 w-3 text-sky-600" />
                    + Sticker
                  </button>

                  <div className="h-5 w-px shrink-0 bg-zinc-200" />

                  <select
                    aria-label="Modo de mezcla entre capas"
                    value={selectedLayer.blendMode}
                    onChange={(e) =>
                      updateLayer(
                        selectedLayer.id,
                        { blendMode: e.target.value as BlendMode },
                        true
                      )
                    }
                    className="shrink-0 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-zinc-800"
                  >
                    <option value="normal">Mezcla: Normal</option>
                    <option value="multiply">Mezcla: Fundir (Multiply)</option>
                    <option value="overlay">Mezcla: Superponer (Overlay)</option>
                    <option value="soft-light">Mezcla: Luz suave</option>
                    <option value="screen">Mezcla: Iluminar (Screen)</option>
                    <option value="darken">Mezcla: Oscurecer</option>
                    <option value="color">Mezcla: Igualar tono (Color)</option>
                  </select>

                  <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 px-2 py-1">
                    <span className="text-[10px] font-semibold text-zinc-500">
                      Opac.
                    </span>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={selectedLayer.opacity}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          opacity: Number(e.target.value),
                        })
                      }
                      className="w-14 accent-violet-600"
                    />
                  </div>

                  {/* Photoshop Layer Style: Outer Glow / Drop Shadow */}
                  <div className="flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1">
                    <span className="text-[10px] font-semibold text-zinc-500">
                      Aura
                    </span>
                    <input
                      type="color"
                      value={selectedLayer.glowColor ?? "#DC2626"}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          glowColor: e.target.value,
                          glowBlur:
                            (selectedLayer.glowBlur ?? 0) === 0
                              ? 16
                              : selectedLayer.glowBlur,
                        })
                      }
                      title="Color del resplandor / sombra"
                      className="h-5 w-5 cursor-pointer rounded border border-zinc-300"
                    />
                    <input
                      type="range"
                      min={0}
                      max={32}
                      value={selectedLayer.glowBlur ?? 0}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          glowBlur: Number(e.target.value),
                        })
                      }
                      title="Intensidad del resplandor exterior"
                      className="w-14 accent-violet-600"
                    />
                  </div>

                  {/* Photoshop Hue-Rotate for quick color match */}
                  <div className="flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1">
                    <span className="text-[10px] font-semibold text-zinc-500">
                      Tono
                    </span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={selectedLayer.hueRotate ?? 0}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          hueRotate: Number(e.target.value),
                        })
                      }
                      title="Ajustar matiz / temperatura para hacer match"
                      className="w-14 accent-violet-600"
                    />
                  </div>

                  {layers.length >= 2 && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={handleMergeAllLayers}
                      title="Unir todas las capas en 1 sola imagen"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[11px] font-bold text-violet-800 hover:bg-violet-100"
                    >
                      <Combine className="h-3.5 w-3.5" />
                      Unir capas
                    </button>
                  )}

                  <select
                    aria-label="Recorte en forma"
                    value={selectedLayer.maskShape ?? "none"}
                    onChange={(e) =>
                      updateLayer(
                        selectedLayer.id,
                        { maskShape: e.target.value as ImageMaskShape },
                        true
                      )
                    }
                    className="shrink-0 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-zinc-800"
                  >
                    {IMAGE_MASK_PRESETS.map((m) => (
                      <option key={m.id} value={m.id}>
                        Forma: {m.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filtro rápido"
                    defaultValue=""
                    onChange={(e) => {
                      const preset = IMAGE_FILTER_PRESETS.find(
                        (f) => f.id === e.target.value
                      );
                      if (preset) {
                        updateLayer(selectedLayer.id, preset.values, true);
                      }
                    }}
                    className="shrink-0 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-zinc-800"
                  >
                    <option value="" disabled>
                      Filtros
                    </option>
                    {IMAGE_FILTER_PRESETS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      updateLayer(
                        selectedLayer.id,
                        { flipX: !selectedLayer.flipX },
                        true
                      )
                    }
                    title="Voltear horizontal"
                    className="shrink-0 rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100"
                  >
                    <FlipHorizontal2 className="h-4 w-4" />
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
                    title="Voltear vertical"
                    className="shrink-0 rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100"
                  >
                    <FlipVertical2 className="h-4 w-4" />
                  </button>
                </>
              )}

              {selectedLayer?.type === "text" && (
                <>
                  <input
                    type="text"
                    value={selectedLayer.text}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, { text: e.target.value })
                    }
                    className="w-40 shrink-0 rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-bold text-zinc-900 focus:border-violet-600 focus:outline-none sm:w-52"
                  />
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
                    className="shrink-0 rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-semibold"
                  >
                    <option value="display">Editorial</option>
                    <option value="street">Streetwear</option>
                    <option value="serif">Serif</option>
                    <option value="mono">JDM Mono</option>
                    <option value="sans">Sans</option>
                  </select>
                  <input
                    type="color"
                    value={selectedLayer.color}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, { color: e.target.value })
                    }
                    title="Color del texto"
                    className="h-7 w-7 shrink-0 cursor-pointer rounded border border-zinc-300"
                  />
                  <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 px-2 py-1">
                    <span className="text-[10px] font-semibold text-zinc-500">
                      Curva
                    </span>
                    <input
                      type="range"
                      min={-80}
                      max={80}
                      value={selectedLayer.curveAmount}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          curveAmount: Number(e.target.value),
                        })
                      }
                      className="w-20 accent-violet-600"
                    />
                  </div>
                </>
              )}

              {selectedLayer?.type === "shape" && (
                <>
                  <span className="shrink-0 text-[11px] font-semibold text-zinc-500">
                    Relleno:
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    {SWATCH_COLORS.slice(0, 6).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          updateLayer(selectedLayer.id, { fill: hex }, true)
                        }
                        className="h-5 w-5 rounded-full border border-zinc-300"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <input
                      type="color"
                      value={selectedLayer.fill}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, { fill: e.target.value })
                      }
                      className="h-6 w-7 cursor-pointer rounded border border-zinc-300"
                    />
                  </div>
                  <div className="h-5 w-px shrink-0 bg-zinc-200" />
                  <span className="shrink-0 text-[11px] font-semibold text-zinc-500">
                    Borde:
                  </span>
                  <input
                    type="color"
                    value={selectedLayer.stroke}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, { stroke: e.target.value })
                    }
                    className="h-6 w-7 shrink-0 cursor-pointer rounded border border-zinc-300"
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
                    className="w-16 shrink-0 accent-violet-600"
                  />
                </>
              )}

              {!selectedLayer && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-zinc-600">
                    Fondo del lienzo:
                  </span>
                  {(
                    [
                      { id: "white", label: "Blanco" },
                      { id: "transparent", label: "Transparente" },
                      { id: "dark", label: "Oscuro (Prenda negra)" },
                    ] as const
                  ).map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setCanvasBg(bg.id)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                        canvasBg === bg.id
                          ? "border-violet-600 bg-violet-50 text-violet-800"
                          : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      {bg.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Common Right-Side Position Actions when a Layer is Selected */}
              {selectedLayer && (
                <div className="ml-auto flex shrink-0 items-center gap-1 border-l border-zinc-200 pl-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateLayer(selectedLayer.id, { x: 50, y: 50 }, true)
                    }
                    title="Centrar"
                    className="rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100"
                  >
                    <AlignCenterHorizontal className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLayerOrder(selectedLayer.id, "up")}
                    title="Subir capa"
                    className="rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLayerOrder(selectedLayer.id, "down")}
                    title="Bajar capa"
                    className="rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateLayer(selectedLayer.id)}
                    title="Duplicar"
                    className="rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100"
                  >
                    <Copy className="h-4 w-4" />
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
                    title="Bloquear"
                    className={`rounded-lg p-1.5 ${
                      selectedLayer.locked
                        ? "bg-amber-100 text-amber-800"
                        : "text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    {selectedLayer.locked ? (
                      <Lock className="h-4 w-4" />
                    ) : (
                      <Unlock className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={selectedLayer.locked}
                    onClick={() => deleteLayer(selectedLayer.id)}
                    title="Eliminar"
                    className="rounded-lg p-1.5 text-zinc-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-35"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* CANVA DESK & CENTERED ARTBOARD */}
            <div
              onPointerDown={() => setSelectedLayerId(null)}
              className="relative flex flex-1 items-center justify-center overflow-auto p-6 sm:p-10"
            >
              <div
                ref={artboardRef}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                className={`relative w-full max-w-[460px] overflow-hidden rounded-sm shadow-2xl ring-1 ring-black/10 transition-transform ${
                  RATIO_META[artboardRatio].aspectClass
                } ${
                  canvasBg === "white"
                    ? "bg-white"
                    : canvasBg === "dark"
                      ? "bg-[#141416]"
                      : "bg-checkerboard"
                }`}
                style={{
                  transform: `scale(${zoomPct / 100})`,
                }}
              >
                {/* Magnetic Center Snap Guides */}
                {snapGuides.x && (
                  <div className="pointer-events-none absolute bottom-0 left-1/2 top-0 z-30 w-px -translate-x-1/2 bg-fuchsia-500" />
                )}
                {snapGuides.y && (
                  <div className="pointer-events-none absolute left-0 right-0 top-1/2 z-30 h-px -translate-y-1/2 bg-fuchsia-500" />
                )}

                {/* ALL LAYERS */}
                {layers.map((layer) => {
                  if (!layer.visible) return null;
                  const isSelected = selectedLayerId === layer.id;

                  const styleBox: React.CSSProperties =
                    layer.type === "image"
                      ? {
                          left: `${layer.x}%`,
                          top: `${layer.y}%`,
                          width: `${82 * layer.scale}%`,
                          height: `${82 * layer.scale}%`,
                          transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                          opacity: layer.opacity,
                          mixBlendMode: layer.blendMode,
                        }
                      : layer.type === "shape"
                        ? {
                            left: `${layer.x}%`,
                            top: `${layer.y}%`,
                            width: `${58 * layer.scale}%`,
                            height: `${58 * layer.scale}%`,
                            transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                            opacity: layer.opacity,
                          }
                        : {
                            left: `${layer.x}%`,
                            top: `${layer.y}%`,
                            width: "90%",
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
                          ? "z-20 ring-2 ring-violet-500 ring-offset-1 ring-offset-transparent"
                          : ""
                      }`}
                      style={styleBox}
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
                            filter: buildImageCssFilter(layer),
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

                      {/* Direct Canva Handles */}
                      {isSelected && !layer.locked && (
                        <>
                          <button
                            type="button"
                            aria-label="Rotar capa"
                            onPointerDown={(e) =>
                              startInteraction(e, layer, "rotate")
                            }
                            className="absolute -top-7 left-1/2 flex h-6 w-6 -translate-x-1/2 cursor-alias items-center justify-center rounded-full border border-violet-500 bg-white text-violet-700 shadow hover:bg-violet-600 hover:text-white"
                          >
                            <RotateCw className="h-3 w-3" />
                          </button>
                          <div
                            role="slider"
                            aria-label="Redimensionar capa"
                            aria-valuenow={Math.round(layer.scale * 100)}
                            onPointerDown={(e) =>
                              startInteraction(e, layer, "resize")
                            }
                            className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-violet-600 shadow-md hover:scale-125"
                          />
                        </>
                      )}
                    </div>
                  );
                })}

                {/* Master Look Live Non-Destructive Harmony Tint & Grain Overlay */}
                {masterLook.tintOpacity > 0 && (
                  <div
                    className="pointer-events-none absolute inset-0 z-25"
                    style={{
                      backgroundColor: masterLook.tintColor,
                      opacity: masterLook.tintOpacity,
                      mixBlendMode: masterLook.tintBlend,
                    }}
                  />
                )}
                {masterLook.grainOpacity > 0 && (
                  <div
                    className="pointer-events-none absolute inset-0 z-25"
                    style={{
                      opacity: masterLook.grainOpacity,
                      backgroundImage:
                        "radial-gradient(rgba(0,0,0,0.45) 1px, transparent 0)",
                      backgroundSize: "4px 4px",
                    }}
                  />
                )}
              </div>

              {/* Mobile Quick Horizontal Strip: Estilos Match en Vivo */}
              <div className="mt-3 flex w-full max-w-[460px] items-center gap-2 overflow-x-auto pb-1 xl:hidden">
                <span className="shrink-0 rounded-full bg-violet-600 px-2.5 py-1 text-[10px] font-bold text-white">
                  ✨ Match:
                </span>
                {contextualMatchStyles.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyMatchStyle(preset)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-[10px] font-bold transition ${
                      masterLook.id === preset.id
                        ? "border-violet-600 bg-violet-600 text-white"
                        : "border-zinc-300 bg-white text-zinc-800"
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              {/* Toast Feedback Pill */}
              {toastMessage && (
                <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-zinc-950/90 px-4 py-1.5 text-[11px] font-semibold text-white shadow-lg backdrop-blur">
                  {toastMessage}
                </div>
              )}
            </div>

            {/* CANVA BOTTOM FOOTER BAR (Ratio, Zoom, Quick Step 2 CTA) */}
            <div className="hidden h-11 shrink-0 items-center justify-between border-t border-zinc-200 bg-white px-4 text-xs lg:flex">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-zinc-500">
                  Formato:
                </span>
                {(["1:1", "3:4", "2:1"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setArtboardRatio(r)}
                    className={`rounded-md px-2 py-1 font-mono text-[11px] font-bold ${
                      artboardRatio === r
                        ? "bg-zinc-950 text-white"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                    }`}
                  >
                    {r}
                  </button>
                ))}
                <span className="ml-2 font-mono text-[11px] text-zinc-400">
                  {layers.length} capas · Match: {masterLook.name}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMatchPanelOpen((v) => !v)}
                  className={`hidden items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold xl:inline-flex ${
                    matchPanelOpen
                      ? "border-violet-300 bg-violet-50 text-violet-800"
                      : "border-zinc-200 bg-white text-zinc-600"
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  Estilos Match
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoomPct((z) => Math.max(60, z - 10))}
                    aria-label="Alejar"
                    className="rounded p-1 text-zinc-600 hover:bg-zinc-100"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="range"
                    min={60}
                    max={140}
                    value={zoomPct}
                    onChange={(e) => setZoomPct(Number(e.target.value))}
                    className="w-24 accent-violet-600"
                  />
                  <button
                    type="button"
                    onClick={() => setZoomPct((z) => Math.min(140, z + 10))}
                    aria-label="Acercar"
                    className="rounded p-1 text-zinc-600 hover:bg-zinc-100"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 font-mono text-[11px] font-bold text-zinc-700">
                    {zoomPct}%
                  </span>
                </div>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleProceedToProducts}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-violet-700"
                >
                  Probar en Camisetas / Mugs
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* MOBILE BOTTOM CANVA ICON RAIL */}
            <nav className="z-30 flex h-14 shrink-0 items-center justify-around border-t border-zinc-200 bg-[#18191B] px-1 text-zinc-400 lg:hidden">
              {railItems.map((item) => {
                const Icon = item.icon;
                const active = drawerOpen && activeRail === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectRail(item.id)}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-semibold ${
                      active ? "text-cyan-400" : "text-zinc-400"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* 4. RIGHT-SIDE LIVE "ESTILOS MATCH" RECOMMENDATION PANEL (Desktop xl+) */}
          {matchPanelOpen && (
            <aside className="hidden w-[256px] shrink-0 flex-col border-l border-zinc-200 bg-white xl:flex">
              <div className="border-b border-zinc-200 px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-zinc-950">
                    <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                    Estilos Match en Vivo
                  </span>
                  <button
                    type="button"
                    onClick={() => setMatchPanelOpen(false)}
                    aria-label="Ocultar panel de estilos"
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-0.5 text-[10px] leading-snug text-zinc-500">
                  Sugerencias basadas en tu edición actual. Elige un estilo y
                  sigue modificando tus capas.
                </p>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
                {contextualMatchStyles.map((preset) => {
                  const isActive = masterLook.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyMatchStyle(preset)}
                      className={`group w-full overflow-hidden rounded-2xl border p-2 text-left transition ${
                        isActive
                          ? "border-violet-600 bg-violet-50/70 ring-2 ring-violet-500/20"
                          : "border-zinc-200 bg-zinc-50/70 hover:border-zinc-950 hover:bg-white"
                      }`}
                    >
                      {/* Live Mini-Preview of the User's ACTUAL Layers with this Match Style! */}
                      <div
                        className="relative mb-2 aspect-[16/10] w-full overflow-hidden rounded-xl border border-zinc-200/80 bg-white"
                        style={{ filter: preset.previewCssFilter }}
                      >
                        {layers
                          .filter((l) => l.visible)
                          .map((l) =>
                            l.type === "image" ? (
                              <img
                                key={l.id}
                                src={l.src}
                                alt=""
                                className="pointer-events-none absolute object-contain"
                                style={{
                                  left: `${l.x}%`,
                                  top: `${l.y}%`,
                                  width: `${76 * l.scale}%`,
                                  height: `${76 * l.scale}%`,
                                  transform: `translate(-50%, -50%) rotate(${l.rotation}deg)`,
                                }}
                              />
                            ) : l.type === "shape" ? (
                              <img
                                key={l.id}
                                src={buildShapeDataUrl(l)}
                                alt=""
                                className="pointer-events-none absolute object-contain"
                                style={{
                                  left: `${l.x}%`,
                                  top: `${l.y}%`,
                                  width: `${52 * l.scale}%`,
                                  height: `${52 * l.scale}%`,
                                  transform: `translate(-50%, -50%) rotate(${l.rotation}deg)`,
                                }}
                              />
                            ) : null
                          )}
                        {preset.masterLook.tintOpacity > 0 && (
                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                              backgroundColor: preset.masterLook.tintColor,
                              opacity: preset.masterLook.tintOpacity,
                              mixBlendMode: preset.masterLook.tintBlend,
                            }}
                          />
                        )}
                        <span className="absolute right-1.5 top-1.5 rounded-full bg-zinc-950/80 px-2 py-0.5 text-[9px] font-bold text-white">
                          {preset.badge}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-bold text-zinc-950">
                          {preset.name}
                        </span>
                        <div className="flex shrink-0 gap-0.5">
                          {preset.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="h-2.5 w-2.5 rounded-full border border-zinc-300"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-0.5 text-[10px] leading-tight text-zinc-500">
                        {preset.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Fine-Tune Controls for Active Master Look */}
              <div className="border-t border-zinc-200 bg-zinc-50 p-3 space-y-2 text-[10px]">
                <p className="font-bold uppercase tracking-wider text-zinc-700">
                  Afinar estilo aplicado
                </p>
                <label className="flex items-center justify-between gap-2 font-semibold text-zinc-600">
                  <span>Tinte armonía</span>
                  <input
                    type="range"
                    min={0}
                    max={0.45}
                    step={0.02}
                    value={masterLook.tintOpacity}
                    onChange={(e) =>
                      setMasterLook((prev) => ({
                        ...prev,
                        tintOpacity: Number(e.target.value),
                      }))
                    }
                    className="w-24 accent-violet-600"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 font-semibold text-zinc-600">
                  <span>Grano vintage</span>
                  <input
                    type="range"
                    min={0}
                    max={0.38}
                    step={0.02}
                    value={masterLook.grainOpacity}
                    onChange={(e) =>
                      setMasterLook((prev) => ({
                        ...prev,
                        grainOpacity: Number(e.target.value),
                      }))
                    }
                    className="w-24 accent-violet-600"
                  />
                </label>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Soft Eraser, Streetwear Bottom Fade & Rectangle Crop Modal */}
      {(() => {
        const cropTarget = layers.find(
          (l): l is ImageLayer => l.id === cropEraseLayerId && l.type === "image"
        );
        if (!cropTarget) return null;
        return (
          <ImageCropEraseModal
            open={true}
            src={cropTarget.src}
            layerName={cropTarget.name}
            onClose={() => setCropEraseLayerId(null)}
            onApply={(res) => {
              updateLayer(
                cropTarget.id,
                {
                  src: res.dataUrl,
                  naturalWidth: res.width,
                  naturalHeight: res.height,
                },
                true
              );
              showToast(
                "Recorte y borrado aplicados a la capa (Ctrl+Z para deshacer)."
              );
            }}
          />
        );
      })()}
    </div>
  );
}
