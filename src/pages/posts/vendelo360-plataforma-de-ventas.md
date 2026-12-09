---
layout: ../../layouts/MarkdownPostLayout.astro
title: "Vendelo360 — Plataforma de ventas móvil con Odoo"
pubDate: "Sun Dec 6 2026"
image: "/media/proyectos/odoo-shop/con-banner.jpg"
username: "aprezcuba24"
categories: ["proyecto"]
description: "Caso de estudio técnico y funcional de Vendelo360: ERP Odoo 19, app de tienda, mensajería, pagos internacionales, push, Telegram y MCP para clientes e inversionistas."
---

<p class="no-print">
  <a
    href="/media/proyectos/vendelo360/vendelo360.pdf"
    download
    class="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-4 py-2 text-sm font-semibold text-amber-300 transition hover:bg-amber-400/20"
  >
    Descargar PDF
  </a>
</p>

Caso de estudio técnico y funcional de **Vendelo360**: cómo se construyó una plataforma de ventas que pone el catálogo en el bolsillo del cliente, opera el pedido en un ERP real y cierra el ciclo con mensajeros en la calle — pensada tanto para clientes comerciales como para inversionistas.

## 1. Resumen ejecutivo

**Vendelo360** es una plataforma de comercio móvil conectada a **Odoo 19**. No es solo una tienda online: es un canal de pedidos B2C/B2B, un backoffice de operación y una app de mensajería, unidos por APIs propias.

Resuelve tres fricciones típicas de negocios que venden por chat, redes o puerta a puerta:

- El catálogo y el stock viven en un sitio; los pedidos llegan por otro.
- El cobro (efectivo, transferencia, tarjeta, PayPal, cripto) no está alineado con el estado del pedido.
- El mensajero trabaja a ciegas: sin mapa, sin sincronización offline ni conciliación en la entrega.

**Para quién es:** mipymes, mayoristas, distribuidores y negocios que quieren un marketplace de comercios bajo su marca — sin reinventar inventario, ventas ni contabilidad.

## 2. Las tres piezas

```mermaid
flowchart LR
  subgraph clients [Canales]
    Shop[App_tienda]
    Web[Web_SPA]
    MCP[Asistentes_MCP]
  end
  subgraph core [Nucleo]
    Odoo[Odoo_19]
  end
  subgraph ops [Operacion]
    Backoffice[Backoffice]
    Ship[App_mensajeria]
    TG[Telegram]
    FCM[Push_FCM]
  end
  Shop --> Odoo
  Web --> Odoo
  MCP --> Odoo
  Odoo --> Backoffice
  Odoo --> Ship
  Odoo --> TG
  Odoo --> FCM
  FCM --> Shop
```

| Pieza | Qué es | Stack |
|-------|--------|-------|
| **Backend** | ERP + APIs de tienda, pagos, comercios y mensajería | Odoo 19, módulos propios, Docker / Railway |
| **App de tienda** | Catálogo, carrito, checkout y seguimiento | React 19, Vite, Capacitor 8 (Android + web) |
| **App de mensajería** | Entregas asignadas, mapa, cobro en entrega | Ionic React, Capacitor, SQLite, MapLibre |

La tienda es de **marca blanca**: la misma base de código alimenta tiendas con branding, dominio y backend distintos (por ejemplo YY-Mercado y El Brando).

## 3. Backend: Odoo como columna vertebral

### Por qué Odoo

Partir de Odoo 19 evita reinventar lo que ya es maduro: productos, stock multi-ubicación, pedidos de venta, POS, contabilidad y partners. Encima se construyó una capa **headless** (API REST) pensada para apps móviles, no para el ecommerce web estándar de Odoo.

Despliegue: contenedor Docker con Gunicorn, PostgreSQL y addons propios; producción orientada a Railway, con opción **single-tenant** o **multi-company** (SaaS).

### Módulos propios

| Módulo | Valor de negocio |
|--------|------------------|
| **order_bridge** | API REST de la tienda: registro por dispositivo, catálogo, pedidos, perfil, push FCM y API de mensajeros |
| **merchant_store** | Marketplace de comercios: subpedidos por comercio sin mezclarse con el catálogo propio ni con los reportes BI |
| **payment_gateway** | Cobros online con tarjeta / pasarela, PaymentIntent y webhooks firmados |
| **mcp_api** | Métodos ORM públicos para automatización y asistentes de IA (JSON-2 + API keys) |
| **company_onboarding** | Alta de empresas: compañía aislada, POS, plan contable y activación de apps |
| **bi_analytics** | Inteligencia de negocio: rentabilidad, ventas por producto, salud del negocio |

### Notificaciones push (Firebase)

- El dispositivo registra su token FCM tras el alta.
- Al cambiar el **estado operativo** del pedido (revisando → negociando → listo para entrega → entregado), el backend envía un push al comprador.
- Campañas por **topic** (toda la base de usuarios de una tienda) desde el backoffice.
- El payload incluye una ruta: al tocar la notificación, la app abre el pedido o el producto correspondiente.

### Reportes a Telegram

Cada pedido nuevo de la tienda o de un comercio dispara un mensaje al chat operativo del negocio: cliente, teléfono, dirección, líneas, cupón y si el pago es digital. El equipo reacciona sin abrir el ERP en cada ping.

### MCP: pedidos por conversación

Dos servidores MCP conectan Odoo con asistentes de IA:

- **AdminMCP** — para el personal: buscar clientes y productos, armar carrito y crear pedidos con lenguaje natural (*“Pepe, arroz 2, aceite”*).
- **ApkMCP** — experiencia de compra del canal tienda vía la misma API REST que usa la app.

Esto posiciona a Vendelo360 como plataforma **lista para agentes**, no solo para pantallas.

### Pagos

La plataforma cubre el abanico local e internacional:

- **QvaPay** — cobro internacional y criptomonedas.
- **PayPal** — pagos con cuenta PayPal.
- **Tarjeta** — cobro con tarjeta vía pasarela online.
- **Efectivo y transferencia** — flujo habitual en el terreno; el mensajero puede conciliar transferencias (incl. códigos vía SMS PAGOxMOVIL) al marcar la entrega.

El comprador puede indicar intención de pago internacional en el checkout; el backoffice y la app de mensajería cierran el ciclo de cobro junto al estado del pedido.

## 4. App de tienda

### Experiencia del comprador

1. **Inicio** — banners, búsqueda, categorías y catálogo paginado.
2. **Producto** — detalle, variantes y cantidad.
3. **Carrito** — líneas de la tienda y, si aplica, de comercios de la comunidad; totales y tarifas de mensajería.
4. **Checkout** — wizard: nombre y teléfono → dirección (municipio / barrio) → resumen → pago o confirmación.
5. **Pedidos** — historial y estados comerciales (visible cuando la cuenta está activa).

![Catálogo de la app de tienda](/media/proyectos/odoo-shop/listado.jpg)

### Autenticación sin contraseña

No hay usuario/clave. Cada instalación genera un **device key**; en el primer pedido se registra nombre y teléfono y se vincula a un contacto en Odoo. El negocio **valida** al cliente en el backoffice: hasta entonces puede pedir, pero el historial completo aparece tras la activación. Ideal para compradores recurrentes (mayoristas, vecinos, clientes habituales).

### Entrega técnica

- Un solo código → **APK Android** y **SPA web** (Cloudflare Workers).
- Actualizaciones del APK publicadas fuera de Play Store (manifiesto + descarga).
- App Links / deep links: un enlace del dominio de la tienda abre la app instalada.
- Estado local con Zustand (carrito y perfil) y datos remotos con TanStack Query.

## 5. App de mensajería

La app **Mensajería** (MerUtils) es la herramienta del courier, no un panel de despacho. La asignación vive en Odoo; el mensajero ejecuta.

| Capacidad | Descripción |
|-----------|-------------|
| **Acceso** | API key por mensajero; Odoo decide qué módulos ve (entregas, pagos) |
| **Lista y mapa** | Pedidos pendientes con pines MapLibre y posición del mensajero |
| **Offline-first** | SQLite: marcar entregado y notas sin red; sincronización con reintentos |
| **Notas** | Mensajes al backoffice desde la calle |
| **Cobro en entrega** | Efectivo, códigos de transferencia o “pendiente de cobro” |
| **SMS de pagos** | Inbox de transferencias PAGOxMOVIL con notificación local |

No sustituye al ERP: lo alimenta. Cuando el mensajero marca entregado (y opcionalmente cobra), el estado vuelve a Odoo y el comprador recibe el push correspondiente.

## 6. Flujo de trabajo de punta a punta

```mermaid
sequenceDiagram
  participant App as App_tienda
  participant API as order_bridge
  participant Pay as Pagos
  participant TG as Telegram
  participant Ops as Backoffice
  participant FCM as FCM
  participant Msg as Mensajeria

  App->>API: Registro_dispositivo
  App->>API: Catalogo_y_pedido
  API->>TG: Pedido_nuevo
  opt Pago_online
    App->>Pay: Cobro_tarjeta_PayPal_QvaPay
    Pay->>API: Confirmacion
  end
  Ops->>API: Revisando_a_Listo
  API->>FCM: Push_estado
  FCM->>App: Notificacion
  Ops->>Msg: Asigna_entrega
  Msg->>API: Entregado_y_cobro
  API->>FCM: Push_entregado
```

### Estados que ve el comprador

| Estado | Significado operativo |
|--------|------------------------|
| **En revisión** | Pedido recibido; el negocio lo valida |
| **En negociación** | Ajustes de precio, cantidad o disponibilidad |
| **Listo para entrega** | Preparado y asignable a mensajería |
| **Entregado** | Cierre en campo (app del mensajero o backoffice) |
| **Cancelado** | Pedido anulado |

Estos estados son independientes del ciclo clásico de `sale.order` en Odoo: permiten una narrativa comercial clara en la app sin forzar al comprador a entender el ERP.

### Recorrido resumido

1. El cliente navega el catálogo (público) y arma el carrito en el dispositivo.
2. Al finalizar: registro (si hace falta), dirección y confirmación / pago.
3. Odoo crea el pedido, reserva stock cuando aplica y avisa por Telegram.
4. El equipo avanza el estado; cada cambio puede empujar un FCM.
5. Se prepara mensajería (PDF / asignación) y el courier sincroniza su lista.
6. Entrega + cobro opcional → estado entregado → push al cliente.

## 7. Diferenciadores y modelo

- **Marca blanca** — nombre, logo, colores, dominio y backend por tienda.
- **Multi-tenant** — onboarding de compañías para un modelo SaaS.
- **IA-ready** — MCP de administración y de canal tienda.
- **Contexto local** — municipios, transferencias, cobro en puerta y operación por WhatsApp/Telegram.
- **Marketplace de comercios** — catálogo propio + comunidad, con reportes BI separados.
- **Observabilidad** — Sentry en backend y clientes para errores reales en producción.

## 8. Roadmap

Líneas ya identificadas para seguir cerrando el ciclo:

- App **iOS** (hoy Android + web).
- **Optimización de rutas** y geometría en mapa para el mensajero.
- **Prueba de entrega** (foto / firma) en campo.
- Más automatización comercial vía agentes MCP.

## 9. Cierre

Vendelo360 no sustituye el ERP: **lo convierte en canal de venta móvil**. El comprador pide desde el teléfono; el negocio opera en Odoo; el mensajero cierra en la calle; pagos locales e internacionales quedan en el mismo flujo; y los asistentes de IA pueden crear pedidos sin abrir pantallas.

Si quieres ver una demo, montar tu propia tienda de marca blanca o conversar sobre inversión / partnership:

- WhatsApp: [+53 53024637](https://wa.me/5353024637)
- Email: [aprezcuba24@gmail.com](mailto:aprezcuba24@gmail.com?subject=Inter%C3%A9s%20en%20Vendelo360)
