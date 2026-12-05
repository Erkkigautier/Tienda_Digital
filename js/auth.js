/*
 * auth.js — UrbanShop
 * Cuentas de cliente con Supabase, usando su API HTTP directamente (sin librerías):
 *   - Registro e inicio de sesión con correo y contraseña.
 *   - Inicio de sesión con Google o Facebook (OAuth de Supabase).
 *   - Recuperar contraseña.
 *   - Perfil del cliente y pedidos (tablas "profiles" y "orders", ver supabase/schema.sql).
 *
 * La sesión (tokens de Supabase) se guarda en localStorage, igual que hace la librería
 * oficial supabase-js. Las contraseñas nunca se guardan en el navegador.
 */

(function () {
  "use strict";

  var cfg = window.URBANSHOP_CONFIG || {};
  var URL_BASE = (cfg.SUPABASE_URL || "").replace(/\/+$/, "");
  var KEY = cfg.SUPABASE_ANON_KEY || "";
  var SESSION_KEY = "urbanshop.session";
  var listeners = [];

  function configured() { return Boolean(URL_BASE && KEY); }

  // ---------- Sesión ----------
  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
  }

  function writeSession(s) {
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) { /* sin almacenamiento */ }
    listeners.forEach(function (fn) { try { fn(s); } catch (err) { /* ignora */ } });
  }

  function toSession(data) {
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at || Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600),
      user: data.user || null
    };
  }

  // Traduce los errores de Supabase a mensajes claros en español.
  function friendly(err) {
    var raw = (err && (err.msg || err.message || err.error_description || err.error)) || "";
    var map = [
      [/invalid login credentials/i, "Correo o contraseña incorrectos."],
      [/email not confirmed/i, "Confirma tu correo: te enviamos un enlace al registrarte."],
      [/user already registered/i, "Ya existe una cuenta con ese correo. Inicia sesión."],
      [/password should be at least/i, "La contraseña debe tener al menos 8 caracteres."],
      [/rate limit|too many/i, "Demasiados intentos. Espera un momento y vuelve a intentarlo."],
      [/unable to validate email|invalid.*email/i, "Revisa el correo: no parece válido."],
      [/provider is not enabled|unsupported provider/i, "Ese método de inicio de sesión aún no está activado en la tienda."],
      [/failed to fetch|networkerror/i, "No pudimos conectarnos. Revisa tu internet e inténtalo otra vez."]
    ];
    for (var i = 0; i < map.length; i++) if (map[i][0].test(raw)) return map[i][1];
    return raw || "Algo salió mal. Inténtalo otra vez.";
  }

  function request(path, opts) {
    opts = opts || {};
    var headers = { apikey: KEY, "Content-Type": "application/json" };
    if (opts.token) headers.Authorization = "Bearer " + opts.token;
    if (opts.prefer) headers.Prefer = opts.prefer;
    return fetch(URL_BASE + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { data = { message: text }; }
        if (!res.ok) throw new Error(friendly(data));
        return data;
      });
    }, function (e) { throw new Error(friendly(e)); });
  }

  // Devuelve una sesión vigente, renovándola si está por vencer.
  var refreshing = null;
  function session() {
    if (!configured()) return Promise.resolve(null);
    var s = readSession();
    if (!s) return Promise.resolve(null);
    if (s.expires_at - 60 > Date.now() / 1000) return Promise.resolve(s);
    if (!refreshing) {
      refreshing = request("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: s.refresh_token } })
        .then(function (data) { var ns = toSession(data); writeSession(ns); return ns; })
        .catch(function () { writeSession(null); return null; })
        .then(function (r) { refreshing = null; return r; });
    }
    return refreshing;
  }

  // ---------- Registro e inicio de sesión ----------
  function signUp(email, password, meta) {
    return request("/auth/v1/signup", {
      method: "POST",
      body: { email: email, password: password, data: meta || {} }
    }).then(function (data) {
      // con "Confirm email" activado, Supabase no devuelve sesión hasta confirmar el correo
      if (data && data.access_token) { writeSession(toSession(data)); return { session: true }; }
      return { session: false, needsConfirmation: true };
    });
  }

  function signIn(email, password) {
    return request("/auth/v1/token?grant_type=password", { method: "POST", body: { email: email, password: password } })
      .then(function (data) { writeSession(toSession(data)); return data.user; });
  }

  // Redirige a Google o Facebook; vuelve a cuenta.html con la sesión en la URL.
  function signInWith(provider, returnTo) {
    var back = returnTo || (location.origin + location.pathname.replace(/[^/]*$/, "") + "cuenta.html");
    location.href = URL_BASE + "/auth/v1/authorize?provider=" + encodeURIComponent(provider) +
      "&redirect_to=" + encodeURIComponent(back);
  }

  function recover(email) {
    var back = location.origin + location.pathname.replace(/[^/]*$/, "") + "cuenta.html";
    return request("/auth/v1/recover?redirect_to=" + encodeURIComponent(back), { method: "POST", body: { email: email } });
  }

  function updatePassword(password) {
    return session().then(function (s) {
      if (!s) throw new Error("Tu sesión venció. Inicia sesión otra vez.");
      return request("/auth/v1/user", { method: "PUT", token: s.access_token, body: { password: password } });
    });
  }

  function signOut() {
    var s = readSession();
    writeSession(null);
    if (s && configured()) request("/auth/v1/logout", { method: "POST", token: s.access_token }).catch(function () {});
  }

  // Al volver de Google/Facebook o de un enlace del correo, Supabase deja la sesión en el #hash.
  function consumeRedirect() {
    if (!configured() || location.hash.indexOf("access_token=") === -1 && location.hash.indexOf("error") === -1) {
      return Promise.resolve({ type: null });
    }
    var params = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, "", location.pathname + location.search);
    if (params.get("error")) {
      return Promise.resolve({ type: "error", message: friendly({ message: params.get("error_description") || params.get("error") }) });
    }
    var data = {
      access_token: params.get("access_token"),
      refresh_token: params.get("refresh_token"),
      expires_in: params.get("expires_in"),
      expires_at: params.get("expires_at") ? Number(params.get("expires_at")) : null
    };
    return request("/auth/v1/user", { token: data.access_token }).then(function (user) {
      data.user = user;
      writeSession(toSession(data));
      return { type: params.get("type") || "login", user: user };
    }).catch(function (e) { return { type: "error", message: e.message }; });
  }

  // ---------- Perfil y pedidos (PostgREST, protegido por RLS) ----------
  function withSession(fn) {
    return session().then(function (s) {
      if (!s) throw new Error("Inicia sesión para continuar.");
      return fn(s);
    });
  }

  function getProfile() {
    return withSession(function (s) {
      return request("/rest/v1/profiles?id=eq." + s.user.id + "&select=*", { token: s.access_token })
        .then(function (rows) { return rows && rows[0] || null; });
    });
  }

  function updateProfile(changes) {
    return withSession(function (s) {
      changes.updated_at = new Date().toISOString();
      return request("/rest/v1/profiles?id=eq." + s.user.id, {
        method: "PATCH", token: s.access_token, body: changes, prefer: "return=representation"
      }).then(function (rows) { return rows && rows[0]; });
    });
  }

  function listOrders() {
    return withSession(function (s) {
      return request("/rest/v1/orders?select=*&order=created_at.desc", { token: s.access_token });
    });
  }

  function saveOrder(order) {
    return withSession(function (s) {
      return request("/rest/v1/orders", {
        method: "POST", token: s.access_token, prefer: "return=minimal",
        body: {
          user_id: s.user.id,
          number: order.number,
          items: order.lines,
          subtotal: order.subtotal,
          discount: order.discount || 0,
          coupon: order.coupon || null,
          shipping_label: order.shippingLabel,
          shipping: order.shipping,
          total: order.total,
          payment_method: order.method,
          installments: order.installments || 1,
          address: order.address
        }
      });
    });
  }

  // ---------- Estado rápido (sin red) para la interfaz ----------
  function currentUser() {
    var s = configured() ? readSession() : null;
    return s && s.user ? s.user : null;
  }

  function displayName(user) {
    if (!user) return "";
    var m = user.user_metadata || {};
    return m.first_name || (m.full_name || m.name || "").split(" ")[0] || (user.email || "").split("@")[0];
  }

  // Icono de cuenta en la cabecera: muestra la inicial cuando hay sesión.
  function paintHeader() {
    var links = document.querySelectorAll("[data-account-link]");
    var user = currentUser();
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      a.classList.toggle("is-logged", Boolean(user));
      a.setAttribute("aria-label", user ? "Mi cuenta (" + displayName(user) + ")" : "Iniciar sesión o registrarse");
      a.textContent = user ? displayName(user).charAt(0).toUpperCase() : "";
    }
  }

  window.UrbanAuth = {
    configured: configured,
    providers: (cfg.PROVIDERS || []).slice(),
    session: session,
    currentUser: currentUser,
    displayName: displayName,
    signUp: signUp,
    signIn: signIn,
    signInWith: signInWith,
    recover: recover,
    updatePassword: updatePassword,
    signOut: signOut,
    consumeRedirect: consumeRedirect,
    getProfile: getProfile,
    updateProfile: updateProfile,
    listOrders: listOrders,
    saveOrder: saveOrder,
    onChange: function (fn) { listeners.push(fn); },
    paintHeader: paintHeader
  };

  listeners.push(paintHeader);
  document.addEventListener("DOMContentLoaded", paintHeader);
  // otra pestaña inició o cerró sesión
  window.addEventListener("storage", function (e) { if (e.key === SESSION_KEY) paintHeader(); });
})();
