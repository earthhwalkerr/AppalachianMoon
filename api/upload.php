<?php
require_once __DIR__ . '/util.php';
require_admin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'method not allowed'], 405);
}

if (!isset($_FILES['file'])) {
    json_response(['error' => 'missing file'], 400);
}

$file = $_FILES['file'];
if (!is_uploaded_file($file['tmp_name'])) {
    json_response(['error' => 'invalid upload'], 400);
}

// Size validation (200MB global cap)
$maxBytes = 200 * 1024 * 1024;
if ($file['size'] > $maxBytes) {
    json_response(['error' => 'file too large (max 200MB)'], 400);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($file['tmp_name']);

$allowed = [
    // Images
    'image/png' => ['ext' => 'png', 'dir' => 'images'],
    'image/jpeg' => ['ext' => 'jpg', 'dir' => 'images'],
    'image/jpg' => ['ext' => 'jpg', 'dir' => 'images'],
    'image/webp' => ['ext' => 'webp', 'dir' => 'images'],
    'image/gif' => ['ext' => 'gif', 'dir' => 'images'],
    // Video
    'video/mp4' => ['ext' => 'mp4', 'dir' => 'video'],
    'video/quicktime' => ['ext' => 'mov', 'dir' => 'video'],
    'video/webm' => ['ext' => 'webm', 'dir' => 'video'],
    'video/ogg' => ['ext' => 'ogv', 'dir' => 'video'],
    // Audio
    'audio/mpeg' => ['ext' => 'mp3', 'dir' => 'audio'],
    'audio/mp4' => ['ext' => 'm4a', 'dir' => 'audio'],
    'audio/x-m4a' => ['ext' => 'm4a', 'dir' => 'audio'],
    'audio/wav' => ['ext' => 'wav', 'dir' => 'audio'],
    'audio/x-wav' => ['ext' => 'wav', 'dir' => 'audio'],
    'audio/vnd.wave' => ['ext' => 'wav', 'dir' => 'audio'],
    'audio/flac' => ['ext' => 'flac', 'dir' => 'audio'],
    'audio/aac' => ['ext' => 'aac', 'dir' => 'audio'],
    // Docs
    'application/pdf' => ['ext' => 'pdf', 'dir' => 'docs'],
    'application/zip' => ['ext' => 'zip', 'dir' => 'docs'],
];

if (!isset($allowed[$mime])) {
    json_response(['error' => 'unsupported file type'], 400);
}

$meta = $allowed[$mime];
$ext = $meta['ext'];
$targetDir = $meta['dir'];

$base = bin2hex(random_bytes(8));
$filename = $base . '.' . $ext;
$destDir = realpath(__DIR__ . '/..') . '/media/' . $targetDir;
if (!is_dir($destDir)) {
    mkdir($destDir, 0755, true);
}

$destPath = $destDir . '/' . $filename;
if (!move_uploaded_file($file['tmp_name'], $destPath)) {
    json_response(['error' => 'failed to save file'], 500);
}

$urlPath = '/media/' . $targetDir . '/' . $filename;
json_response(['ok' => true, 'url' => $urlPath]);
