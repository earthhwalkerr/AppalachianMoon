<?php
require_once __DIR__ . '/util.php';
bootstrap_content_defaults();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $data = get_data('videos', null);

    $needsSeed = !is_array($data) || count($data) === 0;
    if (!$needsSeed && is_array($data)) {
        $hasLegacy = false;
        foreach ($data as $item) {
            $url = isset($item['url']) ? trim((string)$item['url']) : '';
            if ($url !== '' && !preg_match('~^(https?://|media/(video|uploads|audio)/)~i', $url)) {
                $hasLegacy = true;
                break;
            }
        }
        if ($hasLegacy) $needsSeed = true;
    }

    if ($needsSeed) {
        $seed = load_seed_file('videos');
        if (is_array($seed) && count($seed) > 0) {
            set_data('videos', $seed);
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
        json_response(['error' => 'videos must be an array'], 400);
    }
    set_data('videos', $body);
    json_response(['ok' => true]);
}

json_response(['error' => 'method not allowed'], 405);
