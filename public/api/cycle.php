<?php
declare(strict_types=1);
require_once __DIR__ . '/storage.php';

$companyCode = (string) ($_GET['companyCode'] ?? '');
$workspace = read_workspace($companyCode);
if ($workspace === null) {
    json_error('Empresa não encontrada.', 404);
}

$cycleIdx = get_active_cycle_index($workspace);
$method = $_SERVER['REQUEST_METHOD'];
$body = get_json_body();

if ($method === 'PATCH') {
    if (isset($body['votingMode'])) {
        $participantId = (string) ($body['participantId'] ?? '');
        $isFacilitator = false;
        foreach ($workspace['participants'] as $p) {
            if ((string) ($p['id'] ?? '') === $participantId && ($p['role'] ?? '') === 'facilitator') {
                $isFacilitator = true;
                break;
            }
        }
        if (!$isFacilitator) {
            json_error('Apenas o Facilitador pode alterar entre votação aberta e anônima.', 403);
        }
        $mode = (string) $body['votingMode'];
        if ($mode !== 'open' && $mode !== 'anonymous') {
            json_error('Modo de votação inválido.', 400);
        }
        $workspace['cycles'][$cycleIdx]['votingMode'] = $mode;
        $saved = write_workspace_atomic($workspace);
        json_ok(['workspace' => sanitize_workspace_for_client($saved)]);
    }

    if (isset($body['tiedInitiativeIds']) && is_array($body['tiedInitiativeIds'])) {
        $validIds = [];
        foreach ($workspace['cycles'][$cycleIdx]['initiatives'] as $init) {
            $validIds[(string) $init['id']] = true;
        }
        $filtered = array_values(array_filter(
            array_map('strval', $body['tiedInitiativeIds']),
            fn(string $id) => isset($validIds[$id])
        ));
        if (count($filtered) < 2) {
            json_error('São necessárias pelo menos 2 iniciativas empatadas.', 400);
        }
        $workspace['cycles'][$cycleIdx]['tieBreakerInitiativeIds'] = $filtered;
        $workspace['cycles'][$cycleIdx]['tieBreakerVotes'] = [];
        $saved = write_workspace_atomic($workspace);
        json_ok(['workspace' => sanitize_workspace_for_client($saved)]);
    }

    if (isset($body['nextInitiativeId'])) {
        $nextId = (string) $body['nextInitiativeId'];
        $found = false;
        foreach ($workspace['cycles'][$cycleIdx]['initiatives'] as &$init) {
            if ((string) ($init['id'] ?? '') === $nextId) {
                $found = true;
                if (!isset($init['kanbanStatus']) || $init['kanbanStatus'] === 'todo') {
                    $init['kanbanStatus'] = 'in_progress';
                }
                break;
            }
        }
        if (!$found) {
            json_error('Próxima iniciativa não encontrada.', 404);
        }
        $workspace['cycles'][$cycleIdx]['winningInitiativeId'] = $nextId;
        $saved = write_workspace_atomic($workspace);
        json_ok(['workspace' => sanitize_workspace_for_client($saved)]);
    }

    $pdsa = is_array($body['pdsaTracking'] ?? null) ? $body['pdsaTracking'] : [];
    $existingPdsa = $workspace['cycles'][$cycleIdx]['pdsaTracking'] ?? [];

    $workspace['cycles'][$cycleIdx]['pdsaTracking'] = [
        'companyStory' => (string) ($pdsa['companyStory'] ?? ($existingPdsa['companyStory'] ?? '')),
        'week1Summary' => (string) ($pdsa['week1Summary'] ?? ''),
        'week2MvpDesign' => (string) ($pdsa['week2MvpDesign'] ?? ''),
        'week3Execution' => (string) ($pdsa['week3Execution'] ?? ''),
        'week4Monitoring' => (string) ($pdsa['week4Monitoring'] ?? ''),
        'week4Decision' => (string) ($pdsa['week4Decision'] ?? 'pending'),
    ];

    if (array_key_exists('winningInitiativeId', $body)) {
        $workspace['cycles'][$cycleIdx]['winningInitiativeId'] = $body['winningInitiativeId'];
    }
    if (in_array($workspace['cycles'][$cycleIdx]['status'], ['voting', 'ideation'], true)) {
        $workspace['cycles'][$cycleIdx]['status'] = 'pdsa';
    }

    $saved = write_workspace_atomic($workspace);
    json_ok(['workspace' => sanitize_workspace_for_client($saved)]);
}

if ($method === 'POST') {
    $now = now_iso();
    $workspace['cycles'][$cycleIdx]['status'] = 'completed';
    $workspace['cycles'][$cycleIdx]['closedAt'] = $now;
    if (!empty($body['winningInitiativeId'])) {
        $workspace['cycles'][$cycleIdx]['winningInitiativeId'] = (string) $body['winningInitiativeId'];
    }

    $nextNumber = (int) $workspace['currentCycleNumber'] + 1;
    $workspace['currentCycleNumber'] = $nextNumber;
    $prevStory = (string) ($workspace['cycles'][$cycleIdx]['pdsaTracking']['companyStory'] ?? '');
    $prevMode = (string) ($workspace['cycles'][$cycleIdx]['votingMode'] ?? 'open');

    $workspace['cycles'][] = [
        'cycleNumber' => $nextNumber,
        'status' => 'ideation',
        'votingMode' => $prevMode,
        'startedAt' => $now,
        'closedAt' => null,
        'winningInitiativeId' => null,
        'initiatives' => [],
        'votes' => [],
        'pdsaTracking' => [
            'companyStory' => $prevStory,
            'week1Summary' => '',
            'week2MvpDesign' => '',
            'week3Execution' => '',
            'week4Monitoring' => '',
            'week4Decision' => 'pending',
        ],
    ];

    $saved = write_workspace_atomic($workspace);
    json_ok(['workspace' => sanitize_workspace_for_client($saved)]);
}

json_error('Método não permitido.', 405);
