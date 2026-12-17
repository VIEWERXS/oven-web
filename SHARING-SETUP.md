# OVEN Web 1.2 — Sharing
Conserva el panel de release 1.1, landing, descarga, dominio, política y términos.

1. Ejecutar OVEN-sharing-system.txt en SQL Editor de Supabase.
2. Copiar este ZIP (contenido de la raíz, no carpeta envolvente) al repositorio web existente. Mantener CNAME, .nojekyll, cualquier archivo de verificación y configuración.
3. Ejecutar en la raíz del repo `bash generar-app-links.sh`; pide contraseña local de firma OVEN. Lee solo el certificado público de la clave oven-release, genera .well-known/assetlinks.json. No guarda ni sube el JKS. Si la firma está en otro archivo, pasar su ruta como argumento.
4. Publicar la web con git y esperar GitHub Pages. Abrir https://ovenws.com/.well-known/assetlinks.json y comprobar la huella real. No debe redirigir. No usar una huella de ejemplo o de depuración distinta al APK del usuario.
5. Prueba con APK 110.9: compartir canción, álbum, playlist; vista previa sin sesión y abrir en OVEN. Las rutas limpias usan el 404 de GitHub Pages para redirigir a /share/; verificación Android permite apertura directa en OVEN. La página también incluye intento explícito de Chrome/Android y descarga en desktop. Si no se abre desde una app concreta (p. ej. navegador interno), copiar enlace en OVEN Sharing.
6. Los enlaces no están indexados y solo muestran metadata musical. No hay reproductor de audio en el navegador, ni previews OG variables (haría falta un backend dinámico). Los links conservan la misma URL tras editar playlists sincronizadas, hasta que sean desactivados.

Prueba local simulada: `node tests/sharing-web.cjs`.
