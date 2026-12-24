#!/usr/bin/env bash
# Publica attendio.mx en HostGator desde el repositorio de GitHub.
#
# Uso (en la Terminal de cPanel):
#   TARGET=~/attendio.mx bash ~/repos/attendio.mx/deploy.sh   -> carpeta propia del dominio attendio.mx
#
# Qué hace: trae la última versión de "main" y copia el sitio a la carpeta pública,
# sin borrar nada. Se niega a escribir en una carpeta
# que tenga otros archivos y no sea de attendio.mx.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET="${TARGET:-}"
if [ -z "$TARGET" ]; then
    echo "✗ Indica la carpeta del dominio attendio.mx, p. ej.: TARGET=~/attendio.mx bash deploy.sh" >&2
    exit 1
fi
MARKER="$TARGET/.attendio-deploy"
# Seguridad: solo se publica en una carpeta vacía o que ya sea de attendio.mx
if [ -d "$TARGET" ] && [ -n "$(ls -A "$TARGET" 2>/dev/null)" ] && [ ! -f "$MARKER" ]; then
    echo "✗ $TARGET no está vacía y no es una carpeta de attendio.mx. No se toca nada." >&2
    exit 1
fi
BRANCH="${BRANCH:-main}"

echo "→ Repositorio: $REPO_DIR"
echo "→ Destino:     $TARGET"

cd "$REPO_DIR"
git fetch --quiet origin "$BRANCH"
git checkout --quiet "$BRANCH"
git reset --quiet --hard "origin/$BRANCH"
echo "→ Versión:     $(git log -1 --format='%h %s (%cr)')"

mkdir -p "$TARGET/data"
touch "$MARKER"

EXCLUDES=(--exclude '.git' --exclude '.gitignore' --exclude '.gitattributes' --exclude 'deploy.sh' --exclude 'README.md'
          --exclude 'data/' --exclude 'config.local.php')

if command -v rsync >/dev/null 2>&1; then
    # Sin --delete: nunca se borra nada del destino
    rsync -a "${EXCLUDES[@]}" "$REPO_DIR/" "$TARGET/"
else
    echo "  (rsync no disponible: copiando con tar, sin borrar archivos viejos)"
    tar -C "$REPO_DIR" "${EXCLUDES[@]}" -cf - . | tar -C "$TARGET" -xf -
fi

# Carpeta de datos: siempre bloqueada al público y escribible por PHP
cp "$REPO_DIR/data/.htaccess" "$TARGET/data/.htaccess"
chmod 755 "$TARGET/data"

echo "✓ Publicado. Revisa https://attendio.mx"
