/*
 * account.js — UrbanShop
 * Página "Mi cuenta" (cuenta.html):
 *   sin sesión → iniciar sesión, crear cuenta, Google/Facebook, recuperar contraseña;
 *   con sesión → pedidos, datos personales y dirección, ofertas, favoritos y contraseña.
 */

(function () {
  "use strict";

  var auth = window.UrbanAuth;
  var shop = window.UrbanShop;
  var el = shop.el;
  function $(id) { return document.getElementById(id); }

  var REGIONS = ["Lima", "Amazonas", "Áncash", "Apurímac", "Arequipa", "Ayacucho", "Cajamarca", "Callao", "Cusco",
    "Huancavelica", "Huánuco", "Ica", "Junín", "La Libertad", "Lambayeque", "Loreto", "Madre de Dios", "Moquegua",
    "Pasco", "Piura", "Puno", "San Martín", "Tacna", "Tumbes", "Ucayali"];

  var views = ["setup-view", "auth-view", "reset-view", "profile-view"];
  function show(view) {
    views.forEach(function (v) { $(v).hidden = v !== view; });
  }

  function notice(text, kind) {
    var n = $("account-notice");
    n.textContent = text || "";
    n.className = "account-notice" + (kind ? " is-" + kind : "");
    n.hidden = !text;
  }

  // botón con estado "cargando" para evitar doble envío
  function busy(button, on, label) {
    if (on) { button.dataset.label = button.textContent; button.textContent = label || "Un momento…"; }
    else if (button.dataset.label) button.textContent = button.dataset.label;
    button.disabled = on;
  }

  function formError(form, text) { form.querySelector(".form-error").textContent = text || ""; }

  /* =====================================================
     Sin sesión
     ===================================================== */

  function setTab(name) {
    var login = name === "login";
    $("tab-login").setAttribute("aria-selected", String(login));
    $("tab-register").setAttribute("aria-selected", String(!login));
    $("panel-login").hidden = !login;
    $("panel-register").hidden = login;
    $("panel-recover").hidden = true;
    $("social-auth").hidden = false;
    document.querySelector(".auth-divider").hidden = false;
  }

  $("tab-login").addEventListener("click", function () { setTab("login"); });
  $("tab-register").addEventListener("click", function () { setTab("register"); });

  $("show-recover").addEventListener("click", function () {
    $("panel-login").hidden = true;
    $("panel-register").hidden = true;
    $("panel-recover").hidden = false;
    $("social-auth").hidden = true;
    document.querySelector(".auth-divider").hidden = true;
    $("rec-email").value = $("login-email").value;
    $("rec-email").focus();
  });
  document.querySelector(".back-login").addEventListener("click", function () { setTab("login"); });

  // mostrar/ocultar contraseña
  var toggles = document.querySelectorAll(".pass-toggle");
  for (var i = 0; i < toggles.length; i++) {
    toggles[i].addEventListener("click", function () {
      var input = this.previousElementSibling;
      var visible = input.type === "text";
      input.type = visible ? "password" : "text";
      this.textContent = visible ? "Ver" : "Ocultar";
      this.setAttribute("aria-pressed", String(!visible));
      this.setAttribute("aria-label", visible ? "Mostrar contraseña" : "Ocultar contraseña");
    });
  }

  // fuerza de la contraseña
  function strength(p) {
    var score = 0;
    if (p.length >= 8) score++;
    if (p.length >= 12) score++;
    if (/[a-z]/i.test(p) && /\d/.test(p)) score++;
    if (/[^a-z0-9]/i.test(p) || /[A-Z]/.test(p) && /[a-z]/.test(p)) score++;
    return score;
  }
  $("reg-pass").addEventListener("input", function () {
    var p = this.value;
    var sc = strength(p);
    $("pass-bar").style.width = (sc * 25) + "%";
    $("pass-bar").className = "lvl-" + sc;
    this.setCustomValidity(p && (p.length < 8 || !/[a-z]/i.test(p) || !/\d/.test(p))
      ? "Usa al menos 8 caracteres, con letras y números." : "");
  });

  // Google / Facebook
  var socials = document.querySelectorAll(".social-btn");
  for (var s = 0; s < socials.length; s++) {
    var provider = socials[s].getAttribute("data-provider");
    if (auth.providers.indexOf(provider) === -1) { socials[s].hidden = true; continue; }
    socials[s].addEventListener("click", function () {
      busy(this, true, "Abriendo…");
      auth.signInWith(this.getAttribute("data-provider"));
    });
  }

  // sin proveedores activos: se ocultan los botones sociales y la línea "o con tu correo"
  var noSocial = auth.providers.length === 0;
  if (noSocial) {
    $("social-auth").classList.add("is-empty");
    document.querySelector(".auth-divider").classList.add("is-empty");
  }

  $("panel-login").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this;
    formError(form, "");
    if (!form.reportValidity()) return;
    var btn = form.querySelector(".auth-submit");
    busy(btn, true, "Entrando…");
    auth.signIn($("login-email").value.trim(), $("login-pass").value)
      .then(function () { $("login-pass").value = ""; enter("¡Hola de nuevo!"); })
      .catch(function (err) { formError(form, err.message); })
      .then(function () { busy(btn, false); });
  });

  $("panel-register").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this;
    formError(form, "");
    if (!form.reportValidity()) return;
    var btn = form.querySelector(".auth-submit");
    busy(btn, true, "Creando tu cuenta…");
    var first = $("reg-first").value.trim();
    var last = $("reg-last").value.trim();
    auth.signUp($("reg-email").value.trim(), $("reg-pass").value, {
      first_name: first, last_name: last, full_name: first + " " + last,
      accepts_offers: $("reg-offers").checked
    }).then(function (r) {
      $("reg-pass").value = "";
      if (r.session) { enter("¡Bienvenido, " + first + "! Tu cuenta está lista."); return; }
      setTab("login");
      $("login-email").value = $("reg-email").value;
      notice("Te enviamos un correo para confirmar tu cuenta. Ábrelo y luego inicia sesión.", "ok");
    }).catch(function (err) { formError(form, err.message); })
      .then(function () { busy(btn, false); });
  });

  $("panel-recover").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this;
    formError(form, "");
    if (!form.reportValidity()) return;
    var btn = form.querySelector(".auth-submit");
    busy(btn, true, "Enviando…");
    auth.recover($("rec-email").value.trim())
      .then(function () {
        setTab("login");
        notice("Si existe una cuenta con ese correo, te llegará un enlace para crear una contraseña nueva.", "ok");
      })
      .catch(function (err) { formError(form, err.message); })
      .then(function () { busy(btn, false); });
  });

  $("panel-reset").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this;
    formError(form, "");
    if (!form.reportValidity()) return;
    var btn = form.querySelector(".auth-submit");
    busy(btn, true, "Guardando…");
    auth.updatePassword($("new-pass").value)
      .then(function () { $("new-pass").value = ""; enter("Listo, tu contraseña se actualizó."); })
      .catch(function (err) { formError(form, err.message); })
      .then(function () { busy(btn, false); });
  });

  /* =====================================================
     Con sesión: perfil
     ===================================================== */

  var profile = null;

  function enter(message) {
    notice(message || "", message ? "ok" : "");
    show("profile-view");
    var user = auth.currentUser();
    $("profile-name").textContent = auth.displayName(user);
    $("avatar").textContent = auth.displayName(user).charAt(0).toUpperCase();
    $("pf-email").value = user.email || "";
    openTab((location.hash || "#pedidos").slice(1));
    loadProfile();
    loadOrders();
    renderFavs();
    // si venía del pago, vuelve allí
    var back = new URLSearchParams(location.search).get("volver");
    if (back === "pago") setTimeout(function () { location.href = "venta.html"; }, 900);
  }

  function openTab(name) {
    var panels = document.querySelectorAll(".profile-panel");
    var found = false;
    for (var i = 0; i < panels.length; i++) {
      var on = panels[i].getAttribute("data-panel") === name;
      panels[i].hidden = !on;
      found = found || on;
    }
    if (!found) return openTab("pedidos");
    var links = document.querySelectorAll(".profile-nav a");
    for (var j = 0; j < links.length; j++) {
      if (links[j].getAttribute("data-tab") === name) links[j].setAttribute("aria-current", "page");
      else links[j].removeAttribute("aria-current");
    }
  }

  var navLinks = document.querySelectorAll(".profile-nav a");
  for (var n = 0; n < navLinks.length; n++) {
    navLinks[n].addEventListener("click", function (e) {
      e.preventDefault();
      var tab = this.getAttribute("data-tab");
      history.replaceState(null, "", "#" + tab);
      openTab(tab);
    });
  }

  REGIONS.forEach(function (r) { $("pf-region").appendChild(el("option", { value: r }, r)); });

  function loadProfile() {
    auth.getProfile().then(function (p) {
      profile = p || {};
      $("pf-first").value = profile.first_name || "";
      $("pf-last").value = profile.last_name || "";
      $("pf-phone").value = profile.phone || "";
      $("pf-birthday").value = profile.birthday || "";
      $("pf-region").value = profile.region || "Lima";
      $("pf-district").value = profile.district || "";
      $("pf-address").value = profile.address || "";
      $("pf-ref").value = profile.reference || "";
      $("pf-offers").checked = profile.accepts_offers !== false;
      $("pf-sms").checked = Boolean(profile.accepts_sms);
      if (profile.first_name) {
        $("profile-name").textContent = profile.first_name;
        $("avatar").textContent = profile.first_name.charAt(0).toUpperCase();
      }
      // une favoritos guardados en la cuenta con los de este navegador
      mergeFavs(profile.favorites || []);
    }).catch(function (err) { notice(err.message, "error"); });
  }

  function status(form, text, ok) {
    var st = form.querySelector(".form-status");
    st.textContent = text;
    st.className = "form-status" + (ok ? " is-ok" : " is-error");
  }

  $("profile-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this;
    if (!form.reportValidity()) return;
    var btn = form.querySelector("button[type=submit]");
    busy(btn, true, "Guardando…");
    auth.updateProfile({
      first_name: $("pf-first").value.trim(),
      last_name: $("pf-last").value.trim(),
      phone: $("pf-phone").value.trim(),
      birthday: $("pf-birthday").value || null,
      region: $("pf-region").value,
      district: $("pf-district").value.trim(),
      address: $("pf-address").value.trim(),
      reference: $("pf-ref").value.trim()
    }).then(function () {
      status(form, "Datos guardados. Se completarán solos en tu próximo pago.", true);
      $("profile-name").textContent = $("pf-first").value.trim();
    }).catch(function (err) { status(form, err.message, false); })
      .then(function () { busy(btn, false); });
  });

  $("prefs-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this;
    var btn = form.querySelector("button[type=submit]");
    busy(btn, true, "Guardando…");
    auth.updateProfile({ accepts_offers: $("pf-offers").checked, accepts_sms: $("pf-sms").checked })
      .then(function () { status(form, "Preferencias guardadas.", true); })
      .catch(function (err) { status(form, err.message, false); })
      .then(function () { busy(btn, false); });
  });

  $("copy-coupon").addEventListener("click", function () {
    var btn = this;
    var done = function () { btn.textContent = "¡Copiado!"; setTimeout(function () { btn.textContent = "Copiar cupón"; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText("MIEMBRO15").then(done, done); else done();
  });

  $("password-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this;
    if (!form.reportValidity()) return;
    var btn = form.querySelector("button[type=submit]");
    busy(btn, true, "Guardando…");
    auth.updatePassword($("sec-pass").value)
      .then(function () { $("sec-pass").value = ""; status(form, "Contraseña actualizada.", true); })
      .catch(function (err) { status(form, err.message, false); })
      .then(function () { busy(btn, false); });
  });

  $("logout").addEventListener("click", function () {
    auth.signOut();
    show("auth-view");
    setTab("login");
    notice("Cerraste sesión.", "ok");
  });

  // ---------- Pedidos ----------
  function loadOrders() {
    var box = $("orders-list");
    auth.listOrders().then(function (rows) {
      box.textContent = "";
      if (!rows || !rows.length) {
        var p = el("p", { "class": "hint" }, "Aún no tienes pedidos. ");
        p.appendChild(el("a", { href: "catalog.html" }, "Empieza a comprar"));
        box.appendChild(p);
        return;
      }
      rows.forEach(function (o) {
        var card = el("details", { "class": "order-card" });
        var sum = el("summary");
        var left = el("span", { "class": "order-left" });
        left.appendChild(el("strong", {}, "Pedido " + o.number));
        left.appendChild(el("span", {}, new Date(o.created_at).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" })));
        sum.appendChild(left);
        sum.appendChild(el("span", { "class": "order-status" }, o.status));
        sum.appendChild(el("strong", { "class": "order-total" }, shop.money(Number(o.total))));
        card.appendChild(sum);
        var ul = el("ul", { "class": "receipt" });
        function row(a, b) { var li = el("li"); li.appendChild(el("span", {}, a)); li.appendChild(el("span", {}, b)); ul.appendChild(li); }
        (o.items || []).forEach(function (it) { row(it.qty + " × " + it.name + " (" + it.size + ")", shop.money(Number(it.total))); });
        if (Number(o.discount)) row("Descuento " + (o.coupon || ""), "−" + shop.money(Number(o.discount)));
        row(o.shipping_label || "Envío", Number(o.shipping) ? shop.money(Number(o.shipping)) : "Gratis");
        row("Pago", o.payment_method + (o.installments > 1 ? " · " + o.installments + " cuotas" : ""));
        if (o.address) row("Entrega", o.address);
        card.appendChild(ul);
        box.appendChild(card);
      });
    }).catch(function (err) {
      box.textContent = "";
      box.appendChild(el("p", { "class": "form-error" }, err.message));
    });
  }

  // ---------- Favoritos ----------
  function localFavs() { try { return JSON.parse(localStorage.getItem("urbanshop.favs")) || []; } catch (e) { return []; } }

  function mergeFavs(remote) {
    var local = localFavs();
    var all = local.slice();
    remote.forEach(function (id) { if (all.indexOf(id) === -1) all.push(id); });
    try { localStorage.setItem("urbanshop.favs", JSON.stringify(all)); } catch (e) { /* sin almacenamiento */ }
    if (all.length !== remote.length) auth.updateProfile({ favorites: all }).catch(function () {});
    renderFavs();
  }

  function renderFavs() {
    var grid = $("favs-grid");
    grid.textContent = "";
    var ids = localFavs();
    ids.forEach(function (id) {
      var p = shop.findProduct(id);
      if (p) grid.appendChild(shop.productCard(p, function (prod, size) {
        shop.toast("Agregado: " + prod.name + " (talla " + size + ").", "Ver carrito", "venta.html");
      }));
    });
    $("favs-empty").hidden = grid.children.length > 0;
  }

  // al marcar/desmarcar un corazón con sesión iniciada, se guarda también en la cuenta
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest(".fav-button") || !auth.currentUser()) return;
    setTimeout(function () { auth.updateProfile({ favorites: localFavs() }).catch(function () {}); renderFavs(); }, 0);
  });

  /* =====================================================
     Inicio
     ===================================================== */

  if (!auth.configured()) { show("setup-view"); return; }

  if (new URLSearchParams(location.search).get("modo") === "registro") setTab("register");

  auth.consumeRedirect().then(function (r) {
    if (r.type === "error") { show("auth-view"); notice(r.message, "error"); return; }
    if (r.type === "recovery") { show("reset-view"); $("new-pass").focus(); return; }
    return auth.session().then(function (s) {
      if (s) enter(r.type === "signup" ? "¡Tu correo está confirmado! Bienvenido a UrbanShop." : r.type ? "¡Hola!" : "");
      else show("auth-view");
    });
  });
})();
