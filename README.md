# Hamster Marketplace Colombia

Aplicación Next.js en apps/web y API Hono en apps/api. Wrangler simula D1, R2 y KV en la máquina local. Los archivos de estado y los secretos están excluidos de Git.

## Desarrollo local

Se probó con Node 26 y pnpm 11. Desde la raíz, en una instalación nueva:

```sh
pnpm install --frozen-lockfile
test -f apps/api/.dev.vars || printf 'ORIGIN=http://localhost:3000\nSECRET=%s\n' "$(openssl rand -hex 32)" > apps/api/.dev.vars
pnpm db
pnpm demo
pnpm dev
```

La base de esta copia ya fue inicializada. Para reiniciar basta con `pnpm dev`. Abrir [localhost:3000](http://localhost:3000) con ese nombre exacto para conservar el origen de autenticación. La API usa 127.0.0.1:8787. La carga opcional de ocho anuncios ficticios con `pnpm demo` está limitada a la base local.

Crear una cuenta en /ingresar, entrar al panel y publicar con /publicar. El número de WhatsApp se hace público al solicitar el contacto. Usar datos ficticios en local. Los contadores reflejan aperturas y clics, no personas únicas ni ventas confirmadas.

## Administración

No hay cuenta predeterminada con permisos elevados. Tras entrar con la cuenta elegida, sustituir el correo en esta orden local y recargar /admin.

```sh
pnpm --filter api exec wrangler d1 execute DB --local --command="UPDATE stores SET role='admin' WHERE id=(SELECT id FROM user WHERE email='tu-correo@example.com')"
```

La publicación es inmediata. El administrador puede suspender tiendas, comprobar vendedores y otorgar o retirar la insignia manualmente, moderar anuncios, gestionar destacados, revisar reportes y editar el catálogo de categorías. La insignia no representa una validación automática de identidad.

## Verificación

- `pnpm check` comprueba TypeScript.
- `pnpm test` usa el servidor de desarrollo activo. Crea dos cuentas aleatorias @example.com, sube imágenes, prueba permisos y el panel, modifica y elimina el anuncio. Quedan usuarios de prueba y subidas sin publicar en el estado local.
- `pnpm build` compila Next.js.
- `pnpm --filter web cloud` genera apps/web/.open-next/worker.js.
- `pnpm --filter api exec wrangler deploy --dry-run` valida el empaquetado sin publicar.

## Configuración previa a producción

1. Crear recursos independientes en Cloudflare. Reemplazar los identificadores de ejemplo de DB y CACHE en apps/api/wrangler.jsonc y ajustar MEDIA al nombre del bucket privado de R2. Aplicar packages/database/schema.sql y luego locations.sql a la base correspondiente. Omitir demo.sql.
2. Configurar ORIGIN con la URL HTTPS pública sin barra final y SECRET aleatorio exclusivo de producción en la API. Configurar RESEND_KEY y FROM con remitente verificado antes de habilitar registro por correo. HTTPS exige verificar la cuenta. Para Google establecer GOOGLE_ID y GOOGLE_SECRET y registrar la devolución en /api/auth/callback/google bajo el origen público.
3. Configurar API_URL con la URL HTTPS del Worker Hono sin barra final tanto al compilar la web como en el entorno de ejecución. El navegador usa /api en el mismo origen a través de Next.js. Volver a compilar después de cambiar la URL.
4. Probar en preproducción las cookies, los correos, Google, el límite de peticiones, la gestión y eliminación de fotos y la moderación. Asignar el primer administrador solo después de comprobar su identidad.
5. Antes de abrir al público, revisar privacidad, términos, política de artículos permitidos, retención de datos e imágenes, copias de seguridad, seguridad y accesibilidad. Configurar protección frente a automatizaciones y limpieza de subidas abandonadas. El acceso público a las fotos de R2 requiere que estén vinculadas a un anuncio publicado de una tienda activa. Las fotos privadas quedan disponibles para el propietario activo y administración.

## Datos y alcance

Las ubicaciones se importaron de [Datos Abiertos Colombia](https://www.datos.gov.co/resource/gdxc-w37w.json?$limit=2000) con los códigos municipales. La tabla guarda municipio y departamento juntos. Las fotos de muestra proceden de images.unsplash.com y conservan en el nombre de archivo el identificador de cada imagen. La ilustración está en apps/web/public/colombia.svg.

La búsqueda usa SQL con coincidencias parciales y normalización de acentos. El catálogo usa categorías simples y un campo de características libre. Las tiendas ofrecen nombre, descripción y catálogo. Hay dos niveles de acceso autenticado, usuario y administrador. El SEO inicial usa renderizado de servidor y metadatos por ficha. No se incluyen pagos, chat interno ni reseñas.

## Preproducción privada con datos remotos

La vista de [preproducción](http://localhost:3001) se ejecuta en este equipo. La API local usa los recursos remotos exclusivos de preproducción definidos en apps/api/wrangler.staging.json. Las altas, fotos y modificaciones persisten en Cloudflare. Usar solo datos de prueba. El dominio público permanece sin cambios.

Para reiniciar los dos procesos de preproducción desde la raíz:

```sh
test -f apps/api/.env.staging || (umask 077; printf 'ORIGIN=http://localhost:3001\nSECRET=%s\n' "$(openssl rand -hex 32)" > apps/api/.env.staging)
pnpm stage
```

Se requiere una sesión activa de Wrangler con acceso a los recursos. No cargar demo.sql en esta base. El entorno local habitual conserva sus recursos simulados en el puerto 3000. El acceso privado por HTTP no prueba las integraciones de correo y Google ni las cookies con HTTPS.
