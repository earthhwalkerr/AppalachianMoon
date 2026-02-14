<?php
$__db = null;
$__config = null;

function app_config() {
    global $__config;
    if ($__config === null) {
        $__config = require __DIR__ . '/config.php';
    }
    return $__config;
}

function db() {
    global $__db;
    if ($__db !== null) return $__db;
    $cfg = app_config();
    $dsn = 'mysql:host=' . $cfg['db_host'] . ';dbname=' . $cfg['db_name'] . ';charset=utf8mb4';
    $opt = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    $__db = new PDO($dsn, $cfg['db_user'], $cfg['db_pass'], $opt);
    return $__db;
}
