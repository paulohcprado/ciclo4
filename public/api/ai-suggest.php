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
$story = trim((string) ($body['companyStory'] ?? ''));
$cycleIdx = get_active_cycle_index($workspace);
$cycle = $workspace['cycles'][$cycleIdx];

// Identificar iniciativa vencedora atual pelos votos finalizados
$scores = [];
foreach ($cycle['initiatives'] as $init) {
    $scores[$init['id']] = 0;
}
$finalizedCount = 0;
foreach ($cycle['votes'] as $v) {
    if (!empty($v['isDraft'])) {
        continue;
    }
    $finalizedCount++;
    foreach ($v['allocations'] ?? [] as $a) {
        $id = (string) ($a['initiativeId'] ?? '');
        if (isset($scores[$id])) {
            $scores[$id] += (int) ($a['weight'] ?? 0);
        }
    }
}

$winner = null;
$bestScore = -1;
foreach ($cycle['initiatives'] as $init) {
    $s = $scores[$init['id']] ?? 0;
    if ($s > $bestScore) {
        $bestScore = $s;
        $winner = $init;
    }
}

$winnerText = $winner ? (string) $winner['howCanWe'] : 'a iniciativa prioritária do ciclo';
$whoActs = $winner ? (string) $winner['whoActs'] : 'o time responsável';
$forWhom = $winner ? (string) $winner['forWhom'] : 'os clientes e a operação';
$when = $winner ? (string) $winner['when'] : 'nos horários de maior movimento';
$expectedResult = $winner ? (string) $winner['expectedResult'] : 'reduzir gargalos com baixo custo e retorno rápido';

$combined = mb_strtolower($story . ' ' . $winnerText, 'UTF-8');

if (preg_match('/fila|caixa|atendimento|balc[aã]o|espera|recep[cç][aã]o|cl[ií]nica|consulta/u', $combined)) {
    $sector = 'atendimento presencial e fluxo de clientes';
    $mvpTool = 'protocolo expresso com triagem rápida ou QR Code Pix/agendamento em folha impressa ou WhatsApp';
    $metric = 'cronometrar o tempo médio de espera em 2 horários de pico por dia e anotar desistências';
} elseif (preg_match('/delivery|entrega|whatsapp|pedido|ifood|encomenda|frete/u', $combined)) {
    $sector = 'pedidos digitais e logística de entrega';
    $mvpTool = 'mensagem-padrão com catálogo enxuto + checklist de conferência antes da saída do pedido';
    $metric = 'registrar percentual de pedidos entregues sem erro e tempo total até o cliente';
} elseif (preg_match('/estoque|desperd[ií]cio|sobra|compra|insumo|produ[cç][aã]o|forno/u', $combined)) {
    $sector = 'gestão de estoque, compras e redução de perdas';
    $mvpTool = 'quadro visual de contagem diária dos 10 itens críticos + oferta relâmpago de fim de turno';
    $metric = 'pesar ou contar sobras e rupturas ao final de cada dia comparando com a semana anterior';
} else {
    $sector = 'eficiência operacional em PMEs';
    $mvpTool = 'fluxo piloto manual de baixo custo (checklist, formulário simples ou WhatsApp)';
    $metric = 'comparar tempo gasto, retrabalho e satisfação antes e depois do teste de 5 dias';
}

$companyName = (string) $workspace['companyName'];
$storyExcerpt = $story !== ''
    ? "Contexto considerado ({$companyName}): " . mb_substr($story, 0, 180, 'UTF-8') . (mb_strlen($story, 'UTF-8') > 180 ? '...' : '')
    : "Contexto base de PMEs em {$sector}.";

$initCount = count($cycle['initiatives']);

json_ok([
    'week1Summary' => "{$storyExcerpt} Foram mapeadas {$initCount} iniciativas e {$finalizedCount} voto(s) priorizaram \"{$winnerText}\", focando em {$forWhom}.",
    'week2MvpDesign' => "Com base em boas práticas de {$sector}, estruturar um MVP de baixo custo: implementar {$mvpTool}. Definir responsável ({$whoActs}) e preparar o material de teste em até 3 dias.",
    'week3Execution' => "Rodar o teste piloto em ambiente real ({$when}) com acompanhamento diário de {$whoActs}, anotando dúvidas, acertos e gargalos.",
    'week4Monitoring' => "Como medir o que foi idealizado: comparar os dados antes e depois da meta (\"{$expectedResult}\") usando o indicador: {$metric}. Compartilhar esse monitoramento completo com todos os participantes do Ciclo4 para decidirem juntos se escalam, ajustam ou descartam.",
    'source' => 'benchmark-engine',
]);
