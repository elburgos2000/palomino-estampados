"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Brush,
  Check,
  Crop,
  Eraser,
  RotateCcw,
  Scissors,
  Sparkles,
  Undo2,
  Wand2,
  X,
} from "lucide-react";

interface ImageCropEraseModalProps {
  open: boolean;
  src: string;
  layerName: string;
  onClose: () => void;
  onApply: (result: { dataUrl: string; width: number; height: number }) => void;
}

type ToolMode = "erase" | "restore" | "wand" | "crop";

export function ImageCropEraseModal({
  open,
  src,
  layerName,
  onClose,
  onApply,
}: ImageCropEraseModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [tool, setTool] = useState<ToolMode>("erase");
  const [brushSize, setBrushSize] = useState<number>(48);
  const [softness, setSoftness] = useState<number>(65);
  const [wandTolerance, setWandTolerance] = useState<number>(36);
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

      // Keep clean offscreen backup for Photoshop-style Restore Brush
      const backup = document.createElement("canvas");
      backup.width = w;
      backup.height = h;
      backup.getContext("2d")?.drawImage(img, 0, 0, w, h);
      originalCanvasRef.current = backup;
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
    const orig = originalCanvasRef.current;
    if (!canvas || !orig) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(orig, 0, 0);
    setStrokesHistory([]);
    setCropTop(0);
    setCropBottom(0);
    setCropLeft(0);
    setCropRight(0);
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

  const paintDab = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    const radius = (brushSize / 2) * (imgDims.w / 600);

    if (tool === "erase") {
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
      return;
    }

    if (tool === "restore" && originalCanvasRef.current) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(originalCanvasRef.current, 0, 0);
      ctx.restore();
    }
  };

  /**
   * Photoshop-style Magic Wand: click ANY color in the image to erase matching pixels
   * within tolerance (with smooth anti-aliased falloff).
   */
  const runMagicWandAt = (px: number, py: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const ix = Math.max(0, Math.min(canvas.width - 1, Math.round(px)));
    const iy = Math.max(0, Math.min(canvas.height - 1, Math.round(py)));

    pushSnapshot();
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    const sampleOffset = (iy * canvas.width + ix) * 4;
    if (d[sampleOffset + 3] === 0) return;

    const tr = d[sampleOffset];
    const tg = d[sampleOffset + 1];
    const tb = d[sampleOffset + 2];
    const tol = wandTolerance * 1.65;
    const feather = tol * 0.35;

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const dist = Math.hypot(d[i] - tr, d[i + 1] - tg, d[i + 2] - tb);
      if (dist <= tol) {
        d[i + 3] = 0;
      } else if (dist <= tol + feather) {
        const factor = (dist - tol) / Math.max(1, feather);
        d[i + 3] = Math.round(d[i + 3] * factor);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (tool === "wand") {
      runMagicWandAt(pt.x, pt.y);
      return;
    }
    if (tool !== "erase" && tool !== "restore") return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    pushSnapshot();
    isDrawingRef.current = true;
    lastPointRef.current = pt;
    paintDab(ctx, pt.x, pt.y);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if ((tool !== "erase" && tool !== "restore") || !isDrawingRef.current) return;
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
      paintDab(ctx, ix, iy);
    }

    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  /**
   * 1-Click Streetwear Soft Bottom Fade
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
   * 1-Click Radial Vignette Soft Edges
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

  /**
   * Photoshop-style Defringe / Halo Cleaner: erodes 1px of semi-transparent edge pixels
   * to remove faint white/gray halos left around hair or borders after AI cutout.
   */
  const handleDefringeHalo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    pushSnapshot();
    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.getImageData(0, 0, w, h);
    const srcAlpha = new Uint8ClampedArray(w * h);
    for (let i = 0; i < w * h; i++) {
      srcAlpha[i] = imgData.data[i * 4 + 3];
    }

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const a = srcAlpha[idx];
        if (a === 0) continue;
        // Minimum neighbor alpha (1-pixel morphological erosion of fringe)
        const minNeighbor = Math.min(
          srcAlpha[idx - 1],
          srcAlpha[idx + 1],
          srcAlpha[idx - w],
          srcAlpha[idx + w]
        );
        if (minNeighbor < 180) {
          imgData.data[idx * 4 + 3] = Math.round(minNeighbor * 0.55);
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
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
      aria-label="Retoque nivel Photoshop: Borrador, Restaurar, Varita Mágica y Recorte"
    >
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-950">
              Retoque Pro (Nivel Photoshop) · {layerName}
            </h2>
            <p className="text-[11px] text-zinc-500">
              Borra con pincel suave, recupera zonas con Restaurar, quita
              cualquier color con Varita Mágica o limpia rebordes (Defringe).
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
          <div className="inline-flex flex-wrap rounded-xl border border-zinc-200 bg-white p-1">
            {[
              { id: "erase" as const, label: "Borrador", icon: Eraser },
              { id: "restore" as const, label: "Restaurar", icon: Brush },
              { id: "wand" as const, label: "Varita color", icon: Wand2 },
              { id: "crop" as const, label: "Recortar", icon: Crop },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTool(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    tool === item.id
                      ? "bg-violet-600 text-white"
                      : "text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {(tool === "erase" || tool === "restore") && (
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700">
                Pincel ({brushSize}px)
                <input
                  type="range"
                  min={12}
                  max={140}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="w-20 accent-violet-600"
                />
              </label>
              {tool === "erase" && (
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700">
                  Suave ({softness}%)
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={softness}
                    onChange={(e) => setSoftness(Number(e.target.value))}
                    className="w-16 accent-violet-600"
                  />
                </label>
              )}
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
              <button
                type="button"
                onClick={handleDefringeHalo}
                title="Recorta 1px del contorno para limpiar halos blancos"
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-sky-900 hover:bg-sky-100"
              >
                <Scissors className="h-3 w-3" />
                Limpiar halo
              </button>
            </div>
          )}

          {tool === "wand" && (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700">
                Tolerancia de color ({wandTolerance})
                <input
                  type="range"
                  min={8}
                  max={85}
                  value={wandTolerance}
                  onChange={(e) => setWandTolerance(Number(e.target.value))}
                  className="w-28 accent-violet-600"
                />
              </label>
              <button
                type="button"
                onClick={handleDefringeHalo}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-sky-900 hover:bg-sky-100"
              >
                <Scissors className="h-3 w-3" />
                Limpiar halo
              </button>
            </div>
          )}

          {tool === "crop" && (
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
              Restaurar todo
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
                tool === "crop" ? "cursor-default" : "cursor-crosshair"
              }`}
            />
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-white px-5 py-3.5">
          <p className="text-[11px] text-zinc-500">
            {tool === "erase"
              ? "Pasa el pincel para borrar. Si te pasas, cambia a Restaurar para recuperar los píxeles exactos."
              : tool === "restore"
                ? "Pinta sobre cualquier área borrada para devolver los píxeles originales de la imagen."
                : tool === "wand"
                  ? "Haz clic sobre cualquier color de la imagen para eliminarlo según la tolerancia."
                  : "Ajusta los 4 bordes para recortar exactamente la parte que necesitas."}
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
