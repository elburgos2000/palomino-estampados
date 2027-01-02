import type {
  DesignJsonV1,
  ImageLayer,
  ShapeLayer,
  TextLayer,
} from "@/contracts/design";
import { calculatePrepressDimensionsPx } from "@/contracts/design";
import type { BlankProduct, ProductColorVariant } from "@/data/catalog";
import {
  applyCanvasMaskClip,
  buildShapeDataUrl,
} from "@/lib/canva-elements";
import { blendModeToCanvasOp } from "@/lib/match-styles";

const FONT_MAP: Record<TextLayer["fontFamily"], string> = {
  display: '"Space Grotesk", "Inter", system-ui, sans-serif',
  sans: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"Geist Mono", ui-monospace, monospace',
  street: '"Impact", "Arial Black", "Space Grotesk", sans-serif',
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  layer: TextLayer,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  scaleFactor: number
) {
  if (!layer.visible || !layer.text.trim()) return;

  const content = layer.uppercase ? layer.text.toUpperCase() : layer.text;
  const cx = boxX + (layer.x / 100) * boxW;
  const cy = boxY + (layer.y / 100) * boxH;
  const fontSizePx = layer.fontSize * scaleFactor * layer.scale;

  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.translate(cx, cy);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.font = `${layer.fontWeight} ${fontSizePx}px ${FONT_MAP[layer.fontFamily]}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = layer.color;

  if (Math.abs(layer.curveAmount) < 2) {
    if (layer.strokeWidth > 0 && layer.strokeColor) {
      ctx.lineWidth = layer.strokeWidth * scaleFactor;
      ctx.strokeStyle = layer.strokeColor;
      ctx.strokeText(content, 0, 0);
    }
    ctx.fillText(content, 0, 0);
    ctx.restore();
    return;
  }

  // Curved arc text (ideal for mugs, varsity tees, and trucker caps)
  const chars = Array.from(content);
  const sign = layer.curveAmount > 0 ? 1 : -1;
  const intensity = Math.abs(layer.curveAmount) / 100;
  const radius = Math.max(
    fontSizePx * 1.4,
    (boxW * 1.35) / (intensity * 1.9 + 0.25)
  );
  const charWidths = chars.map(
    (ch) => ctx.measureText(ch).width + layer.letterSpacing * scaleFactor
  );
  const totalWidth = charWidths.reduce((sum, w) => sum + w, 0);
  const totalAngle = totalWidth / radius;

  let currentAngle = -totalAngle / 2;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const halfCharAngle = charWidths[i] / 2 / radius;
    currentAngle += halfCharAngle;

    ctx.save();
    ctx.translate(0, sign * radius);
    ctx.rotate(sign * currentAngle);
    ctx.translate(0, -sign * radius);

    if (layer.strokeWidth > 0 && layer.strokeColor) {
      ctx.lineWidth = layer.strokeWidth * scaleFactor;
      ctx.strokeStyle = layer.strokeColor;
      ctx.strokeText(ch, 0, 0);
    }
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    currentAngle += halfCharAngle;
  }

  ctx.restore();
}

async function drawImageLayer(
  ctx: CanvasRenderingContext2D,
  layer: ImageLayer,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  overrideBlend?: GlobalCompositeOperation
) {
  if (!layer.visible || !layer.src) return;

  const img = await loadImage(layer.src);
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxAspect = boxW / Math.max(1, boxH);

  let baseW = boxW * 0.86;
  let baseH = baseW / aspect;
  if (aspect < boxAspect) {
    baseH = boxH * 0.86;
    baseW = baseH * aspect;
  }

  const drawW = baseW * layer.scale;
  const drawH = baseH * layer.scale;
  const cx = boxX + (layer.x / 100) * boxW;
  const cy = boxY + (layer.y / 100) * boxH;

  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.globalCompositeOperation =
    overrideBlend ?? blendModeToCanvasOp(layer.blendMode);
  if ("filter" in ctx) {
    const glowPart =
      (layer.glowBlur ?? 0) > 0
        ? ` drop-shadow(0px 0px ${Math.round(
            (layer.glowBlur ?? 0) * (boxW / 380)
          )}px ${layer.glowColor ?? "#000000"})`
        : "";
    ctx.filter = `brightness(${layer.brightness ?? 100}%) contrast(${
      layer.contrast ?? 100
    }%) saturate(${layer.saturate ?? 100}%) grayscale(${
      layer.grayscale ?? 0
    }%) sepia(${layer.sepia ?? 0}%) hue-rotate(${
      layer.hueRotate ?? 0
    }deg)${glowPart}`;
  }
  ctx.translate(cx, cy);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
  applyCanvasMaskClip(ctx, layer.maskShape, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

async function drawShapeLayer(
  ctx: CanvasRenderingContext2D,
  layer: ShapeLayer,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  overrideBlend?: GlobalCompositeOperation
) {
  if (!layer.visible) return;
  const img = await loadImage(buildShapeDataUrl(layer));
  const baseSide = Math.min(boxW, boxH) * 0.65;
  const drawSide = baseSide * layer.scale;
  const cx = boxX + (layer.x / 100) * boxW;
  const cy = boxY + (layer.y / 100) * boxH;

  ctx.save();
  ctx.globalAlpha = layer.opacity;
  if (overrideBlend) {
    ctx.globalCompositeOperation = overrideBlend;
  }
  ctx.translate(cx, cy);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.drawImage(img, -drawSide / 2, -drawSide / 2, drawSide, drawSide);
  ctx.restore();
}

/**
 * Generates the CLEAN PREPRESS PNG (print_asset_url).
 * STRICT RULE: Never includes the blank product photo or mockup shadows.
 */
export async function renderPrepressAssetDataUrl(
  design: DesignJsonV1,
  options?: { includeCropMarks?: boolean; maxDimensionPx?: number }
): Promise<{
  dataUrl: string;
  targetWidthPx: number;
  targetHeightPx: number;
  exportedWidthPx: number;
  exportedHeightPx: number;
}> {
  const fullDims = calculatePrepressDimensionsPx(design.printSpec);
  const maxDim = options?.maxDimensionPx ?? 2400;
  const downscale = Math.min(
    1,
    maxDim / Math.max(fullDims.widthPx, fullDims.heightPx)
  );

  const widthPx = Math.max(300, Math.round(fullDims.widthPx * downscale));
  const heightPx = Math.max(300, Math.round(fullDims.heightPx * downscale));
  const bleedPx = Math.round(fullDims.bleedPx * downscale);

  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo inicializar el contexto 2D de preprensa.");

  ctx.clearRect(0, 0, widthPx, heightPx);

  const innerX = bleedPx;
  const innerY = bleedPx;
  const innerW = widthPx - bleedPx * 2;
  const innerH = heightPx - bleedPx * 2;
  const scaleFactor = innerW / 320;

  for (let idx = 0; idx < design.layers.length; idx++) {
    const layer = design.layers[idx];
    if (layer.type === "image") {
      // Preserve intentional layer-to-layer blend modes (multiply/overlay/soft-light/screen/darken/color) on upper layers
      const op: GlobalCompositeOperation =
        idx === 0 || layer.blendMode === "normal"
          ? "source-over"
          : blendModeToCanvasOp(layer.blendMode);
      await drawImageLayer(ctx, layer, innerX, innerY, innerW, innerH, op);
    } else if (layer.type === "shape") {
      await drawShapeLayer(ctx, layer, innerX, innerY, innerW, innerH, "source-over");
    } else {
      drawTextLayer(ctx, layer, innerX, innerY, innerW, innerH, scaleFactor);
    }
  }

  // Apply non-destructive Master Look (unified color harmony tint & vintage film grain) inside alpha silhouette
  if (design.masterLook) {
    const ml = design.masterLook;
    if (ml.tintOpacity > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "source-atop";
      ctx.globalAlpha = ml.tintOpacity;
      ctx.fillStyle = ml.tintColor;
      ctx.fillRect(innerX, innerY, innerW, innerH);
      ctx.restore();
    }
    if (ml.grainOpacity > 0) {
      const grainCanvas = document.createElement("canvas");
      grainCanvas.width = 128;
      grainCanvas.height = 128;
      const gctx = grainCanvas.getContext("2d");
      if (gctx) {
        const imgData = gctx.createImageData(128, 128);
        for (let i = 0; i < imgData.data.length; i += 4) {
          const v = Math.random() > 0.5 ? 255 : 0;
          imgData.data[i] = v;
          imgData.data[i + 1] = v;
          imgData.data[i + 2] = v;
          imgData.data[i + 3] = Math.round(ml.grainOpacity * 110);
        }
        gctx.putImageData(imgData, 0, 0);
        const pattern = ctx.createPattern(grainCanvas, "repeat");
        if (pattern) {
          ctx.save();
          ctx.globalCompositeOperation = "source-atop";
          ctx.fillStyle = pattern;
          ctx.fillRect(innerX, innerY, innerW, innerH);
          ctx.restore();
        }
      }
    }
  }

  if (options?.includeCropMarks && bleedPx > 4) {
    ctx.save();
    ctx.strokeStyle = "#0EA5E9";
    ctx.lineWidth = Math.max(2, Math.round(widthPx * 0.0018));
    const mark = Math.max(12, Math.round(bleedPx * 0.85));
    const corners: [number, number, number, number][] = [
      [innerX, innerY, -1, -1],
      [innerX + innerW, innerY, 1, -1],
      [innerX, innerY + innerH, -1, 1],
      [innerX + innerW, innerY + innerH, 1, 1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 4, cy);
      ctx.lineTo(cx + dx * mark, cy);
      ctx.moveTo(cx, cy + dy * 4);
      ctx.lineTo(cx, cy + dy * mark);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    dataUrl: canvas.toDataURL("image/png"),
    targetWidthPx: fullDims.widthPx,
    targetHeightPx: fullDims.heightPx,
    exportedWidthPx: widthPx,
    exportedHeightPx: heightPx,
  };
}

/**
 * Generates the CLIENT MOCKUP PREVIEW (preview_url) composited realistically onto the studio blank.
 */
export async function renderMockupPreviewDataUrl(
  design: DesignJsonV1,
  product: BlankProduct,
  colorVariant: ProductColorVariant,
  sizePx = 1024
): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = sizePx;
  canvas.height = sizePx;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo inicializar el contexto 2D de vista previa.");

  const blankImg = await loadImage(colorVariant.blankImage);
  ctx.drawImage(blankImg, 0, 0, sizePx, sizePx);

  const box = product.mockupPrintBox;
  const bx = (box.leftPct / 100) * sizePx;
  const by = (box.topPct / 100) * sizePx;
  const bw = (box.widthPct / 100) * sizePx;
  const bh = (box.heightPct / 100) * sizePx;

  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by, bw, bh);
  ctx.clip();

  const scaleFactor = bw / 320;
  const effectiveBlend: GlobalCompositeOperation = colorVariant.isDarkBlank
    ? "source-over"
    : "multiply";

  for (const layer of design.layers) {
    if (layer.type === "image") {
      await drawImageLayer(ctx, layer, bx, by, bw, bh, effectiveBlend);
    } else if (layer.type === "shape") {
      await drawShapeLayer(ctx, layer, bx, by, bw, bh, effectiveBlend);
    } else {
      drawTextLayer(ctx, layer, bx, by, bw, bh, scaleFactor);
    }
  }

  if (box.cylindricalCurve) {
    const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
    grad.addColorStop(0, "rgba(0,0,0,0.14)");
    grad.addColorStop(0.18, "rgba(255,255,255,0.22)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.02)");
    grad.addColorStop(0.84, "rgba(0,0,0,0.06)");
    grad.addColorStop(1, "rgba(0,0,0,0.20)");
    ctx.fillStyle = grad;
    ctx.fillRect(bx, by, bw, bh);
  }

  ctx.restore();

  return canvas.toDataURL("image/jpeg", 0.9);
}
