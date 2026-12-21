"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { calculateVolumeUnitPrice, formatCop } from "@/contracts/design";

export function CartDrawer() {
  const {
    items,
    isOpen,
    totalUnits,
    totalCop,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [city, setCity] = useState<"bogota" | "nacional">("bogota");
  const [customerName, setCustomerName] = useState("");
  const [orderSubmittedId, setOrderSubmittedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const shippingCop =
    items.length === 0 ? 0 : totalCop >= 220000 ? 0 : city === "bogota" ? 10000 : 18000;
  const grandTotal = totalCop + shippingCop;

  const handleCheckout = () => {
    const orderCode = `PAL-${Math.floor(100000 + Math.random() * 900000)}`;
    setOrderSubmittedId(orderCode);
  };

  const buildWhatsAppUrl = () => {
    const lines = [
      `Hola Palomino Studio 👋 Quiero confirmar mi pedido personalizado:`,
      customerName ? `Cliente: ${customerName}` : null,
      `Destino: ${city === "bogota" ? "Bogotá" : "Envío Nacional Colombia"}`,
      ...items.map((item, idx) => {
        const pricing = calculateVolumeUnitPrice(item.baseUnitPriceCop, item.quantity);
        return `${idx + 1}. ${item.productName} | Color: ${item.colorName} | Talla: ${item.sizeLabel} | Cant: ${item.quantity} (${pricing.tierLabel}) | Arte ID: ${item.designJson.designId} | ${formatCop(pricing.subtotalCop)}`;
      }),
      `Envío: ${shippingCop === 0 ? "GRATIS" : formatCop(shippingCop)}`,
      `TOTAL: ${formatCop(grandTotal)}`,
    ].filter(Boolean);

    return `https://wa.me/573000000000?text=${encodeURIComponent(lines.join("\n"))}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Carrito de pedidos personalizados"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-orange-600" />
            <div>
              <h2 className="font-display text-base font-bold text-zinc-950">
                Tu Pedido ({totalUnits})
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Descuento automático por volumen B2B
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setOrderSubmittedId(null);
              closeCart();
            }}
            aria-label="Cerrar carrito"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {orderSubmittedId ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="mt-3 font-display text-lg font-bold text-zinc-950">
                Orden registrada en estado borrador
              </h3>
              <p className="mt-1 font-mono text-xs font-semibold text-emerald-800">
                Código: {orderSubmittedId} · Estado: pendiente_pago
              </p>
              <p className="mt-2 text-xs text-zinc-600">
                Tu contrato <code className="font-mono">design_json</code> y tu
                preprensa a 300 DPI quedaron vinculados. Puedes finalizar por
                Wompi (fase pasarela) o enviar aprobación inmediata por WhatsApp.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  Aprobar arte y pagar por WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    setOrderSubmittedId(null);
                    closeCart();
                  }}
                  className="rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Limpiar carrito y seguir diseñando
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="mt-3 font-display text-sm font-bold text-zinc-900">
                Aún no tienes prendas personalizadas
              </p>
              <p className="mt-1 max-w-xs text-xs text-zinc-500">
                Elige una plantilla de Anime, JDM, Momazos o Familia y edítala
                en el Estudio 2D sobre camiseta, buso, mug o gorra.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const pricing = calculateVolumeUnitPrice(
                  item.baseUnitPriceCop,
                  item.quantity
                );
                return (
                  <div
                    key={item.cartItemId}
                    className="flex gap-3.5 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3"
                  >
                    <img
                      src={item.previewDataUrl}
                      alt={item.productName}
                      className="h-20 w-20 shrink-0 rounded-xl border border-zinc-200 bg-white object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-xs font-bold text-zinc-950">
                          {item.productName}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeItem(item.cartItemId)}
                          aria-label="Eliminar producto"
                          className="text-zinc-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-600">
                        {item.colorName} · Talla <strong>{item.sizeLabel}</strong>
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-emerald-700">
                        {item.technique} · {item.dpiLabel}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.cartItemId, item.quantity - 1)
                            }
                            aria-label="Disminuir cantidad"
                            className="flex h-7 w-7 items-center justify-center text-zinc-600 hover:bg-zinc-100"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-8 text-center font-mono text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.cartItemId, item.quantity + 1)
                            }
                            aria-label="Aumentar cantidad"
                            className="flex h-7 w-7 items-center justify-center text-zinc-600 hover:bg-zinc-100"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="font-mono text-xs font-bold text-zinc-950">
                            {formatCop(pricing.subtotalCop)}
                          </p>
                          {pricing.discountPct > 0 && (
                            <p className="font-mono text-[10px] font-semibold text-orange-600">
                              -{pricing.discountPct}% volumen
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && !orderSubmittedId && (
          <div className="border-t border-zinc-200 bg-zinc-50 p-5">
            <div className="mb-3 space-y-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Tu nombre o empresa (opcional)"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCity("bogota")}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    city === "bogota"
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-white text-zinc-700"
                  }`}
                >
                  Bogotá ($10.000)
                </button>
                <button
                  type="button"
                  onClick={() => setCity("nacional")}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    city === "nacional"
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-white text-zinc-700"
                  }`}
                >
                  Colombia ($18.000)
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal ({totalUnits} uds)</span>
                <span className="font-mono font-semibold">{formatCop(totalCop)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Envío {totalCop >= 220000 ? "(Gratis > $220k)" : ""}</span>
                <span className="font-mono font-semibold">
                  {shippingCop === 0 ? "GRATIS" : formatCop(shippingCop)}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2 text-sm font-bold text-zinc-950">
                <span>Total estimado</span>
                <span className="font-mono">{formatCop(grandTotal)}</span>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleCheckout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-xs font-bold text-white transition hover:bg-orange-600"
              >
                <ShieldCheck className="h-4 w-4 text-orange-400" />
                Generar Orden & Aprobar Arte
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
