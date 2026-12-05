/*
 * order.js — UrbanShop
 * Muestra el resultado del último pedido en confirmation.html y Error.html.
 * Si no hay pedido guardado (p. ej. se abrió la página directo), deja el mensaje genérico.
 */

(function () {
  "use strict";

  var shop = window.UrbanShop;
  var order = shop.readOrder();
  var box = document.getElementById("order-details");
  if (!order || !box) return;

  function row(label, value) {
    var li = document.createElement("li");
    var a = document.createElement("span");
    var b = document.createElement("span");
    a.textContent = label;
    b.textContent = value;
    li.appendChild(a);
    li.appendChild(b);
    return li;
  }

  var list = document.createElement("ul");
  list.className = "receipt";

  if (order.ok) {
    if (order.buyer) {
      var hi = document.createElement("p");
      hi.className = "receipt-hello";
      hi.textContent = "Gracias, " + order.buyer + ". En una tienda real te enviaríamos el detalle a " + order.email + ".";
      box.appendChild(hi);
    }
    list.appendChild(row("Pedido", order.number));
    order.lines.forEach(function (l) {
      list.appendChild(row(l.qty + " × " + l.name + " (" + l.size + ")", shop.money(l.total)));
    });
    list.appendChild(row("Subtotal", shop.money(order.subtotal)));
    if (order.discount) list.appendChild(row("Descuento " + (order.coupon || ""), "−" + shop.money(order.discount)));
    list.appendChild(row(order.shippingLabel || "Envío", order.shipping ? shop.money(order.shipping) : "Gratis"));
    list.appendChild(row("Total", shop.money(order.total)));
    var pay = order.method;
    if (order.installments > 1) pay += " · " + order.installments + " cuotas de " + shop.money(Math.round(order.total / order.installments * 100) / 100);
    list.appendChild(row("Pago", pay));
    if (order.address) list.appendChild(row("Entrega", order.address));
  } else {
    list.appendChild(row("Motivo", order.reason));
    list.appendChild(row("Pago", order.method));
    list.appendChild(row("Total", shop.money(order.total)));
  }

  box.appendChild(list);

  // cuenta: enlace a Mis pedidos o invitación a registrarse
  var auth = window.UrbanAuth;
  if (order.ok && auth && auth.configured()) {
    var extra = document.createElement("p");
    extra.className = "receipt-hello";
    var link = document.createElement("a");
    if (auth.currentUser()) {
      extra.textContent = order.savedToAccount === false ? "No pudimos guardar el pedido en tu cuenta. " : "Lo guardamos en tu cuenta. ";
      link.href = "cuenta.html#pedidos";
      link.textContent = "Ver mis pedidos";
    } else {
      extra.textContent = "Crea tu cuenta para guardar tus próximos pedidos y recibir ofertas. ";
      link.href = "cuenta.html?modo=registro";
      link.textContent = "Crear cuenta";
    }
    extra.appendChild(link);
    box.appendChild(extra);
  }
  box.hidden = false;
})();
