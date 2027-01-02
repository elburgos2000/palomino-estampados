"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Cpu,
  Eye,
  Layers,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import {
  BLANK_PRODUCTS,
  DESIGN_CATEGORIES,
  DESIGN_TEMPLATES,
  type BlankProduct,
  type CategorySlug,
} from "@/data/catalog";
import { formatCop, VOLUME_TIERS } from "@/contracts/design";
import { SizeGuideModal } from "@/components/SizeGuideModal";

export function StorefrontHome() {
  // Interactive Hero state
  const [heroBlankId, setHeroBlankId] = useState<string>("sku-tee-oversize");
  const [heroTemplateId, setHeroTemplateId] =
    useState<string>("tpl-supra-sakura");
  const [heroColorIdx, setHeroColorIdx] = useState<number>(0);

  // Catalog filter state
  const [activeCategory, setActiveCategory] = useState<CategorySlug | "all">(
    "all"
  );

  // Size guide modal state
  const [sizeModalProduct, setSizeModalProduct] = useState<BlankProduct | null>(
    null
  );

  const heroBlank = useMemo(
    () => BLANK_PRODUCTS.find((p) => p.id === heroBlankId) ?? BLANK_PRODUCTS[0],
    [heroBlankId]
  );

  const heroColor = heroBlank.colors[heroColorIdx] ?? heroBlank.colors[0];

  const heroTemplate = useMemo(
    () =>
      DESIGN_TEMPLATES.find((t) => t.id === heroTemplateId) ??
      DESIGN_TEMPLATES[0],
    [heroTemplateId]
  );

  const filteredTemplates = useMemo(() => {
    if (activeCategory === "all") return DESIGN_TEMPLATES;
    return DESIGN_TEMPLATES.filter((t) => t.category === activeCategory);
  }, [activeCategory]);

  const handleHeroBlankChange = (id: string) => {
    setHeroBlankId(id);
    setHeroColorIdx(0);
  };

  return (
    <div className="flex flex-col">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-zinc-200 bg-white studio-grid">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              Estudio 2D-First · Preprensa 300 DPI · Bogotá
            </div>

            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.06] tracking-tight text-zinc-950 sm:text-5xl lg:text-[54px]">
              Estampa y sublima con{" "}
              <span className="text-orange-600">precisión de taller.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg">
              Personaliza <strong>camisetas oversize, busos hoodie, mugs 11 oz, gorras trucker y termos</strong> desde tu celular o PC. Elige plantillas de{" "}
              <span className="text-zinc-900 font-medium">
                Anime, Motos & Carros, Momazos, Día del Padre, Familia o Religioso
              </span>{" "}
              o crea un diseño único con IA.
            </p>

            {/* Primary CTAs */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/estudio?blank=${heroBlank.id}&template=${heroTemplate.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:brightness-110"
              >
                <Sparkles className="h-4 w-4" />
                Ir al Estudio de Creación
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#plantillas"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-zinc-300 bg-white px-7 py-3.5 text-sm font-bold text-zinc-900 transition hover:border-zinc-950"
              >
                Explorar Plantillas
              </a>
            </div>

            {/* Trust Stats */}
            <div className="mt-9 grid grid-cols-3 gap-4 border-t border-zinc-200/80 pt-6">
              <div>
                <p className="font-mono text-lg font-bold text-zinc-950 sm:text-xl">
                  300 DPI
                </p>
                <p className="text-xs text-zinc-500">
                  Preprensa separada sin sombras de mockup
                </p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-zinc-950 sm:text-xl">
                  5+ Blanks
                </p>
                <p className="text-xs text-zinc-500">
                  Tallas reales Infantil 8 hasta XXL
                </p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-zinc-950 sm:text-xl">
                  24–48 h
                </p>
                <p className="text-xs text-zinc-500">
                  Producción en Bogotá y envíos nacionales
                </p>
              </div>
            </div>
          </div>

          {/* Right Live Interactive 2D Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-xl shadow-zinc-950/5 sm:p-5">
              {/* Blank Switcher Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-3">
                {BLANK_PRODUCTS.map((blank) => (
                  <button
                    key={blank.id}
                    type="button"
                    onClick={() => handleHeroBlankChange(blank.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      heroBlank.id === blank.id
                        ? "bg-zinc-950 text-white"
                        : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                    }`}
                  >
                    {blank.shortName}
                  </button>
                ))}
              </div>

              {/* Realistic 2D Composite Stage */}
              <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#F3F4F6]">
                <img
                  src={heroColor.blankImage}
                  alt={`${heroBlank.name} color ${heroColor.name}`}
                  className="h-full w-full object-cover select-none"
                />
                {/* Printable zone live preview */}
                <div
                  className="pointer-events-none absolute overflow-hidden"
                  style={{
                    left: `${heroBlank.mockupPrintBox.leftPct}%`,
                    top: `${heroBlank.mockupPrintBox.topPct}%`,
                    width: `${heroBlank.mockupPrintBox.widthPct}%`,
                    height: `${heroBlank.mockupPrintBox.heightPct}%`,
                    borderRadius: heroBlank.mockupPrintBox.borderRadiusPct
                      ? `${heroBlank.mockupPrintBox.borderRadiusPct}%`
                      : undefined,
                  }}
                >
                  <img
                    src={heroTemplate.artworkSrc}
                    alt={heroTemplate.title}
                    className="h-full w-full object-contain transition-all duration-300"
                    style={{
                      mixBlendMode: heroColor.isDarkBlank ? "normal" : "multiply",
                      opacity: heroColor.isDarkBlank ? 0.94 : 0.92,
                    }}
                  />
                  {heroBlank.mockupPrintBox.cylindricalCurve && (
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(90deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.22) 20%, rgba(255,255,255,0.02) 52%, rgba(0,0,0,0.18) 100%)",
                      }}
                    />
                  )}
                </div>

                {/* Top technical badge */}
                <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 font-mono text-[10px] font-semibold text-zinc-800 shadow-xs backdrop-blur">
                  <Eye className="h-3 w-3 text-orange-600" />
                  VISTA CLIENTE 2D · {heroColor.recommendedTechnique}
                </div>

                {/* Color swatches overlay if multiple */}
                {heroBlank.colors.length > 1 && (
                  <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-white/90 p-1.5 shadow-xs backdrop-blur">
                    {heroBlank.colors.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setHeroColorIdx(idx)}
                        title={c.name}
                        aria-label={`Color ${c.name}`}
                        className={`h-5 w-5 rounded-full border transition ${
                          heroColorIdx === idx
                            ? "scale-110 border-orange-500 ring-2 ring-orange-500/30"
                            : "border-zinc-300"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Sample Switcher */}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                  {DESIGN_TEMPLATES.slice(0, 5).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setHeroTemplateId(tpl.id)}
                      title={tpl.title}
                      className={`h-11 w-11 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        heroTemplate.id === tpl.id
                          ? "border-orange-600 ring-2 ring-orange-500/20"
                          : "border-zinc-200 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={tpl.artworkSrc}
                        alt={tpl.title}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>

                <Link
                  href={`/estudio?blank=${heroBlank.id}&template=${heroTemplate.id}&color=${heroColor.id}`}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-orange-700"
                >
                  Editar sobre {heroBlank.shortName}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRODUCTS & SIZING MATRIX SECTION */}
      <section id="productos" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-orange-600">
              Catálogo de Blancos & Tallas Reales
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-950">
              No solo mugs: personaliza prendas, gorras y termos
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600">
              Cada prenda cuenta con patronaje, gramaje y medidas en centímetros reales. El área de estampado se calibra automáticamente según la talla elegida.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {VOLUME_TIERS.slice(1).map((tier) => (
              <span
                key={tier.label}
                className="rounded-full border border-zinc-200 bg-white px-3 py-1 font-mono text-[11px] font-semibold text-zinc-700"
              >
                {tier.label}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BLANK_PRODUCTS.map((product) => {
            const primaryColor = product.colors[0];
            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:border-zinc-400 hover:shadow-lg"
              >
                <div className="relative aspect-square overflow-hidden bg-[#F3F4F6]">
                  <img
                    src={primaryColor.blankImage}
                    alt={product.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 font-mono text-[10px] font-bold text-zinc-800 shadow-xs">
                    {primaryColor.recommendedTechnique}
                  </div>
                  <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-zinc-950/85 px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {product.rating.toFixed(1)} ({product.reviewCount})
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-zinc-950">
                      {product.name}
                    </h3>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                    {product.description}
                  </p>

                  {/* Fit & Print Area */}
                  <div className="mt-4 space-y-2 rounded-xl bg-zinc-50 p-3 text-[11px]">
                    <div className="flex items-center justify-between text-zinc-700">
                      <span className="font-medium">Calce / Capacidad</span>
                      <span className="font-semibold text-zinc-950">
                        {product.fitSummary.split("·")[0].trim()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-zinc-700">
                      <span className="font-medium">Área imprimible base</span>
                      <span className="font-mono font-semibold text-emerald-700">
                        {product.printSpec.widthMm} × {product.printSpec.heightMm} mm
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-zinc-700">
                      <span className="font-medium">Tallas disponibles</span>
                      <span className="font-mono text-zinc-900">
                        {product.sizes.map((s) => s.code.replace("-KID", "")).join(" · ")}
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto pt-5">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-[11px] text-zinc-500">Desde</span>
                        <p className="font-mono text-xl font-bold text-zinc-950">
                          {formatCop(product.basePriceCop)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSizeModalProduct(product)}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-zinc-950 hover:text-zinc-950"
                      >
                        <Ruler className="h-3.5 w-3.5" />
                        Tallas y medidas
                      </button>
                    </div>

                    <Link
                      href={`/estudio?blank=${product.id}`}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-xs font-bold text-white transition hover:bg-orange-600"
                    >
                      Personalizar en Estudio 2D
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* CLASSIFIED TEMPLATES GALLERY */}
      <section
        id="plantillas"
        className="border-y border-zinc-200 bg-white py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-orange-600">
                Colecciones Editables + Estudio IA
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-950">
                Elige una clasificación y modifícala a tu gusto
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-zinc-600">
                Todas las plantillas son editables: cambia el texto, cúrvalo para mugs o gorras, súbelo a cualquier prenda o genera una variación original con nuestra IA.
              </p>
            </div>
            <Link
              href="/estudio?tab=ia"
              className="inline-flex items-center gap-2 self-start rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100 md:self-auto"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Crear estilo nuevo con IA
            </Link>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-7 flex items-center gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                activeCategory === "all"
                  ? "bg-zinc-950 text-white"
                  : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400"
              }`}
            >
              Todas ({DESIGN_TEMPLATES.length})
            </button>
            {DESIGN_CATEGORIES.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setActiveCategory(cat.slug)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                  activeCategory === cat.slug
                    ? "bg-zinc-950 text-white"
                    : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Template Cards */}
          <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredTemplates.map((tpl) => {
              const cat = DESIGN_CATEGORIES.find((c) => c.slug === tpl.category);
              const defaultBlankId = tpl.recommendedBlankIds[0] ?? "sku-tee-oversize";
              return (
                <article
                  key={tpl.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-[#FAFAFA] transition hover:border-zinc-950 hover:shadow-md"
                >
                  <div className="relative aspect-4/5 overflow-hidden bg-white">
                    <img
                      src={tpl.artworkSrc}
                      alt={tpl.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    {cat && (
                      <span
                        className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md bg-white/90 ${cat.badgeColor}`}
                      >
                        {cat.shortName}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-display text-base font-bold text-zinc-950">
                      {tpl.title}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {tpl.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[10px] text-zinc-700"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    <p className="mt-3 text-[11px] font-semibold text-zinc-500">
                      Probar y editar sobre:
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {tpl.recommendedBlankIds.map((bId) => {
                        const b = BLANK_PRODUCTS.find((p) => p.id === bId);
                        if (!b) return null;
                        return (
                          <Link
                            key={b.id}
                            href={`/estudio?blank=${b.id}&template=${tpl.id}`}
                            className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-800 transition hover:border-zinc-950 hover:bg-zinc-950 hover:text-white"
                          >
                            {b.shortName}
                          </Link>
                        );
                      })}
                    </div>

                    <Link
                      href={`/estudio?blank=${defaultBlankId}&template=${tpl.id}`}
                      className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-orange-600"
                    >
                      Editar esta plantilla
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}

            {/* Custom / AI Starter Card */}
            <article className="flex flex-col justify-between rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-950 p-6 text-white">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-600 text-white">
                  <Cpu className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold">
                  ¿Tienes tu propia idea o estilo?
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                  Sube tu archivo PNG/JPG o describe lo que imaginas en el{" "}
                  <strong>Estudio IA</strong> (Anime, Motos, Momazos, Familia,
                  Religioso) y ajústalo capa por capa con texto curvo.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-zinc-300">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Semáforo automático de nitidez DPI
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Toggle Vista Cliente vs Vista Plantilla
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Exportación limpia 300 DPI para taller
                  </li>
                </ul>
              </div>
              <Link
                href="/estudio?tab=ia"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-orange-500"
              >
                <Sparkles className="h-4 w-4" />
                Ir al Estudio IA
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* ENGINEERING & PREPRESS GUARANTEES */}
      <section id="preprensa" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-zinc-950 p-8 text-white sm:p-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-orange-400">
              Ingeniería de Taller · Estándar Palomino
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
              Por qué tus estampados salen exactamente como los ves
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
              <Layers className="h-6 w-6 text-orange-400" />
              <h3 className="mt-4 font-display text-lg font-bold">
                Vista Cliente ≠ Archivo de Taller
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                Persistimos el contrato <code className="font-mono text-zinc-200">design_json</code>, la vista previa realista y el archivo limpio de preprensa a 300 DPI con sangrado. Jamás imprimimos capturas con sombras del mockup.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
              <h3 className="mt-4 font-display text-lg font-bold">
                Control Real de DPI y Tallas
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                Nuestro motor calcula los DPI efectivos según la talla de la prenda (Infantil 8 hasta XXL) y alerta antes de pagar si una foto quedaría pixelada. Cero sorpresas y cero mermas.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
              <Truck className="h-6 w-6 text-sky-400" />
              <h3 className="mt-4 font-display text-lg font-bold">
                Bogotá, Envíos Nacionales y B2B
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                Desde 1 unidad para regalo hasta dotaciones de 100+ prendas con descuentos automáticos por volumen (-10%, -18% y -28%) y aprobación rápida por WhatsApp.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Size Guide Modal */}
      {sizeModalProduct && (
        <SizeGuideModal
          product={sizeModalProduct}
          open={Boolean(sizeModalProduct)}
          onClose={() => setSizeModalProduct(null)}
        />
      )}
    </div>
  );
}
