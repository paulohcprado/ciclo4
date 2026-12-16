<?php
declare(strict_types=1);
require_once __DIR__ . '/storage.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_error('Método não permitido.', 405);
}

$body = get_json_body();
$safeCode = sanitize_company_code((string) ($body['companyCode'] ?? ''));
$validPin = validate_pin((string) ($body['pin'] ?? ''));
$participantName = trim((string) ($body['participantName'] ?? ''));
$participantArea = isset($body['participantArea']) && trim((string) $body['participantArea']) !== ''
    ? trim((string) $body['participantArea'])
    : null;
$requestedRole = (($body['participantRole'] ?? '') === 'facilitator') ? 'facilitator' : 'participant';

if (mb_strlen($participantName, 'UTF-8') < 2) {
    json_error('Informe o nome do participante (mínimo 2 letras).', 400);
}

$existing = read_workspace($safeCode);
$now = now_iso();

if ($existing !== null) {
    if ((string) ($existing['pin'] ?? '') !== $validPin) {
        json_error('PIN incorreto para esta empresa.', 401);
    }

    $foundIndex = null;
    foreach ($existing['participants'] as $idx => $p) {
        if (mb_strtolower((string) $p['name'], 'UTF-8') === mb_strtolower($participantName, 'UTF-8')) {
            $foundIndex = $idx;
            break;
        }
    }

    if ($foundIndex === null) {
        $participant = [
            'id' => create_id('part'),
            'name' => $participantName,
            'role' => $requestedRole,
            'joinedAt' => $now,
        ];
        if ($participantArea !== null) {
            $participant['area'] = $participantArea;
        }
        $existing['participants'][] = $participant;
    } else {
        if ($participantArea !== null) {
            $existing['participants'][$foundIndex]['area'] = $participantArea;
        }
        if (isset($body['participantRole'])) {
            $existing['participants'][$foundIndex]['role'] = $requestedRole;
        }
        $participant = $existing['participants'][$foundIndex];
    }

    $saved = write_workspace_atomic($existing);
    json_ok([
        'workspace' => sanitize_workspace_for_client($saved),
        'participant' => $participant,
        'isNewWorkspace' => false,
    ]);
}

$participant = [
    'id' => create_id('part'),
    'name' => $participantName,
    'role' => isset($body['participantRole']) ? $requestedRole : 'facilitator',
    'joinedAt' => $now,
];
if ($participantArea !== null) {
    $participant['area'] = $participantArea;
}

$companyName = isset($body['companyName']) && trim((string) $body['companyName']) !== ''
    ? trim((string) $body['companyName'])
    : ucwords(str_replace('-', ' ', $safeCode));

$newWorkspace = [
    'companyCode' => $safeCode,
    'companyName' => $companyName,
    'pin' => $validPin,
    'createdAt' => $now,
    'updatedAt' => $now,
    'currentCycleNumber' => 1,
    'participants' => [$participant],
    'cycles' => [[
        'cycleNumber' => 1,
        'status' => 'ideation',
        'votingMode' => 'open',
        'startedAt' => $now,
        'closedAt' => null,
        'winningInitiativeId' => null,
        'initiatives' => [],
        'votes' => [],
        'pdsaTracking' => [
            'companyStory' => '',
            'week1Summary' => '',
            'week2MvpDesign' => '',
            'week3Execution' => '',
            'week4Monitoring' => '',
            'week4Decision' => 'pending',
        ],
    ]],
];

$saved = write_workspace_atomic($newWorkspace);
json_ok([
    'workspace' => sanitize_workspace_for_client($saved),
    'participant' => $participant,
    'isNewWorkspace' => true,
]);
