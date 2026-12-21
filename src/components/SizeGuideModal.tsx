"use client";

import React from "react";
import { Ruler, X } from "lucide-react";
import type { BlankProduct } from "@/data/catalog";
import { getEffectivePrintSpec } from "@/data/catalog";
import { formatCop } from "@/contracts/design";

interface SizeGuideModalProps {
  product: BlankProduct;
  open: boolean;
  onClose: () => void;
  selectedSizeCode?: string;
  onSelectSize?: (code: string) => void;
}

export function SizeGuideModal({
  product,
  open,
  onClose,
  selectedSizeCode,
  onSelectSize,
}: SizeGuideModalProps) {
  if (!open) return null;

  const isGarment =
    product.productType === "camiseta" || product.productType === "buso";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Guía de tallas para ${product.name}`}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <Ruler className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-zinc-950">
                Guía de Tallas & Área Imprimible
              </h3>
              <p className="text-xs text-zinc-500">
                {product.name} · {product.fitSummary}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de tallas"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-5">
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
            <strong>Importante sobre proporciones:</strong> Cada talla ajusta
            automáticamente el área máxima de estampado en milímetros para que
            tu arte conserve proporción profesional (no imprimimos igual una
            Infantil 8 que una XL Oversize).
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 font-mono text-[11px] uppercase text-zinc-600">
                <tr>
                  <th className="px-3.5 py-2.5">Talla</th>
                  <th className="px-3.5 py-2.5">Fit / Segmento</th>
                  {isGarment ? (
                    <>
                      <th className="px-3.5 py-2.5">Pecho (cm)</th>
                      <th className="px-3.5 py-2.5">Largo (cm)</th>
                      <th className="px-3.5 py-2.5">Hombro (cm)</th>
                    </>
                  ) : (
                    <th className="px-3.5 py-2.5">Dimensiones</th>
                  )}
                  <th className="px-3.5 py-2.5">Área Estampado</th>
                  <th className="px-3.5 py-2.5">Precio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {product.sizes.map((size) => {
                  const spec = getEffectivePrintSpec(product, size.code);
                  const isSelected = selectedSizeCode === size.code;
                  return (
                    <tr
                      key={size.code}
                      onClick={() => {
                        onSelectSize?.(size.code);
                        onClose();
                      }}
                      className={`cursor-pointer transition ${
                        isSelected
                          ? "bg-orange-50/80 font-semibold"
                          : "hover:bg-zinc-50"
                      }`}
                    >
                      <td className="px-3.5 py-3 font-mono font-bold text-zinc-950">
                        {size.label}
                      </td>
                      <td className="px-3.5 py-3 text-zinc-600">
                        <span className="inline-block rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700">
                          {size.segment}
                        </span>
                        <div className="mt-0.5 text-[11px]">{size.fitNote}</div>
                      </td>
                      {isGarment ? (
                        <>
                          <td className="px-3.5 py-3 font-mono">
                            {size.measurementsCm.chest ?? "—"}
                          </td>
                          <td className="px-3.5 py-3 font-mono">
                            {size.measurementsCm.length ?? "—"}
                          </td>
                          <td className="px-3.5 py-3 font-mono">
                            {size.measurementsCm.shoulder ?? "—"}
                          </td>
                        </>
                      ) : (
                        <td className="px-3.5 py-3 font-mono text-zinc-700">
                          {size.measurementsCm.circumference ??
                            `${size.measurementsCm.diameter ?? "—"} × ${size.measurementsCm.height ?? "—"} cm`}
                        </td>
                      )}
                      <td className="px-3.5 py-3 font-mono text-emerald-700">
                        {Math.round(spec.widthMm / 10)} ×{" "}
                        {Math.round(spec.heightMm / 10)} cm
                      </td>
                      <td className="px-3.5 py-3 font-mono font-semibold text-zinc-950">
                        {formatCop(product.basePriceCop + size.priceDeltaCop)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-[11px] text-zinc-500">
            Tolerancia textil de confección ±1.5 cm. Si prefieres un calce
            menos holgado en prendas Oversize, selecciona una talla abajo de tu
            talla regular.
          </p>
        </div>
      </div>
    </div>
  );
}
