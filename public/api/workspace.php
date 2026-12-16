<?php
declare(strict_types=1);
require_once __DIR__ . '/storage.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_error('Método não permitido.', 405);
}

$companyCode = (string) ($_GET['companyCode'] ?? '');
$workspace = read_workspace($companyCode);

if ($workspace === null) {
    json_error('Empresa não encontrada.', 404);
}

json_ok([
    'workspace' => sanitize_workspace_for_client($workspace),
]);
