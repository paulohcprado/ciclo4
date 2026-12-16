<?php
declare(strict_types=1);
require_once __DIR__ . '/storage.php';

function analytics_path(): string {
    return dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'analytics.json';
}

function read_analytics(): array {
    $path = analytics_path();
    if (!file_exists($path)) {
        return [
            'totalUniqueVisitors' => 0,
            'totalPageViews' => 0,
            'uniqueHashes' => [],
            'daily' => [],
            'updatedAt' => now_iso(),
        ];
    }
    $raw = file_get_contents($path);
    $decoded = $raw ? json_decode($raw, true) : null;
    if (!is_array($decoded)) {
        return [
            'totalUniqueVisitors' => 0,
            'totalPageViews' => 0,
            'uniqueHashes' => [],
            'daily' => [],
            'updatedAt' => now_iso(),
        ];
    }
    return $decoded;
}

function write_analytics_atomic(array $data): void {
    $dir = dirname(analytics_path());
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $data['updatedAt'] = now_iso();
    $path = analytics_path();
    $tmp = $path . '.' . getmypid() . '.' . uniqid('', true) . '.tmp';
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    if ($json !== false && file_put_contents($tmp, $json, LOCK_EX) !== false) {
        rename($tmp, $path);
    }
}

$method = $_SERVER['REQUEST_METHOD'];
$today = gmdate('Y-m-d');
$data = read_analytics();

if ($method === 'POST') {
    $body = get_json_body();
    $clientVisitorId = trim((string) ($body['visitorId'] ?? ''));
    $ip = (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $ua = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');

    // Privacy by Design: hash irreversível (nunca grava IP ou User-Agent em texto)
    $rawIdentity = $clientVisitorId !== '' ? $clientVisitorId : ($ip . '|' . $ua);
    $visitorHash = hash('sha256', 'ciclo4-salt-v1|' . $rawIdentity);

    if (!isset($data['uniqueHashes']) || !is_array($data['uniqueHashes'])) {
        $data['uniqueHashes'] = [];
    }
    if (!in_array($visitorHash, $data['uniqueHashes'], true)) {
        $data['uniqueHashes'][] = $visitorHash;
        $data['totalUniqueVisitors'] = count($data['uniqueHashes']);
    }

    $data['totalPageViews'] = (int) ($data['totalPageViews'] ?? 0) + 1;

    if (!isset($data['daily'][$today]) || !is_array($data['daily'][$today])) {
        $data['daily'][$today] = [
            'uniqueVisitors' => 0,
            'pageViews' => 0,
            'hashes' => [],
        ];
    }
    if (!in_array($visitorHash, $data['daily'][$today]['hashes'], true)) {
        $data['daily'][$today]['hashes'][] = $visitorHash;
        $data['daily'][$today]['uniqueVisitors'] = count($data['daily'][$today]['hashes']);
    }
    $data['daily'][$today]['pageViews'] = (int) $data['daily'][$today]['pageViews'] + 1;

    write_analytics_atomic($data);
}

$todayStats = $data['daily'][$today] ?? ['uniqueVisitors' => 0, 'pageViews' => 0];

json_ok([
    'totalUniqueVisitors' => (int) ($data['totalUniqueVisitors'] ?? 0),
    'todayUniqueVisitors' => (int) ($todayStats['uniqueVisitors'] ?? 0),
    'totalPageViews' => (int) ($data['totalPageViews'] ?? 0),
]);
