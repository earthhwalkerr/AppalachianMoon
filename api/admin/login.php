<?php
require_once __DIR__ . '/../util.php';

$body = read_json_body();
if (!is_array($body)) $body = [];

$admin = get_admin_record();
$user = trim($body['user'] ?? '');
$pass = $body['password'] ?? '';
$recovery = trim($body['recoveryCode'] ?? '');

$ok = false;
if ($recovery !== '' && $admin['recovery_code']) {
    if (hash_equals($admin['recovery_code'], $recovery)) {
        $ok = true;
    }
}

if (!$ok && $user === $admin['user'] && is_string($pass) && password_verify($pass, $admin['password_hash'])) {
    $ok = true;
}

if ($ok) {
    $_SESSION['admin_logged_in'] = true;
    json_response(['ok' => true]);
}

json_response(['error' => 'invalid credentials'], 401);
