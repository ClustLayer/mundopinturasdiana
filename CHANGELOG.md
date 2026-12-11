# Changelog

Versionado del portal: **MAJOR.SPRINT.EPIC_IN_SPRINT** (`1` = major, `2` = Sprint 2, tercer dígito = épica secuencial del sprint).

| Versión | Alcance |
|---------|---------|
| **1.0.0** | Línea base del portal (Vite, layout, rutas) |
| **1.1.1** | Sprint 1 · Épica 1 (autenticación) |
| **1.1.2** | Sprint 1 · Épica 2 (usuarios y perfil) |
| **1.1.3** | Sprint 1 · Épica 3 (roles y permisos) |
| **1.1.4** | Sprint 1 · Épica 4 (sedes públicas/admin) |
| **1.1.5** | Sprint 1 · Cierre (Épicas 13 y 18 + vínculo sede principal) |
| **1.2.1** | Sprint 2 · Épica 5 (catálogo de productos) |
| **1.2.2** | Sprint 2 · Épica 6 (inventario y kardex) + cierre de modales |
| **1.2.3** | Sprint 2 · Épica 7 (directorio de clientes y Habeas Data) |
| **1.2.4** | Sprint 2 · Épica 12 (eventos y novedades) |
| **1.2.5** | Sprint 2 · Épica 14 (proveedores e inventario) |
| **1.3.1** | Sprint 3 · Épica 8 (punto de venta y facturación) |
| **1.3.2** | Sprint 3 · Épica 9 (domicilios y mensajería) |
| **1.3.3** | Sprint 3 · Épica 10 (control facturación externa — HU 59) |
| **1.3.4** | Sprint 3 · Épica 16 (tienda pública y pedido WhatsApp — HU 88–93) |
| **1.4.1** | Sprint 4 · Épica 11 (caja, cierre, conceptos e historial — HU 60–79) |
| **1.4.2** | Sprint 4 · Épica 13 (auditoría de acceso) + Épica 21 (promociones y analítica de clics) |
| **1.4.3** | Sprint 4 · Épica 15 (página analítica panel, API caché/procesar, tracking D-A6 off) |

---

## 2026-11-25 — v1.4.2 Épica 13 y 21 (auditoría, promociones, clics WhatsApp)

- Home: vitrinas con productos reales; promociones desde `GET /api/v1/tienda/promociones/`.
- `PromotionsSection` alineada a demo; telemetría por lotes a `POST /api/v1/analitica/interacciones/`.
- Panel `promociones` (CRUD gerente/admin); auditoría centrada en login y contraseña.
- QA: `docs/qa/epic-13.md`, `docs/qa/epic-21.md`.

## 2026-11-21 — v1.4.1 Épica 11 (caja y reporte diario)

- Paneles caja, cierre de jornada, conceptos e historial de arqueos; API `/api/v1/caja/`.
- Clientes: plantilla, importar y exportar; POS con pistola/SKU; inventario del día; auditoría sin diff JSON.

## 2026-11-20 — v1.3.4 Épica 16 (HU 88–93)

- Catálogo y detalle conectados a `/api/v1/tienda/`; rutas `/producto/:slug`, validación y envío de pedido.
- Carrito localStorage, mensajes HU, flujo WhatsApp.

## 2026-11-20 — v1.3.3 Épica 10 (HU 59)

- Pantalla Control de Facturación Externa; integración con API `facturacion-externa`.
- QA: `docs/qa/epic-10.md`.

## 2026-11-19 — v1.3.2 Épica 9 — POS y cuentas

- POS alineado a demo: descuentos, domicilio, FE, cobro mixto y emitir deshabilitado hasta cubrir total.
- Sección **Cuentas** en sidebar; transferencias con cuentas sembradas.
- Enlace «Nuevo cliente» corregido (sin 404).

## 2026-11-19 — v1.3.2 Épica 9 (domicilios y mensajería)

- `panel-domicilios-page.tsx`: bandeja (alerta >1h), mensajeros, historial, modales HU 53–54.
- Ruta `domicilios` en panel; crear domicilio desde detalle de factura tipo Domicilio.
- QA: `docs/qa/epic-9.md` (backend).

---

## 2026-11-18 — v1.3.1 Épica 8 (punto de venta y facturación)

- `panel-pos-page.tsx` y `panel-ventas-page.tsx` alineados a la demo.
- QA: `docs/qa/epic-8.md`; extras: `docs/user-stories-sprint3-extras.md`.

---

## 2026-11-13 — Rendimiento y correcciones (iteración 13)

- Timeout HTTP, saludo Bogotá, WhatsApp, teléfono legible y permisos sin catálogo editable.
- Detalle: `docs/correcciones-iteracion-13.md`.

## 2026-11-12 — Mejoras integrales Sprint 2 (iteración 12)

- `PhoneInput`, resumen condicionado, productos/export, parámetros catálogo, inventario, colores rol/auditoría/tipos cliente, eventos landing.
- QA: `docs/correcciones-iteracion-12.md`, `src/lib/phone-e164.test.ts`.

## 2026-11-12 — v1.2.5 Épica 14 (proveedores e inventario)

- Panel Proveedores y combobox en inventario (`id_proveedor`).
- QA: `docs/qa-epic-14.md`.

## 2026-11-12 — v1.2.4 Épica 12 (eventos y novedades)

- Panel Eventos y feed público en home.
- QA: `docs/qa-epic-12.md`.

## 2026-11-12 — v1.2.3 Épica 7 (directorio de clientes y Habeas Data)

- Panel Clientes con fidelidad demo: listado, filtros, WhatsApp, modales crear/editar.
- Tipos de cliente y detalle con historial/métricas (gerente/admin).
- Habeas Data: consentimiento, texto legal y fecha automática.
- QA: `docs/qa-epic-7.md`; pruebas de validación e.164/correo.

## 2026-11-11 — v1.2.2 Épica 6 (inventario demo)

- Entrada Manual, Detector USB y Carga rápida; badges y kardex con costo.
- Origen comprado/fabricado en formulario de productos.

## 2026-11-06 — v1.1.5 Cierre Sprint 1 (Épicas 13 y 18)

### Auditoría y UI transversal
- Panel **Auditoría**: buscador general, combobox de acción, tabla, detalle con diff, estados y toasts CA.
- `ConfirmDestructiveDialog` y `ConflictDialog` (HU 96–97); mensajes literales en `features/transversal`.

### Sedes y sitio público
- Desactivar/activar sede desde Acciones con modal de confirmación (fuera del formulario de edición).
- Checkbox **Sede principal** en crear/editar; footer e inicio consumen la sede `es_principal` (dirección, WhatsApp, cómo llegar).
- Sedes inactivas ocultas en `/sedes` vía API pública.

### Calidad
- Suite `pnpm run calidad` (ESLint, tsc, Vitest, build, Playwright) en verde para esta entrega.

---

## 2026-11-05 — v1.1.4 Épica 4 (sedes)

- Panel de sedes, vista pública de contacto y rediseño de matriz de permisos.

## 2026-11-05 — v1.1.3 Épica 3 (roles y permisos)

- Control de acceso en panel, gestión de roles y fixes de navegación UI.

## 2026-11-05 — v1.1.2 Épica 2 (usuarios y perfil)

- Panel de usuarios, confirmaciones de estado/rol y Mi perfil.

## 2026-11-04 — v1.1.1 Épica 1 (autenticación)

- Flujos de login, recuperación, 2FA y sesión en el portal.

## 2026-10 — v1.0.0 Línea base

- Scaffold Vite/React, layout del sitio y enrutado inicial del panel.
