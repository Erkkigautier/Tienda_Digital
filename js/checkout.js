/*
 * checkout.js — UrbanShop
 * Checkout por pasos (venta.html): 1 Contacto → 2 Envío → 3 Pago.
 * Resumen con cupón, envío estándar/express, cuotas, tarjeta visual, Yape/Plin y PayPal.
 *
 * DEMO SIN COBRO: nada sale del navegador. Los campos de tarjeta no tienen atributo
 * "name", así que nunca se envían, y del número solo se guardan los últimos 4 dígitos.
 * Para conectar una pasarela real (Culqi, Mercado Pago, Izipay, PayPal), reemplaza
 * simulatePayment() por la llamada a su SDK; los datos de tarjeta deben ir directo a
 * la pasarela, nunca a un servidor propio.
 *
 * Datos de prueba:
 *   4111 1111 1111 1111 → aprobada
 *   4000 0000 0000 0002 → rechazada por el banco
 *   4000 0000 0000 9995 → fondos insuficientes
 *   Yape: cualquier código de 6 dígitos; 000000 → código vencido
 */

(function () {
  "use strict";

  var shop = window.UrbanShop;
  var el = shop.el;
  var TEST_CARDS = {
    "4000000000000002": "El banco rechazó la tarjeta. Prueba con otra tarjeta u otro método de pago.",
    "4000000000009995": "La tarjeta no tiene fondos suficientes. Prueba con otra tarjeta u otro método de pago."
  };
  var EXPRESS_REGIONS = ["Lima", "Callao"];
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(id) { return document.getElementById(id); }

  var form = $("checkout-form");
  var payButton = $("pay-button");
  var formError = $("form-error");

  var cardNumber = $("card-number");
  var cardHolder = $("card-holder");
  var cardExpiry = $("card-expiry");
  var cardCvv = $("card-cvv");
  var cardBrand = $("card-brand");
  var installments = $("card-installments");
  var walletPhone = $("wallet-phone");
  var yapeCode = $("yape-code");
  var region = $("ship-region");

  /* =====================================================
     Resumen del pedido
     ===================================================== */

  function renderCart() {
    var t = shop.cartTotals();
    var box = $("cart-lines");
    box.textContent = "";

    t.lines.forEach(function (line) {
      var li = el("li", { "class": "cart-line" });
      li.appendChild(el("img", { src: line.product.img, alt: "", width: "72", height: "96" }));

      var info = el("div", { "class": "cart-line-info" });
      info.appendChild(el("strong", {}, line.product.name));
      info.appendChild(el("span", {}, "Talla " + line.size + " · " + shop.money(line.product.price)));

      var qtyId = "cant-" + line.id + "-" + line.size;
      var qtyRow = el("div", { "class": "cart-line-qty" });
      qtyRow.appendChild(el("label", { "for": qtyId }, "Cant."));
      var qty = el("input", { id: qtyId, type: "number", min: "1", max: "10", value: String(line.qty), inputmode: "numeric" });
      qty.addEventListener("change", function () {
        var n = parseInt(qty.value, 10);
        shop.setQty(line.id, line.size, isNaN(n) ? 1 : n);
        renderCart();
      });
      qtyRow.appendChild(qty);
      var remove = el("button", { type: "button", "class": "link-button" }, "Quitar");
      remove.addEventListener("click", function () {
        shop.removeFromCart(line.id, line.size);
        renderCart();
      });
      qtyRow.appendChild(remove);
      info.appendChild(qtyRow);

      li.appendChild(info);
      li.appendChild(el("span", { "class": "cart-line-total" }, shop.money(line.total)));
      box.appendChild(li);
    });

    // productos agotados: se ven atenuados, no suman al total y se pueden quitar
    t.unavailable.forEach(function (line) {
      var li = el("li", { "class": "cart-line is-soldout" });
      li.appendChild(el("img", { src: line.product.img, alt: "", width: "72", height: "96" }));
      var info = el("div", { "class": "cart-line-info" });
      info.appendChild(el("strong", {}, line.product.name));
      info.appendChild(el("span", {}, "Talla " + line.size + " · " + line.qty + (line.qty === 1 ? " unidad" : " unidades")));
      var row = el("div", { "class": "cart-line-qty" });
      var link = el("a", { href: "producto.html?id=" + encodeURIComponent(line.id) }, "Ver otras tallas");
      if (!shop.isAvailable(line.product)) link = el("a", { href: "catalog.html?grupo=" + encodeURIComponent(line.product.group) }, "Ver similares");
      row.appendChild(link);
      var remove = el("button", { type: "button", "class": "link-button" }, "Quitar");
      remove.addEventListener("click", function () {
        shop.removeFromCart(line.id, line.size);
        renderCart();
      });
      row.appendChild(remove);
      info.appendChild(row);
      li.appendChild(info);
      li.appendChild(el("span", { "class": "soldout-tag" }, "Agotado"));
      box.appendChild(li);
    });

    var note = $("soldout-note");
    note.hidden = t.unavailable.length === 0;
    note.textContent = t.unavailable.length === 1
      ? "1 producto de tu carrito se agotó. No se incluye en el total."
      : t.unavailable.length + " productos de tu carrito se agotaron. No se incluyen en el total.";

    $("cart-empty").hidden = t.count > 0 || t.unavailable.length > 0;
    $("summary-count").textContent = t.count ? "(" + t.count + ")" : "";
    $("sum-subtotal").textContent = shop.money(t.subtotal);

    $("row-discount").hidden = !t.coupon;
    $("sum-coupon").textContent = t.coupon ? "(" + t.coupon + ")" : "";
    $("sum-discount").textContent = "−" + shop.money(t.discount);

    $("sum-shipping-label").textContent = t.shippingLabel;
    $("sum-shipping").textContent = t.shipping === 0 && t.count ? "Gratis" : shop.money(t.shipping);
    $("sum-total").textContent = shop.money(t.total);

    var opts = shop.readCheckout();
    var missing = shop.FREE_SHIPPING_FROM - t.subtotal;
    $("free-ship-hint").textContent = t.count && opts.shipping === "estandar" && missing > 0 && t.shipping > 0
      ? "Te faltan " + shop.money(missing) + " para el envío estándar gratis." : "";

    // precios de las opciones de envío
    var std = shop.SHIPPING_METHODS.estandar;
    $("price-estandar").textContent = t.subtotal >= std.freeFrom ? "Gratis" : shop.money(std.price);
    $("price-express").textContent = shop.money(shop.SHIPPING_METHODS.express.price);

    payButton.textContent = t.count > 0 ? "Pagar " + shop.money(t.total) : "Carrito vacío";
    payButton.disabled = t.count === 0;

    renderInstallments(t.total);
  }

  /* ---------- Cupón ---------- */

  $("coupon-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var input = $("coupon-code");
    var msg = $("coupon-msg");
    var result = shop.checkCoupon(input.value, shop.cartTotals().subtotal);
    if (!result.ok) {
      msg.textContent = result.reason || "Escribe un código.";
      msg.className = "coupon-msg is-error";
      return;
    }
    var opts = shop.readCheckout();
    opts.coupon = result.code;
    shop.writeCheckout(opts);
    msg.textContent = "Cupón " + result.code + " aplicado: " + result.coupon.label + ".";
    msg.className = "coupon-msg is-ok";
    input.value = "";
    renderCart();
  });

  $("coupon-remove").addEventListener("click", function () {
    var opts = shop.readCheckout();
    opts.coupon = "";
    shop.writeCheckout(opts);
    $("coupon-msg").textContent = "Cupón quitado.";
    $("coupon-msg").className = "coupon-msg";
    renderCart();
  });

  /* =====================================================
     Pasos
     ===================================================== */

  var steps = form.querySelectorAll(".step");
  var current = 1;

  function stepEl(n) { return form.querySelector('.step[data-step="' + n + '"]'); }

  // Valida solo los campos del paso, sin tocar los de pasos siguientes.
  function validStep(n) {
    var fields = stepEl(n).querySelectorAll("input, select");
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.disabled || f.closest("fieldset[disabled]") || f.closest("[hidden]")) continue;
      if (!f.checkValidity()) { f.reportValidity(); return false; }
    }
    return true;
  }

  function summaryOf(n) {
    if (n === 1) return $("buyer-name").value + " · " + $("buyer-email").value + " · " + $("buyer-phone").value;
    if (n === 2) {
      var t = shop.cartTotals();
      return $("ship-address").value + ", " + $("ship-district").value + ", " + region.value + " · " +
        t.shippingLabel + " (" + (t.shipping ? shop.money(t.shipping) : "gratis") + ")";
    }
    return "";
  }

  function go(n, focus) {
    current = n;
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i];
      var k = parseInt(s.getAttribute("data-step"), 10);
      var body = s.querySelector(".step-body");
      var summary = s.querySelector(".step-summary");
      var edit = s.querySelector(".step-edit");
      body.hidden = k !== n;
      s.classList.toggle("is-current", k === n);
      s.classList.toggle("is-done", k < n);
      if (summary) {
        summary.hidden = k >= n;
        if (k < n) summary.textContent = summaryOf(k);
      }
      if (edit) edit.hidden = k >= n;
    }
    var marks = document.querySelectorAll(".checkout-steps li");
    for (var j = 0; j < marks.length; j++) {
      var m = parseInt(marks[j].getAttribute("data-indicator"), 10);
      marks[j].classList.toggle("is-done", m < n);
      if (m === n) marks[j].setAttribute("aria-current", "step"); else marks[j].removeAttribute("aria-current");
    }
    if (focus) {
      var target = stepEl(n);
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      var first = target.querySelector(".step-body input:not([type=radio]), .step-body select");
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, reduceMotion ? 0 : 300);
    }
  }

  var nexts = form.querySelectorAll(".step-next");
  for (var i = 0; i < nexts.length; i++) {
    nexts[i].addEventListener("click", function () {
      var to = parseInt(this.getAttribute("data-next"), 10);
      if (validStep(to - 1)) go(to, true);
    });
  }

  var edits = form.querySelectorAll(".step-edit");
  for (var e = 0; e < edits.length; e++) {
    edits[e].addEventListener("click", function () { go(parseInt(this.getAttribute("data-edit"), 10), true); });
  }

  /* ---------- Envío ---------- */

  function syncShipping() {
    var express = form.querySelector('input[name="shipping"][value="express"]');
    var allowed = EXPRESS_REGIONS.indexOf(region.value) !== -1;
    express.disabled = !allowed;
    express.closest(".option-card").classList.toggle("is-disabled", !allowed);
    if (!allowed && express.checked) form.querySelector('input[name="shipping"][value="estandar"]').checked = true;

    var opts = shop.readCheckout();
    opts.shipping = form.querySelector('input[name="shipping"]:checked').value;
    shop.writeCheckout(opts);
    renderCart();
  }

  region.addEventListener("change", syncShipping);
  var shipRadios = form.querySelectorAll('input[name="shipping"]');
  for (var r = 0; r < shipRadios.length; r++) shipRadios[r].addEventListener("change", syncShipping);

  /* =====================================================
     Pago
     ===================================================== */

  function activeMethod() {
    return form.querySelector('input[name="method"]:checked').value;
  }

  // Solo el panel elegido queda activo: un <fieldset disabled> no se valida ni se envía.
  function showMethod() {
    var method = activeMethod();
    var panels = form.querySelectorAll("[data-panel]");
    for (var i = 0; i < panels.length; i++) {
      var on = panels[i].getAttribute("data-panel") === method;
      panels[i].hidden = !on;
      panels[i].disabled = !on;
    }
    formError.textContent = "";
  }

  function showWallet() {
    var isYape = form.querySelector('input[name="wallet"]:checked').value === "Yape";
    $("yape-code-box").hidden = !isYape;
    yapeCode.disabled = !isYape;
    $("plin-hint").hidden = isYape;
  }

  /* ---------- Cuotas ---------- */

  function renderInstallments(total) {
    var box = $("installments-box");
    var allowed = total >= shop.INSTALLMENTS_FROM;
    box.hidden = !allowed;
    installments.disabled = !allowed;
    var keep = installments.value || "1";
    installments.textContent = "";
    shop.INSTALLMENTS.forEach(function (n) {
      var label = n === 1 ? "Sin cuotas · " + shop.money(total) : n + " cuotas de " + shop.money(Math.round(total / n * 100) / 100);
      installments.appendChild(el("option", { value: String(n) }, label));
    });
    installments.value = keep;
  }

  /* ---------- Tarjeta: formato, validación y vista previa ---------- */

  function digits(value) { return value.replace(/\D/g, ""); }

  function brandOf(num) {
    if (/^4/.test(num)) return "Visa";
    if (/^(5[1-5]|2[2-7])/.test(num)) return "Mastercard";
    if (/^3[47]/.test(num)) return "American Express";
    if (/^3(0[0-5]|[68])/.test(num)) return "Diners Club";
    return "";
  }

  // Algoritmo de Luhn: detecta números de tarjeta mal digitados
  function luhn(num) {
    var sum = 0;
    for (var i = 0; i < num.length; i++) {
      var d = parseInt(num.charAt(num.length - 1 - i), 10);
      if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
    }
    return num.length > 0 && sum % 10 === 0;
  }

  var preview = $("card-preview");

  function updatePreview() {
    var num = digits(cardNumber.value);
    var brand = brandOf(num);
    var isAmex = brand === "American Express";
    var len = isAmex ? 15 : 16;
    var padded = (num + "•".repeat(len)).slice(0, len);
    var groups = isAmex ? [padded.slice(0, 4), padded.slice(4, 10), padded.slice(10)] : padded.match(/.{4}/g);
    $("cp-number").textContent = groups.join(" ");
    $("cp-name").textContent = cardHolder.value.trim().toUpperCase() || "NOMBRE APELLIDO";
    $("cp-exp").textContent = cardExpiry.value || "MM/AA";
    $("cp-cvv").textContent = cardCvv.value ? "•".repeat(cardCvv.value.length) : (isAmex ? "••••" : "•••");
    $("cp-brand").textContent = brand;
    preview.setAttribute("data-brand", brand ? brand.split(" ")[0].toLowerCase() : "");
  }

  function checkCardNumber() {
    var num = digits(cardNumber.value);
    var brand = brandOf(num);
    var isAmex = brand === "American Express";

    // agrupa los dígitos: 4-6-5 en Amex, 4-4-4-4 en las demás
    var groups = isAmex ? num.slice(0, 15).match(/^(\d{0,4})(\d{0,6})(\d{0,5})/).slice(1) : num.slice(0, 16).match(/.{1,4}/g) || [];
    cardNumber.value = groups.filter(Boolean).join(" ");
    cardBrand.textContent = brand;
    cardCvv.maxLength = isAmex ? 4 : 3;
    cardCvv.placeholder = isAmex ? "1234" : "123";
    if (cardCvv.value) checkCvv();

    var expected = isAmex ? 15 : 16;
    var msg = "";
    if (num.length && !brand) msg = "Aceptamos Visa, Mastercard, American Express y Diners Club.";
    else if (num.length && num.length < expected) msg = "Faltan dígitos.";
    else if (num.length && !luhn(num.slice(0, expected))) msg = "El número de tarjeta no es válido. Revísalo.";
    cardNumber.setCustomValidity(msg);
    updatePreview();
  }

  function checkExpiry() {
    var d = digits(cardExpiry.value).slice(0, 4);
    cardExpiry.value = d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d;
    var msg = "";
    if (d.length === 4) {
      var month = parseInt(d.slice(0, 2), 10);
      var year = 2000 + parseInt(d.slice(2), 10);
      var now = new Date();
      if (month < 1 || month > 12) msg = "Mes inválido.";
      else if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) msg = "La tarjeta está vencida.";
    } else if (d.length) {
      msg = "Usa el formato MM/AA.";
    }
    cardExpiry.setCustomValidity(msg);
    updatePreview();
  }

  function checkCvv() {
    cardCvv.value = digits(cardCvv.value).slice(0, cardCvv.maxLength);
    cardCvv.setCustomValidity(cardCvv.value && cardCvv.value.length !== cardCvv.maxLength
      ? "El código tiene " + cardCvv.maxLength + " dígitos." : "");
    updatePreview();
  }

  function checkWalletPhone() {
    walletPhone.value = digits(walletPhone.value).slice(0, 9);
    walletPhone.setCustomValidity(walletPhone.value && !/^9\d{8}$/.test(walletPhone.value)
      ? "Ingresa un celular peruano de 9 dígitos que empiece con 9." : "");
  }

  function checkYapeCode() {
    yapeCode.value = digits(yapeCode.value).slice(0, 6);
    yapeCode.setCustomValidity(yapeCode.value && yapeCode.value.length !== 6 ? "El código tiene 6 dígitos." : "");
  }

  /* ---------- Pago simulado ---------- */

  function methodLabel(method) {
    if (method === "card") {
      var num = digits(cardNumber.value);
      return brandOf(num) + " terminada en " + num.slice(-4);
    }
    if (method === "wallet") {
      var wallet = form.querySelector('input[name="wallet"]:checked').value;
      return wallet + " · celular terminado en " + walletPhone.value.slice(-3);
    }
    return "PayPal";
  }

  function simulatePayment(method) {
    if (method === "card" && TEST_CARDS[digits(cardNumber.value)]) {
      return { ok: false, reason: TEST_CARDS[digits(cardNumber.value)] };
    }
    if (method === "wallet" && !yapeCode.disabled && yapeCode.value === "000000") {
      return { ok: false, reason: "El código de aprobación de Yape venció. Genera uno nuevo en tu app y vuelve a intentarlo." };
    }
    return { ok: true };
  }

  function orderNumber() {
    return "US-" + Date.now().toString(36).toUpperCase();
  }

  var processing = $("processing");
  var busy = false;

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy) return;
    formError.textContent = "";

    var t = shop.cartTotals();
    if (t.count === 0) {
      formError.textContent = "Tu carrito está vacío.";
      return;
    }
    // revisa los pasos anteriores por si se editaron y quedaron incompletos
    for (var n = 1; n <= 2; n++) {
      if (!validStepFields(n)) { go(n, true); validStep(n); return; }
    }
    if (!validStep(3)) return;

    var method = activeMethod();
    var cuotas = method === "card" && !installments.disabled ? parseInt(installments.value, 10) : 1;
    var result = simulatePayment(method);
    var order = {
      number: orderNumber(),
      date: new Date().toISOString(),
      ok: result.ok,
      reason: result.reason || "",
      method: methodLabel(method),
      installments: cuotas,
      buyer: $("buyer-name").value.trim().split(" ")[0],
      email: $("buyer-email").value,
      address: $("ship-address").value + ", " + $("ship-district").value + ", " + region.value,
      lines: t.lines.map(function (l) {
        return { name: l.product.name, size: l.size, qty: l.qty, total: l.total };
      }),
      subtotal: t.subtotal,
      discount: t.discount,
      coupon: t.coupon,
      shippingLabel: t.shippingLabel,
      shipping: t.shipping,
      total: t.total
    };
    shop.saveOrder(order);

    // pantalla "procesando" como en una pasarela real
    busy = true;
    payButton.disabled = true;
    processing.hidden = false;
    document.body.classList.add("is-processing");
    $("processing-sub").textContent = method === "wallet"
      ? "Esperando la aprobación de " + form.querySelector('input[name="wallet"]:checked').value + "…"
      : method === "paypal" ? "Conectando con PayPal…" : "Validando con tu banco…";

    // con sesión iniciada, el pedido aprobado se guarda en la cuenta (Mis pedidos)
    var auth = window.UrbanAuth;
    var saving = result.ok && auth && auth.currentUser()
      ? auth.saveOrder(order).then(function () { return true; }, function () { return false; })
      : Promise.resolve(null);
    var wait = new Promise(function (res) { setTimeout(res, reduceMotion ? 400 : 1800); });

    Promise.all([saving, wait]).then(function (r) {
      if (result.ok) {
        order.savedToAccount = r[0];
        shop.saveOrder(order);
        shop.completeOrder(); // vacía carrito, cupón y datos de envío
        window.location.href = "confirmation.html";
      } else {
        window.location.href = "Error.html"; // el carrito se conserva para reintentar
      }
    });
  });

  /* ---------- Cliente con cuenta: datos del perfil ---------- */

  function fillFromProfile() {
    var auth = window.UrbanAuth;
    var user = auth && auth.currentUser();
    var hint = $("member-hint");
    if (!user) {
      hint.hidden = !(auth && auth.configured());
      return;
    }
    hint.hidden = true;
    $("member-hello").hidden = false;
    $("member-name").textContent = auth.displayName(user);
    auth.getProfile().then(function (p) {
      if (!p) return;
      var values = {
        "buyer-name": [p.first_name, p.last_name].filter(Boolean).join(" "),
        "buyer-email": user.email,
        "buyer-phone": p.phone,
        "ship-region": p.region,
        "ship-district": p.district,
        "ship-address": p.address,
        "ship-ref": p.reference
      };
      // solo completa campos vacíos: lo que el cliente ya escribió se respeta
      Object.keys(values).forEach(function (id) {
        if (values[id] && !$(id).value) $(id).value = values[id];
      });
      if (current < 3) syncShipping();
      go(validStepFields(1) && validStepFields(2) ? 3 : validStepFields(1) ? 2 : 1, false);
    }).catch(function () { /* sin perfil: el cliente completa a mano */ });
  }

  function validStepFields(n) {
    var fields = stepEl(n).querySelectorAll("input, select");
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.disabled || f.closest("fieldset[disabled]")) continue;
      if (!f.checkValidity()) return false;
    }
    return true;
  }

  /* =====================================================
     Inicio
     ===================================================== */

  var methodRadios = form.querySelectorAll('input[name="method"]');
  for (var m = 0; m < methodRadios.length; m++) methodRadios[m].addEventListener("change", showMethod);
  var walletRadios = form.querySelectorAll('input[name="wallet"]');
  for (var w = 0; w < walletRadios.length; w++) walletRadios[w].addEventListener("change", showWallet);

  cardNumber.addEventListener("input", checkCardNumber);
  cardHolder.addEventListener("input", updatePreview);
  cardExpiry.addEventListener("input", checkExpiry);
  cardCvv.addEventListener("input", checkCvv);
  cardCvv.addEventListener("focus", function () { preview.classList.add("is-flipped"); });
  cardCvv.addEventListener("blur", function () { preview.classList.remove("is-flipped"); });
  walletPhone.addEventListener("input", checkWalletPhone);
  yapeCode.addEventListener("input", checkYapeCode);

  // Carrito vacío = no hay compra en curso (ya se pagó, se vació o se compró en otra
  // pestaña): se olvidan cupón, envío y datos para no mostrar información de otra compra.
  var startTotals = shop.cartTotals();
  var emptyStart = startTotals.count === 0 && startTotals.unavailable.length === 0;
  if (emptyStart) shop.completeOrder();

  // vuelve a marcar el envío guardado en esta sesión
  var saved = shop.readCheckout();
  var savedRadio = form.querySelector('input[name="shipping"][value="' + saved.shipping + '"]');
  if (savedRadio) savedRadio.checked = true;

  // Contacto y dirección se recuerdan en esta pestaña (sessionStorage) para reintentar
  // un pago rechazado sin volver a escribirlos. La tarjeta y los códigos NUNCA se guardan.
  var REMEMBER = ["buyer-name", "buyer-email", "buyer-phone", "ship-region", "ship-district", "ship-address", "ship-ref"];
  var DETAILS_KEY = "urbanshop.details";
  var remembered = {};
  if (!emptyStart) {
    try { remembered = JSON.parse(sessionStorage.getItem(DETAILS_KEY)) || {}; } catch (err) { remembered = {}; }
  }
  REMEMBER.forEach(function (id) {
    if (remembered[id]) $(id).value = remembered[id];
    $(id).addEventListener("change", function () {
      remembered[id] = $(id).value;
      try { sessionStorage.setItem(DETAILS_KEY, JSON.stringify(remembered)); } catch (err) { /* sin almacenamiento */ }
    });
  });

  showMethod();
  showWallet();
  syncShipping();
  updatePreview();
  // con contacto y envío completos (p. ej. al volver de un rechazo) se abre directo el pago
  go(emptyStart ? 1 : validStepFields(1) && validStepFields(2) ? 3 : validStepFields(1) ? 2 : 1, false);
  if (!emptyStart) fillFromProfile(); else fillFromProfileHintOnly();

  function fillFromProfileHintOnly() {
    var auth = window.UrbanAuth;
    $("member-hint").hidden = !(auth && auth.configured() && !auth.currentUser());
  }
})();
