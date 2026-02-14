<?php
require_once __DIR__ . '/../util.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$admin = get_admin_record();

if ($method === 'GET') {
    require_admin();
    json_response(['user' => $admin['user'], 'hasRecovery' => !empty($admin['recovery_code'])]);
}

if ($method === 'POST') {
    require_admin();
    $body = read_json_body();
    if (!is_array($body)) {
        json_response(['error' => 'invalid body'], 400);
    }
    $user = trim($body['user'] ?? '');
    $password = $body['password'] ?? '';
    $recovery = $body['recoveryCode'] ?? null;
    if ($user === '') {
        json_response(['error' => 'user is required'], 400);
    }
    $next = $admin;
    $next['user'] = $user;
    if (is_string($password) && $password !== '') {
        $next['password_hash'] = password_hash($password, PASSWORD_DEFAULT);
    }
    if ($recovery !== null) {
        $recovery = trim((string)$recovery);
        $next['recovery_code'] = $recovery !== '' ? $recovery : '';
    }
    save_admin_record($next);
    json_response(['ok' => true]);
}

json_response(['error' => 'method not allowed'], 405);
