/*
 * config.js — UrbanShop
 * Datos de tu proyecto de Supabase (ver SUPABASE-SETUP.md).
 * Supabase → Project Settings → API:
 *   - Project URL        → SUPABASE_URL
 *   - anon public key    → SUPABASE_ANON_KEY
 *
 * La clave "anon" es pública por diseño: la seguridad la dan las reglas RLS de
 * supabase/schema.sql. NUNCA pongas aquí la clave "service_role".
 *
 * Mientras estén vacías, la tienda funciona igual pero sin cuentas de usuario.
 */
window.URBANSHOP_CONFIG = {
  SUPABASE_URL: "https://czjacpfqtuxmgzkuqezg.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_KEfiC1Ll1N2IfU7o_zW7BA_5o3Jdbs7",
  // Proveedores activados en Supabase → Authentication → Providers
  // Agrega "google" y/o "facebook" cuando los actives en Supabase (SUPABASE-SETUP.md, pasos 6 y 7)
  PROVIDERS: []
};
