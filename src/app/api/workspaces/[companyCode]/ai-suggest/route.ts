import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { calculateCycleRanking } from "@/lib/scoring";
import { getActiveCycle, readWorkspace } from "@/lib/storage";
import { Initiative } from "@/lib/types";

interface SuggestedPdsa {
  week1Summary: string;
  week2MvpDesign: string;
  week3Execution: string;
  week4Monitoring: string;
  source: "gemini" | "benchmark-engine";
}

function detectDomainInsights(story: string, challengeText: string) {
  const combined = `${story} ${challengeText}`.toLowerCase();

  if (
    /fila|caixa|atendimento|balc[aã]o|espera|recep[cç][aã]o|cl[ií]nica|consulta/.test(
      combined
    )
  ) {
    return {
      sectorHint: "atendimento presencial e fluxo de clientes",
      mvpTool:
        "protocolo expresso com triagem rápida ou QR Code Pix/agendamento em folha impressa ou WhatsApp",
      executionMetric:
        "cronometrar o tempo médio de espera em 2 horários de pico por dia e anotar desistências",
    };
  }

  if (/delivery|entrega|whatsapp|pedido|ifood|encomenda|frete/.test(combined)) {
    return {
      sectorHint: "pedidos digitais e logística de entrega",
      mvpTool:
        "mensagem-padrão com cardápio/catálogo enxuto + checklist de conferência antes da saída do pedido",
      executionMetric:
        "registrar percentual de pedidos entregues sem erro e tempo total do pedido até a porta do cliente",
    };
  }

  if (/estoque|desperd[ií]cio|sobra|compra|insumo|produ[cç][aã]o|forno/.test(combined)) {
    return {
      sectorHint: "gestão de estoque, compras e redução de perdas",
      mvpTool:
        "planilha visual ou quadro de contagem diária dos 10 itens críticos + oferta relâmpago de fim de turno",
      executionMetric:
        "pesar ou contar as sobras e rupturas ao final de cada dia comparando com a média da semana anterior",
    };
  }

  if (/venda|or[cç]amento|cliente|fidelidade|marketing|proposta|lead/.test(combined)) {
    return {
      sectorHint: "conversão comercial e retenção de clientes",
      mvpTool:
        "roteiro de abordagem simples de 3 passos + acompanhamento ativo em 48h via WhatsApp",
      executionMetric:
        "medir taxa de resposta, orçamentos fechados e recompra ao longo de 7 dias úteis",
    };
  }

  return {
    sectorHint: "eficiência operacional em PMEs",
    mvpTool:
      "fluxo piloto manual de baixo custo (checklist, formulário simples ou WhatsApp) sem depender de software complexo",
    executionMetric:
      "comparar tempo gasto, retrabalho e percepção de satisfação antes e depois do teste de 5 dias",
  };
}

function buildGenericBenchmarkSuggestion(params: {
  companyName: string;
  companyStory: string;
  winner: Initiative | null;
  initiativesCount: number;
  votersCount: number;
}): SuggestedPdsa {
  const story = params.companyStory.trim();
  const winnerText = params.winner?.howCanWe ?? "a iniciativa prioritária do ciclo";
  const whoActs = params.winner?.whoActs ?? "o time responsável";
  const forWhom = params.winner?.forWhom ?? "os clientes e a operação";
  const when = params.winner?.when ?? "nos horários de maior movimento";
  const expectedResult =
    params.winner?.expectedResult ??
    "reduzir gargalos operacionais com baixo custo e retorno rápido";

  const domain = detectDomainInsights(story, winnerText);
  const storyExcerpt = story
    ? `Contexto considerado (${params.companyName}): ${story.slice(0, 180)}${
        story.length > 180 ? "..." : ""
      }`
    : `Contexto base de PMEs em ${domain.sectorHint}.`;

  return {
    week1Summary: `${storyExcerpt} Foram mapeadas ${params.initiativesCount} iniciativas e ${params.votersCount} voto(s) priorizaram "${winnerText}", focando em ${forWhom}.`,
    week2MvpDesign: `Com base em boas práticas de ${domain.sectorHint}, estruturar um MVP de baixo custo: implementar ${domain.mvpTool}. Definir responsável (${whoActs}) e preparar o material de teste em até 3 dias sem alterar o sistema atual.`,
    week3Execution: `Rodar o teste piloto em ambiente real (${when}) com acompanhamento diário de ${whoActs}. Anotar em uma folha simples ou grupo interno o que funcionou bem, dúvidas dos envolvidos e qualquer gargalo inesperado.`,
    week4Monitoring: `Como medir o que foi idealizado: comparar os dados antes e depois da meta ("${expectedResult}") usando o indicador prático: ${domain.executionMetric}. Compartilhar esse monitoramento completo com todos os participantes do Ciclo4 para decidirem juntos se escalam, ajustam ou descartam.`,
    source: "benchmark-engine",
  };
}

async function tryGeminiSuggestion(params: {
  companyName: string;
  companyStory: string;
  winner: Initiative | null;
}): Promise<SuggestedPdsa | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = [
    "Você é um consultor sênior de PMEs especialista em ciclos PDSA/PDCA de 4 semanas.",
    `Empresa: ${params.companyName}`,
    `História e contexto relatado pelo facilitador: ${params.companyStory || "Não informado (use conhecimento genérico de PMEs)."}`,
    params.winner
      ? `Iniciativa vencedora: ${params.winner.howCanWe} | Para quem: ${params.winner.forWhom} | Responsável: ${params.winner.whoActs} | Quando: ${params.winner.when} | Resultado esperado: ${params.winner.expectedResult}`
      : "Ainda não há iniciativa vencedora definida.",
    "Retorne APENAS um JSON válido com exatamente as 4 chaves em Português (PT-BR), com textos práticos, diretos e acionáveis em 2 a 3 frases cada:",
    '{"week1Summary":"...","week2MvpDesign":"...","week3Execution":"...","week4Monitoring":"..."}',
  ].join("\n");

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.5,
          },
        }),
      }
    );

    if (!response.ok) return null;
    const data = await response.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = JSON.parse(rawText);

    if (
      typeof parsed.week1Summary === "string" &&
      typeof parsed.week2MvpDesign === "string" &&
      typeof parsed.week3Execution === "string" &&
      typeof parsed.week4Monitoring === "string"
    ) {
      return {
        week1Summary: parsed.week1Summary,
        week2MvpDesign: parsed.week2MvpDesign,
        week3Execution: parsed.week3Execution,
        week4Monitoring: parsed.week4Monitoring,
        source: "gemini",
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ companyCode: string }> }
) {
  try {
    const { companyCode } = await context.params;
    const body = await request.json().catch(() => ({}));
    const companyStory = String(body.companyStory ?? "");

    const workspace = await readWorkspace(companyCode);
    if (!workspace) {
      return NextResponse.json(
        { error: "Empresa não encontrada." },
        { status: 404 }
      );
    }

    const cycle = getActiveCycle(workspace);
    const ranking = calculateCycleRanking(cycle, workspace.participants);
    const winner = ranking.winner?.initiative ?? null;

    const geminiResult = await tryGeminiSuggestion({
      companyName: workspace.companyName,
      companyStory,
      winner,
    });

    if (geminiResult) {
      return NextResponse.json(geminiResult);
    }

    const fallback = buildGenericBenchmarkSuggestion({
      companyName: workspace.companyName,
      companyStory,
      winner,
      initiativesCount: cycle.initiatives.length,
      votersCount: ranking.finalizedVotersCount,
    });

    return NextResponse.json(fallback);
  } catch (error) {
    return handleApiError(error);
  }
}
