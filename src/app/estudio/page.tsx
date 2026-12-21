import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Studio2DEditor } from "@/components/Studio2DEditor";

export const metadata: Metadata = {
  title: "Estudio 2D + IA | Personaliza Camisetas, Busos, Mugs y Gorras",
  description:
    "Diseña en vivo sobre blanks reales con texto curvo, plantillas de Anime, JDM, Momazos, Familia y Día del Padre. Exportación separada a 300 DPI.",
};

export default function EstudioPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-zinc-500">
          Cargando Estudio 2D + Preprensa...
        </div>
      }
    >
      <Studio2DEditor />
    </Suspense>
  );
}
