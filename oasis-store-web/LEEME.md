# Oasis Store: guía de instalación

La web tiene dos partes que usan los mismos archivos:

| Página | Quién la usa | Para qué |
|---|---|---|
| `index.html` | Clientes | Ver el catálogo, armar la bolsa y enviar el pedido por WhatsApp |
| `admin.html` | La dueña | Entrar con correo y contraseña para manejar productos, inventario, pedidos, créditos y ventas |

Dónde se guarda cada cosa:
- **Firebase (gratis, plan Spark):** productos, inventario, pedidos, créditos y el login de la dueña. **No se pausa por inactividad.**
- **Cloudinary (gratis):** las fotos de los productos. Tampoco pide tarjeta.
- **GitHub Pages (gratis):** donde se publica la web.

---

## 0. Probar en tu computadora (5 minutos)

Sin configurar nada, la web funciona en **modo demostración**: todo se guarda solo en tu navegador.

1. Abre una terminal dentro de esta carpeta y ejecuta: `python -m http.server 8000`
2. Abre `http://localhost:8000` (la tienda) y `http://localhost:8000/admin.html` (el panel).
3. En el panel, ve a **Ajustes** y pon un número de WhatsApp. Luego haz un pedido en la tienda: aparecerá solo en **Pedidos**. Prueba también una venta **A crédito** con abonos.

---

## 1. Firebase: base de datos y login

1. Entra a <https://console.firebase.google.com> → **Agregar proyecto** → nombre `oasis-store`. Puedes desactivar Google Analytics.
2. **Firestore Database → Crear base de datos** → elige ubicación (`nam5` o `us-east1`) → **modo de producción**.
3. En Firestore ve a la pestaña **Reglas**, borra lo que hay, pega todo el archivo `firestore.rules` y toca **Publicar**.
4. **Authentication → Comenzar → Correo electrónico/contraseña → Habilitar → Guardar.**
5. En **Authentication → Usuarios → Agregar usuario**, escribe el correo y la contraseña de la dueña. Copia el **UID** que aparece en la lista (una cadena larga como `Xy12AbC…`).
6. Ve a **Firestore Database → Datos → Iniciar colección**:
   - ID de la colección: `admins`
   - ID del documento: **pega el UID** de la dueña
   - Agrega un campo: `rol` (string) = `duena` → **Guardar**

   > Si quieres entrar tú también al panel, crea tu usuario y agrega otro documento en `admins` con tu UID.

7. (Recomendado) **Authentication → Configuración → Acciones del usuario** → desmarca **"Habilitar creación (registro)"**. Así nadie más puede crearse cuentas.
8. **Configuración del proyecto (engranaje) → General → Tus apps → icono web `</>`** → registra la app (nombre `oasis-web`; **no** marques Hosting). Te muestra un bloque `firebaseConfig`.
9. Copia esos valores en `js/config.js`:

   ```js
   firebase: {
     apiKey: "AIza...",
     authDomain: "oasis-store-xxxx.firebaseapp.com",
     projectId: "oasis-store-xxxx",
     storageBucket: "oasis-store-xxxx.firebasestorage.app",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abc123"
   },
   ```

   > Estos datos son públicos y es normal que vayan en la página. La seguridad la dan las reglas del paso 3.

## 2. Cloudinary: fotos de los productos

1. Regístrate gratis en <https://cloudinary.com>. En el **Dashboard** copia el **Cloud name**.
2. Ve a **Settings (engranaje) → Upload → Upload presets → Add upload preset**:
   - **Signing mode: Unsigned**
   - **Folder:** `oasis-store`
   - Si aparece **Allowed formats**, pon `jpg, png, webp`. Si aparece **Max file size**, pon `5000000` (5 MB).
   - **Save**, y copia el **nombre del preset**.
3. Ponlos en `js/config.js`:

   ```js
   cloudinary: {
     cloudName: "tu-cloud-name",
     uploadPreset: "nombre-del-preset"
   }
   ```

> Las fotos se achican en el teléfono antes de subirse (máx. 1200 px) y Cloudinary las entrega en el tamaño justo, así la tienda carga rápido con datos móviles.

## 3. Publicar en GitHub Pages

1. En GitHub crea un repositorio nuevo, **público**, llamado `oasis-store`.
2. **Add file → Upload files** → arrastra **todo el contenido** de esta carpeta (`index.html`, `admin.html`, `css`, `js`, `img`…) → **Commit changes**.
3. **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save.**
4. En 1 o 2 minutos queda en `https://TU-USUARIO.github.io/oasis-store/`.
5. En Firebase ve a **Authentication → Configuración → Dominios autorizados → Agregar dominio** y pon `TU-USUARIO.github.io` (lo necesita "¿Olvidaste tu contraseña?").

Para actualizar la web después: sube otra vez los archivos que cambiaste al mismo repositorio.

> También puedes usar Firebase Hosting (`npm i -g firebase-tools`, `firebase login`, `firebase init hosting`, `firebase deploy`). Si compran un dominio (`oasisstore.com`), se conecta a cualquiera de los dos.

## 4. Primer uso

1. Abre `…/oasis-store/admin.html` y entra con el correo y la contraseña de la dueña.
2. La primera vez se carga el catálogo de ejemplo. En **Productos** toca **Borrar los de ejemplo**.
3. En **Ajustes** escribe el **WhatsApp de la tienda** (con 58, ej. `584141234567`) y la **tasa del día**.
4. Agrega los productos reales con **+ Nuevo producto**.
5. Comparte con los clientes solo el enlace de la tienda (sin `admin.html`).

**Consejo para la dueña:** abrir `admin.html` en el teléfono y usar **"Agregar a pantalla de inicio"**. Queda como una app con el logo.

---

## Cómo funciona el día a día

- **Pedido de un cliente:** el cliente arma su bolsa y toca *Enviar pedido por WhatsApp*. A la dueña le llega el mensaje y el pedido aparece solo en **Pedidos** como *Pendiente*.
- **Le pagaron:** toca **Pagado** y se descuenta del inventario.
- **Crédito (se lo lleva y paga después):** toca **A crédito** en el pedido, o en una venta en tienda elige **A crédito** y escribe el nombre, el teléfono y la inicial.
- **Apartado (se le guarda hasta que pague):** toca **Apartado**. Si el cliente lo pidió desde la web, sale el aviso *"Pidió apartar con abono"*.
- **Abonos:** en **Por cobrar** salen todos los que deben, de los más viejos a los más nuevos. Cada vez que paguen una parte, toca **+ Registrar abono**. Cuando el saldo llega a $0, el pedido pasa solo a *Pagado*. El botón **Recordar por WhatsApp** abre el chat del cliente con el saldo ya escrito.
- **Venta en la tienda física:** botón **Vendí** en el producto, o **+ Venta en tienda** en Pedidos.
- **Llegó mercancía:** abre el producto con el lápiz y sube las cantidades.
- **Todo se guarda solo** (arriba dice "✓ Todo guardado"). Los pedidos nuevos aparecen sin recargar.

## Archivos

```
index.html             Tienda (clientes)
admin.html             Panel (dueña)
firestore.rules        Reglas de seguridad de Firebase (se pegan en la consola)
css/estilos.css        Diseño y colores
js/config.js           Conexión con Firebase y Cloudinary  ← lo único que debes editar
js/oasis.js            Funcionamiento de la tienda y el panel
js/catalogo-ejemplo.js Productos de ejemplo (solo al inicio)
img/                   Logo e ícono
```

## Límites de los planes gratis

- **Firebase Spark:** 50.000 lecturas y 20.000 escrituras al día y 1 GB de datos. Cada visita a la tienda gasta 1 o 2 lecturas, así que alcanza para miles de visitas diarias. Si un día se pasara del límite, se corta hasta el día siguiente: no se pausa ni se borra nada.
- **Cloudinary Free:** 25 créditos al mes (más o menos 25 GB entre fotos guardadas y transferencia). Sobra para una tienda.
- Los planes pueden cambiar: revisa <https://firebase.google.com/pricing> y <https://cloudinary.com/pricing>.

## Seguridad

- Los clientes solo pueden **ver** el catálogo y **crear** pedidos pendientes. No pueden ver pedidos de otros, créditos, precios de costo ni cambiar nada.
- Solo las cuentas que están en la colección `admins` pueden editar.
- El preset de Cloudinary permite subir fotos a tu cuenta, pero no ver ni borrar las que ya hay. Restringe formatos y tamaño como dice el paso 2.
- Si la dueña olvida su contraseña, usa *¿Olvidaste tu contraseña?* en el panel. También puedes cambiársela tú en Firebase → Authentication → Usuarios.
