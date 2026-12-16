<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

const PRIME_WEIGHTS = [2, 3, 5, 7, 11];
const MIN_INITIATIVES_FOR_VOTING = 7;

function json_error(string $message, int $status = 400): never {
    http_response_code($status);
    echo json_encode(['error' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

function json_ok(array $data): never {
    http_response_code(200);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function get_json_body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function workspaces_dir(): string {
    return dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'workspaces';
}

function sanitize_company_code(string $raw): string {
    $s = mb_strtolower(trim($raw), 'UTF-8');
    $s = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s) ?: $s;
    $s = preg_replace('/[^a-z0-9-]+/', '-', $s) ?? '';
    $s = trim($s, '-');
    if (!preg_match('/^[a-z0-9-]{2,40}$/', $s)) {
        json_error('O código da empresa deve ter entre 2 e 40 caracteres (letras, números ou hífen).', 400);
    }
    return $s;
}

function validate_pin(string $pin): string {
    $cleaned = trim($pin);
    if (!preg_match('/^\d{4}$/', $cleaned)) {
        json_error('O PIN deve conter exatamente 4 dígitos numéricos.', 400);
    }
    return $cleaned;
}

function workspace_path(string $companyCode): string {
    $safe = sanitize_company_code($companyCode);
    return workspaces_dir() . DIRECTORY_SEPARATOR . $safe . '.json';
}

function create_id(string $prefix): string {
    return $prefix . '-' . base_convert((string) time(), 10, 36) . '-' . substr(bin2hex(random_bytes(4)), 0, 5);
}

function now_iso(): string {
    return gmdate('Y-m-d\TH:i:s.000\Z');
}

function read_workspace(string $companyCode): ?array {
    $path = workspace_path($companyCode);
    if (!file_exists($path)) {
        return null;
    }
    $raw = file_get_contents($path);
    if ($raw === false) {
        json_error('Não foi possível ler os dados da empresa.', 500);
    }
    $ws = json_decode($raw, true);
    if (!is_array($ws) || !isset($ws['cycles']) || !is_array($ws['cycles'])) {
        json_error('Estrutura de workspace inválida.', 500);
    }
    foreach ($ws['participants'] as &$p) {
        if (!isset($p['role']) || ($p['role'] !== 'facilitator' && $p['role'] !== 'participant')) {
            $p['role'] = 'participant';
        }
    }
    foreach ($ws['cycles'] as &$c) {
        if (!isset($c['votingMode']) || ($c['votingMode'] !== 'open' && $c['votingMode'] !== 'anonymous')) {
            $c['votingMode'] = 'open';
        }
    }
    return $ws;
}

function write_workspace_atomic(array $workspace): array {
    $dir = workspaces_dir();
    if (!is_dir($dir)) {
        if (!mkdir($dir, 0755, true) && !is_dir($dir)) {
            json_error('Não foi possível criar o diretório de dados.', 500);
        }
    }
    $workspace['updatedAt'] = now_iso();
    $path = workspace_path((string) $workspace['companyCode']);
    $tmp = $path . '.' . getmypid() . '.' . uniqid('', true) . '.tmp';
    $json = json_encode($workspace, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false || file_put_contents($tmp, $json, LOCK_EX) === false) {
        json_error('Erro ao gravar dados da empresa.', 500);
    }
    if (!rename($tmp, $path)) {
        @unlink($tmp);
        json_error('Erro ao finalizar gravação atômica.', 500);
    }
    return $workspace;
}

function sanitize_workspace_for_client(array $workspace): array {
    unset($workspace['pin']);
    return $workspace;
}

function get_active_cycle_index(array $workspace): int {
    $target = (int) ($workspace['currentCycleNumber'] ?? 1);
    foreach ($workspace['cycles'] as $idx => $cycle) {
        if ((int) ($cycle['cycleNumber'] ?? 0) === $target) {
            return (int) $idx;
        }
    }
    json_error('Ciclo ativo não encontrado.', 404);
}
