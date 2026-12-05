/*
 * catalog.js — UrbanShop
 * Pinta el catálogo desde store.js y lo filtra como una tienda real:
 * público (Mujer / Hombre / Niños), tipo (Zapatillas / Ropa / Accesorios),
 * categoría (Caña alta, Polos, Mochilas…), Nuevo / Sale y orden por precio.
 * Los filtros viven en la URL (?genero=Mujer&grupo=Zapatillas&categoria=Caña%20alta&tag=Sale&orden=precio-asc):
 * se pueden compartir y el menú enlaza directo a ellos.
 */

(function () {
  "use strict";

  var shop = window.UrbanShop;
  var el = shop.el;
  var grid = document.getElementById("product-grid");
  var filtersBox = document.getElementById("catalog-filters");
  var title = document.getElementById("catalog-title");
  var countEl = document.getElementById("catalog-count");
  var sortSelect = document.getElementById("catalog-sort");
  var emptyEl = document.getElementById("catalog-empty");

  var GENDERS = ["Mujer", "Hombre", "Niños"];
  var GROUPS = ["Zapatillas", "Ropa", "Accesorios"];
  var TAGS = ["Nuevo", "Sale"];

  var state = { genero: "", grupo: "", categoria: "", tag: "", orden: "" };

  function readUrl() {
    var params = new URLSearchParams(window.location.search);
    Object.keys(state).forEach(function (k) { state[k] = params.get(k) || ""; });
    // enlaces viejos: ?categoria=Casacas sin grupo
    if (state.categoria && !state.grupo) {
      var p = shop.PRODUCTS.filter(function (x) { return x.category === state.categoria; })[0];
      if (p) state.grupo = p.group;
    }
  }

  function writeUrl() {
    var params = new URLSearchParams();
    Object.keys(state).forEach(function (k) { if (state[k]) params.set(k, state[k]); });
    var url = "catalog.html" + (params.toString() ? "?" + params.toString() : "");
    try { history.replaceState(null, "", url); } catch (e) { /* file:// en algunos navegadores */ }
  }

  function matches(p) {
    if (state.genero && p.gender.indexOf(state.genero) === -1) return false;
    if (state.grupo && p.group !== state.grupo) return false;
    if (state.categoria && p.category !== state.categoria) return false;
    if (state.tag && p.tag !== state.tag) return false;
    return true;
  }

  function categoriesOf(group) {
    var list = [];
    shop.PRODUCTS.forEach(function (p) {
      if (p.group === group && list.indexOf(p.category) === -1) list.push(p.category);
    });
    return list;
  }

  // ---------- Panel de filtros ----------
  function pill(label, pressed, onClick) {
    var b = el("button", { type: "button", "class": "filter-pill", "aria-pressed": String(pressed) }, label);
    b.addEventListener("click", onClick);
    return b;
  }

  function renderFilters() {
    filtersBox.textContent = "";

    var g = el("div", { "class": "filter-group" });
    g.appendChild(el("h2", { "class": "filter-title" }, "Para"));
    var gl = el("div", { "class": "filter-pills" });
    gl.appendChild(pill("Todos", !state.genero, function () { set({ genero: "" }); }));
    GENDERS.forEach(function (x) {
      gl.appendChild(pill(x, state.genero === x, function () { set({ genero: x }); }));
    });
    g.appendChild(gl);
    filtersBox.appendChild(g);

    var t = el("div", { "class": "filter-group" });
    t.appendChild(el("h2", { "class": "filter-title" }, "Tipo"));
    var tl = el("ul", { "class": "filter-tree" });
    var all = el("li");
    all.appendChild(link("Ver todo", !state.grupo, function () { set({ grupo: "", categoria: "" }); }, "is-group"));
    tl.appendChild(all);
    GROUPS.forEach(function (grp) {
      var li = el("li");
      li.appendChild(link(grp, state.grupo === grp && !state.categoria,
        function () { set({ grupo: grp, categoria: "" }); }, "is-group"));
      var sub = el("ul");
      categoriesOf(grp).forEach(function (cat) {
        var sli = el("li");
        sli.appendChild(link(cat, state.categoria === cat, function () { set({ grupo: grp, categoria: cat }); }));
        sub.appendChild(sli);
      });
      li.appendChild(sub);
      tl.appendChild(li);
    });
    t.appendChild(tl);
    filtersBox.appendChild(t);

    var d = el("div", { "class": "filter-group" });
    d.appendChild(el("h2", { "class": "filter-title" }, "Destacados"));
    var dl = el("div", { "class": "filter-pills" });
    TAGS.forEach(function (x) {
      dl.appendChild(pill(x, state.tag === x, function () { set({ tag: state.tag === x ? "" : x }); }));
    });
    d.appendChild(dl);
    filtersBox.appendChild(d);
  }

  function link(label, current, onClick, extra) {
    var b = el("button", { type: "button", "class": "filter-link" + (extra ? " " + extra : ""), "aria-pressed": String(current) }, label);
    b.addEventListener("click", onClick);
    return b;
  }

  // ---------- Grilla ----------
  var cards = {};
  shop.PRODUCTS.forEach(function (p) {
    cards[p.id] = shop.productCard(p, function (prod, size) {
      shop.toast("Agregado: " + prod.name + " (talla " + size + ").", "Ver carrito", "venta.html");
    });
  });

  function renderGrid() {
    var list = shop.PRODUCTS.filter(matches);
    if (state.orden === "precio-asc") list.sort(function (a, b) { return a.price - b.price; });
    if (state.orden === "precio-desc") list.sort(function (a, b) { return b.price - a.price; });
    if (state.orden === "nuevos") list.sort(function (a, b) { return (b.tag === "Nuevo") - (a.tag === "Nuevo"); });
    // los agotados siempre van al final
    list = list.filter(function (p) { return shop.isAvailable(p); })
      .concat(list.filter(function (p) { return !shop.isAvailable(p); }));
    grid.textContent = "";
    list.forEach(function (p) { grid.appendChild(cards[p.id]); });
    emptyEl.hidden = list.length > 0;

    var parts = [state.categoria || state.grupo || (state.tag === "Sale" ? "Sale" : state.tag === "Nuevo" ? "Nuevos ingresos" : "Todo")];
    if (state.genero) parts.push(state.genero);
    title.textContent = parts.join(" ");
    countEl.textContent = list.length + (list.length === 1 ? " producto" : " productos");
    document.title = title.textContent + " — UrbanShop";
  }

  function set(changes) {
    for (var k in changes) state[k] = changes[k];
    writeUrl();
    renderFilters();
    renderGrid();
  }

  sortSelect.addEventListener("change", function () { set({ orden: sortSelect.value }); });

  // en celular los filtros empiezan cerrados para que se vean primero los productos
  var wrap = document.querySelector(".catalog-filters-wrap");
  if (wrap && window.matchMedia("(max-width: 1023px)").matches) wrap.open = false;

  readUrl();
  sortSelect.value = state.orden;
  renderFilters();
  renderGrid();
})();
