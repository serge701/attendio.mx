#!/usr/bin/env bash
# Publica attendio.mx en HostGator desde el repositorio de GitHub.
#
# Uso (en la Terminal de cPanel):
#   bash ~/repos/attendio.mx/deploy.sh                  -> publica en ~/public_html
#   TARGET=~/attendio.mx bash ~/repos/attendio.mx/deploy.sh   -> otra carpeta (dominio adicional)
#
# Qué hace: trae la última versión de "main" y copia el sitio a la carpeta pública,
# sin tocar data/ (solicitudes de demo) ni config.local.php.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET="${TARGET:-$HOME/public_html}"
BRANCH="${BRANCH:-main}"

echo "→ Repositorio: $REPO_DIR"
echo "→ Destino:     $TARGET"

cd "$REPO_DIR"
git fetch --quiet origin "$BRANCH"
git checkout --quiet "$BRANCH"
git reset --quiet --hard "origin/$BRANCH"
echo "→ Versión:     $(git log -1 --format='%h %s (%cr)')"

mkdir -p "$TARGET/data"

EXCLUDES=(--exclude '.git' --exclude '.gitignore' --exclude '.gitattributes' --exclude 'deploy.sh' --exclude 'README.md'
          --exclude 'data/' --exclude 'config.local.php')

if command -v rsync >/dev/null 2>&1; then
    # --delete quita del sitio lo que ya no exista en el repo (respeta lo excluido)
    rsync -a --delete "${EXCLUDES[@]}" "$REPO_DIR/" "$TARGET/"
else
    echo "  (rsync no disponible: copiando con tar, sin borrar archivos viejos)"
    tar -C "$REPO_DIR" "${EXCLUDES[@]}" -cf - . | tar -C "$TARGET" -xf -
fi

# Carpeta de datos: siempre bloqueada al público y escribible por PHP
cp "$REPO_DIR/data/.htaccess" "$TARGET/data/.htaccess"
chmod 755 "$TARGET/data"
find "$TARGET" -type d -not -path "$TARGET/data*" -exec chmod 755 {} +
find "$TARGET" -type f -not -path "$TARGET/data/*" -exec chmod 644 {} +

echo "✓ Publicado. Revisa https://attendio.mx"
