<?php
require_once __DIR__ . '/db.php';
session_start();

date_default_timezone_set('UTC');

function encode_json($value) {
    $json = json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($json === false) {
        throw new RuntimeException('JSON encode failed: ' . json_last_error_msg());
    }
    return $json;
}

function json_response($data, int $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json');
    try {
        echo encode_json($data);
    } catch (Throwable $e) {
        error_log('json_response encode error: ' . $e->getMessage());
        http_response_code(500);
        echo encode_json(['error' => 'encode_failed', 'message' => 'Response encoding failed']);
    }
    exit;
}

function read_json_body() {
    $raw = file_get_contents('php://input');
    if (!$raw) return null;
    $decoded = json_decode($raw, true);
    return $decoded;
}

function ensure_table() {
    $sql = "CREATE TABLE IF NOT EXISTS data_store (
        k VARCHAR(64) PRIMARY KEY,
        payload LONGTEXT NOT NULL
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci";
    db()->exec($sql);
}

function load_seed_file(string $name) {
    $file = __DIR__ . '/../assets/data/' . $name . '.json';
    if (!file_exists($file)) return null;
    $json = json_decode(file_get_contents($file), true);
    return $json ?? null;
}

function set_data(string $key, $value) {
    ensure_table();
    $json = encode_json($value);
    $stmt = db()->prepare('INSERT INTO data_store (k, payload) VALUES (:k, :p) ON DUPLICATE KEY UPDATE payload = VALUES(payload)');
    $stmt->execute([':k' => $key, ':p' => $json]);
}

function get_data(string $key, $fallback = null) {
    ensure_table();
    $stmt = db()->prepare('SELECT payload FROM data_store WHERE k = :k LIMIT 1');
    $stmt->execute([':k' => $key]);
    $row = $stmt->fetch();
    if ($row && isset($row['payload'])) {
        $decoded = json_decode($row['payload'], true);
        if ($decoded !== null) return $decoded;
    }
    return $fallback;
}

function get_admin_record() {
    $cfg = app_config();
    $stored = get_data('admin', null);
    if ($stored && isset($stored['user'], $stored['password_hash'])) {
        return $stored;
    }
    $default = [
        'user' => $cfg['admin_default_user'] ?? 'admin',
        'password_hash' => password_hash($cfg['admin_default_password'] ?? 'changeme', PASSWORD_DEFAULT),
        'recovery_code' => $cfg['admin_default_recovery'] ?? '',
    ];
    set_data('admin', $default);
    return $default;
}

function save_admin_record(array $next) {
    set_data('admin', $next);
}

function require_admin() {
    if (!isset($_SESSION['admin_logged_in']) || $_SESSION['admin_logged_in'] !== true) {
        json_response(['error' => 'unauthorized'], 401);
    }
}

function bootstrap_content_defaults() {
    $content = get_data('content', null);
    if ($content !== null) return;
    $file = __DIR__ . '/../assets/data/content.json';
    if (file_exists($file)) {
        $json = json_decode(file_get_contents($file), true);
        if ($json !== null) {
            set_data('content', $json);
        }
    }
    $galleryFile = __DIR__ . '/../assets/data/gallery.json';
    if (file_exists($galleryFile) && get_data('gallery', null) === null) {
        $json = json_decode(file_get_contents($galleryFile), true);
        if ($json !== null) set_data('gallery', $json);
    }
    $videosFile = __DIR__ . '/../assets/data/videos.json';
    if (file_exists($videosFile) && get_data('videos', null) === null) {
        $json = json_decode(file_get_contents($videosFile), true);
        if ($json !== null) set_data('videos', $json);
    }
}
