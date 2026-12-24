<?php
/**
 * Recibe las solicitudes de demo de attendio.mx.
 * Las guarda en data/solicitudes.csv (carpeta bloqueada al público) y,
 * si config.php define un correo, envía un aviso.
 */
declare(strict_types=1);

date_default_timezone_set('America/Mexico_City');

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function reply(bool $ok, string $error = '', int $code = 200): never
{
    http_response_code($code);
    echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => $error], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    reply(false, 'Método no permitido.', 405);
}

$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
// config.local.php (fuera de git) sobrescribe valores en cada servidor
if (is_file(__DIR__ . '/config.local.php')) {
    $config = array_merge($config, require __DIR__ . '/config.local.php');
}

// Trampa para bots: el campo oculto debe venir vacío.
if (!empty($_POST['sitio_web'])) {
    reply(true);
}

$field = static fn(string $k, int $max = 200): string =>
    mb_substr(trim(preg_replace('/\s+/u', ' ', (string) ($_POST[$k] ?? ''))), 0, $max);

$data = [
    'fecha'     => date('Y-m-d H:i:s'),
    'nombre'    => $field('nombre', 120),
    'empresa'   => $field('empresa', 160),
    'telefono'  => $field('telefono', 30),
    'correo'    => $field('correo', 160),
    'empleados' => $field('empleados', 30),
    'plan'      => $field('plan', 30),
    'reloj'     => $field('reloj', 40),
    'mensaje'   => $field('mensaje', 1500),
    'ip'        => $_SERVER['REMOTE_ADDR'] ?? '',
];

if ($data['nombre'] === '' || $data['empresa'] === '' || $data['empleados'] === '') {
    reply(false, 'Completa nombre, empresa y número de empleados.', 422);
}
if (strlen(preg_replace('/\D/', '', $data['telefono'])) < 10) {
    reply(false, 'Escribe un teléfono de 10 dígitos.', 422);
}
if ($data['correo'] !== '' && !filter_var($data['correo'], FILTER_VALIDATE_EMAIL)) {
    reply(false, 'El correo no parece válido.', 422);
}
if (empty($_POST['acepto'])) {
    reply(false, 'Necesitamos tu autorización para contactarte.', 422);
}

$dir = __DIR__ . '/data';
if (!is_dir($dir)) {
    mkdir($dir, 0750, true);
}

// Límite sencillo: 5 solicitudes por IP por hora.
$rateFile = $dir . '/rate.json';
$rate = is_file($rateFile) ? (json_decode((string) file_get_contents($rateFile), true) ?: []) : [];
$now = time();
$rate = array_filter($rate, static fn($t) => is_array($t) && max($t) > $now - 3600);
$hits = array_values(array_filter($rate[$data['ip']] ?? [], static fn($t) => $t > $now - 3600));
if (count($hits) >= 5) {
    reply(false, 'Recibimos varias solicitudes desde tu conexión. Intenta más tarde o escríbenos a hola@attendio.mx.', 429);
}
$hits[] = $now;
$rate[$data['ip']] = $hits;
file_put_contents($rateFile, json_encode($rate), LOCK_EX);

// Evita que Excel interprete fórmulas al abrir el CSV.
$safe = array_map(static fn($v) => preg_match('/^[=+\-@]/', $v) ? "'" . $v : $v, $data);

$csv = $dir . '/solicitudes.csv';
$new = !is_file($csv);
$fh = fopen($csv, 'ab');
if (!$fh) {
    reply(false, 'No pudimos guardar tu solicitud. Escríbenos a hola@attendio.mx.', 500);
}
flock($fh, LOCK_EX);
if ($new) {
    fwrite($fh, "\xEF\xBB\xBF");
    fputcsv($fh, array_keys($safe));
}
fputcsv($fh, array_values($safe));
flock($fh, LOCK_UN);
fclose($fh);

if (!empty($config['notify_email'])) {
    $body = '';
    foreach ($data as $k => $v) {
        $body .= ucfirst($k) . ': ' . $v . "\n";
    }
    @mail(
        $config['notify_email'],
        '=?UTF-8?B?' . base64_encode('Nueva solicitud de demo: ' . $data['empresa']) . '?=',
        $body,
        "Content-Type: text/plain; charset=UTF-8\r\nFrom: " . ($config['from_email'] ?? 'no-responder@attendio.mx')
    );
}

reply(true);
