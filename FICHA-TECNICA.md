# Ficha técnica — UrbanShop (Tienda_Digital)

Fecha: 2026-12-05 (actualizada el mismo día: de estilo Nike a estilo tienda de zapatillas tipo Converse)

## 1. Resumen
- **Qué es:** tienda online demo de zapatillas, ropa urbana y accesorios en Lima.
- **Objetivo principal:** mostrar un catálogo que se sienta de tienda real y completar el recorrido de compra (producto → talla → carrito → pago) sin cobro real.
- **Público:** jóvenes de Lima interesados en zapatillas y moda urbana; uso mayoritario en celular. Idioma: español.

## 2. Diseño
- **Tipo de solución:** E-commerce / zapatillas y moda urbana.
- **Referencia principal (pedida por el usuario):** converse.com.pe — https://www.converse.com.pe/
  No está en el índice de Refero Styles; se analizó directamente el sitio (2026-12-05).
- **Referencia anterior:** Nike.com en Refero — https://styles.refero.design/style/d7ace114-0548-41f5-a2ff-2afbf32be94d (se conserva la base monocroma y las fotos de borde a borde).
- **Estilo previo a ambos:** "Lo-Fi zine" propio. Queda en la rama `master`.
- **Sensación buscada:** tienda de zapatillas segura y directa, con mucho producto a la vista.

### Qué se toma de la referencia (estructura y patrones, no la marca)
- Barra negra de promoción arriba (envío gratis y cambios).
- Cabecera: menú por público (Nuevos, Mujer, Hombre, Niños, Zapatillas, Accesorios, Sale) con mega menú en escritorio y cajón lateral en celular.
- Clasificación del catálogo: público (Mujer / Hombre / Niños) → tipo (Zapatillas / Ropa / Accesorios) → categoría (Caña alta, Caña baja, Plataformas, Polos, Poleras, Casacas, Pantalones, Buzos, Mochilas y bolsos, Gorros, Medias).
- Inicio: carrusel de portadas, "Colecciones destacadas" en blanco y negro con "→ Etiqueta", filas deslizables de productos (Nuevos, Best sellers, Sale), banda negra de newsletter, bloque "Explora" con flechas, bloque negro de texto y cuadrícula de servicios (envíos, cambios, pagos, atención).
- Tarjeta de producto: foto sobre gris claro, etiqueta (Nuevo / Sale / Best seller), corazón de favoritos, precio con precio anterior tachado en oferta.
- Pie de página por columnas: Obtener ayuda, Comprar, UrbanShop, Contáctanos con redes.
- Tipografía: sans geométrica en negrita, títulos en MAYÚSCULAS, titulares condensados.
- Botones rectos (sin redondeo), negros con texto blanco en negrita.
- Transiciones: imágenes que se acercan (`transform 0.3s ease-in-out`), fondos en 0.5s, cajón lateral que se desliza desde la izquierda en 0.3s, subrayado que crece en el menú, mega menú que baja con fundido.
- Paleta: negro `#000`, blanco, grises (`#f6f6f6` fondo de foto, `#e0e0e0` bordes, `#6f6f6f` texto secundario) y rojo `#d0021b` **solo** para Sale y precios rebajados.

### Qué NO se toma
- Nombre, logo, estrella ni chevron de Converse; nombres de modelos (Chuck Taylor, etc.); sus textos y eslóganes; sus fotos.
- Su fuente propietaria (Proxima Nova). Sustitutos de sistema, sin descargas ni Google Fonts: **Segoe UI / Helvetica Neue / Arial** para texto y **Bahnschrift Condensed** (Windows) / Arial Narrow para titulares.
- Datos legales (RUC, razón social) ni teléfonos: no se inventan.
- Fotos con logos de marcas visibles: se descartaron al elegir las fotos de Unsplash.

### Adaptaciones propias de UrbanShop
- Se mantiene el aviso "Tienda demo" visible arriba.
- Talla + "Agregar" directo en cada tarjeta (sin página de producto).
- Métodos de pago locales (tarjeta, Yape, Plin, PayPal).
- Envío S/ 10.00, gratis desde S/ 199.00 (coincide con la barra de promoción).

## 3. Alcance
- **Páginas:** `index.html`, `catalog.html` (filtros en la URL), `producto.html` (ficha de producto), `cuenta.html` (registro, sesión y perfil), `venta.html` (carrito y pago), `ayuda.html` (contacto, envíos, cambios, pagos, preguntas frecuentes), `confirmation.html`, `Error.html`.
- **Catálogo:** 30 productos — 12 zapatillas, 11 prendas, 7 accesorios (`js/store.js`).
- **Funciones clave:** filtros por público, tipo, categoría y Nuevo/Sale; orden por precio; favoritos en el navegador; carrito; checkout demo; newsletter demo.
- **Catálogo y ficha de producto:**
  - Tarjeta simple: foto, nombre, precio y "Agregar al carrito". Al pulsarlo sube un selector rápido de talla sobre la foto (tallas agotadas tachadas). Productos de talla única se agregan directo.
  - La foto y el nombre llevan a `producto.html?id=…`: foto con lupa, tallas, agregar, favoritos, detalles, cuidado, envíos y "También te puede gustar" (misma categoría, mismo tipo y público, y accesorios para completar el look).
- **Stock (demo):** `outOfStock: true` agota el producto entero; `soldOut: ["36", …]` agota tallas (en `js/store.js`). Los agotados se ven en gris y desenfocados, van al final del catálogo y no se pueden agregar.
- **Carrito:** se conserva entre visitas (localStorage). Si un producto ya no existe, desaparece; si se agotó, queda marcado "Agotado", no suma al total y se puede quitar. Al pagar con éxito se vacían carrito, cupón y datos de envío.
- **Cuentas de cliente (Supabase, ver `SUPABASE-SETUP.md`):**
  - `cuenta.html`: crear cuenta con correo (confirmación por correo), iniciar sesión, Google y Facebook, recuperar contraseña.
  - Perfil: Mis pedidos, Mis datos (celular, cumpleaños, dirección), Ofertas y beneficios (cupón MIEMBRO15, correo y WhatsApp/SMS), Favoritos (sincronizados con la cuenta) y Seguridad.
  - En el pago: con sesión se completan datos y dirección, se puede usar MIEMBRO15 y el pedido se guarda en Mis pedidos. Sin sesión invita a entrar o registrarse.
  - Tablas `profiles` y `orders` con RLS en `supabase/schema.sql`. Claves en `js/config.js` (vacías = sin cuentas). Sesión vía `js/auth.js` (API HTTP de Supabase, sin librerías).
- **Pagos (demo, sin cobro real ni servidor):**
  - Checkout en 3 pasos: Contacto → Envío → Pago, con resumen editable de cada paso.
  - Envío estándar S/ 10 (gratis desde S/ 199) o express S/ 20 solo para Lima y Callao.
  - Cupones de prueba: `URBAN10` (10%), `BIENVENIDO15` (15% desde S/ 250), `ENVIOGRATIS`.
  - Tarjeta con vista previa que gira al escribir el CVV; cuotas sin intereses (3, 6, 12) desde S/ 150.
  - Yape con celular + código de aprobación de 6 dígitos; Plin con celular; PayPal simulado.
  - Pantalla "Procesando tu pago…" y recibo con descuento, envío, cuotas y dirección.
  - Datos de prueba: 4111 1111 1111 1111 aprobada; 4000 0000 0000 0002 rechazada; 4000 0000 0000 9995 sin fondos; Yape 000000 = código vencido.
  - Contacto y dirección se recuerdan en la pestaña (sessionStorage) para reintentar; la tarjeta y los códigos nunca se guardan.
  - Para cobrar de verdad: reemplazar `simulatePayment()` en `js/checkout.js` por el SDK de la pasarela (Culqi, Mercado Pago, Izipay, PayPal) más un backend que confirme el cargo.
- **Contenido:** fotos en `img/` (Unsplash, créditos en `img/CREDITOS.md`), PDFs del proyecto.

## 4. Técnico
- **Stack:** HTML, CSS y JavaScript sin framework.
  - `css/styles.css` (base, cabecera, inicio, pie), `css/shop.css` (tarjetas, catálogo, carrito, ayuda), `css/mobile.css` (layout del carrito), `css/paypal.css` (resultado del pago).
  - `js/store.js` (productos, carrito, tarjeta de producto, menú), `js/home.js` (carrusel y filas), `js/catalog.js` (filtros), `js/checkout.js`, `js/order.js`.
- **Caché:** los enlaces a CSS/JS llevan `?v=N`; súbelo al cambiar esos archivos.
- **Hosting / dominio:** por definir.
- **Integraciones:** PayPal (demo), Yape/Plin (demo), correo de contacto.
- **Requisitos:** responsive, accesible (teclado, ARIA, menos movimiento), sin rastreo de terceros.

## 5. Entrega
- **Rama de trabajo:** `rediseno/estilo-nike`.
- **Criterio de “terminado”:** todas las páginas con el estilo nuevo, recorrido de compra funcionando, revisado en escritorio y celular.
