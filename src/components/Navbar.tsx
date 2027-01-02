"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Layers,
  Menu,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";

const NAV_LINKS = [
  { href: "/#productos", label: "Productos & Tallas" },
  { href: "/#plantillas", label: "Plantillas" },
  { href: "/#preprensa", label: "Calidad 300 DPI" },
  { href: "/estudio", label: "Estudio de Creación" },
];

export function Navbar() {
  const pathname = usePathname();
  const { totalUnits, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="group flex items-center gap-2.5 focus:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-sm transition-transform group-hover:scale-105">
            <Layers className="h-4 w-4 text-orange-400" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-base font-bold tracking-tight text-zinc-950">
              PALOMINO<span className="text-orange-600">.STUDIO</span>
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              Bogotá · DTF & Sublimación
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors ${
                  active
                    ? "text-zinc-950"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/estudio"
            className="hidden items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-110 sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Estudio de Creación
          </Link>

          <button
            type="button"
            onClick={openCart}
            aria-label="Abrir carrito de compras"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-900 transition hover:border-zinc-950 hover:bg-zinc-50"
          >
            <ShoppingBag className="h-4 w-4" />
            {totalUnits > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-600 px-1 font-mono text-[10px] font-bold text-white">
                {totalUnits}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Abrir menú móvil"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-900 md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-100"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/estudio"
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-3 text-sm font-bold text-white"
            >
              <Sparkles className="h-4 w-4" />
              Abrir Estudio de Creación
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
