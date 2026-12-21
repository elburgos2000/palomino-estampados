# Tablero Kanban & Arquitectura Operativa — Palomino Studio

> **Responsable Técnico:** Camilo Burgos Dev & BI / Palomino | Desarrollo Web & BI (Bogotá, Colombia)  
> **Metodología:** Agile Kanban con cortes verticales (*vertical slices*) y límites WIP.

## Reglas de Flujo
- **WIP máximo en `En Progreso`:** 2 historias simultáneas.
- **Definition of Ready (DoR):** Contrato Zod/TS definido, casos borde listados (DPI, tallas, concurrencia) y criterios de aceptación verificables.
- **Definition of Done (DoD):** `npm run test` verde, `npm run build` sin errores, validación responsive móvil/desktop, separación `design_json` / `preview_url` / `print_asset_url` intacta.

---

## Tablero Activo (Fase 0 + Fase 1 Web 2D-First)

### Done (Completado en este Sprint)
- [x] **K-01:** Inicialización Next.js App Router + TypeScript + Tailwind + Vitest en `D:\Entorno_Profesional_IA\Proyectos\palomino-estampados`.
- [x] **K-02:** Generación de *blanks* 2D fotográficos de estudio (Camiseta Oversize Blanco/Negro, Buso Hoodie Hueso/Negro, Mug 11 oz, Gorra Trucker, Termo 20 oz).
- [x] **K-03:** Contrato `design_json` v1 con Zod, cálculo de preprensa 300 DPI, semáforo DPI y precios por volumen B2B.
- [x] **K-04:** Catálogo multi-categoría (Anime, Motos & Carros, Momazos, Día del Padre, Familia, Religioso, Libre/B2B) y matrices reales de tallas por prenda.
- [x] **K-05:** Estudio 2D multi-dispositivo con toggle *Vista Cliente* vs *Vista Plantilla*, texto curvo, drag táctil/mouse, Estudio IA con moderación/cuotas y exportación limpia de preprensa.
- [x] **K-06:** Carrito persistente, guía de tallas interactiva, cotización por volumen y aprobación directa por WhatsApp + SEO técnico (JSON-LD, sitemap, robots).
- [x] **K-07:** Pruebas automatizadas (`vitest` + verificación en navegador real) y publicación en repositorio privado de GitHub.

### Ready (Siguiente Sprint — Fase 2 Backend Transaccional)
- [ ] **K-08:** Servicio FastAPI + PostgreSQL (`kardex_movimientos`, reservas con `SELECT FOR UPDATE`, órdenes de venta con estados explícitos).
- [ ] **K-09:** Adapter de pasarela Wompi con tabla `payment_webhooks` idempotente y conciliación automática.
- [ ] **K-10:** Persistencia real de `print_asset_url` en almacenamiento S3/R2 mediante worker `Pillow`/`CairoSVG` a 300 DPI reales.

### Backlog (Fase 2–3 Operación, BI y Omnicanal)
- [ ] **K-11:** Órdenes de compra de insumos (blancos, tintas, papel) con cálculo de costo promedio ponderado y control de `merma_reimpresion`.
- [ ] **K-12:** Tablero BI de margen bruto por SKU, gasto operativo y retorno de inversión.
- [ ] **K-13:** Asistente omnicanal (WhatsApp Cloud API / Instagram / Telegram) con memoria de carrito y escalado a asesor.
- [ ] **K-14:** Evaluación de visor 3D (`.glb`) exclusivamente para los top 2 SKUs con mayor conversión.
