<?php
require_once __DIR__ . '/util.php';
bootstrap_content_defaults();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $data = get_data('content', null);

    // Rehydrate from seed if missing or malformed
    $seed = load_seed_file('content');
    if (!is_array($data) && is_array($seed)) {
        set_data('content', $seed);
        $data = $seed;
    }

    // If heroImages missing/empty or using legacy paths, patch in from seed
    if (is_array($data)) {
        $changed = false;
        $seedHeroes = isset($seed['heroImages']) && is_array($seed['heroImages']) ? $seed['heroImages'] : [];

        $needsHero = !isset($data['heroImages']) || !is_array($data['heroImages']) || count($data['heroImages']) === 0;
        $legacyHero = false;
        if (!$needsHero) {
            foreach ($data['heroImages'] as $h) {
                $src = is_array($h) ? ($h['src'] ?? '') : (string)$h;
                if ($src && !preg_match('~^media/images/~i', $src)) {
                    $legacyHero = true;
                    break;
                }
            }
        }
        if (($needsHero || $legacyHero) && $seedHeroes) {
            $data['heroImages'] = $seedHeroes;
            $changed = true;
        }

        // Validate hero images exist; if none survive, fall back to seed
        if (isset($data['heroImages']) && is_array($data['heroImages'])) {
            $root = realpath(__DIR__ . '/..');
            $valid = array_values(array_filter($data['heroImages'], function ($h) use ($root) {
                $src = is_array($h) ? ($h['src'] ?? '') : (string)$h;
                if (!$src || !preg_match('~^media/images/~i', $src)) return false;
                $path = $root ? $root . DIRECTORY_SEPARATOR . str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $src) : null;
                return $path && file_exists($path);
            }));
            if (count($valid)) {
                $data['heroImages'] = array_map(function ($h) {
                    if (is_array($h)) {
                        return [
                            'src' => $h['src'] ?? '',
                            'posX' => $h['posX'] ?? 50,
                            'posY' => $h['posY'] ?? 50,
                            'scale' => $h['scale'] ?? 115,
                        ];
                    }
                    return [
                        'src' => (string)$h,
                        'posX' => 50,
                        'posY' => 50,
                        'scale' => 115,
                    ];
                }, $valid);
            } elseif ($seedHeroes) {
                $data['heroImages'] = $seedHeroes;
            }
            $changed = true;
        }

        // Ensure tracks seeded with audio files
        $needsTracks = !isset($data['tracks']) || !is_array($data['tracks']) || count($data['tracks']) === 0;
        if ($needsTracks && isset($seed['tracks']) && is_array($seed['tracks'])) {
            $data['tracks'] = $seed['tracks'];
            $changed = true;
        }

        if ($changed) {
            set_data('content', $data);
        }
    }

    if (!is_array($data)) $data = [];
    json_response($data, 200);
}

if ($method === 'POST') {
    require_admin();
    $body = read_json_body();
    if (!is_array($body)) {
        json_response(['error' => 'content must be an object'], 400);
    }
    set_data('content', $body);
    json_response(['ok' => true]);
}

json_response(['error' => 'method not allowed'], 405);
