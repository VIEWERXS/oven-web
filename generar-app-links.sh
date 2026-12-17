#!/usr/bin/env bash
# Ejecuta desde la raíz de oven-web con Termux. No sube ni copia la clave privada.
set -euo pipefail
cd "$(dirname "$0")"
KS="${1:-$HOME/OVEN-Security/OVEN-Release.jks}"
[[ -f "$KS" ]] || { echo "No se encontró la firma original: $KS" >&2; exit 1; }
command -v keytool >/dev/null || { echo 'Falta keytool (OpenJDK).' >&2; exit 1; }
command -v python3 >/dev/null || { echo 'Falta Python.' >&2; exit 1; }
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT
# keytool solicita la contraseña localmente; nunca se incluye en assetlinks.json.
keytool -exportcert -alias oven-release -keystore "$KS" -storetype PKCS12 -file "$TMP"
python3 - "$TMP" <<'PY'
import hashlib,json,pathlib,sys
cert=pathlib.Path(sys.argv[1]).read_bytes()
if not cert: raise SystemExit('Certificado vacío')
fp=':'.join(f'{b:02X}' for b in hashlib.sha256(cert).digest())
target=pathlib.Path('.well-known/assetlinks.json')
target.parent.mkdir(exist_ok=True)
target.write_text(json.dumps([{'relation':['delegate_permission/common.handle_all_urls'],'target':{'namespace':'android_app','package_name':'com.wolfstudios.oven.app','sha256_cert_fingerprints':[fp]}}],indent=2)+'\n')
print('Creado:',target)
print('Huella pública SHA-256:',fp)
PY
echo 'Publica .well-known/assetlinks.json en GitHub Pages con los cambios de la web.'
