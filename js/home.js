/*
 * home.js — UrbanShop
 * Inicio: carrusel de portadas y filas deslizables de productos (Nuevos, Best sellers, Sale).
 */

(function () {
  "use strict";

  var shop = window.UrbanShop;

  // ---------- Carrusel de portadas ----------
  var track = document.getElementById("hero-track");
  var dotsBox = document.getElementById("hero-dots");
  var slides = track ? track.children : [];
  var current = 0;
  var timer;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function go(i) {
    current = (i + slides.length) % slides.length;
    track.style.transform = "translateX(" + (-100 * current) + "%)";
    for (var k = 0; k < slides.length; k++) {
      slides[k].setAttribute("aria-hidden", String(k !== current));
      var links = slides[k].querySelectorAll("a");
      for (var j = 0; j < links.length; j++) links[j].tabIndex = k === current ? 0 : -1;
      dotsBox.children[k].setAttribute("aria-current", String(k === current));
    }
  }

  function autoplay() {
    clearInterval(timer);
    if (!reduce) timer = setInterval(function () { go(current + 1); }, 6000);
  }

  if (track && slides.length) {
    for (var i = 0; i < slides.length; i++) {
      (function (n) {
        var dot = shop.el("button", { type: "button", "class": "hero-dot", "aria-label": "Portada " + (n + 1) });
        dot.addEventListener("click", function () { go(n); autoplay(); });
        dotsBox.appendChild(dot);
      })(i);
    }
    document.querySelector(".hero-prev").addEventListener("click", function () { go(current - 1); autoplay(); });
    document.querySelector(".hero-next").addEventListener("click", function () { go(current + 1); autoplay(); });
    var hero = document.querySelector(".hero");
    hero.addEventListener("mouseenter", function () { clearInterval(timer); });
    hero.addEventListener("mouseleave", autoplay);
    hero.addEventListener("focusin", function () { clearInterval(timer); });
    go(0);
    autoplay();
  }

  // ---------- Filas de productos ----------
  var rails = document.querySelectorAll("[data-rail]");
  for (var r = 0; r < rails.length; r++) {
    var rail = rails[r];
    var tag = rail.getAttribute("data-rail");
    var list = shop.PRODUCTS.filter(function (p) { return p.tag === tag; });

    var viewport = shop.el("div", { "class": "rail-track", tabindex: "0", "aria-label": "Productos: " + tag });
    list.forEach(function (p) {
      viewport.appendChild(shop.productCard(p, function (prod, size) {
        shop.toast("Agregado: " + prod.name + " (talla " + size + ").", "Ver carrito", "venta.html");
      }));
    });
    rail.appendChild(viewport);

    ["prev", "next"].forEach(function (dir) {
      var btn = shop.el("button", { type: "button", "class": "rail-arrow rail-" + dir,
        "aria-label": dir === "prev" ? "Anteriores" : "Siguientes" });
      btn.addEventListener("click", (function (vp, d) {
        return function () { vp.scrollBy({ left: (d === "prev" ? -1 : 1) * vp.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" }); };
      })(viewport, dir));
      rail.appendChild(btn);
    });
  }
})();
