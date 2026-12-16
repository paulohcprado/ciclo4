"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Lock,
  RotateCcw,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import { StepperHeader } from "@/components/StepperHeader";
import {
  fetchWorkspaceClient,
  patchCycleClient,
  saveVoteClient,
} from "@/lib/workspace-client";
import { getActiveSession } from "@/lib/session";
import {
  ActiveSession,
  MIN_INITIATIVES_FOR_VOTING,
  PRIME_WEIGHTS,
  PrimeWeight,
  VoteAllocation,
  Workspace,
} from "@/lib/types";

const PRIME_STYLES: Record<
  PrimeWeight,
  { bg: string; border: string; text: string; badge: string; label: string }
> = {
  2: {
    bg: "bg-sky-50",
    border: "border-sky-300",
    text: "text-sky-800",
    badge: "bg-sky-600 text-white",
    label: "Bom ter",
  },
  3: {
    bg: "bg-blue-50",
    border: "border-blue-300",
    text: "text-blue-800",
    badge: "bg-blue-600 text-white",
    label: "Relevante",
  },
  5: {
    bg: "bg-amber-50",
    border: "border-amber-300",
    text: "text-amber-800",
    badge: "bg-amber-500 text-white",
    label: "Importante",
  },
  7: {
    bg: "bg-orange-50",
    border: "border-orange-300",
    text: "text-orange-800",
    badge: "bg-orange-600 text-white",
    label: "Muito forte",
  },
  11: {
    bg: "bg-indigo-50",
    border: "border-indigo-400",
    text: "text-indigo-900",
    badge: "bg-indigo-600 text-white",
    label: "Prioridade máxima",
  },
};

export default function VotacaoPage() {
  const router = useRouter();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [workspace, setWorkspace] = useState<Omit<Workspace, "pin"> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [allocations, setAllocations] = useState<VoteAllocation[]>([]);
  const [selectedPrime, setSelectedPrime] = useState<PrimeWeight | null>(11);
  const [isDraftSaved, setIsDraftSaved] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingMode, setTogglingMode] = useState(false);
  const [isTieBreakerMode, setIsTieBreakerMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadWorkspace = useCallback(async (active: ActiveSession, tieMode: boolean) => {
    try {
      const res = await fetchWorkspaceClient(active.companyCode);
      if (!res.ok || !res.workspace) return;
      const ws = res.workspace;
      setWorkspace(ws);

      const cycle = ws.cycles.find(
        (c) => c.cycleNumber === ws.currentCycleNumber
      );
      const votesSource = tieMode
        ? cycle?.tieBreakerVotes ?? []
        : cycle?.votes ?? [];
      const existingVote = votesSource.find(
        (v) => v.participantId === active.participantId
      );
      if (existingVote) {
        setAllocations(existingVote.allocations);
        setIsDraftSaved(existingVote.isDraft);
        const used = new Set(existingVote.allocations.map((a) => a.weight));
        const nextAvailable = [...PRIME_WEIGHTS]
          .reverse()
          .find((p) => !used.has(p));
        setSelectedPrime(nextAvailable ?? null);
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
    const tieMode =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("desempate") === "1";
    setIsTieBreakerMode(tieMode);
    setSession(active);
    loadWorkspace(active, tieMode);
  }, [router, loadWorkspace]);

  const activeCycle = workspace?.cycles.find(
    (c) => c.cycleNumber === workspace.currentCycleNumber
  );
  const allInitiatives = activeCycle?.initiatives ?? [];
  const tiedIds = activeCycle?.tieBreakerInitiativeIds ?? [];
  const tieBreakerActive = isTieBreakerMode && tiedIds.length >= 2;
  const initiatives = tieBreakerActive
    ? allInitiatives.filter((i) => tiedIds.includes(i.id))
    : allInitiatives;
  const requiredChipsCount = tieBreakerActive
    ? Math.min(initiatives.length, PRIME_WEIGHTS.length)
    : PRIME_WEIGHTS.length;
  const votingUnlocked = allInitiatives.length >= MIN_INITIATIVES_FOR_VOTING;

  const usedPrimes = useMemo(() => {
    const map = new Map<PrimeWeight, string>();
    for (const alloc of allocations) {
      map.set(alloc.weight, alloc.initiativeId);
    }
    return map;
  }, [allocations]);

  const allocationByInitiative = useMemo(() => {
    const map = new Map<string, PrimeWeight>();
    for (const alloc of allocations) {
      map.set(alloc.initiativeId, alloc.weight);
    }
    return map;
  }, [allocations]);

  function assignPrimeToInitiative(initiativeId: string, weight: PrimeWeight) {
    setError(null);
    setFeedback(null);

    setAllocations((prev) => {
      // Remove any existing chip on this initiative AND remove this weight from any other initiative
      const filtered = prev.filter(
        (a) => a.initiativeId !== initiativeId && a.weight !== weight
      );
      const next = [...filtered, { initiativeId, weight }];

      const nextUsed = new Set(next.map((a) => a.weight));
      const nextAvailable = [...PRIME_WEIGHTS]
        .reverse()
        .find((p) => !nextUsed.has(p));
      setSelectedPrime(nextAvailable ?? null);

      return next;
    });
  }

  function removeAllocationFromInitiative(initiativeId: string) {
    setError(null);
    setFeedback(null);
    const removedWeight = allocationByInitiative.get(initiativeId);
    setAllocations((prev) =>
      prev.filter((a) => a.initiativeId !== initiativeId)
    );
    if (removedWeight) {
      setSelectedPrime(removedWeight);
    }
  }

  async function submitVote(isDraft: boolean) {
    if (!session) return;
    setError(null);
    setFeedback(null);
    setSaving(true);

    try {
      const result = await saveVoteClient(session.companyCode, {
        participantId: session.participantId,
        allocations,
        isDraft,
        isTieBreaker: tieBreakerActive,
      });

      if (!result.ok || !result.workspace) {
        setError(result.error ?? "Erro ao salvar votação.");
        return;
      }

      setWorkspace(result.workspace);
      setIsDraftSaved(isDraft);
      setFeedback(
        isDraft
          ? "Rascunho salvo! Você pode voltar depois para concluir as 5 fichas."
          : "Voto finalizado com sucesso! Veja os resultados atualizados."
      );
    } catch {
      setError("Erro de conexão ao salvar voto.");
    } finally {
      setSaving(false);
    }
  }

  const allFiveAllocated = allocations.length === requiredChipsCount;
  const votingMode = activeCycle?.votingMode ?? "open";
  const isFacilitator = session?.participantRole === "facilitator";

  async function handleToggleVotingMode() {
    if (!session || !isFacilitator) return;
    setTogglingMode(true);
    setError(null);
    const nextMode = votingMode === "open" ? "anonymous" : "open";
    try {
      const result = await patchCycleClient(session.companyCode, {
        participantId: session.participantId,
        votingMode: nextMode,
      });
      if (!result.ok || !result.workspace) {
        setError(result.error ?? "Erro ao alterar modo de votação.");
        return;
      }
      setWorkspace(result.workspace);
    } finally {
      setTogglingMode(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StepperHeader
        session={session}
        cycleNumber={workspace?.currentCycleNumber ?? 1}
        initiativesCount={allInitiatives.length}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-3.5 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Carregando painel de votação...
          </div>
        ) : !votingUnlocked ? (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center">
            <Lock className="mx-auto h-10 w-10 text-amber-600" />
            <h1 className="mt-3 text-xl font-extrabold text-slate-900">
              Votação ainda bloqueada
            </h1>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Existem {initiatives.length} iniciativas cadastradas. São
              necessárias pelo menos {MIN_INITIATIVES_FOR_VOTING} para liberar a
              votação com números primos.
            </p>
            <button
              type="button"
              onClick={() => router.push("/ideacao")}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar para Ideação
            </button>
          </div>
        ) : (
          <>
            {/* Top Sticky Prime Chips Tray */}
            {tieBreakerActive && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-950">
                <strong>Votação de Desempate (1º Lugar Empatado):</strong>{" "}
                Apenas as {initiatives.length} iniciativas empatadas na 1ª
                colocação estão listadas abaixo. Aloque uma ficha prima distinta
                para cada uma para definir a vencedora!
              </div>
            )}

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                    {tieBreakerActive
                      ? "Desempate com Números Primos"
                      : "Votação com 5 Números Primos"}
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Escolha uma ficha abaixo e clique na iniciativa que você
                    quer priorizar. Cada iniciativa recebe no máximo{" "}
                    <strong>1 ficha</strong>.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                      votingMode === "anonymous"
                        ? "border-purple-200 bg-purple-50 text-purple-800"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    {votingMode === "anonymous" ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Votação Anônima
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Votação Aberta
                      </>
                    )}
                  </span>

                  {isFacilitator && (
                    <button
                      type="button"
                      disabled={togglingMode}
                      onClick={handleToggleVotingMode}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
                    >
                      {votingMode === "open"
                        ? "Tornar Anônima"
                        : "Tornar Aberta"}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setAllocations([]);
                      setSelectedPrime(11);
                      setFeedback(null);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Limpar fichas
                  </button>
                </div>
              </div>

              {/* 5 Prime Chips */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {PRIME_WEIGHTS.map((prime) => {
                  const usedOnId = usedPrimes.get(prime);
                  const isUsed = Boolean(usedOnId);
                  const isSelected = selectedPrime === prime;
                  const style = PRIME_STYLES[prime];

                  return (
                    <button
                      key={prime}
                      type="button"
                      onClick={() => setSelectedPrime(prime)}
                      className={`relative flex flex-col items-center justify-center rounded-2xl border-2 p-3.5 transition ${
                        isSelected
                          ? `${style.bg} ${style.border} ring-2 ring-indigo-500 ring-offset-1`
                          : isUsed
                          ? "border-slate-200 bg-slate-100/80 opacity-75 hover:opacity-100"
                          : `${style.bg} ${style.border} hover:scale-[1.02]`
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-base font-extrabold shadow-xs ${
                          isUsed ? "bg-slate-400 text-white" : style.badge
                        }`}
                      >
                        {prime}
                      </span>
                      <span className="mt-2 text-xs font-bold text-slate-800">
                        {style.label}
                      </span>
                      <span
                        className={`mt-0.5 text-[11px] font-semibold ${
                          isUsed ? "text-emerald-700" : "text-slate-500"
                        }`}
                      >
                        {isUsed ? "Alocada ✓" : "Disponível"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Didactic Note */}
              <div className="mt-4 flex items-start gap-2 rounded-2xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <span>
                  <strong>Por que 2, 3, 5, 7 e 11?</strong> Usar pesos primos
                  evita empates artificiais e força escolhas claras entre o que é
                  apenas bom (2 ou 3) e o que é prioridade máxima para o mês
                  (11).
                </span>
              </div>
            </section>

            {/* Initiatives Voting Cards */}
            <section className="space-y-3">
              {initiatives.map((item, idx) => {
                const assignedWeight = allocationByInitiative.get(item.id);
                const assignedStyle = assignedWeight
                  ? PRIME_STYLES[assignedWeight]
                  : null;

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-5 transition ${
                      assignedStyle
                        ? `${assignedStyle.bg} ${assignedStyle.border}`
                        : "border-slate-200 bg-white hover:border-indigo-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                            #{idx + 1}
                          </span>
                          <h2 className="text-base font-bold text-slate-900">
                            {item.howCanWe}
                          </h2>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600">
                          <strong>Para quem:</strong> {item.forWhom} •{" "}
                          <strong>Resultado:</strong> {item.expectedResult}
                        </p>
                      </div>

                      {/* Chip Selector / Assigned Badge */}
                      <div className="flex items-center gap-2">
                        {assignedWeight ? (
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold shadow-xs ${assignedStyle?.badge}`}
                            >
                              Ficha {assignedWeight}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                removeAllocationFromInitiative(item.id)
                              }
                              title="Remover ficha desta iniciativa"
                              className="rounded-full border border-slate-300 bg-white p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : selectedPrime ? (
                          <button
                            type="button"
                            onClick={() =>
                              assignPrimeToInitiative(item.id, selectedPrime)
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            Aplicar ficha {selectedPrime}
                          </button>
                        ) : (
                          <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
                            5/5 fichas usadas
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Footer Action Bar */}
            <section className="sticky bottom-2.5 z-20 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:bottom-4 sm:p-4">
              {error && (
                <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}
              {feedback && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    {feedback}
                  </span>
                  {!isDraftSaved && (
                    <button
                      type="button"
                      onClick={() => router.push("/resultados")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Ver Resultados
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-medium text-slate-700">
                  Fichas alocadas:{" "}
                  <span className="font-extrabold text-indigo-700">
                    {allocations.length} / {requiredChipsCount}
                  </span>
                  {!isDraftSaved && allFiveAllocated && (
                    <span className="ml-2 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      Voto finalizado
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => submitVote(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    Salvar Rascunho
                  </button>

                  <button
                    type="button"
                    disabled={saving || !allFiveAllocated}
                    onClick={() => submitVote(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Finalizar Voto ({allocations.length}/{requiredChipsCount})
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
