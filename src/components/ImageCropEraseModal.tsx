"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Crop,
  Eraser,
  RotateCcw,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";

interface ImageCropEraseModalProps {
  open: boolean;
  src: string;
  layerName: string;
  onClose: () => void;
  onApply: (result: { dataUrl: string; width: number; height: number }) => void;
}

type ToolMode = "erase" | "crop";

export function ImageCropEraseModal({
  open,
  src,
  layerName,
  onClose,
  onApply,
}: ImageCropEraseModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<ToolMode>("erase");
  const [brushSize, setBrushSize] = useState<number>(48);
  const [softness, setSoftness] = useState<number>(65);
  const [strokesHistory, setStrokesHistory] = useState<ImageData[]>([]);
  const [imgDims, setImgDims] = useState<{ w: number; h: number }>({
    w: 800,
    h: 800,
  });

  // Crop percentages (0..100)
  const [cropTop, setCropTop] = useState(0);
  const [cropBottom, setCropBottom] = useState(0);
  const [cropLeft, setCropLeft] = useState(0);
  const [cropRight, setCropRight] = useState(0);

  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  // Load source image onto editing canvas whenever modal opens
  useEffect(() => {
    if (!open || !src) return;
    setCropTop(0);
    setCropBottom(0);
    setCropLeft(0);
    setCropRight(0);
    setStrokesHistory([]);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const maxDim = 1200;
      const scale = Math.min(
        1,
        maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
      );
      const w = Math.max(100, Math.round((img.naturalWidth || 800) * scale));
      const h = Math.max(100, Math.round((img.naturalHeight || 800) * scale));
      setImgDims({ w, h });

      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
    };
    img.src = src;
  }, [open, src]);

  if (!open) return null;

  const pushSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setStrokesHistory((prev) => [...prev.slice(-19), snap]);
  };

  const handleUndoStroke = () => {
    const canvas = canvasRef.current;
    if (!canvas || strokesHistory.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const last = strokesHistory[strokesHistory.length - 1];
    ctx.putImageData(last, 0, 0);
    setStrokesHistory((prev) => prev.slice(0, -1));
  };

  const handleResetAll = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setStrokesHistory([]);
      setCropTop(0);
      setCropBottom(0);
      setCropLeft(0);
      setCropRight(0);
    };
    img.src = src;
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const eraseDab = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    const radius = (brushSize / 2) * (imgDims.w / 600);
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";

    if (softness > 5) {
      const innerR = radius * Math.max(0, 1 - softness / 100);
      const grad = ctx.createRadialGradient(x, y, innerR, x, y, radius);
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = "rgba(0,0,0,1)";
    }

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool !== "erase") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    pushSnapshot();
    isDrawingRef.current = true;
    const pt = getCanvasPoint(e);
    lastPointRef.current = pt;
    eraseDab(ctx, pt.x, pt.y);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool !== "erase" || !isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const pt = getCanvasPoint(e);
    const prev = lastPointRef.current ?? pt;
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    const step = Math.max(2, (brushSize * (imgDims.w / 600)) / 8);
    const steps = Math.max(1, Math.ceil(dist / step));

    for (let i = 1; i <= steps; i++) {
      const ix = prev.x + ((pt.x - prev.x) * i) / steps;
      const iy = prev.y + ((pt.y - prev.y) * i) / steps;
      eraseDab(ctx, ix, iy);
    }

    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  /**
   * 1-Click Streetwear Soft Bottom Fade: melts the bottom 30% smoothly into transparent
   * so foreground characters blend seamlessly over cars/posters behind them!
   */
  const handleApplyBottomFade = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    pushSnapshot();
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    const startY = canvas.height * 0.65;
    const grad = ctx.createLinearGradient(0, startY, 0, canvas.height);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,1)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, startY, canvas.width, canvas.height - startY);
    ctx.restore();
  };

  /**
   * 1-Click Radial Vignette Soft Edges: softens all 4 edges so the image blends smoothly.
   */
  const handleApplySoftEdges = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    pushSnapshot();
    ctx.save();
    ctx.globalCompositeOperation = "destination-in";
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const r = Math.min(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, r * 0.58, cx, cy, r * 1.02);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const sx = Math.round((cropLeft / 100) * canvas.width);
    const sy = Math.round((cropTop / 100) * canvas.height);
    const sw = Math.max(
      20,
      Math.round(((100 - cropLeft - cropRight) / 100) * canvas.width)
    );
    const sh = Math.max(
      20,
      Math.round(((100 - cropTop - cropBottom) / 100) * canvas.height)
    );

    const out = document.createElement("canvas");
    out.width = sw;
    out.height = sh;
    const octx = out.getContext("2d");
    if (!octx) return;

    octx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
    onApply({
      dataUrl: out.toDataURL("image/png"),
      width: sw,
      height: sh,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Recortar y borrar partes de imagen"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-950">
              Recortar y Borrar · {layerName}
            </h2>
            <p className="text-[11px] text-zinc-500">
              Borra elementos sobrantes (ej. latas o bordes), difumina para hacer{" "}
              <em>match</em> con el fondo o recorta solo el personaje que quieres.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode & Controls Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-5 py-3 text-xs">
          <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setTool("erase")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tool === "erase"
                  ? "bg-violet-600 text-white"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <Eraser className="h-3.5 w-3.5" />
              Borrador suave
            </button>
            <button
              type="button"
              onClick={() => setTool("crop")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tool === "crop"
                  ? "bg-violet-600 text-white"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <Crop className="h-3.5 w-3.5" />
              Recortar área
            </button>
          </div>

          {tool === "erase" ? (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700">
                Pincel ({brushSize}px)
                <input
                  type="range"
                  min={12}
                  max={140}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="w-24 accent-violet-600"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700">
                Difuminado ({softness}%)
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={softness}
                  onChange={(e) => setSoftness(Number(e.target.value))}
                  className="w-20 accent-violet-600"
                />
              </label>
              <button
                type="button"
                onClick={handleApplyBottomFade}
                className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[11px] font-bold text-violet-800 hover:bg-violet-100"
              >
                <Sparkles className="h-3 w-3" />
                Difuminar abajo
              </button>
              <button
                type="button"
                onClick={handleApplySoftEdges}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-zinc-700 hover:border-zinc-950"
              >
                Bordes suaves
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-zinc-700">
              <label className="flex items-center gap-1">
                Izq {cropLeft}%
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={cropLeft}
                  onChange={(e) =>
                    setCropLeft(Math.min(80 - cropRight, Number(e.target.value)))
                  }
                  className="w-16 accent-violet-600"
                />
              </label>
              <label className="flex items-center gap-1">
                Der {cropRight}%
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={cropRight}
                  onChange={(e) =>
                    setCropRight(Math.min(80 - cropLeft, Number(e.target.value)))
                  }
                  className="w-16 accent-violet-600"
                />
              </label>
              <label className="flex items-center gap-1">
                Arr {cropTop}%
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={cropTop}
                  onChange={(e) =>
                    setCropTop(Math.min(80 - cropBottom, Number(e.target.value)))
                  }
                  className="w-16 accent-violet-600"
                />
              </label>
              <label className="flex items-center gap-1">
                Abj {cropBottom}%
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={cropBottom}
                  onChange={(e) =>
                    setCropBottom(Math.min(80 - cropTop, Number(e.target.value)))
                  }
                  className="w-16 accent-violet-600"
                />
              </label>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={strokesHistory.length === 0}
              onClick={handleUndoStroke}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Deshacer
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-zinc-700 hover:bg-zinc-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar
            </button>
          </div>
        </div>

        {/* Editing Canvas Stage */}
        <div className="flex flex-1 items-center justify-center overflow-auto bg-[#E5E7EB] p-4">
          <div className="relative inline-block overflow-hidden rounded-xl border border-zinc-300 bg-checkerboard shadow-lg">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className={`block max-h-[56vh] max-w-full touch-none ${
                tool === "erase" ? "cursor-crosshair" : "cursor-default"
              }`}
            />
            {/* Crop Overlay Visual Mask */}
            {tool === "crop" && (
              <div className="pointer-events-none absolute inset-0">
                <div
                  className="absolute left-0 right-0 top-0 bg-black/55"
                  style={{ height: `${cropTop}%` }}
                />
                <div
                  className="absolute bottom-0 left-0 right-0 bg-black/55"
                  style={{ height: `${cropBottom}%` }}
                />
                <div
                  className="absolute left-0 bg-black/55"
                  style={{
                    top: `${cropTop}%`,
                    bottom: `${cropBottom}%`,
                    width: `${cropLeft}%`,
                  }}
                />
                <div
                  className="absolute right-0 bg-black/55"
                  style={{
                    top: `${cropTop}%`,
                    bottom: `${cropBottom}%`,
                    width: `${cropRight}%`,
                  }}
                />
                <div
                  className="absolute border-2 border-dashed border-cyan-400"
                  style={{
                    top: `${cropTop}%`,
                    bottom: `${cropBottom}%`,
                    left: `${cropLeft}%`,
                    right: `${cropRight}%`,
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-zinc-200 bg-white px-5 py-3.5">
          <p className="text-[11px] text-zinc-500">
            {tool === "erase"
              ? "Pasa el mouse o el dedo sobre lo que quieras borrar. Usa Difuminar abajo para fundir el personaje con la imagen detrás."
              : "Ajusta los 4 bordes para dejar solo el personaje o elemento que necesitas."}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700"
            >
              <Check className="h-4 w-4" />
              Aplicar al lienzo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
