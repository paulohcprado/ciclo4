<?php
declare(strict_types=1);
require_once __DIR__ . '/storage.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_error('Método não permitido.', 405);
}

$companyCode = (string) ($_GET['companyCode'] ?? '');
$workspace = read_workspace($companyCode);
if ($workspace === null) {
    json_error('Empresa não encontrada.', 404);
}

$body = get_json_body();
$participantId = (string) ($body['participantId'] ?? '');
$isDraft = (bool) ($body['isDraft'] ?? false);
$isTieBreaker = (bool) ($body['isTieBreaker'] ?? false);
$rawAllocations = is_array($body['allocations'] ?? null) ? $body['allocations'] : [];

$participantExists = false;
foreach ($workspace['participants'] as $p) {
    if ((string) ($p['id'] ?? '') === $participantId) {
        $participantExists = true;
        break;
    }
}
if (!$participantExists) {
    json_error('Participante não pertence a esta empresa.', 403);
}

$cycleIdx = get_active_cycle_index($workspace);
$cycle = &$workspace['cycles'][$cycleIdx];

if ($isTieBreaker) {
    $tiedIds = $cycle['tieBreakerInitiativeIds'] ?? [];
    if (count($tiedIds) < 2) {
        json_error('Não há votação de desempate aberta neste ciclo.', 400);
    }
    $validIds = array_flip($tiedIds);
    $requiredCount = min(count($tiedIds), count(PRIME_WEIGHTS));
} else {
    if (count($cycle['initiatives']) < MIN_INITIATIVES_FOR_VOTING) {
        json_error('A votação só é liberada com pelo menos 7 iniciativas cadastradas.', 400);
    }
    $validIds = [];
    foreach ($cycle['initiatives'] as $init) {
        $validIds[(string) $init['id']] = true;
    }
    $requiredCount = count(PRIME_WEIGHTS);
}

$usedWeights = [];
$usedInitiatives = [];
$allocations = [];

foreach ($rawAllocations as $item) {
    $initId = (string) ($item['initiativeId'] ?? '');
    $weight = (int) ($item['weight'] ?? 0);

    if (!in_array($weight, PRIME_WEIGHTS, true)) {
        json_error("Peso inválido ({$weight}). Use apenas 2, 3, 5, 7 ou 11.", 400);
    }
    if (isset($usedWeights[$weight])) {
        json_error("O peso primo {$weight} só pode ser usado uma única vez.", 400);
    }
    if (!isset($validIds[$initId])) {
        json_error('Iniciativa votada não é válida nesta votação.', 400);
    }
    if (isset($usedInitiatives[$initId])) {
        json_error('Cada iniciativa pode receber no máximo 1 ficha do mesmo participante.', 400);
    }

    $usedWeights[$weight] = true;
    $usedInitiatives[$initId] = true;
    $allocations[] = ['initiativeId' => $initId, 'weight' => $weight];
}

if (!$isDraft && count($allocations) !== $requiredCount) {
    json_error("Para finalizar o voto, aloque {$requiredCount} fichas primas distintas.", 400);
}

$record = [
    'participantId' => $participantId,
    'allocations' => $allocations,
    'isDraft' => $isDraft,
    'updatedAt' => now_iso(),
];

$targetKey = $isTieBreaker ? 'tieBreakerVotes' : 'votes';
if (!isset($cycle[$targetKey]) || !is_array($cycle[$targetKey])) {
    $cycle[$targetKey] = [];
}

$replaced = false;
foreach ($cycle[$targetKey] as $idx => $v) {
    if ((string) ($v['participantId'] ?? '') === $participantId) {
        $cycle[$targetKey][$idx] = $record;
        $replaced = true;
        break;
    }
}
if (!$replaced) {
    $cycle[$targetKey][] = $record;
}

$saved = write_workspace_atomic($workspace);
json_ok(['workspace' => sanitize_workspace_for_client($saved)]);
