# OVEN Web 1.3 — Domain Auth
Nuevo /auth/ para iniciar sesión y registrar o recuperar cuentas desde OVEN 110.10. El retorno usa una sesión cifrada con RSA-OAEP / AES-GCM, estado aleatorio y confirmación en la aplicación. Añade https://ovenws.com/auth/ en Supabase Auth > URL Configuration > Redirect URLs. Conserva .well-known/assetlinks.json firmado de la web 1.2. No se necesita un SQL nuevo. Pruebas: node tests/auth-11010.cjs y node tests/sharing-web.cjs.

# OVEN Web 1.0 · 16 diciembre 2026
Sitio estático, sin dependencias, logo original extraído del respaldo 110.8.4. Ilustración del reproductor creada con HTML/CSS, no una captura real. No incluye APK ni credenciales. Se propone un repositorio público separado `oven-web` para no exponer el código de Android ni alterar los repositorios actuales.

## Publicación
1. Crear https://github.com/new con nombre `oven-web`, público. Subir los archivos y las carpetas de este ZIP a la raíz de main, no la carpeta envolvente. CNAME contiene ovenws.com; preservar .nojekyll. Activar Settings > Pages > Deploy from a branch > main > /(root) > Save. Confirmar custom domain ovenws.com. Verificar el dominio también en GitHub Settings > Pages con el TXT específico que GitHub genere (distinto del de Google).
2. En IONOS: Dominios y SSL > ovenws.com > DNS. Conservar TXT google-site-verification, MX, SPF y cualquier registro de servicios existentes. Cambiar solo A/AAAA de @ que apunten a la página de aparcamiento; añadir los cuatro A de GitHub: 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153. Si hay AAAA de IONOS incompatibles en @, quitar o reemplazar por los de GitHub según documentación. Para www, opcional CNAME a viewerxs.github.io (sin https ni ruta), reemplazando registros de aparcamiento de www. No modificar los nameservers. No usar comodines.
3. En GitHub Pages activar Enforce HTTPS cuando esté disponible. Abrir https://ovenws.com/ y /privacy/, /terms/, /support/, /download/. Verificar que Search Console sigue verificando el dominio. Si el dominio tiene configuración previa, no borrar DNS indiscriminadamente.

## Antes de OAuth público (bloqueantes)
- Confirmar responsable del tratamiento, contacto privado real (correo), datos tratados y retención de Supabase, backups, cookies y diagnóstico. Las páginas legales son borradores honestos, no políticas finales. Revisar con responsable y asesoría aplicable. No presentar estos borradores como definitivos a Google.
- En 110.8.4, youtube_import.py mantiene token en memoria y disconnect limpia token/colecciones, pero no garantiza revocación programática ni purga de los datos autorizados importados, cachés, historial y copias sincronizadas. Implementar revocación real, solicitud de eliminación y ciclo de renovación/borrado según plazos de YouTube; revisar también cierre de cuenta y datos en Supabase. No prometer que funciona hasta probar.
- El backend main.py incluye yt-dlp y opciones de cookies, descarga y reproducción de fuentes de YouTube. La política de YouTube prohíbe descargas, caché audiovisual y reproducción offline sin permiso escrito y otros usos no autorizados. Revisar toda la ruta de reproducción/análisis y usar vías autorizadas, por ejemplo reproducción oficial conforme a sus condiciones, o referencias a fuentes de audio con licencia. No ocultar estas funciones al solicitar revisión. Mantener OAuth en pruebas hasta resolverlo.
- Confirmar el APK y enlace de distribución. La web enlaza al repositorio indicado por el usuario, no a un binario inventado. Sustituir la ilustración por capturas reales sin datos personales si se desea.
- Google Auth Platform > Branding: OVEN; dominio autorizado ovenws.com; URLs https://ovenws.com/ , https://ovenws.com/privacy/ , https://ovenws.com/terms/ . Configurar email de soporte real y confirmar que el propietario de Search Console es la cuenta adecuada. Después de resolver los puntos anteriores, preparar demo de autorización y uso de youtube.readonly, solicitar verificación de marca y alcance sensible según consola. La aprobación no está garantizada.

Referencias:
https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
https://www.ionos.com/help/domains/configuring-your-ip-address/changing-a-domains-ipv4/ipv6-address-a/aaaa-record/
https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification
https://developers.google.com/terms/api-services-user-data-policy
https://developers.google.com/youtube/terms/developer-policies

## Web 1.2 — Sharing
Vista previa de música compartida y Android App Links. Mantiene 1.1 ReleasePanel. Ver `SHARING-SETUP.md`; requiere migración SQL y generar asociación con la firma real.
