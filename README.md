# Palomino Studio — Plataforma de Estampados DTF & Sublimación (MVP 2D-First)

> **Camilo Burgos Dev & BI / Palomino | Desarrollo Web & BI** · Sede operativa Bogotá, Colombia.

## Principios Arquitectónicos Implementados
1. **2D-First, 3D después:** Composición fotorrealista 2D sobre *blanks* fotográficos de estudio (Camiseta Oversize 240g, Buso Hoodie 340g, Mug 11 oz, Gorra Trucker y Termo 20 oz) con modos de fusión (`multiply`/`darken`), brillos cilíndricos y zonas imprimibles calibradas.
2. **Separación estricta Vista Cliente vs. Preprensa:** Cada diseño mantiene el contrato validado `design_json` v1 (`src/contracts/design.ts`), exportación de mockup (`preview_url`) y archivo limpio de taller a 300 DPI con sangrado y marcas de corte (`print_asset_url`) sin la foto de la prenda ni sombras.
3. **Tallas reales y escalado dinámico:** Matriz de medidas en cm (Infantil 8 hasta XXL, además de capacidades para mugs, gorras y termos) que recalibra automáticamente el área imprimible y el **Semáforo DPI** en tiempo real.
4. **Colecciones editables + Estudio IA:** Categorías de **Anime**, **Motos & Carros**, **Momazos & Cultura**, **Día del Padre**, **Familia**, **Religioso** y diseño libre, todas editables con texto curvo y un endpoint `/api/ai-design` con filtro de moderación y cuota por sesión.
5. **SEO Técnico + Multi-dispositivo:** Next.js App Router, metadatos OpenGraph/Twitter, JSON-LD `LocalBusiness`, `robots.ts` y `sitemap.ts`, y diseño responsivo mobile-first.

## Scripts de Desarrollo y Verificación
```bash
npm install
npm run dev      # Servidor local en http://localhost:3000
npm run test     # Suite unitaria Vitest (preprensa, DPI, tallas, volumen, IA)
npm run build    # Compilación de producción y verificación de tipos
```

## Seguimiento Agile / Kanban
Consulta el tablero y la hoja de ruta de Fase 2 (FastAPI + PostgreSQL + Wompi idempotente + Kárdex) en [`docs/KANBAN.md`](docs/KANBAN.md).
