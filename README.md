# UrbanShop — tienda online de zapatillas y moda urbana

Tienda e-commerce **demo** hecha con HTML, CSS y JavaScript sin frameworks, con cuentas de cliente reales sobre **Supabase**.
Recorre todo el flujo de una tienda real: catálogo con filtros, ficha de producto, carrito con stock, checkout en 3 pasos
con cupones, cuotas y billeteras peruanas (Yape / Plin), y un perfil de cliente con su historial de pedidos.

> **Tienda demo:** los productos y precios son de ejemplo y **ningún pago se cobra**. Las cuentas de cliente sí son reales (Supabase).

---

## Qué puedes probar

| Área | Funcionalidad |
|---|---|
| **Inicio** | Carrusel de portadas, colecciones destacadas, filas deslizables (Nuevos, Best sellers, Sale), newsletter y servicios. |
| **Navegación** | Mega menú por público (Mujer / Hombre / Niños) en escritorio y menú lateral en celular. |
| **Catálogo** | 30 productos en 3 tipos (zapatillas, ropa, accesorios) y 11 categorías. Filtros combinables por público, tipo, categoría y Nuevo/Sale, orden por precio. Los filtros viven en la URL. |
| **Producto** | Foto con lupa, tallas (agotadas tachadas), favoritos, detalles, cuidado, envíos y recomendaciones relacionadas. |
| **Stock** | Productos y tallas agotadas: en gris, al final del catálogo, no se pueden agregar y no suman en el carrito. |
| **Carrito** | Se conserva entre visitas. Cambiar cantidad, quitar, y aviso de productos agotados. |
| **Checkout** | 3 pasos (Contacto → Envío → Pago), envío estándar o express, cupones, cuotas sin intereses, tarjeta con vista previa, Yape con código de aprobación, Plin y PayPal (simulados). |
| **Cuentas** | Registro e inicio de sesión con correo, recuperación de contraseña, perfil con pedidos, datos y dirección, preferencias de ofertas, favoritos y cupón de miembro. Inicio con Google/Facebook listo para activar. |
| **Ayuda** | Contacto, envíos, cambios, medios de pago y preguntas frecuentes. |

### Datos de prueba

| Qué | Valor | Resultado |
|---|---|---|
| Tarjeta | `4111 1111 1111 1111` | Aprobada |
| Tarjeta | `4000 0000 0000 0002` | Rechazada por el banco |
| Tarjeta | `4000 0000 0000 9995` | Fondos insuficientes |
| Yape | cualquier código de 6 dígitos / `000000` | Aprobado / código vencido |
| Cupones | `URBAN10`, `BIENVENIDO15` (desde S/ 250), `ENVIOGRATIS`, `MIEMBRO15` (solo con sesión) | Descuento o envío gratis |

Cualquier vencimiento futuro y CVV sirven para las tarjetas.

---

## Stack

- **Frontend:** HTML5, CSS3 (variables, grid, `:has()`, `scroll-snap`) y JavaScript sin dependencias (sintaxis ES5 y APIs modernas del navegador: `fetch`, `URLSearchParams`, `matchMedia`).
- **Backend como servicio:** [Supabase](https://supabase.com) — Auth (correo, Google, Facebook) y PostgreSQL con Row Level Security, consumidos por su **API HTTP con `fetch`**, sin librería.
- **Estado en el navegador:** `localStorage` (carrito, favoritos, sesión) y `sessionStorage` (checkout en curso, último pedido).
- **Fotos:** Unsplash (créditos en [`img/CREDITOS.md`](img/CREDITOS.md)).

Sin build, sin bundler, sin npm: se sirve tal cual desde cualquier hosting estático.

## Arquitectura

La documentación técnica completa está en **[docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)**: módulos, flujo de datos,
modelo de datos, seguridad, decisiones de diseño y limitaciones conocidas.

Resumen:

```mermaid
flowchart LR
  subgraph Navegador
    P[Páginas HTML] --> S[store.js<br/>catálogo · carrito · precios]
    P --> A[auth.js<br/>sesión · perfil · pedidos]
    S <--> LS[(localStorage /<br/>sessionStorage)]
    A <--> LS
  end
  A -- "HTTPS · fetch" --> SA[Supabase Auth]
  A -- "HTTPS · fetch + RLS" --> DB[(PostgreSQL<br/>profiles · orders)]
  SA -. OAuth .-> G[Google / Facebook]
```

## Ejecutar en local

Necesitas cualquier servidor de archivos estáticos (no funciona bien abriendo el HTML con doble clic, porque el
inicio de sesión necesita una URL `http://`).

```powershell
python -m http.server 5510
```

Abre <http://localhost:5510>.

**Cuentas de cliente (opcional):** sin configurar, la tienda funciona completa y solo la página *Mi cuenta* muestra
"cuentas no activadas". Para activarlas, sigue [`SUPABASE-SETUP.md`](SUPABASE-SETUP.md): crear el proyecto, ejecutar
[`supabase/schema.sql`](supabase/schema.sql) y poner la URL y la clave pública en [`js/config.js`](js/config.js).

## Estructura

```
├── index.html            Inicio
├── catalog.html          Catálogo con filtros
├── producto.html         Ficha de producto
├── venta.html            Carrito y checkout
├── cuenta.html           Registro, inicio de sesión y perfil
├── ayuda.html            Ayuda y contacto
├── confirmation.html     Compra aprobada
├── Error.html            Pago rechazado
├── css/                  Estilos (base, tienda, carrito, resultado del pago)
├── js/                   Lógica por página + módulos compartidos
├── supabase/schema.sql   Tablas, políticas RLS y permisos
├── img/                  Fotos de producto y portadas
├── docs/ARQUITECTURA.md  Documentación técnica
├── FICHA-TECNICA.md      Ficha del proyecto (alcance, diseño, decisiones)
└── SUPABASE-SETUP.md     Guía para activar las cuentas
```

## Accesibilidad y privacidad

- Navegable con teclado, roles y estados ARIA en filtros, pasos, tallas y menús; respeta `prefers-reduced-motion`.
- Sin Google Fonts, analítica ni rastreadores: ningún dato del visitante sale a terceros, salvo a Supabase al usar una cuenta.
- Los datos de tarjeta no tienen atributo `name` y nunca se envían ni se guardan; del pago solo queda "Visa terminada en 1111".

## Licencia

[MIT](LICENSE). Las fotos pertenecen a sus autores bajo la [Licencia de Unsplash](https://unsplash.com/license).
