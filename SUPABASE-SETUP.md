# Activar las cuentas de cliente (Supabase)

UrbanShop usa **Supabase** para las cuentas: registro con correo, inicio de sesión con
Google y Facebook, perfil del cliente y sus pedidos. El plan gratuito alcanza para empezar.

Mientras `js/config.js` esté vacío, la tienda funciona igual pero sin cuentas
(la página **Mi cuenta** muestra "cuentas no activadas").

---

## 1. Crear el proyecto

1. Entra a <https://supabase.com> y crea una cuenta.
2. **New project**:
   - Nombre: `urbanshop`
   - Contraseña de la base de datos: genera una y guárdala en tu gestor de contraseñas.
   - Región: **South America (São Paulo)**, la más cercana a Perú.
3. Espera a que termine de crearse (1 a 2 minutos).

## 2. Crear las tablas

1. En el menú izquierdo: **SQL Editor → New query**.
2. Copia todo el contenido de [`supabase/schema.sql`](supabase/schema.sql), pégalo y pulsa **Run**.
3. Debe decir *Success*. Esto crea:
   - `profiles`: datos del cliente, dirección, preferencias de ofertas y favoritos.
   - `orders`: pedidos de cada cliente.
   - Reglas de seguridad (RLS): cada cliente solo ve y edita lo suyo.

## 3. Conectar la tienda

1. **Project Settings → API** (o **API Keys**).
2. Copia:
   - **Project URL**, por ejemplo `https://abcdxyz.supabase.co`
   - **anon public** key (o la **publishable key**, que empieza con `sb_publishable_`)
3. Pégalos en [`js/config.js`](js/config.js):

```js
window.URBANSHOP_CONFIG = {
  SUPABASE_URL: "https://abcdxyz.supabase.co",
  SUPABASE_ANON_KEY: "pega-aquí-la-clave-anon",
  PROVIDERS: ["google", "facebook"]
};
```

> ⚠️ Nunca pongas la clave **service_role** (o **secret**) en la web: da acceso total a la base de datos.
> La clave anon sí puede ser pública, porque las reglas RLS protegen los datos.

## 4. Direcciones permitidas

**Authentication → URL Configuration**:

- **Site URL**: `http://localhost:5510` (cuando publiques la tienda, cámbialo por tu dominio, p. ej. `https://urbanshop.pe`).
- **Redirect URLs**, agrega:
  - `http://localhost:5510/cuenta.html`
  - (luego) `https://tu-dominio/cuenta.html`

## 5. Registro con correo

**Authentication → Providers → Email**: déjalo activado.

- **Confirm email** activado (recomendado): el cliente recibe un correo para confirmar su cuenta antes de entrar.
- El servidor de correo incluido en Supabase solo envía unos pocos correos por hora. Para la tienda real
  configura tu propio SMTP en **Authentication → Emails → SMTP Settings** (p. ej. Resend, Brevo o Amazon SES).
- En **Authentication → Emails → Templates** puedes traducir los correos al español.

## 6. Iniciar sesión con Google

1. Entra a <https://console.cloud.google.com> y crea un proyecto `UrbanShop`.
2. **APIs y servicios → Pantalla de consentimiento de OAuth**:
   - Tipo **Externo**, nombre de la app `UrbanShop`, correo de soporte y de contacto.
3. **APIs y servicios → Credenciales → Crear credenciales → ID de cliente de OAuth**:
   - Tipo: **Aplicación web**.
   - **URI de redireccionamiento autorizados**: `https://TU-PROYECTO.supabase.co/auth/v1/callback`
     (la URL exacta aparece en Supabase → Authentication → Providers → Google, como *Callback URL*).
4. Copia el **ID de cliente** y el **Secreto del cliente**.
5. En Supabase: **Authentication → Providers → Google** → activar → pega ambos → **Save**.

## 7. Iniciar sesión con Facebook

1. Entra a <https://developers.facebook.com> → **Mis apps → Crear app**.
2. Caso de uso: **Autenticar y solicitar datos a los usuarios con el inicio de sesión con Facebook**.
3. En **Inicio de sesión con Facebook → Configuración**:
   - **URI de redireccionamiento de OAuth válidos**: `https://TU-PROYECTO.supabase.co/auth/v1/callback`
4. Pide los permisos `email` y `public_profile`.
5. En **Configuración de la app → Básica** copia el **Identificador de la app** y la **Clave secreta**.
   Allí también debes poner la URL de tu política de privacidad.
6. En Supabase: **Authentication → Providers → Facebook** → activar → pega ambos → **Save**.
7. Mientras la app de Facebook esté en modo **Desarrollo**, solo pueden entrar las cuentas que agregues como
   evaluadores. Para que cualquiera entre, pásala a modo **Activo** (Meta puede pedir verificación).

Si no vas a usar alguno de los dos, quítalo de `PROVIDERS` en `js/config.js` y su botón desaparece.

## 8. Probar

1. Abre <http://localhost:5510/cuenta.html> y recarga con **Ctrl+F5**.
2. **Crear cuenta** con tu correo → confirma desde el correo → inicia sesión.
3. Completa **Mis datos** (dirección) y haz una compra: el pago se llena solo y el pedido aparece en **Mis pedidos**.
4. Prueba **Continuar con Google** y **Continuar con Facebook**.
5. En Supabase → **Authentication → Users** verás a tus clientes; en **Table Editor** sus perfiles y pedidos.

---

## Qué guarda cada parte

| Dónde | Qué |
|---|---|
| Supabase `auth.users` | Correo y contraseña (cifrada por Supabase), o la cuenta de Google/Facebook |
| `profiles` | Nombre, celular, cumpleaños, dirección, preferencias de ofertas, favoritos |
| `orders` | Pedidos del cliente (productos, totales, método de pago enmascarado, dirección) |
| Navegador (`localStorage`) | La sesión (tokens de Supabase), el carrito y los favoritos |

Nunca se guardan números de tarjeta: del pago solo queda "Visa terminada en 1111".

## Antes de cobrar de verdad

- En esta demo el pago es simulado en el navegador, así que alguien con conocimientos podría registrar un
  pedido sin pagar. Con una pasarela real (Culqi, Mercado Pago, Izipay), crea los pedidos desde una
  **Edge Function** de Supabase después de que la pasarela confirme el cobro, y quita la regla
  "pedidos: crear los propios" de `supabase/schema.sql`.
- Lo mismo con los cupones: hoy se validan en el navegador. En producción valídalos en el servidor.
- Publica una política de privacidad (Ley N.º 29733 de Protección de Datos Personales) y enlázala en el registro.
