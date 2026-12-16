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

if ($method === 'POST') {
    $body = get_json_body();
    $fields = [
        'howCanWe' => trim((string) ($body['howCanWe'] ?? '')),
        'forWhom' => trim((string) ($body['forWhom'] ?? '')),
        'whoActs' => trim((string) ($body['whoActs'] ?? '')),
        'when' => trim((string) ($body['when'] ?? '')),
        'expectedResult' => trim((string) ($body['expectedResult'] ?? '')),
    ];

    foreach ($fields as $val) {
        if ($val === '') {
            json_error('Todos os 5 campos da iniciativa são obrigatórios.', 400);
        }
    }

    $workspace['cycles'][$cycleIdx]['initiatives'][] = array_merge(
        ['id' => create_id('init')],
        $fields,
        [
            'kanbanStatus' => 'todo',
            'createdByParticipantId' => (string) ($body['participantId'] ?? ''),
            'createdAt' => now_iso(),
        ]
    );

    if (
        count($workspace['cycles'][$cycleIdx]['initiatives']) >= MIN_INITIATIVES_FOR_VOTING &&
        $workspace['cycles'][$cycleIdx]['status'] === 'ideation'
    ) {
        $workspace['cycles'][$cycleIdx]['status'] = 'voting';
    }

    $saved = write_workspace_atomic($workspace);
    json_ok(['workspace' => sanitize_workspace_for_client($saved)]);
}

if ($method === 'PATCH') {
    $body = get_json_body();
    $initiativeId = (string) ($body['initiativeId'] ?? '');
    $found = false;

    foreach ($workspace['cycles'][$cycleIdx]['initiatives'] as &$init) {
        if ((string) ($init['id'] ?? '') === $initiativeId) {
            $found = true;
            foreach (['howCanWe', 'forWhom', 'whoActs', 'when', 'expectedResult'] as $field) {
                if (isset($body[$field])) {
                    $v = trim((string) $body[$field]);
                    if ($v === '') {
                        json_error("O campo {$field} é obrigatório.", 400);
                    }
                    $init[$field] = $v;
                }
            }
            if (isset($body['kanbanStatus'])) {
                $status = (string) $body['kanbanStatus'];
                if (!in_array($status, ['todo', 'in_progress', 'testing', 'done'], true)) {
                    json_error('Status Kanban inválido.', 400);
                }
                $currentStatus = (string) ($init['kanbanStatus'] ?? 'todo');
                $activeOther = false;
                foreach ($workspace['cycles'][$cycleIdx]['initiatives'] as $other) {
                    if ((string) ($other['id'] ?? '') !== $initiativeId) {
                        $os = (string) ($other['kanbanStatus'] ?? 'todo');
                        if ($os === 'in_progress' || $os === 'testing') {
                            $activeOther = true;
                            break;
                        }
                    }
                }
                if ($activeOther && in_array($status, ['in_progress', 'testing', 'todo'], true)) {
                    json_error('Já existe uma iniciativa em Andamento ou em Teste. Conclua, cancele, pause ou congele a atual antes de mover outra.', 409);
                }
                if (in_array($currentStatus, ['in_progress', 'testing'], true) && $status === 'todo') {
                    json_error('Enquanto uma atividade estiver em Andamento ou em Teste, ela não pode voltar para A Fazer.', 409);
                }
                if ($status === 'done' && isset($body['earlyExitReason'])) {
                    $reason = trim((string) $body['earlyExitReason']);
                    if ($reason === '') {
                        json_error('Informe o motivo pelo qual a iniciativa foi cancelada, pausada ou congelada.', 400);
                    }
                    $init['earlyExitType'] = (string) ($body['earlyExitType'] ?? 'paused');
                    $init['earlyExitReason'] = $reason;
                } else {
                    unset($init['earlyExitType'], $init['earlyExitReason']);
                }
                $init['kanbanStatus'] = $status;
            }
            if (isset($body['raci']) && is_array($body['raci'])) {
                $resp = trim((string) ($body['raci']['responsible'] ?? ''));
                $acc = trim((string) ($body['raci']['accountable'] ?? ''));
                if ($resp === '' || $acc === '') {
                    json_error('Na Matriz RACI, informe pelo menos o Responsável (Execução) e o Único Dono (Autoridade).', 400);
                }
                $init['raci'] = [
                    'responsible' => $resp,
                    'accountable' => $acc,
                    'consulted' => trim((string) ($body['raci']['consulted'] ?? '')),
                    'informed' => trim((string) ($body['raci']['informed'] ?? '')),
                ];
            }
            if (isset($body['priorityJustification'])) {
                $just = trim((string) $body['priorityJustification']);
                if ($just === '') {
                    json_error('Informe a justificativa para priorizar esta iniciativa.', 400);
                }
                $init['priorityJustification'] = $just;
            }
            break;
        }
    }

    if (!$found) {
        json_error('Iniciativa não encontrada.', 404);
    }

    $saved = write_workspace_atomic($workspace);
    json_ok(['workspace' => sanitize_workspace_for_client($saved)]);
}

if ($method === 'DELETE') {
    $initiativeId = (string) ($_GET['initiativeId'] ?? '');
    $before = count($workspace['cycles'][$cycleIdx]['initiatives']);

    $workspace['cycles'][$cycleIdx]['initiatives'] = array_values(array_filter(
        $workspace['cycles'][$cycleIdx]['initiatives'],
        fn(array $i) => (string) ($i['id'] ?? '') !== $initiativeId
    ));

    if (count($workspace['cycles'][$cycleIdx]['initiatives']) === $before) {
        json_error('Iniciativa não encontrada.', 404);
    }

    foreach ($workspace['cycles'][$cycleIdx]['votes'] as &$vote) {
        $vote['allocations'] = array_values(array_filter(
            $vote['allocations'] ?? [],
            fn(array $a) => (string) ($a['initiativeId'] ?? '') !== $initiativeId
        ));
        if (count($vote['allocations']) !== 5) {
            $vote['isDraft'] = true;
        }
    }

    if (count($workspace['cycles'][$cycleIdx]['initiatives']) < MIN_INITIATIVES_FOR_VOTING) {
        $workspace['cycles'][$cycleIdx]['status'] = 'ideation';
    }

    $saved = write_workspace_atomic($workspace);
    json_ok(['workspace' => sanitize_workspace_for_client($saved)]);
}

json_error('Método não permitido.', 405);
