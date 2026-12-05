# Arquitectura de UrbanShop

Documento técnico: cómo está organizada la tienda, cómo fluyen los datos, qué se guarda dónde, cómo se protege y por
qué se tomaron las decisiones principales. Para la visión general y cómo ejecutarla, ver el [README](../README.md).

**Contenido**

1. [Visión general](#1-visión-general)
2. [Páginas](#2-páginas)
3. [Módulos JavaScript](#3-módulos-javascript)
4. [Estilos](#4-estilos)
5. [Datos y almacenamiento](#5-datos-y-almacenamiento)
6. [Flujos principales](#6-flujos-principales)
7. [Cuentas de cliente con Supabase](#7-cuentas-de-cliente-con-supabase)
8. [Seguridad](#8-seguridad)
9. [Decisiones de diseño](#9-decisiones-de-diseño)
10. [Limitaciones conocidas y siguientes pasos](#10-limitaciones-conocidas-y-siguientes-pasos)
11. [Cómo extender](#11-cómo-extender)

---

## 1. Visión general

UrbanShop es un sitio **multipágina estático**: cada pantalla es un archivo HTML con su propio script, y todas
comparten unos pocos módulos globales. No hay paso de compilación ni dependencias de npm.

La lógica de tienda (catálogo, carrito, precios, cupones, stock) corre completa en el navegador. El único servicio
externo es **Supabase**, que aporta autenticación y una base de datos PostgreSQL para perfiles y pedidos.

```mermaid
flowchart TB
  subgraph Cliente["Navegador del cliente"]
    direction TB
    HTML["Páginas HTML<br/>index · catalog · producto · venta · cuenta · ayuda · confirmation · Error"]
    subgraph Compartidos["Módulos compartidos (globales)"]
      CFG["config.js<br/>URBANSHOP_CONFIG"]
      AUTH["auth.js<br/>window.UrbanAuth"]
      STORE["store.js<br/>window.UrbanShop"]
    end
    subgraph PorPagina["Scripts por página"]
      HOME[home.js]
      CAT[catalog.js]
      PROD[product.js]
      CHK[checkout.js]
      ACC[account.js]
      ORD[order.js]
    end
    LS[("localStorage")]
    SS[("sessionStorage")]
    HTML --> Compartidos --> PorPagina
    STORE <--> LS
    STORE <--> SS
    AUTH <--> LS
  end
  subgraph Supabase["Supabase (BaaS)"]
    GOTRUE["Auth (GoTrue)<br/>/auth/v1"]
    REST["PostgREST<br/>/rest/v1"]
    PG[("PostgreSQL<br/>auth.users · profiles · orders")]
    GOTRUE --> PG
    REST --> PG
  end
  OAUTH["Google / Facebook<br/>(OAuth)"]
  AUTH -- "fetch · apikey" --> GOTRUE
  AUTH -- "fetch · Bearer JWT · RLS" --> REST
  GOTRUE <-. "redirección OAuth" .-> OAUTH
```

## 2. Páginas

| Página | Propósito | Scripts propios |
|---|---|---|
| `index.html` | Inicio: carrusel, colecciones, filas de productos, newsletter, servicios | `home.js` |
| `catalog.html` | Catálogo con filtros y orden | `catalog.js` |
| `producto.html?id=…` | Ficha de producto y recomendaciones | `product.js` |
| `venta.html` | Carrito y checkout en 3 pasos | `checkout.js` |
| `cuenta.html` | Registro, inicio de sesión y perfil | `account.js` |
| `ayuda.html` | Contacto, envíos, cambios, pagos, FAQ | — |
| `confirmation.html` / `Error.html` | Resultado del pago y recibo | `order.js` |

Todas cargan, en este orden y con `defer`: `config.js` → `auth.js` → `store.js` → script de la página.
`defer` garantiza que se ejecuten en ese orden después de construir el DOM, así cada script puede usar los globales
del anterior.

La cabecera (barra de promoción, menú, iconos) y el pie se repiten como HTML estático en cada página. Así el sitio
se lee y navega aunque JavaScript falle; JS solo agrega comportamiento (menú lateral, contador del carrito, inicial
del cliente).

## 3. Módulos JavaScript

Cada archivo es una función autoejecutable (IIFE) en modo estricto. Solo tres objetos se exponen en `window`.

```mermaid
flowchart LR
  config["config.js<br/>URBANSHOP_CONFIG"] --> auth["auth.js<br/>UrbanAuth"]
  config --> store["store.js<br/>UrbanShop"]
  auth -. "currentUser() para cupón de miembro" .-> store
  store --> home[home.js]
  store --> catalog[catalog.js]
  store --> product[product.js]
  store --> checkout[checkout.js]
  store --> order[order.js]
  store --> account[account.js]
  auth --> checkout
  auth --> order
  auth --> account
```

### `config.js`
URL del proyecto de Supabase, clave pública y proveedores de inicio de sesión activos. Si la URL o la clave están
vacías, las cuentas se desactivan y el resto de la tienda funciona igual.

### `store.js` → `window.UrbanShop`
El núcleo de la tienda, sin dependencias de red.

| Área | Funciones | Notas |
|---|---|---|
| Catálogo | `PRODUCTS`, `findProduct` | 30 productos con `group`, `category`, `gender`, `sizes`, `tag`, `oldPrice`, `soldOut`, `outOfStock` |
| Stock | `isAvailable(p, size?)`, `availableSizes(p)` | Producto agotado (`outOfStock`) o tallas agotadas (`soldOut`) |
| Carrito | `addToCart`, `setQty`, `removeFromCart`, `clearCart`, `cartTotals` | Rechaza tallas agotadas; descarta productos que ya no existen |
| Precios | `cartTotals()` | Subtotal → descuento → envío → total, solo con líneas disponibles |
| Checkout | `readCheckout`, `writeCheckout`, `checkCoupon`, `SHIPPING_METHODS`, `INSTALLMENTS` | Envío elegido y cupón aplicado |
| Pedido | `saveOrder`, `readOrder`, `completeOrder` | `completeOrder` vacía carrito, cupón y datos del checkout |
| Interfaz | `el`, `productCard`, `priceBlock`, `favButton`, `toast` | Componentes reutilizados por varias páginas |
| Producto | `describe`, `recommendations`, `audience` | Textos por categoría y recomendaciones puntuadas |

**Cálculo de totales** (`cartTotals`):

```mermaid
flowchart LR
  L[Líneas del carrito] --> F{"¿Disponible?"}
  F -- no --> U["unavailable[]<br/>(se muestran, no suman)"]
  F -- sí --> ST[Subtotal]
  ST --> C{Cupón válido}
  C -- "pct" --> D["Descuento = subtotal × %"]
  C -- "ship" --> E0[Envío = 0]
  ST --> M{Método de envío}
  M -- "estándar y subtotal ≥ S/ 199" --> E0
  M -- "estándar" --> E10[Envío = S/ 10]
  M -- "express" --> E20[Envío = S/ 20]
  D --> T["Total = subtotal − descuento + envío"]
  E0 --> T
  E10 --> T
  E20 --> T
```

**Recomendaciones** (`recommendations(p, n)`): puntúa cada producto disponible distinto al actual: +4 misma
categoría, +2 mismo tipo, +2 comparte público, +1 si es un accesorio que completa el look. Ordena por puntaje y
conserva el orden del catálogo en los empates.

### `auth.js` → `window.UrbanAuth`
Cliente mínimo de Supabase escrito con `fetch` (≈260 líneas), en lugar de la librería oficial.

| Función | Endpoint de Supabase |
|---|---|
| `signUp(email, password, meta)` | `POST /auth/v1/signup` |
| `signIn(email, password)` | `POST /auth/v1/token?grant_type=password` |
| `signInWith(provider)` | redirección a `/auth/v1/authorize?provider=…` |
| `consumeRedirect()` | lee `#access_token=…` al volver de OAuth o del correo, y limpia la URL |
| `session()` | renueva con `POST /auth/v1/token?grant_type=refresh_token` un minuto antes de vencer |
| `recover(email)` / `updatePassword(pw)` | `POST /auth/v1/recover` / `PUT /auth/v1/user` |
| `signOut()` | `POST /auth/v1/logout` y borra la sesión local |
| `getProfile` / `updateProfile` | `GET` / `PATCH /rest/v1/profiles?id=eq.<uid>` |
| `listOrders` / `saveOrder` | `GET` / `POST /rest/v1/orders` |
| `currentUser`, `displayName`, `paintHeader` | Estado local sin red, para pintar la interfaz al instante |

Los errores de Supabase se traducen a mensajes en español (`friendly`). Las renovaciones simultáneas de la sesión se
agrupan en una sola petición (`refreshing`).

### Scripts por página

| Script | Responsabilidad |
|---|---|
| `home.js` | Carrusel con autoplay (pausa con mouse o foco, se desactiva con menos movimiento) y filas por etiqueta |
| `catalog.js` | Estado de filtros ↔ URL (`?genero&grupo&categoria&tag&orden`), panel de filtros, grilla; agotados al final |
| `product.js` | Ficha por `?id=`, lupa que sigue al cursor, selector de talla accesible (`role="radiogroup"`), recomendaciones |
| `checkout.js` | Pasos con validación por paso, cupón, envío, cuotas, tarjeta (Luhn, marca, vencimiento), Yape/Plin, pago simulado, guardado del pedido |
| `account.js` | Vistas de cuenta (sin configurar, acceso, nueva contraseña, perfil) y pestañas del perfil |
| `order.js` | Recibo del último pedido en la página de resultado |

## 4. Estilos

| Archivo | Contenido |
|---|---|
| `normalize.css` | Reinicio de estilos del navegador |
| `animation.css` | Animaciones de entrada compartidas |
| `styles.css` | Tokens (colores, fuentes, transiciones), base, cabecera, menús, inicio y pie |
| `shop.css` | Tarjetas, catálogo, ficha de producto, carrito, checkout, ayuda y cuenta |
| `mobile.css` | Layout del carrito y pago |
| `paypal.css` | Pantallas de resultado del pago |
| `grid.css` | Grilla genérica heredada, usada solo por `venta.html` |

Diseño **mobile-first** con dos cortes principales: `768px` (tablet) y `1024px` (menú de escritorio). Los colores,
fuentes y tiempos de transición salen de variables CSS en `:root` (`--black`, `--gray-500`, `--sale`, `--t`…), así un
cambio de marca se hace en un solo lugar. El rojo `--sale` se reserva para ofertas.

Los enlaces a CSS y JS llevan `?v=N` para que el navegador descargue la versión nueva tras cada cambio.

## 5. Datos y almacenamiento

### En el navegador

| Clave | Almacenamiento | Contenido | Se borra |
|---|---|---|---|
| `urbanshop.cart` | localStorage | `[{ id, size, qty }]` | Al pagar con éxito |
| `urbanshop.favs` | localStorage | `["id", …]` | Manualmente (y se sincroniza con la cuenta) |
| `urbanshop.session` | localStorage | Tokens de Supabase y datos del usuario | Al cerrar sesión o si no se puede renovar |
| `urbanshop.checkout` | sessionStorage | `{ shipping, coupon }` | Al pagar, o al abrir el pago con el carrito vacío |
| `urbanshop.details` | sessionStorage | Contacto y dirección del checkout | Al pagar, o al abrir el pago con el carrito vacío |
| `urbanshop.lastOrder` | sessionStorage | Último pedido, para el recibo | Al cerrar la pestaña |

El carrito y los favoritos viven en `localStorage` para que duren entre visitas. El estado del checkout vive en
`sessionStorage` para que no se filtre a otra compra ni a otra pestaña.

### En Supabase

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "1 a 1 (trigger al registrarse)"
  AUTH_USERS ||--o{ ORDERS : "realiza"
  AUTH_USERS {
    uuid id PK
    text email
    jsonb raw_user_meta_data
  }
  PROFILES {
    uuid id PK "= auth.users.id"
    text first_name
    text last_name
    text phone
    date birthday
    text region
    text district
    text address
    text reference
    boolean accepts_offers
    boolean accepts_sms
    jsonb favorites
    timestamptz created_at
    timestamptz updated_at
  }
  ORDERS {
    uuid id PK
    uuid user_id FK
    text number
    text status
    jsonb items
    numeric subtotal
    numeric discount
    text coupon
    text shipping_label
    numeric shipping
    numeric total
    text payment_method
    int installments
    text address
    timestamptz created_at
  }
```

- `profiles` se crea sola con el trigger `on_auth_user_created`, tanto para registros con correo como con Google o
  Facebook, tomando el nombre de los metadatos del proveedor.
- `orders.items` guarda una copia de los productos al momento de la compra (nombre, talla, cantidad, total), así el
  historial no cambia si luego cambia el catálogo.

## 6. Flujos principales

### Agregar al carrito desde el catálogo

```mermaid
sequenceDiagram
  actor C as Cliente
  participant Card as Tarjeta (productCard)
  participant S as UrbanShop
  participant LS as localStorage
  C->>Card: "Agregar al carrito"
  alt producto de talla única
    Card->>S: addToCart(id, "Única")
  else varias tallas
    Card-->>C: panel "Elige tu talla" (agotadas deshabilitadas)
    C->>Card: elige talla
    Card->>S: addToCart(id, talla)
  end
  S->>S: isAvailable(p, talla)
  S->>LS: guarda urbanshop.cart
  S-->>C: contador del carrito + aviso "Agregado"
```

### Checkout y pago

```mermaid
sequenceDiagram
  actor C as Cliente
  participant V as checkout.js
  participant S as UrbanShop
  participant A as UrbanAuth
  participant DB as Supabase (orders)
  C->>V: abre venta.html
  alt carrito vacío
    V->>S: completeOrder() (limpia restos de otra compra)
  else con sesión
    V->>A: getProfile()
    A-->>V: datos y dirección
    V-->>C: autocompleta y abre el paso de pago
  end
  C->>V: Contacto → Envío (express solo Lima/Callao) → cupón
  V->>S: cartTotals() en cada cambio
  C->>V: Pagar
  V->>V: valida los 3 pasos y simula el cobro
  par pantalla "Procesando…" (≈1,8 s)
    V-->>C: spinner
  and si hay sesión y el pago fue aprobado
    V->>A: saveOrder(order)
    A->>DB: POST /rest/v1/orders (RLS)
  end
  alt aprobado
    V->>S: saveOrder + completeOrder()
    V-->>C: confirmation.html con recibo
  else rechazado
    V-->>C: Error.html (el carrito se conserva)
  end
```

Al volver de un rechazo, el contacto y la dirección guardados en `sessionStorage` reabren el checkout directo en el
paso de pago. Nunca se guardan datos de tarjeta ni códigos de Yape.

### Registro e inicio de sesión

```mermaid
sequenceDiagram
  actor C as Cliente
  participant UI as cuenta.html
  participant A as UrbanAuth
  participant SA as Supabase Auth
  participant DB as PostgreSQL
  C->>UI: Crear cuenta (nombre, correo, contraseña)
  UI->>A: signUp()
  A->>SA: POST /auth/v1/signup
  SA->>DB: inserta auth.users
  DB->>DB: trigger crea profiles
  alt confirmación de correo activada
    SA-->>C: correo con enlace
    C->>UI: abre el enlace (#access_token…)
    UI->>A: consumeRedirect()
  else sin confirmación
    SA-->>A: sesión
  end
  A->>A: guarda urbanshop.session
  UI-->>C: perfil (pedidos, datos, beneficios)
```

**Google / Facebook:** `signInWith(provider)` redirige a Supabase, que delega en el proveedor y vuelve a
`cuenta.html#access_token=…`. `consumeRedirect()` toma los tokens, pide `/auth/v1/user`, guarda la sesión y limpia la
URL con `history.replaceState`, para que los tokens no queden en el historial.

## 7. Cuentas de cliente con Supabase

- **Activación:** completar `js/config.js`. Con los campos vacíos, `UrbanAuth.configured()` es `false` y la tienda
  oculta todo lo relacionado a cuentas.
- **Proveedores:** `PROVIDERS` en `config.js` decide qué botones sociales se muestran; deben coincidir con los
  proveedores activados en Supabase.
- **Beneficios de miembro:** el cupón `MIEMBRO15` solo es válido con sesión (`membersOnly`); la página de perfil
  guarda preferencias de ofertas (`accepts_offers`, `accepts_sms`).
- **Favoritos:** se guardan en `localStorage` y, con sesión, se unen con los de la cuenta (`profiles.favorites`) en
  ambos sentidos.

La puesta en marcha paso a paso está en [`SUPABASE-SETUP.md`](../SUPABASE-SETUP.md).

## 8. Seguridad

| Riesgo | Medida |
|---|---|
| Un cliente lee o cambia datos de otro | **RLS** en `profiles` y `orders`: cada fila solo es visible y editable por `auth.uid()` |
| Acceso sin sesión a las tablas | Permisos `GRANT` solo para el rol `authenticated`; `anon` sin acceso |
| Clave expuesta en el frontend | Solo se usa la clave **pública** (anon/publishable); la `service_role` nunca sale del panel de Supabase |
| Datos de tarjeta | Los campos no tienen `name`, no se envían ni se guardan; del pago queda solo la marca y los últimos 4 dígitos |
| Tokens en la URL tras OAuth | Se leen y se quitan de inmediato con `history.replaceState` |
| Contraseñas | Las gestiona Supabase (con hash); el navegador nunca las guarda |
| Inyección de HTML | Todo el contenido dinámico se crea con `createElement` y `textContent`, nunca con `innerHTML` |
| Datos de otra compra en el checkout | El estado del checkout vive en `sessionStorage` y se limpia al pagar o con el carrito vacío |
| Rastreo de terceros | Sin fuentes, analítica ni CDNs externos |

## 9. Decisiones de diseño

| Decisión | Alternativas | Por qué |
|---|---|---|
| **JavaScript sin framework** | React, Vue | El alcance cabe en módulos pequeños; carga instantánea, sin build y fácil de alojar en cualquier hosting estático. |
| **Multipágina** en lugar de SPA | Enrutador en el cliente | Cada pantalla tiene su URL, funciona el botón Atrás y el HTML base se lee sin JS. |
| **Supabase por HTTP con `fetch`** | Librería `supabase-js` | Evita una dependencia extra y CDNs externos; las 10 llamadas necesarias se cubren en ≈260 líneas, y queda claro qué viaja a la red. |
| **Supabase** | Firebase, backend propio | PostgreSQL con RLS declarativo, Auth con correo y OAuth incluido, plan gratuito y SQL versionable en el repo. |
| **Filtros en la URL** | Estado en memoria | Los enlaces del menú llevan directo a un filtro y se pueden compartir. |
| **Stock en los datos del producto** | Servicio de inventario | Suficiente para la demo; el modelo (`outOfStock`, `soldOut`) se traslada tal cual a una tabla. |
| **Pago simulado** con datos de prueba | Pasarela en modo sandbox | Muestra todo el flujo (aprobado, rechazado, sin fondos, Yape vencido) sin cuentas de comercio. |
| **Fuentes del sistema** | Google Fonts | Cero peticiones a terceros y sin cambio de fuente al cargar. |

## 10. Limitaciones conocidas y siguientes pasos

| Limitación | Siguiente paso |
|---|---|
| El pago y los cupones se validan en el navegador; con sesión, un usuario técnico podría registrar un pedido sin pagar | Integrar una pasarela (Culqi, Mercado Pago, Izipay) y crear los pedidos desde una **Edge Function** de Supabase tras confirmar el cobro; quitar la política de inserción del cliente |
| El catálogo y el stock están en `store.js` | Migrar a tablas `products` y `stock` en Supabase con un panel de administración |
| Cabecera y pie repetidos en cada HTML | Generarlos con un paso de build o Web Components si el sitio crece |
| El correo incluido en Supabase solo envía a miembros del equipo | Configurar SMTP propio (Brevo, Resend) o desactivar la confirmación para una demo pública |
| Sin pruebas automatizadas | Pruebas de extremo a extremo con Playwright para catálogo, carrito y checkout |

## 11. Cómo extender

- **Agregar un producto:** añadir un objeto a `PRODUCTS` en `js/store.js` con `id`, `group`, `category`, `gender`,
  `price`, `sizes` e `img`. Si la categoría es nueva, agregar su texto en `DESCRIPTIONS`; los filtros del catálogo la
  muestran solos, y el mega menú de la cabecera se actualiza a mano en cada HTML.
- **Agotar un producto o talla:** `outOfStock: true` o `soldOut: ["40", "41"]`.
- **Nuevo cupón:** una entrada en `COUPONS` (`type: "pct"` con `value`, o `type: "ship"`; `minSubtotal`;
  `membersOnly`).
- **Nuevo método de envío:** una entrada en `SHIPPING_METHODS` y su opción en `venta.html`.
- **Conectar una pasarela real:** reemplazar `simulatePayment()` en `js/checkout.js` por el SDK de la pasarela; los
  datos de tarjeta deben ir directo a la pasarela, nunca a un servidor propio.
- **Después de cambiar CSS o JS:** subir el número `?v=N` en los HTML.
