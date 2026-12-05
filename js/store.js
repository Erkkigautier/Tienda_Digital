/*
 * store.js — UrbanShop
 * Productos, carrito y utilidades compartidas por todas las páginas.
 *
 * TIENDA DEMO: los nombres y precios son de ejemplo y no se realiza ningún cobro.
 * El carrito vive en localStorage del navegador; el último pedido, en sessionStorage.
 */

(function () {
  "use strict";

  var SHIPPING = 10;         // costo de envío, en soles
  var FREE_SHIPPING_FROM = 199; // envío gratis desde este subtotal

  // Clasificación como una tienda real: público (Mujer / Hombre / Niños),
  // grupo (Zapatillas / Ropa / Accesorios) y categoría dentro del grupo.
  // tag: "Nuevo" o "Sale"; oldPrice: precio antes del descuento.
  var ADULT = ["Mujer", "Hombre"];
  var ALL = ["Mujer", "Hombre", "Niños"];
  var SHOE = ["36", "37", "38", "39", "40", "41", "42", "43"];
  var KIDS_SHOE = ["28", "29", "30", "31", "32", "33", "34", "35"];
  var CLOTH = ["S", "M", "L", "XL"];
  var ONE = ["Única"];

  var PRODUCTS = [
    // ---------- Zapatillas ----------
    { id: "zap-alta-negra", name: "Zapatilla de lona caña alta negra", group: "Zapatillas", category: "Caña alta",
      gender: ADULT, price: 229, tag: "Best seller", sizes: SHOE, soldOut: ["36", "43"], img: "img/zap-alta-negra.jpg",
      alt: "Zapatilla de lona negra de caña alta con puntera y suela blancas" },
    { id: "zap-alta-blanca", name: "Zapatilla de lona caña alta blanca", group: "Zapatillas", category: "Caña alta",
      gender: ADULT, price: 229, sizes: SHOE, soldOut: ["41"], img: "img/zap-alta-blanca.jpg",
      alt: "Par de zapatillas blancas de caña alta sobre unos escalones" },
    { id: "zap-alta-naranja", name: "Zapatilla de lona caña alta naranja", group: "Zapatillas", category: "Caña alta",
      gender: ADULT, price: 239, tag: "Nuevo", sizes: SHOE, img: "img/zap-alta-naranja.jpg",
      alt: "Zapatillas naranjas de caña alta sobre una alfombra al sol" },
    { id: "zap-alta-celeste", name: "Zapatilla de lona caña alta celeste", group: "Zapatillas", category: "Caña alta",
      gender: ["Mujer"], price: 229, tag: "Nuevo", sizes: SHOE, img: "img/zap-alta-celeste.jpg",
      alt: "Zapatillas de lona celeste sobre fondo oscuro" },
    { id: "zap-alta-negra-puntera", name: "Zapatilla caña alta negra puntera blanca", group: "Zapatillas", category: "Caña alta",
      gender: ["Hombre"], price: 249, sizes: SHOE, img: "img/zap-alta-negra-puntera.jpg",
      alt: "Persona con zapatillas negras de caña alta y puntera blanca" },
    { id: "zap-alta-rosa-ninos", name: "Zapatilla de lona caña alta rosa niños", group: "Zapatillas", category: "Caña alta",
      gender: ["Niños"], price: 159, sizes: KIDS_SHOE, img: "img/zap-alta-rosa-ninos.jpg",
      alt: "Pies con zapatillas rosadas de caña alta y medias blancas" },
    { id: "zap-baja-azul", name: "Zapatilla de lona caña baja azul marino", group: "Zapatillas", category: "Caña baja",
      gender: ADULT, price: 199, sizes: SHOE, img: "img/zap-baja-azul.jpg",
      alt: "Persona con zapatillas de lona azul marino de caña baja y jean" },
    { id: "zap-baja-denim", name: "Zapatilla de lona caña baja denim", group: "Zapatillas", category: "Caña baja",
      gender: ADULT, price: 179, oldPrice: 219, tag: "Sale", sizes: SHOE, img: "img/zap-baja-denim.jpg",
      alt: "Zapatillas de lona azul denim gastado con cordones blancos" },
    { id: "zap-baja-verde", name: "Zapatilla de lona caña baja verde", group: "Zapatillas", category: "Caña baja",
      gender: ADULT, price: 159, oldPrice: 199, tag: "Sale", sizes: SHOE, img: "img/zap-baja-verde.jpg",
      alt: "Zapatillas de lona verdes con cordones blancos sobre baldosas" },
    { id: "zap-baja-roja", name: "Zapatilla de lona caña baja roja", group: "Zapatillas", category: "Caña baja",
      gender: ADULT, price: 199, tag: "Best seller", sizes: SHOE, img: "img/zap-baja-roja.jpg",
      alt: "Zapatillas de lona rojas con cordones blancos" },
    { id: "zap-plataforma-negra", name: "Zapatilla plataforma caña alta negra", group: "Zapatillas", category: "Plataformas",
      gender: ["Mujer"], price: 289, tag: "Nuevo", sizes: SHOE, img: "img/zap-plataforma-negra.jpg",
      alt: "Zapatillas negras de plataforma alta con suela blanca" },
    { id: "zap-plataforma-arena", name: "Zapatilla plataforma caña baja arena", group: "Zapatillas", category: "Plataformas",
      gender: ["Mujer"], price: 229, oldPrice: 269, tag: "Sale", sizes: SHOE, img: "img/zap-plataforma-arena.jpg",
      alt: "Zapatillas de plataforma color arena con pantalón gris" },

    // ---------- Ropa ----------
    { id: "casaca-cortavientos", name: "Casaca cortavientos bicolor", group: "Ropa", category: "Casacas",
      gender: ADULT, price: 189, sizes: CLOTH, img: "img/foto1.jpg", alt: "Casaca cortavientos negra con interior amarillo" },
    { id: "casaca-acolchada", name: "Casaca acolchada roja", group: "Ropa", category: "Casacas",
      gender: ADULT, price: 189, oldPrice: 219, tag: "Sale", sizes: CLOTH, img: "img/foto6.jpg",
      alt: "Casaca acolchada roja con paneles negros" },
    { id: "polo-grafico", name: "Polo gráfico oversize", group: "Ropa", category: "Polos",
      gender: ADULT, price: 69, tag: "Best seller", sizes: CLOTH, soldOut: ["XL"], img: "img/foto2.jpg",
      alt: "Polo crema con estampado gráfico rojo y celeste" },
    { id: "polo-blanco", name: "Polo oversize blanco", group: "Ropa", category: "Polos",
      gender: ADULT, price: 59, sizes: CLOTH, img: "img/foto3.jpg", alt: "Polo blanco oversize con texto en el cuello" },
    { id: "bividi-estampado", name: "Bividí estampado", group: "Ropa", category: "Polos",
      gender: ["Hombre"], price: 49, sizes: CLOTH, outOfStock: true, img: "img/foto9.jpg",
      alt: "Bividí blanco con estampado verde, amarillo y rojo" },
    { id: "polera-naranja", name: "Polera oversize naranja", group: "Ropa", category: "Poleras",
      gender: ADULT, price: 119, sizes: CLOTH, img: "img/foto7.jpg", alt: "Polera naranja oversize con pantalón gris" },
    { id: "polera-gris", name: "Polera con capucha gris jaspeado", group: "Ropa", category: "Poleras",
      gender: ADULT, price: 129, tag: "Nuevo", sizes: CLOTH, img: "img/polera-gris.jpg",
      alt: "Persona de espaldas con polera gris con capucha" },
    { id: "polera-blanca", name: "Polera con capucha blanca", group: "Ropa", category: "Poleras",
      gender: ADULT, price: 129, sizes: CLOTH, img: "img/polera-blanca.jpg",
      alt: "Polera blanca con capucha colgada junto a hojas secas" },
    { id: "jogger-gris", name: "Jogger de felpa gris", group: "Ropa", category: "Pantalones",
      gender: ADULT, price: 89, sizes: CLOTH, img: "img/foto4.jpg", alt: "Jogger gris de felpa con puño en el tobillo" },
    { id: "pantalon-patchwork", name: "Pantalón cargo patchwork", group: "Ropa", category: "Pantalones",
      gender: ["Hombre"], price: 149, sizes: ["28", "30", "32", "34"], img: "img/foto5.jpg",
      alt: "Pantalón ancho de paneles verde, marrón y beige" },
    { id: "buzo-palo-rosa", name: "Buzo cortaviento palo rosa", group: "Ropa", category: "Buzos",
      gender: ["Mujer"], price: 159, sizes: CLOTH, img: "img/foto8.jpg",
      alt: "Conjunto de buzo cortaviento en palo rosa y beige" },

    // ---------- Accesorios ----------
    { id: "mochila-azul", name: "Mochila urbana azul noche", group: "Accesorios", category: "Mochilas y bolsos",
      gender: ALL, price: 139, tag: "Nuevo", sizes: ONE, img: "img/mochila-azul.jpg",
      alt: "Mochila azul oscuro apoyada en el piso junto a una pared blanca" },
    { id: "mochila-negra", name: "Mochila de cuero sintético negra", group: "Accesorios", category: "Mochilas y bolsos",
      gender: ADULT, price: 169, sizes: ONE, img: "img/mochila-negra.jpg",
      alt: "Mochila negra de cuero sintético con solapa sobre fondo amarillo" },
    { id: "tote-lona", name: "Tote bag de lona natural", group: "Accesorios", category: "Mochilas y bolsos",
      gender: ADULT, price: 35, sizes: ONE, img: "img/tote-lona.jpg", alt: "Bolsa tote de lona beige con asas" },
    { id: "gorro-negro", name: "Gorro de punto negro", group: "Accesorios", category: "Gorros",
      gender: ADULT, price: 49, tag: "Best seller", sizes: ONE, img: "img/gorro-negro.jpg",
      alt: "Gorro de punto negro con parche redondo" },
    { id: "gorros-colores", name: "Gorro de punto en colores", group: "Accesorios", category: "Gorros",
      gender: ALL, price: 39, oldPrice: 49, tag: "Sale", sizes: ["Negro", "Rosa", "Amarillo", "Verde"], img: "img/gorros-colores.jpg",
      alt: "Gorros de punto negro, rosa, amarillo y verde sobre una mesa" },
    { id: "medias-estampadas", name: "Pack de medias estampadas x3", group: "Accesorios", category: "Medias",
      gender: ALL, price: 39, sizes: ONE, img: "img/medias-estampadas.jpg",
      alt: "Medias de rayas y figuras de colores colgadas al sol" },
    { id: "medias-negras", name: "Medias altas acanaladas negras", group: "Accesorios", category: "Medias",
      gender: ADULT, price: 19, sizes: ONE, outOfStock: true, img: "img/medias-negras.jpg", alt: "Par de medias altas negras acanaladas" }
  ];

  var CART_KEY = "urbanshop.cart";
  var ORDER_KEY = "urbanshop.lastOrder";
  var memoryCart = []; // respaldo si el navegador bloquea localStorage

  function findProduct(id) {
    for (var i = 0; i < PRODUCTS.length; i++) {
      if (PRODUCTS[i].id === id) return PRODUCTS[i];
    }
    return null;
  }

  function money(n) {
    return "S/ " + n.toFixed(2);
  }

  function readCart() {
    try {
      var raw = localStorage.getItem(CART_KEY);
      var items = raw ? JSON.parse(raw) : [];
      // descarta líneas de productos que ya no existen o con datos inválidos
      return Array.isArray(items) ? items.filter(function (it) {
        var p = it && findProduct(it.id);
        return p && p.sizes.indexOf(it.size) !== -1 && it.qty >= 1;
      }) : [];
    } catch (e) {
      return memoryCart.slice();
    }
  }

  function writeCart(items) {
    memoryCart = items.slice();
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch (e) { /* sin almacenamiento: el carrito vive solo en esta página */ }
    updateCartCount();
  }

  // ---------- Stock ----------
  // outOfStock: todo el producto agotado. soldOut: tallas agotadas.
  function isAvailable(p, size) {
    if (!p || p.outOfStock) return false;
    if (size === undefined) return availableSizes(p).length > 0;
    return p.sizes.indexOf(size) !== -1 && (p.soldOut || []).indexOf(size) === -1;
  }

  function availableSizes(p) {
    if (!p || p.outOfStock) return [];
    return p.sizes.filter(function (s) { return (p.soldOut || []).indexOf(s) === -1; });
  }

  function addToCart(id, size, qty) {
    if (!isAvailable(findProduct(id), size)) return false;
    var items = readCart();
    var line = items.filter(function (it) { return it.id === id && it.size === size; })[0];
    if (line) {
      line.qty = Math.min(line.qty + qty, 10);
    } else {
      items.push({ id: id, size: size, qty: qty });
    }
    writeCart(items);
    return true;
  }

  function setQty(id, size, qty) {
    var items = readCart().map(function (it) {
      if (it.id === id && it.size === size) it.qty = Math.max(1, Math.min(qty, 10));
      return it;
    });
    writeCart(items);
  }

  function removeFromCart(id, size) {
    writeCart(readCart().filter(function (it) { return !(it.id === id && it.size === size); }));
  }

  function clearCart() {
    writeCart([]);
  }

  // El carrito se conserva entre visitas (localStorage). Si un producto ya no existe
  // en el catálogo, desaparece; si se agotó, queda marcado como "Agotado" y no se cobra.
  function cartLines() {
    return readCart().map(function (it) {
      var p = findProduct(it.id);
      return { id: it.id, size: it.size, qty: it.qty, product: p, total: p.price * it.qty,
        available: isAvailable(p, it.size) };
    });
  }

  // Al terminar una compra aprobada: vacía el carrito y olvida cupón y datos de envío.
  function completeOrder() {
    clearCart();
    try {
      sessionStorage.removeItem("urbanshop.checkout");
      sessionStorage.removeItem("urbanshop.details");
    } catch (e) { /* sin almacenamiento */ }
  }

  // ---------- Envío, cupones y cuotas (demo) ----------

  var SHIPPING_METHODS = {
    estandar: { label: "Envío estándar", price: SHIPPING, freeFrom: FREE_SHIPPING_FROM,
      eta: "Lima: hasta 5 días hábiles · Provincias: hasta 10 días hábiles" },
    express: { label: "Envío express (Lima y Callao)", price: 20, freeFrom: null,
      eta: "1 a 2 días hábiles" }
  };

  // Cupones de prueba. type "pct": % sobre el subtotal; "ship": envío gratis.
  var COUPONS = {
    URBAN10: { type: "pct", value: 10, label: "10% de descuento", minSubtotal: 0 },
    BIENVENIDO15: { type: "pct", value: 15, label: "15% en compras desde S/ 250", minSubtotal: 250 },
    MIEMBRO15: { type: "pct", value: 15, label: "15% para miembros", minSubtotal: 0, membersOnly: true },
    ENVIOGRATIS: { type: "ship", label: "Envío gratis", minSubtotal: 0 }
  };

  var INSTALLMENTS = [1, 3, 6, 12];      // cuotas sin intereses (demo)
  var INSTALLMENTS_FROM = 150;            // monto mínimo para pagar en cuotas
  var CHECKOUT_KEY = "urbanshop.checkout";

  function readCheckout() {
    try {
      var c = JSON.parse(sessionStorage.getItem(CHECKOUT_KEY)) || {};
      return { shipping: SHIPPING_METHODS[c.shipping] ? c.shipping : "estandar", coupon: COUPONS[c.coupon] ? c.coupon : "" };
    } catch (e) {
      return { shipping: "estandar", coupon: "" };
    }
  }

  function writeCheckout(c) {
    try { sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify(c)); } catch (e) { /* sin almacenamiento */ }
  }

  // Revisa un cupón contra el subtotal. Devuelve { ok, code, coupon } o { ok:false, reason }.
  function checkCoupon(code, subtotal) {
    var key = String(code || "").trim().toUpperCase();
    var c = COUPONS[key];
    if (!key) return { ok: false, reason: "" };
    if (!c) return { ok: false, reason: "Ese cupón no existe o ya venció." };
    if (c.membersOnly && !(window.UrbanAuth && window.UrbanAuth.currentUser())) {
      return { ok: false, reason: "Este cupón es solo para miembros. Inicia sesión o crea tu cuenta gratis." };
    }
    if (subtotal < c.minSubtotal) return { ok: false, reason: "Este cupón es para compras desde " + money(c.minSubtotal) + "." };
    return { ok: true, code: key, coupon: c };
  }

  function round2(n) { return Math.round(n * 100) / 100; }

  function cartTotals() {
    var all = cartLines();
    var lines = all.filter(function (l) { return l.available; });
    var unavailable = all.filter(function (l) { return !l.available; });
    var subtotal = lines.reduce(function (sum, l) { return sum + l.total; }, 0);
    var count = lines.reduce(function (sum, l) { return sum + l.qty; }, 0);
    var opts = readCheckout();
    var method = SHIPPING_METHODS[opts.shipping];

    var applied = checkCoupon(opts.coupon, subtotal);
    var discount = applied.ok && applied.coupon.type === "pct" ? round2(subtotal * applied.coupon.value / 100) : 0;

    var shipping = 0;
    if (count > 0) {
      var freeByAmount = method.freeFrom !== null && subtotal >= method.freeFrom;
      var freeByCoupon = applied.ok && applied.coupon.type === "ship";
      shipping = freeByAmount || freeByCoupon ? 0 : method.price;
    }

    return {
      lines: lines, unavailable: unavailable, count: count, subtotal: subtotal,
      discount: discount, coupon: applied.ok ? applied.code : "", couponLabel: applied.ok ? applied.coupon.label : "",
      shippingMethod: opts.shipping, shippingLabel: method.label, shipping: shipping,
      total: round2(subtotal - discount + shipping)
    };
  }

  function updateCartCount() {
    var count = cartTotals().count;
    var nodes = document.querySelectorAll("[data-cart-count]");
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = String(count);
  }

  function saveOrder(order) {
    try {
      sessionStorage.setItem(ORDER_KEY, JSON.stringify(order));
    } catch (e) { /* sin almacenamiento: la página de resultado muestra un mensaje genérico */ }
  }

  function readOrder() {
    try {
      var raw = sessionStorage.getItem(ORDER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  window.UrbanShop = {
    PRODUCTS: PRODUCTS,
    FREE_SHIPPING_FROM: FREE_SHIPPING_FROM,
    SHIPPING_METHODS: SHIPPING_METHODS,
    INSTALLMENTS: INSTALLMENTS,
    INSTALLMENTS_FROM: INSTALLMENTS_FROM,
    readCheckout: readCheckout,
    writeCheckout: writeCheckout,
    checkCoupon: checkCoupon,
    findProduct: findProduct,
    money: money,
    addToCart: addToCart,
    setQty: setQty,
    removeFromCart: removeFromCart,
    clearCart: clearCart,
    cartTotals: cartTotals,
    saveOrder: saveOrder,
    readOrder: readOrder
  };

  // ---------- Piezas de interfaz compartidas ----------

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    for (var key in attrs) node.setAttribute(key, attrs[key]);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function audience(p) {
    if (p.gender.length === 1) return p.gender[0];
    return p.gender.indexOf("Niños") !== -1 ? "Toda la familia" : "Unisex";
  }

  // Favoritos: solo en este navegador.
  var FAV_KEY = "urbanshop.favs";
  function readFavs() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch (e) { return []; }
  }
  function toggleFav(id) {
    var favs = readFavs();
    var i = favs.indexOf(id);
    if (i === -1) favs.push(id); else favs.splice(i, 1);
    try { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); } catch (e) { /* sin almacenamiento */ }
    return i === -1;
  }

  function productUrl(p) { return "producto.html?id=" + encodeURIComponent(p.id); }

  function priceBlock(p) {
    var price = el("p", { "class": "product-price" });
    price.appendChild(el("span", { "class": p.oldPrice ? "is-sale" : "" }, money(p.price)));
    if (p.oldPrice) {
      price.appendChild(el("s", {}, money(p.oldPrice)));
      price.appendChild(el("span", { "class": "product-off" }, "-" + Math.round((1 - p.price / p.oldPrice) * 100) + "%"));
    }
    return price;
  }

  function favButton(p) {
    var isFav = readFavs().indexOf(p.id) !== -1;
    var fav = el("button", { type: "button", "class": "fav-button", "aria-pressed": String(isFav),
      "aria-label": "Guardar " + p.name + " en favoritos" });
    fav.addEventListener("click", function (e) {
      e.preventDefault();
      fav.setAttribute("aria-pressed", String(toggleFav(p.id)));
    });
    return fav;
  }

  // Tarjeta de producto (catálogo, inicio y recomendaciones): foto, nombre, precio y
  // "Agregar al carrito". La foto y el nombre llevan a la ficha del producto.
  // onAdded(producto, talla) se llama al agregar al carrito.
  function productCard(p, onAdded) {
    var soldOut = !isAvailable(p);
    var card = el("article", { "class": "product-card" + (soldOut ? " is-soldout" : ""), "data-id": p.id });

    var media = el("div", { "class": "product-media" });
    var link = el("a", { href: productUrl(p), "class": "product-link", "aria-label": p.name });
    link.appendChild(el("img", { loading: "lazy", src: p.img, alt: p.alt, width: "750", height: "1000" }));
    media.appendChild(link);
    if (soldOut) {
      media.appendChild(el("span", { "class": "product-badge is-soldout" }, "Agotado"));
    } else if (p.tag) {
      media.appendChild(el("span", { "class": "product-badge" + (p.tag === "Sale" ? " is-sale" : "") }, p.tag));
    }
    media.appendChild(favButton(p));

    // selector rápido de talla: aparece sobre la foto al pulsar "Agregar al carrito"
    var picker = el("div", { "class": "quick-sizes", role: "group", "aria-label": "Elige tu talla de " + p.name, hidden: "" });
    var head = el("div", { "class": "quick-head" });
    head.appendChild(el("span", {}, "Elige tu talla"));
    var close = el("button", { type: "button", "class": "quick-close", "aria-label": "Cerrar tallas" });
    close.addEventListener("click", function () { togglePicker(false); });
    head.appendChild(close);
    picker.appendChild(head);
    var grid = el("div", { "class": "quick-grid" });
    p.sizes.forEach(function (size) {
      var ok = isAvailable(p, size);
      var b = el("button", { type: "button", "class": "size-chip", "aria-label": "Talla " + size + (ok ? "" : ", agotada") }, size);
      if (!ok) b.disabled = true;
      b.addEventListener("click", function () { add(size); });
      grid.appendChild(b);
    });
    picker.appendChild(grid);
    media.appendChild(picker);
    card.appendChild(media);

    var info = el("div", { "class": "product-info" });
    var nameLink = el("a", { href: productUrl(p) });
    nameLink.appendChild(el("h3", { "class": "product-name" }, p.name));
    info.appendChild(nameLink);
    info.appendChild(priceBlock(p));
    card.appendChild(info);

    var addBtn = el("button", { type: "button", "class": "add-to-cart" }, soldOut ? "Agotado" : "Agregar al carrito");
    if (soldOut) addBtn.disabled = true;
    addBtn.addEventListener("click", function () {
      var sizes = availableSizes(p);
      if (sizes.length === 1 && p.sizes.length === 1) add(sizes[0]);
      else togglePicker(picker.hidden);
    });
    card.appendChild(addBtn);

    function togglePicker(open) {
      picker.hidden = !open;
      card.classList.toggle("is-picking", open);
      addBtn.setAttribute("aria-expanded", String(open));
      if (open) { var first = picker.querySelector(".size-chip:not([disabled])"); if (first) first.focus(); }
    }

    function add(size) {
      if (!addToCart(p.id, size, 1)) return;
      togglePicker(false);
      addBtn.focus();
      if (onAdded) onAdded(p, size);
    }

    card.addEventListener("keydown", function (e) { if (e.key === "Escape" && !picker.hidden) togglePicker(false); });
    return card;
  }

  // ---------- Ficha de producto: descripción y recomendaciones ----------

  var DESCRIPTIONS = {
    "Caña alta": ["Zapatilla de lona de caña alta que sujeta el tobillo y combina con todo.",
      ["Capellada de lona de algodón resistente", "Suela de caucho vulcanizado antideslizante", "Plantilla acolchada", "Ojalillos metálicos y 7 pares de pasadores"]],
    "Caña baja": ["Zapatilla de lona de caña baja, ligera y fácil de poner para el día a día.",
      ["Capellada de lona de algodón", "Suela de caucho vulcanizado", "Plantilla acolchada", "Puntera de goma reforzada"]],
    "Plataformas": ["Zapatilla de lona con plataforma de 4 cm: más altura sin perder comodidad.",
      ["Capellada de lona de algodón", "Plataforma de caucho de 4 cm", "Plantilla con amortiguación", "Pasadores de algodón"]],
    "Polos": ["Polo de algodón de corte suelto, suave y fresco para el clima de Lima.",
      ["100% algodón jersey de 180 g", "Corte oversize", "Cuello acanalado", "Estampado resistente al lavado"]],
    "Poleras": ["Polera de felpa abrigadora para las mañanas frías y las noches de invierno.",
      ["Felpa 80% algodón y 20% poliéster", "Capucha con cordón", "Bolsillo canguro", "Puños y basta acanalados"]],
    "Casacas": ["Casaca ligera que corta el viento y la garúa sin hacer bulto.",
      ["Exterior de nylon cortavientos", "Forro interior suave", "Cierre frontal y bolsillos laterales", "Puños elásticos"]],
    "Pantalones": ["Pantalón cómodo de corte relajado para moverte todo el día.",
      ["Tela de algodón con elastano", "Pretina con cordón o pasadores", "Bolsillos laterales", "Basta con puño o recta"]],
    "Buzos": ["Conjunto cortavientos de casaca y pantalón para entrenar o salir.",
      ["Nylon ligero cortavientos", "Casaca con cierre completo", "Pantalón con puño elástico", "Bolsillos con cierre"]],
    "Mochilas y bolsos": ["Para llevar lo de todos los días: laptop, cuaderno, botella y más.",
      ["Tela resistente al agua", "Compartimento acolchado para laptop de 15\"", "Bolsillo frontal con cierre", "Tirantes regulables"]],
    "Gorros": ["Gorro de punto grueso que abriga sin apretar.",
      ["Tejido acrílico suave", "Doble capa con doblez", "Talla única elástica"]],
    "Medias": ["Medias suaves y resistentes para usar con tus zapatillas.",
      ["Algodón peinado con elastano", "Puño acanalado que no se cae", "Talla única (35 a 43)"]]
  };

  var CARE = {
    Zapatillas: "Limpia con un paño húmedo y jabón neutro. No uses lavadora ni secadora.",
    Ropa: "Lava en agua fría con colores similares. No uses lejía. Plancha a temperatura baja.",
    Accesorios: "Lava a mano en agua fría y deja secar a la sombra."
  };

  function describe(p) {
    var d = DESCRIPTIONS[p.category] || ["", []];
    return { text: d[0], features: d[1], care: CARE[p.group] || "" };
  }

  // Recomendaciones: primero la misma categoría, luego el mismo tipo y público,
  // luego el resto del tipo y, al final, accesorios para completar el look.
  function recommendations(p, n) {
    function sharesGender(x) { return x.gender.some(function (g) { return p.gender.indexOf(g) !== -1; }); }
    function score(x) {
      var sc = 0;
      if (x.category === p.category) sc += 4;
      if (x.group === p.group) sc += 2;
      if (sharesGender(x)) sc += 2;
      if (p.group !== "Accesorios" && x.group === "Accesorios") sc += 1;
      if (isAvailable(x)) sc += 1;
      return sc;
    }
    return PRODUCTS.filter(function (x) { return x.id !== p.id && isAvailable(x); })
      .map(function (x, i) { return { x: x, s: score(x), i: i }; })
      .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
      .slice(0, n || 8)
      .map(function (o) { return o.x; });
  }

  // Aviso flotante "Agregado al carrito".
  function toast(message, linkText, href) {
    var box = document.getElementById("toast");
    if (!box) {
      box = el("div", { id: "toast", "class": "toast", role: "status", "aria-live": "polite" });
      document.body.appendChild(box);
    }
    box.textContent = message + " ";
    if (linkText) box.appendChild(el("a", { href: href }, linkText));
    box.classList.add("is-visible");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { box.classList.remove("is-visible"); }, 4000);
  }

  window.UrbanShop.el = el;
  window.UrbanShop.productCard = productCard;
  window.UrbanShop.toast = toast;
  window.UrbanShop.isAvailable = isAvailable;
  window.UrbanShop.availableSizes = availableSizes;
  window.UrbanShop.completeOrder = completeOrder;
  window.UrbanShop.describe = describe;
  window.UrbanShop.recommendations = recommendations;
  window.UrbanShop.audience = audience;
  window.UrbanShop.priceBlock = priceBlock;
  window.UrbanShop.favButton = favButton;

  // Menú lateral (celular): se desliza desde la izquierda.
  function wireDrawer() {
    var toggle = document.querySelector(".menu-toggle");
    var drawer = document.getElementById("site-menu");
    if (!toggle || !drawer) return;
    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("menu-open", open);
    }
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    var closers = document.querySelectorAll("[data-menu-close]");
    for (var i = 0; i < closers.length; i++) closers[i].addEventListener("click", function () { setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  }

  // Formulario de promociones: en la demo no se guarda ni se envía nada.
  function wireNewsletter() {
    var forms = document.querySelectorAll(".newsletter-form");
    for (var i = 0; i < forms.length; i++) {
      forms[i].addEventListener("submit", function (event) {
        event.preventDefault();
        var status = this.querySelector(".form-status");
        if (status) status.textContent = "Tienda demo: no guardamos tu correo, así que no recibirás mensajes.";
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    updateCartCount();
    wireNewsletter();
    wireDrawer();
  });
})();
