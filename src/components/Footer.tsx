import React from "react";
import Link from "next/link";
import { Layers, MapPin, ShieldCheck, Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-zinc-950 text-zinc-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-orange-400">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <p className="font-display text-base font-bold text-white">
                  PALOMINO<span className="text-orange-500">.STUDIO</span>
                </p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                  Camilo Burgos Dev & BI · Bogotá, Colombia
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">
              Plataforma integral de estampados DTF y sublimación 2D-First.
              Separación estricta entre vista cliente realista y archivo limpio
              de preprensa a 300 DPI para garantizar color y nitidez de taller.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1">
                <MapPin className="h-3.5 w-3.5 text-orange-500" />
                Sede operativa Bogotá · Envíos Colombia
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Preprensa 300 DPI verificada
              </span>
            </div>
          </div>

          <div>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-widest text-zinc-400">
              Catálogo
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/estudio?blank=sku-tee-oversize" className="hover:text-white">
                  Camisetas Oversize 240g
                </Link>
              </li>
              <li>
                <Link href="/estudio?blank=sku-hoodie-heavy" className="hover:text-white">
                  Busos Hoodie 340g
                </Link>
              </li>
              <li>
                <Link href="/estudio?blank=sku-mug-11oz" className="hover:text-white">
                  Mugs Cerámica 11 oz
                </Link>
              </li>
              <li>
                <Link href="/estudio?blank=sku-cap-trucker" className="hover:text-white">
                  Gorras Trucker Sublimables
                </Link>
              </li>
              <li>
                <Link href="/estudio?blank=sku-tumbler-20oz" className="hover:text-white">
                  Termos Skinny 20 oz
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-widest text-zinc-400">
              Herramientas
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/estudio" className="inline-flex items-center gap-1.5 text-orange-400 hover:text-orange-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Estudio 2D + IA
                </Link>
              </li>
              <li>
                <Link href="/#plantillas" className="hover:text-white">
                  Colecciones y Plantillas
                </Link>
              </li>
              <li>
                <Link href="/#productos" className="hover:text-white">
                  Guía de Tallas y Mayoristas
                </Link>
              </li>
              <li className="text-zinc-500">
                Pagos: Wompi · PSE · Nequi · Tarjetas
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-zinc-800/80 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>
            © 2026 Palomino Studio — Camilo Burgos Dev & BI.
            Todos los derechos reservados.
          </p>
          <p className="font-mono">MVP 2D-First · Preprensa Contract v1.0</p>
        </div>
      </div>
    </footer>
  );
}
