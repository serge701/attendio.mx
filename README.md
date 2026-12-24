# attendio.mx — sitio público

Landing page de **Attendio**, control de asistencia en la nube con relojes ZKTeco para pymes en México.
Un proyecto de [ninubo.com](https://ninubo.com).

HTML, CSS y JavaScript sin dependencias externas; `contacto.php` recibe el formulario de demo.

| Ruta | Qué es |
|---|---|
| `index.html` | La landing |
| `aviso-de-privacidad.html` | Aviso de privacidad (**borrador**: completar datos marcados y revisar con abogado) |
| `contacto.php` | Recibe el formulario y lo guarda en `data/solicitudes.csv` |
| `config.php` | Valores por defecto. Cada servidor puede sobrescribirlos en `config.local.php` (fuera de git) |
| `deploy.sh` | Publica el sitio en HostGator |

## Desarrollo local
Con XAMPP: `http://localhost/attendio-web/`.

## Publicar en HostGator (Terminal de cPanel)

### Primera vez
```bash
mkdir -p ~/repos && cd ~/repos
git clone https://github.com/serge701/attendio.mx.git
# Si public_html tiene archivos de antes, respáldalos primero:
#   mv ~/public_html ~/public_html.bak-$(date +%F) && mkdir ~/public_html
TARGET=~/attendio.mx bash ~/repos/attendio.mx/deploy.sh
```
Si attendio.mx es un **dominio adicional** y no el principal de la cuenta, usa su carpeta
(cPanel → Dominios muestra la "raíz del documento"):
```bash
TARGET=~/attendio.mx bash ~/repos/attendio.mx/deploy.sh
```

Avisos por correo de cada solicitud (opcional):
```bash
cat > ~/public_html/config.local.php <<'PHP'
<?php
return ['notify_email' => 'hola@attendio.mx'];
PHP
```

### Cada actualización
Sube los cambios a GitHub (`git push`) y en la Terminal de HostGator:
```bash
TARGET=~/attendio.mx bash ~/repos/attendio.mx/deploy.sh
```
Atajo opcional: `echo "alias deploy-attendio='bash ~/repos/attendio.mx/deploy.sh'" >> ~/.bashrc`

### Notas
- `data/` y `config.local.php` viven solo en el servidor; el despliegue nunca los borra.
- Las solicitudes de demo se descargan desde cPanel → Administrador de archivos → `public_html/data/solicitudes.csv`.
- Activa SSL en cPanel (AutoSSL). El `.htaccess` redirige a `https://attendio.mx` automáticamente.
