/*
 * product.js — UrbanShop
 * Ficha de producto (producto.html?id=…): foto con lupa, precio, tallas (las agotadas
 * tachadas), agregar al carrito, detalles del producto y recomendaciones relacionadas.
 */

(function () {
  "use strict";

  var shop = window.UrbanShop;
  var el = shop.el;
  var root = document.getElementById("pdp-root");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var id = new URLSearchParams(window.location.search).get("id");
  var p = id && shop.findProduct(id);

  if (!p) {
    var missing = el("div", { "class": "pdp-missing" });
    missing.appendChild(el("h1", {}, "Producto no encontrado"));
    var msg = el("p", {}, "Puede que ya no esté en el catálogo. ");
    msg.appendChild(el("a", { href: "catalog.html" }, "Ver el catálogo"));
    missing.appendChild(msg);
    root.appendChild(missing);
    document.title = "Producto no encontrado — UrbanShop";
    return;
  }

  var soldOut = !shop.isAvailable(p);
  var info = shop.describe(p);
  document.title = p.name + " — UrbanShop";

  // ---------- Ruta ----------
  var crumb = document.getElementById("pdp-breadcrumb");
  function sep() { var s = el("span", { "aria-hidden": "true" }, " / "); return s; }
  crumb.appendChild(sep());
  crumb.appendChild(el("a", { href: "catalog.html?grupo=" + encodeURIComponent(p.group) }, p.group));
  crumb.appendChild(sep());
  crumb.appendChild(el("a", { href: "catalog.html?grupo=" + encodeURIComponent(p.group) + "&categoria=" + encodeURIComponent(p.category) }, p.category));
  crumb.appendChild(sep());
  crumb.appendChild(el("span", { "aria-current": "page" }, p.name));

  var wrap = el("div", { "class": "pdp" });

  // ---------- Foto con lupa ----------
  var media = el("div", { "class": "pdp-media" + (soldOut ? " is-soldout" : "") });
  var img = el("img", { src: p.img, alt: p.alt, width: "750", height: "1000" });
  media.appendChild(img);
  if (soldOut) media.appendChild(el("span", { "class": "product-badge is-soldout" }, "Agotado"));
  else if (p.tag) media.appendChild(el("span", { "class": "product-badge" + (p.tag === "Sale" ? " is-sale" : "") }, p.tag));

  if (!soldOut && !reduce && window.matchMedia("(hover: hover)").matches) {
    media.addEventListener("mousemove", function (e) {
      var r = media.getBoundingClientRect();
      img.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + "% " + ((e.clientY - r.top) / r.height * 100) + "%";
    });
    media.addEventListener("mouseenter", function () { media.classList.add("is-zoomed"); });
    media.addEventListener("mouseleave", function () { media.classList.remove("is-zoomed"); });
  }
  wrap.appendChild(media);

  // ---------- Información ----------
  var box = el("div", { "class": "pdp-info" });
  box.appendChild(el("p", { "class": "pdp-meta" }, p.category + " · " + shop.audience(p)));
  box.appendChild(el("h1", {}, p.name));
  box.appendChild(shop.priceBlock(p));
  if (!soldOut && p.price >= shop.INSTALLMENTS_FROM) {
    box.appendChild(el("p", { "class": "pdp-meta" }, "Hasta 12 cuotas sin intereses de " + shop.money(Math.round(p.price / 12 * 100) / 100)));
  }

  // tallas
  var chosen = "";
  var sizeSection = el("div", { "class": "pdp-section" });
  var label = el("div", { "class": "pdp-label" });
  var labelText = el("span", { id: "size-label" }, p.sizes.length === 1 ? "Talla: " + p.sizes[0] : "Elige tu talla");
  label.appendChild(labelText);
  if (p.group !== "Accesorios") label.appendChild(el("a", { href: "ayuda.html#faq" }, "Guía de tallas"));
  sizeSection.appendChild(label);

  var grid = el("div", { "class": "size-grid", role: "radiogroup", "aria-labelledby": "size-label" });
  p.sizes.forEach(function (s) {
    var ok = shop.isAvailable(p, s);
    var b = el("button", { type: "button", "class": "size-chip", role: "radio", "aria-checked": "false",
      "aria-label": "Talla " + s + (ok ? "" : ", agotada") }, s);
    if (!ok) b.disabled = true;
    b.addEventListener("click", function () {
      chosen = s;
      var all = grid.querySelectorAll(".size-chip");
      for (var i = 0; i < all.length; i++) all[i].setAttribute("aria-checked", String(all[i] === b));
      labelText.textContent = "Talla: " + s;
      msgEl.textContent = "";
    });
    grid.appendChild(b);
  });
  sizeSection.appendChild(grid);
  var msgEl = el("p", { "class": "pdp-msg", role: "alert" });
  sizeSection.appendChild(msgEl);
  box.appendChild(sizeSection);

  // una sola talla disponible y sin elegir: se marca sola
  var avail = shop.availableSizes(p);
  if (p.sizes.length === 1 && avail.length === 1) grid.querySelector(".size-chip").click();

  // agregar
  var actions = el("div", { "class": "pdp-actions" });
  var add = el("button", { type: "button", "class": "button add-big" }, soldOut ? "Agotado" : "Agregar al carrito");
  if (soldOut) add.disabled = true;
  add.addEventListener("click", function () {
    if (!chosen) {
      msgEl.textContent = "Elige una talla para continuar.";
      var first = grid.querySelector(".size-chip:not([disabled])");
      if (first) first.focus();
      return;
    }
    if (shop.addToCart(p.id, chosen, 1)) {
      shop.toast("Agregado: " + p.name + " (talla " + chosen + ").", "Ver carrito", "venta.html");
    }
  });
  actions.appendChild(add);
  actions.appendChild(shop.favButton(p));
  box.appendChild(actions);

  if (soldOut) {
    box.appendChild(el("p", { "class": "pdp-msg" }, "Este producto se agotó. Mira las recomendaciones de abajo."));
  }

  var perks = el("ul", { "class": "pdp-perks" });
  perks.appendChild(el("li", {}, "Envío gratis desde " + shop.money(shop.FREE_SHIPPING_FROM)));
  perks.appendChild(el("li", {}, "Cambios hasta 15 días después de recibirlo"));
  perks.appendChild(el("li", {}, "Paga con tarjeta, Yape, Plin o PayPal"));
  box.appendChild(perks);

  // detalles
  var details = el("div", { "class": "pdp-details" });
  function section(title, nodes, open) {
    var d = el("details");
    if (open) d.open = true;
    d.appendChild(el("summary", {}, title));
    var body = el("div", { "class": "pdp-body" });
    nodes.forEach(function (n) { body.appendChild(n); });
    d.appendChild(body);
    details.appendChild(d);
  }
  var featureList = el("ul");
  info.features.forEach(function (f) { featureList.appendChild(el("li", {}, f)); });
  section("Detalles del producto", [el("p", {}, info.text), featureList], true);
  section("Cuidado", [el("p", {}, info.care)]);
  var ship = el("p", {}, "Envío estándar " + shop.money(10) + " (gratis desde " + shop.money(shop.FREE_SHIPPING_FROM) +
    "): Lima hasta 5 días hábiles y provincias hasta 10. Express a Lima y Callao en 1 a 2 días hábiles. ");
  ship.appendChild(el("a", { href: "ayuda.html#envios" }, "Más información"));
  section("Envíos y cambios", [ship]);
  box.appendChild(details);

  wrap.appendChild(box);
  root.appendChild(wrap);

  // ---------- Recomendaciones relacionadas ----------
  var recos = shop.recommendations(p, 8);
  if (recos.length) {
    var railBox = document.getElementById("recos-rail");
    var track = el("div", { "class": "rail-track", tabindex: "0", "aria-label": "Productos recomendados" });
    recos.forEach(function (r) {
      track.appendChild(shop.productCard(r, function (prod, size) {
        shop.toast("Agregado: " + prod.name + " (talla " + size + ").", "Ver carrito", "venta.html");
      }));
    });
    railBox.appendChild(track);
    ["prev", "next"].forEach(function (dir) {
      var btn = el("button", { type: "button", "class": "rail-arrow rail-" + dir, "aria-label": dir === "prev" ? "Anteriores" : "Siguientes" });
      btn.addEventListener("click", function () {
        track.scrollBy({ left: (dir === "prev" ? -1 : 1) * track.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
      });
      railBox.appendChild(btn);
    });
    document.getElementById("recos-all").href = "catalog.html?grupo=" + encodeURIComponent(p.group) + "&categoria=" + encodeURIComponent(p.category);
    document.getElementById("recos").hidden = false;
  }
})();
