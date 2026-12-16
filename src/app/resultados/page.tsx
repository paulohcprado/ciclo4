"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  Award,
  Bot,
  CheckCircle2,
  EyeOff,
  Flame,
  History,
  Mic,
  MicOff,
  PlayCircle,
  PlusCircle,
  Save,
  Sparkles,
  Trophy,
  Users,
  Vote,
} from "lucide-react";
import { apiUrl } from "@/lib/api-url";
import {
  fetchWorkspaceClient,
  patchCycleClient,
  startNextCycleClient,
} from "@/lib/workspace-client";
import { StepperHeader } from "@/components/StepperHeader";
import { calculateCycleRanking } from "@/lib/scoring";
import { getActiveSession } from "@/lib/session";
import {
  ActiveSession,
  PRIME_WEIGHTS,
  PdsaTracking,
  PrimeWeight,
  Week4Decision,
  Workspace,
} from "@/lib/types";

function getHeatmapCellStyle(weight: PrimeWeight | null): string {
  switch (weight) {
    case 2:
      return "bg-sky-100 text-sky-900 border-sky-200";
    case 3:
      return "bg-blue-200 text-blue-950 border-blue-300";
    case 5:
      return "bg-amber-300 text-amber-950 border-amber-400";
    case 7:
      return "bg-orange-500 text-white border-orange-600";
    case 11:
      return "bg-indigo-700 text-white border-indigo-800 shadow-xs";
    default:
      return "bg-slate-50 text-slate-300 border-slate-100";
  }
}

const DECISION_LABELS: Record<Week4Decision, string> = {
  pending: "Em andamento / Aguardando decisão",
  scale: "Escalar (Virou padrão na empresa)",
  adjust: "Ajustar (Melhorar e testar novamente)",
  discard: "Descartar (Não trouxe o resultado esperado)",
};

export default function ResultadosPage() {
  const router = useRouter();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [workspace, setWorkspace] = useState<Omit<Workspace, "pin"> | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  const [pdsa, setPdsa] = useState<PdsaTracking>({
    companyStory: "",
    week1Summary: "",
    week2MvpDesign: "",
    week3Execution: "",
    week4Monitoring: "",
    week4Decision: "pending",
  });
  const [savingPdsa, setSavingPdsa] = useState(false);
  const [pdsaFeedback, setPdsaFeedback] = useState<string | null>(null);
  const [startingNext, setStartingNext] = useState(false);

  // AI Assistant & Speech-to-Text states
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [heatmapView, setHeatmapView] = useState<"participants" | "summary">(
    "participants"
  );
  const [activeTab, setActiveTab] = useState<"ranking" | "heatmap" | "pdsa">(
    "ranking"
  );
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const loadWorkspace = useCallback(async (companyCode: string) => {
    try {
      const res = await fetchWorkspaceClient(companyCode);
      if (!res.ok || !res.workspace) return;
      const ws = res.workspace;
      setWorkspace(ws);
      if (ws.participants.length > 8) {
        setHeatmapView("summary");
      }

      const cycle = ws.cycles.find(
        (c) => c.cycleNumber === ws.currentCycleNumber
      );
      if (cycle?.pdsaTracking) {
        setPdsa({
          companyStory: cycle.pdsaTracking.companyStory ?? "",
          week1Summary: cycle.pdsaTracking.week1Summary ?? "",
          week2MvpDesign: cycle.pdsaTracking.week2MvpDesign ?? "",
          week3Execution: cycle.pdsaTracking.week3Execution ?? "",
          week4Monitoring: cycle.pdsaTracking.week4Monitoring ?? "",
          week4Decision: cycle.pdsaTracking.week4Decision ?? "pending",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const active = getActiveSession();
    if (!active) {
      router.replace("/");
      return;
    }
    setSession(active);
    loadWorkspace(active.companyCode);
  }, [router, loadWorkspace]);

  const activeCycle = workspace?.cycles.find(
    (c) => c.cycleNumber === workspace.currentCycleNumber
  );

  const rankingResult = useMemo(() => {
    if (!activeCycle || !workspace) return null;
    return calculateCycleRanking(activeCycle, workspace.participants);
  }, [activeCycle, workspace]);

  const previousCycles = useMemo(() => {
    if (!workspace) return [];
    return workspace.cycles
      .filter((c) => c.cycleNumber !== workspace.currentCycleNumber)
      .sort((a, b) => b.cycleNumber - a.cycleNumber);
  }, [workspace]);

  async function handleSavePdsa(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSavingPdsa(true);
    setPdsaFeedback(null);

    try {
      const result = await patchCycleClient(session.companyCode, {
        pdsaTracking: pdsa,
        winningInitiativeId: rankingResult?.winner?.initiative.id ?? null,
      });
      if (result.ok && result.workspace) {
        setWorkspace(result.workspace);
        setPdsaFeedback("Acompanhamento PDSA salvo no histórico da empresa!");
      }
    } finally {
      setSavingPdsa(false);
    }
  }

  async function handleStartNextCycle() {
    if (!session) return;
    const confirmed = window.confirm(
      "Deseja encerrar o ciclo atual e abrir o próximo ciclo? Todo o histórico de iniciativas, votos e entregas PDSA será preservado."
    );
    if (!confirmed) return;

    setStartingNext(true);
    try {
      const result = await startNextCycleClient(
        session.companyCode,
        rankingResult?.winner?.initiative.id ?? null
      );
      if (result.ok) {
        router.push("/ideacao");
      }
    } finally {
      setStartingNext(false);
    }
  }

  function scrollToPdsa() {
    setActiveTab("pdsa");
    setTimeout(() => {
      const el = document.getElementById("painel-pdsa");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }, 50);
  }

  function handleToggleMicrophone() {
    setSpeechError(null);
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: ((event: {
          resultIndex: number;
          results: ArrayLike<{
            isFinal: boolean;
            0: { transcript: string };
          }>;
        }) => void) | null;
        onerror: ((event: { error: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: ((event: {
          resultIndex: number;
          results: ArrayLike<{
            isFinal: boolean;
            0: { transcript: string };
          }>;
        }) => void) | null;
        onerror: ((event: { error: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechError(
        "Seu navegador não suporta ditado por voz. Use Chrome ou Edge, ou digite o relato diretamente no campo."
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = "pt-BR";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      let appended = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          appended += event.results[i][0].transcript + " ";
        }
      }
      if (appended.trim()) {
        setPdsa((prev) => ({
          ...prev,
          companyStory: prev.companyStory
            ? `${prev.companyStory.trim()} ${appended.trim()}`
            : appended.trim(),
        }));
      }
    };

    recognition.onerror = () => {
      setSpeechError(
        "Não foi possível capturar o áudio do microfone. Verifique a permissão do navegador."
      );
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }

  async function handleGenerateAiSuggestions() {
    if (!session) return;
    setGeneratingAi(true);
    setAiFeedback(null);
    setPdsaFeedback(null);

    try {
      const res = await fetch(
        apiUrl(`/api/workspaces/${session.companyCode}/ai-suggest`),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            companyStory: pdsa.companyStory ?? "",
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setSpeechError(data.error ?? "Erro ao gerar sugestões com IA.");
        return;
      }

      setPdsa((prev) => ({
        ...prev,
        week1Summary: data.week1Summary ?? prev.week1Summary,
        week2MvpDesign: data.week2MvpDesign ?? prev.week2MvpDesign,
        week3Execution: data.week3Execution ?? prev.week3Execution,
        week4Monitoring: data.week4Monitoring ?? prev.week4Monitoring,
      }));
      setAiFeedback(
        "Campos preenchidos com sugestões da IA! Revise os textos abaixo e clique em 'Salvar Acompanhamento'."
      );
    } catch {
      setSpeechError("Erro de conexão ao consultar o assistente de IA.");
    } finally {
      setGeneratingAi(false);
    }
  }

  const winner = rankingResult?.winner ?? null;
  const firstPlaceTiedIds = rankingResult?.firstPlaceTiedIds ?? [];
  const hasFirstPlaceTie = firstPlaceTiedIds.length > 1;
  const isAnonymousVoting = activeCycle?.votingMode === "anonymous";

  async function handleOpenTieBreaker() {
    if (!session || firstPlaceTiedIds.length < 2) return;
    const result = await patchCycleClient(session.companyCode, {
      tiedInitiativeIds: firstPlaceTiedIds,
    });
    if (result.ok) {
      router.push("/votacao?desempate=1");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StepperHeader
        session={session}
        cycleNumber={workspace?.currentCycleNumber ?? 1}
        initiativesCount={activeCycle?.initiatives.length ?? 0}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-3.5 py-5 sm:space-y-8 sm:px-6 sm:py-8">
        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Calculando resultados e mapa de calor...
          </div>
        ) : (
          <>
            {/* First-Place Tie Alert */}
            {hasFirstPlaceTie && (
              <section className="rounded-3xl border-2 border-amber-300 bg-amber-50 p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-amber-950">
                        Empate na 1ª colocação! ({firstPlaceTiedIds.length}{" "}
                        iniciativas com {winner?.totalScore} pontos)
                      </h2>
                      <p className="mt-1 text-sm text-amber-900">
                        Como a primeira colocada empatou em pontuação, vocês
                        podem abrir uma nova janela de votação apenas com as{" "}
                        {firstPlaceTiedIds.length} iniciativas empatadas para
                        definir a vencedora.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenTieBreaker}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-amber-700"
                  >
                    <Vote className="h-4 w-4" />
                    Abrir Votação de Desempate
                  </button>
                </div>
              </section>
            )}

            {/* Winner Highlight Card */}
            {winner ? (
              <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 text-white sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-6">
                  <div className="max-w-2xl space-y-2.5">
                    <div className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-emerald-400">
                      <Trophy className="h-3.5 w-3.5 text-amber-400" />
                      Iniciativa Vencedora • Ciclo #
                      {workspace?.currentCycleNumber}
                    </div>
                    <h1 className="text-xl font-bold leading-snug text-white sm:text-2xl">
                      {winner.initiative.howCanWe}
                    </h1>
                    <p className="text-sm text-zinc-300">
                      <strong className="text-white">Resultado esperado:</strong>{" "}
                      {winner.initiative.expectedResult}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1 text-xs text-zinc-300">
                      <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-medium">
                        Responsável: {winner.initiative.whoActs}
                      </span>
                      <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-medium">
                        Quando: {winner.initiative.when}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-3 sm:items-end">
                    <div className="grid grid-cols-3 gap-4 rounded-lg border border-zinc-800 bg-zinc-900 px-5 py-3 text-center">
                      <div>
                        <p className="font-mono text-2xl font-bold tabular-nums text-white">
                          {winner.totalScore}
                        </p>
                        <p className="text-[11px] text-zinc-400">Pontos</p>
                      </div>
                      <div>
                        <p className="font-mono text-2xl font-bold tabular-nums text-white">
                          {winner.votersCount}
                        </p>
                        <p className="text-[11px] text-zinc-400">Votantes</p>
                      </div>
                      <div>
                        <p className="font-mono text-2xl font-bold tabular-nums text-emerald-400">
                          {winner.consensusIndex}%
                        </p>
                        <p className="text-[11px] text-zinc-400">Consenso</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={scrollToPdsa}
                      className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 sm:text-sm"
                    >
                      <PlayCircle className="h-4 w-4" />
                      Acompanhar Semanas 2, 3 e 4
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
                <Award className="mx-auto h-10 w-10 text-slate-300" />
                <h1 className="mt-3 text-xl font-bold text-slate-900">
                  Ainda não há votos finalizados neste ciclo
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Assim que pelo menos um participante finalizar suas 5 fichas
                  primos, a vencedora e o mapa de calor aparecerão aqui.
                </p>
              </section>
            )}

            {/* Clean Navigation Tabs */}
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-lg border border-zinc-200 bg-white p-1.5">
              {[
                { id: "ranking" as const, label: "1. Ranking & Consenso" },
                { id: "heatmap" as const, label: "2. Mapa de Calor (Heatmap)" },
                { id: "pdsa" as const, label: "3. Acompanhamento PDSA & Histórico" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition sm:text-sm ${
                    activeTab === tab.id
                      ? "bg-zinc-950 text-white"
                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Benchmark / Complete Ranking */}
            {activeTab === "ranking" && (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Benchmark / Ranking Completo
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Desempate automático: 1º maior nº de votantes únicos; 2º
                    maior quantidade de fichas 11, 7, 5, 3 e 2.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-indigo-600" />
                  {rankingResult?.finalizedVotersCount ?? 0} voto(s)
                  finalizado(s)
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 pr-3">Pos.</th>
                      <th className="py-3 pr-4">Iniciativa</th>
                      <th className="px-3 py-3 text-center">Total</th>
                      <th className="px-3 py-3 text-center">Votantes</th>
                      <th className="px-3 py-3 text-center">Média</th>
                      <th className="px-3 py-3 text-center">Consenso</th>
                      <th className="py-3 pl-3 text-right">Fichas Primos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rankingResult?.ranking.map((row) => (
                      <tr
                        key={row.initiative.id}
                        className={
                          row.position === 1 && row.totalScore > 0
                            ? "bg-indigo-50/40"
                            : "hover:bg-slate-50/70"
                        }
                      >
                        <td className="py-3.5 pr-3 font-extrabold text-slate-700">
                          {row.position}º
                        </td>
                        <td className="max-w-md py-3.5 pr-4">
                          <p className="font-semibold text-slate-900">
                            {row.initiative.howCanWe}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {row.initiative.whoActs}
                          </p>
                          {row.initiative.priorityJustification && (
                            <p className="mt-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] text-amber-900">
                              <strong>Priorizada por justificativa:</strong>{" "}
                              {row.initiative.priorityJustification}
                            </p>
                          )}
                          {row.initiative.raci && (
                            <p className="mt-1 text-[11px] text-indigo-700">
                              <strong>RACI:</strong> R: {row.initiative.raci.responsible} • A: {row.initiative.raci.accountable}
                              {row.initiative.raci.consulted ? ` • C: ${row.initiative.raci.consulted}` : ""}
                              {row.initiative.raci.informed ? ` • I: ${row.initiative.raci.informed}` : ""}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <span className="inline-flex min-w-10 justify-center rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-extrabold text-white">
                            {row.totalScore}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-center font-semibold text-slate-700">
                          {row.votersCount}
                        </td>
                        <td className="px-3 py-3.5 text-center text-slate-600">
                          {row.averageScore.toFixed(1)}
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              row.consensusIndex >= 75
                                ? "bg-emerald-100 text-emerald-800"
                                : row.consensusIndex >= 50
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {row.consensusIndex}%
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <div className="flex justify-end gap-1">
                            {[11, 7, 5, 3, 2].map((w) => {
                              const qty = row.weightCounts[w as PrimeWeight];
                              if (!qty) return null;
                              return (
                                <span
                                  key={w}
                                  title={`${qty} ficha(s) de ${w}`}
                                  className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-700"
                                >
                                  {qty}×{w}
                                </span>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            )}

            {/* Heatmap: Initiatives x Participants */}
            {activeTab === "heatmap" && (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Flame className="h-5 w-5 text-orange-500" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-slate-900">
                        Heatmap (Mapa de Calor): Iniciativas × Participantes
                      </h2>
                      {isAnonymousVoting && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-800">
                          <EyeOff className="h-3 w-3" />
                          Votação Anônima
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {isAnonymousVoting
                        ? "Modo anônimo ativo: os nomes foram ocultados para preservar a liberdade de voto."
                        : "Visualize onde houve consenso e quais pesos primos cada pessoa distribuiu."}
                    </p>
                  </div>
                </div>

                {/* Heatmap View Toggle + Color Legend */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setHeatmapView("participants")}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        heatmapView === "participants"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Por Participante ({workspace?.participants.length ?? 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeatmapView("summary")}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        heatmapView === "summary"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Resumo por Peso
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="text-slate-500">Legenda:</span>
                    <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-400">
                      —
                    </span>
                    {PRIME_WEIGHTS.map((p) => (
                      <span
                        key={p}
                        className={`rounded border px-2 py-0.5 ${getHeatmapCellStyle(
                          p
                        )}`}
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {heatmapView === "summary" ? (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[560px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-bold text-slate-600">
                        <th className="py-2.5 pr-4 text-left">Iniciativa</th>
                        {[11, 7, 5, 3, 2].map((w) => (
                          <th key={w} className="px-2 py-2.5 text-center">
                            Ficha {w}
                          </th>
                        ))}
                        <th className="px-2 py-2.5 text-center">Votantes</th>
                        <th className="py-2.5 pl-3 text-center">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rankingResult?.ranking.map((row) => (
                        <tr key={row.initiative.id}>
                          <td className="max-w-xs py-2.5 pr-4 text-xs font-semibold text-slate-800">
                            <span className="mr-1.5 text-slate-400">
                              {row.position}º
                            </span>
                            {row.initiative.howCanWe}
                          </td>
                          {([11, 7, 5, 3, 2] as PrimeWeight[]).map((w) => {
                            const qty = row.weightCounts[w];
                            return (
                              <td key={w} className="p-1.5 text-center">
                                <div
                                  className={`mx-auto flex h-9 w-12 items-center justify-center rounded-lg border text-xs font-extrabold ${
                                    qty > 0
                                      ? getHeatmapCellStyle(w)
                                      : "border-slate-100 bg-slate-50 text-slate-300"
                                  }`}
                                >
                                  {qty > 0 ? `${qty}×` : "—"}
                                </div>
                              </td>
                            );
                          })}
                          <td className="px-2 py-2.5 text-center text-xs font-bold text-slate-700">
                            {row.votersCount}
                          </td>
                          <td className="py-2.5 pl-3 text-center text-xs font-extrabold text-slate-900">
                            {row.totalScore}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="mt-5">
                  {(workspace?.participants.length ?? 0) > 6 && (
                    <p className="mb-2 text-[11px] font-medium text-slate-500">
                      Dica: role horizontalmente a área dos participantes — a
                      coluna Iniciativa e o Total permanecem fixos.
                    </p>
                  )}
                  <div className="overflow-x-auto rounded-2xl border border-slate-100">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-600">
                          <th className="sticky left-0 z-10 min-w-[155px] max-w-[185px] bg-slate-50 py-2.5 pl-3 pr-3 text-left shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)] sm:min-w-[240px] sm:max-w-[300px] sm:pr-4">
                            Iniciativa
                          </th>
                          {workspace?.participants.map((p, pIdx) => (
                            <th
                              key={p.id}
                              className="min-w-[88px] px-2 py-2.5 text-center"
                              title={
                                isAnonymousVoting
                                  ? `Votante ${pIdx + 1}`
                                  : p.area ?? p.name
                              }
                            >
                              <div className="truncate font-bold text-slate-800">
                                {isAnonymousVoting
                                  ? `Votante ${pIdx + 1}`
                                  : p.name.split(" ")[0]}
                              </div>
                              {!isAnonymousVoting && p.area && (
                                <div className="truncate text-[10px] font-normal text-slate-400">
                                  {p.area}
                                </div>
                              )}
                            </th>
                          ))}
                          <th className="sticky right-0 z-10 min-w-[64px] bg-slate-50 py-2.5 pl-3 pr-3 text-center shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.06)]">
                            Total
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {rankingResult?.ranking.map((row) => (
                          <tr key={row.initiative.id}>
                            <td className="sticky left-0 z-10 min-w-[155px] max-w-[185px] bg-white py-2.5 pl-3 pr-3 text-xs font-semibold text-slate-800 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)] sm:min-w-[240px] sm:max-w-[300px] sm:pr-4">
                              <span className="mr-1.5 text-slate-400">
                                {row.position}º
                              </span>
                              {row.initiative.howCanWe}
                            </td>
                            {workspace?.participants.map((p) => {
                              const weight =
                                row.votesByParticipant[p.id] ?? null;
                              return (
                                <td key={p.id} className="p-1.5 text-center">
                                  <div
                                    className={`mx-auto flex h-9 w-12 items-center justify-center rounded-lg border text-xs font-extrabold ${getHeatmapCellStyle(
                                      weight
                                    )}`}
                                  >
                                    {weight ?? "—"}
                                  </div>
                                </td>
                              );
                            })}
                            <td className="sticky right-0 z-10 min-w-[64px] bg-white py-2.5 pl-3 pr-3 text-center text-xs font-extrabold text-slate-900 shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.06)]">
                              {row.totalScore}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
            )}

            {/* PDSA Tracking Panel (Weeks 1 to 4) */}
            {activeTab === "pdsa" && (
            <>
            <section
              id="painel-pdsa"
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Painel de Acompanhamento do Ciclo (Semanas 1 a 4)
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Registre as entregas práticas do MVP escolhido e decida os
                    próximos passos ao final do mês.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={startingNext}
                  onClick={handleStartNextCycle}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
                >
                  <PlusCircle className="h-4 w-4 text-emerald-600" />
                  {startingNext
                    ? "Abrindo próximo ciclo..."
                    : "Iniciar Próximo Ciclo"}
                </button>
              </div>

              <form onSubmit={handleSavePdsa} className="mt-6 space-y-5">
                {/* AI Assistant with Microphone & Company Story */}
                <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-emerald-50/50 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                        <Bot className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">
                          Assistente de IA do Facilitador (Contexto + Sugestão
                          PDSA)
                        </h3>
                        <p className="text-xs text-slate-600">
                          Conte ou fale no microfone a história da empresa,
                          operação, público, produto, dificuldades dos últimos
                          meses e o resultado buscado. A IA preenche os campos
                          abaixo com base no contexto e em boas práticas de PMEs.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleMicrophone}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                        isListening
                          ? "animate-pulse border-rose-300 bg-rose-600 text-white shadow-sm"
                          : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
                      }`}
                    >
                      {isListening ? (
                        <>
                          <MicOff className="h-4 w-4" />
                          Parar Gravação
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4 text-indigo-600" />
                          Falar no Microfone
                        </>
                      )}
                    </button>
                  </div>

                  <textarea
                    rows={3}
                    value={pdsa.companyStory ?? ""}
                    onChange={(e) =>
                      setPdsa({ ...pdsa, companyStory: e.target.value })
                    }
                    placeholder="Ex.: Somos uma clínica odontológica com 3 consultórios no centro. Nosso público são famílias do bairro. Nos últimos meses tivemos muitas faltas sem aviso e agenda ociosa à tarde. Buscamos reduzir faltas em 40% sem contratar mais recepcionistas..."
                    className="mt-3 w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />

                  {speechError && (
                    <p className="mt-2 text-xs font-medium text-rose-700">
                      {speechError}
                    </p>
                  )}

                  {aiFeedback && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {aiFeedback}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-500">
                      Mesmo sem preencher o relato, a IA pode gerar um modelo
                      genérico baseado na iniciativa vencedora.
                    </span>
                    <button
                      type="button"
                      disabled={generatingAi}
                      onClick={handleGenerateAiSuggestions}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                    >
                      <Sparkles className="h-4 w-4" />
                      {generatingAi
                        ? "Gerando sugestões..."
                        : "Preencher Campos com Sugestão da IA"}
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-950">
                  <strong>Atenção ao detalhamento e transparência:</strong> por
                  mais que a IA ajude com sugestões, quanto mais detalhado e
                  histórico for o registro nos itens de{" "}
                  <strong>
                    Resumo, Desenho do MVP, Aplicação Real e Monitoramento
                  </strong>{" "}
                  (e no Histórico), mais transparente e eficaz será a evolução
                  da empresa nos próximos ciclos.
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-indigo-800">
                      Semana 1 • Resumo da Descoberta (Plan)
                    </label>
                    <textarea
                      rows={3}
                      value={pdsa.week1Summary}
                      onChange={(e) =>
                        setPdsa({ ...pdsa, week1Summary: e.target.value })
                      }
                      placeholder="Principais dores levantadas e por que a iniciativa vencedora foi escolhida..."
                      className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4">
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sky-800">
                      Semana 2 • Desenho do MVP (Solução Enxuta)
                    </label>
                    <textarea
                      rows={3}
                      value={pdsa.week2MvpDesign}
                      onChange={(e) =>
                        setPdsa({ ...pdsa, week2MvpDesign: e.target.value })
                      }
                      placeholder="Qual é a versão mínima que vamos testar em poucos dias?"
                      className="w-full rounded-xl border border-sky-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4">
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-amber-800">
                      Semana 3 • Aplicação (Teste Real — Do)
                    </label>
                    <textarea
                      rows={3}
                      value={pdsa.week3Execution}
                      onChange={(e) =>
                        setPdsa({ ...pdsa, week3Execution: e.target.value })
                      }
                      placeholder="Como foi o teste na prática? O que os clientes/equipe disseram?"
                      className="w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-emerald-800">
                      Semana 4 • Monitoramento e Aprendizado (Study / Act)
                    </label>
                    <p className="mb-2 text-[11px] text-emerald-900/80">
                      Dica: registre como medir o que foi idealizado (antes ×
                      depois) e compartilhe este monitoramento com todos os
                      participantes do Ciclo4.
                    </p>
                    <textarea
                      rows={3}
                      value={pdsa.week4Monitoring}
                      onChange={(e) =>
                        setPdsa({ ...pdsa, week4Monitoring: e.target.value })
                      }
                      placeholder="Como medimos o resultado? Quais números mudaram e o que foi compartilhado com todos os participantes?"
                      className="w-full rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="min-w-[260px] flex-1">
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
                      Decisão ao final da Semana 4
                    </label>
                    <select
                      value={pdsa.week4Decision}
                      onChange={(e) =>
                        setPdsa({
                          ...pdsa,
                          week4Decision: e.target.value as Week4Decision,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500"
                    >
                      {(Object.keys(DECISION_LABELS) as Week4Decision[]).map(
                        (key) => (
                          <option key={key} value={key}>
                            {DECISION_LABELS[key]}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={savingPdsa}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {savingPdsa ? "Salvando..." : "Salvar Acompanhamento"}
                  </button>
                </div>

                {pdsaFeedback && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    {pdsaFeedback}
                  </div>
                )}
              </form>
            </section>

            {/* Previous Cycles History */}
            {previousCycles.length > 0 && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <History className="h-5 w-5 text-slate-500" />
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Histórico de Ciclos Anteriores ({previousCycles.length})
                    </h2>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    Grandes empresas com grandes resultados mantêm histórico detalhado
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {previousCycles.map((cycle) => {
                    const winInit = cycle.initiatives.find(
                      (i) => i.id === cycle.winningInitiativeId
                    );
                    return (
                      <div
                        key={cycle.cycleNumber}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            Ciclo #{cycle.cycleNumber}
                          </span>
                          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            {DECISION_LABELS[cycle.pdsaTracking.week4Decision]}
                          </span>
                        </div>
                        {winInit && (
                          <p className="mt-1 text-sm font-medium text-indigo-800">
                            Vencedora: {winInit.howCanWe}
                          </p>
                        )}
                        {cycle.pdsaTracking.week4Monitoring && (
                          <p className="mt-1 text-xs text-slate-600">
                            Aprendizado: {cycle.pdsaTracking.week4Monitoring}
                          </p>
                        )}
                        {cycle.initiatives
                          .filter((i) => i.priorityJustification || i.raci)
                          .map((i) => (
                            <div
                              key={i.id}
                              className="mt-2 rounded-xl border border-slate-200 bg-white p-2.5 text-[11px] text-slate-700"
                            >
                              <p className="font-semibold text-slate-900">
                                {i.howCanWe}
                              </p>
                              {i.priorityJustification && (
                                <p className="mt-0.5 text-amber-900">
                                  <strong>Motivo da priorização:</strong>{" "}
                                  {i.priorityJustification}
                                </p>
                              )}
                              {i.raci && (
                                <p className="mt-0.5 text-indigo-800">
                                  <strong>RACI:</strong> R: {i.raci.responsible} | A: {i.raci.accountable}
                                  {i.raci.consulted ? ` | C: ${i.raci.consulted}` : ""}
                                  {i.raci.informed ? ` | I: ${i.raci.informed}` : ""}
                                </p>
                              )}
                            </div>
                          ))}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
            </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
