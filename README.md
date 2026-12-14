# ReidiMail — paquete de proyecto

Este paquete reúne el frontend completo de ReidiMail, el backend local de desarrollo y el Worker de Cloudflare usado por la versión publicada.

## Contenido

- `index.html`, `style.css`, `app.js`: interfaz web.
- `config.js`: URL del Worker de producción.
- `worker.js`: código fuente legible del backend Cloudflare Workers.
- `server.py`: backend local SQLite para desarrollo y pruebas.
- `sw.js`: service worker actualizado (caché `reidimail-1.4`).
- `manifest.webmanifest`, `icon.svg`: instalación PWA.
- `run.bat`, `run.sh`: arranque local.

## Ejecutar localmente

Requiere Python 3.9 o posterior. Desde esta carpeta:

```bash
python server.py
```

Abre `http://localhost:8000`. En Windows también puedes usar `run.bat`; en Linux/macOS/Termux, `./run.sh`.

El backend local usa SQLite y es independiente del Worker de producción. No publiques el servidor local directamente en Internet.

## Backend de producción

La interfaz apunta al Worker configurado en `config.js`:

`https://reidimail-api.reidipv.workers.dev`

El Worker usa el binding D1 llamado `DB` y el secreto `RSMAIL_ADMIN_PASSWORD`. Esos valores se configuran en Cloudflare y no se incluyen en este ZIP. El archivo `worker.js` es una copia de trabajo legible del Worker desplegado, con validación de JSON y límite de tamaño del cuerpo de petición; no contiene secretos.

Para desplegar manualmente, configura en Cloudflare el binding D1 `DB`, el secreto `RSMAIL_ADMIN_PASSWORD` y publica `worker.js` como módulo del Worker. Conserva los bindings existentes.

## Publicación del frontend

Puedes publicar los archivos estáticos en GitHub Pages. El backend debe permanecer desplegado por separado en Cloudflare Workers. Después de modificar archivos del frontend, incrementa la versión de caché en `sw.js` para forzar la actualización de los recursos instalados.

## Estado y límites conocidos

- La aplicación ofrece mensajería interna entre cuentas ReidiMail; no es todavía un proveedor de correo SMTP/IMAP y no permite añadir la cuenta a Gmail como buzón externo.
- La traducción de la interfaz está incompleta: existen diccionarios parciales y algunos textos dinámicos aún pueden aparecer en español. El selector `Sistema` toma `navigator.language` del navegador.
- La traducción automática del contenido de los mensajes necesita integrar un servicio externo.
- Antes de usar el servicio con datos reales, revisa autenticación, límites de abuso, recuperación de cuenta, HTTPS, copias de seguridad y privacidad.

## Archivos que no se incluyen

No se incluyen credenciales, contraseñas de producción, tokens, ni el contenido de la base de datos D1.
