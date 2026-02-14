<?php
require_once __DIR__ . '/util.php';
bootstrap_content_defaults();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $data = get_data('gallery', null);

    $needsSeed = !is_array($data) || count($data) === 0;
    if (!$needsSeed && is_array($data)) {
        $allEmpty = true;
        $hasLegacy = false;
        foreach ($data as $item) {
            $src = isset($item['src']) ? trim((string)$item['src']) : '';
            if ($src !== '') $allEmpty = false;
            if ($src !== '' && !preg_match('~^media/(images|uploads)/~i', $src)) {
                $hasLegacy = true;
            }
        }
        if ($allEmpty || $hasLegacy) $needsSeed = true;
    }

    if ($needsSeed) {
        $seed = load_seed_file('gallery');
        if (is_array($seed) && count($seed) > 0) {
            set_data('gallery', $seed);
            $data = $seed;
        } else {
            $data = [];
        }
    }

    json_response($data, 200);
}

if ($method === 'POST') {
    require_admin();
    $body = read_json_body();
    if (!is_array($body)) {
        json_response(['error' => 'gallery must be an array'], 400);
    }
    set_data('gallery', $body);
    json_response(['ok' => true]);
}

json_response(['error' => 'method not allowed'], 405);
