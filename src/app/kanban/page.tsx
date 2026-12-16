"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  FlaskConical,
  Kanban,
  Lightbulb,
  ListTodo,
  Lock,
  Pencil,
  Play,
  SkipForward,
  Trophy,
  Users,
  Vote,
  X,
} from "lucide-react";
import {
  fetchWorkspaceClient,
  patchCycleClient,
  updateInitiativeClient,
} from "@/lib/workspace-client";
import { StepperHeader } from "@/components/StepperHeader";
import { calculateCycleRanking } from "@/lib/scoring";
import { getActiveSession } from "@/lib/session";
import {
  ActiveSession,
  EarlyExitType,
  Initiative,
  KanbanStatus,
  RaciMatrix,
  Workspace,
} from "@/lib/types";

const COLUMNS: {
  status: KanbanStatus;
  title: string;
  subtitle: string;
  icon: typeof ListTodo;
  headerBg: string;
  badgeBg: string;
}[] = [
  {
    status: "todo",
    title: "A Fazer",
    subtitle: "Apenas a mais votada move livre",
    icon: ListTodo,
    headerBg: "bg-slate-100 border-slate-200 text-slate-800",
    badgeBg: "bg-slate-200 text-slate-700",
  },
  {
    status: "in_progress",
    title: "Em Andamento",
    subtitle: "1 iniciativa por vez • RACI",
    icon: Play,
    headerBg: "bg-indigo-50 border-indigo-200 text-indigo-900",
    badgeBg: "bg-indigo-200 text-indigo-800",
  },
  {
    status: "testing",
    title: "Em Teste",
    subtitle: "Aplicação real & medição",
    icon: FlaskConical,
    headerBg: "bg-amber-50 border-amber-200 text-amber-900",
    badgeBg: "bg-amber-200 text-amber-800",
  },
  {
    status: "done",
    title: "Concluída",
    subtitle: "Entregue ou encerrada",
    icon: CheckCircle2,
    headerBg: "bg-emerald-50 border-emerald-200 text-emerald-900",
    badgeBg: "bg-emerald-200 text-emerald-800",
  },
];

const EARLY_EXIT_LABELS: Record<EarlyExitType, string> = {
  cancelled: "Cancelada",
  paused: "Pausada",
  frozen: "Congelada",
};

interface PendingModalState {
  initiative: Initiative;
  targetStatus: KanbanStatus | null;
  needsJustification: boolean;
  needsRaci: boolean;
}

export default function KanbanPage() {
  const router = useRouter();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [workspace, setWorkspace] = useState<Omit<Workspace, "pin"> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [promoting, setPromoting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [wipAlert, setWipAlert] = useState<string | null>(null);

  // Modal state for RACI & Priority Justification
  const [modal, setModal] = useState<PendingModalState | null>(null);
  const [justification, setJustification] = useState("");
  const [raci, setRaci] = useState<RaciMatrix>({
    responsible: "",
    accountable: "",
    consulted: "",
    informed: "",
  });
  const [modalError, setModalError] = useState<string | null>(null);

  // Modal state for Early Exit (Cancel / Pause / Freeze)
  const [earlyExitItem, setEarlyExitItem] = useState<Initiative | null>(null);
  const [earlyExitType, setEarlyExitType] = useState<EarlyExitType>("paused");
  const [earlyExitReason, setEarlyExitReason] = useState("");
  const [earlyExitError, setEarlyExitError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async (companyCode: string) => {
    try {
      const res = await fetchWorkspaceClient(companyCode);
      if (res.ok && res.workspace) {
        setWorkspace(res.workspace);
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

  const rankByInitiativeId = useMemo(() => {
    const map = new Map<string, { position: number; totalScore: number }>();
    if (!rankingResult) return map;
    for (const row of rankingResult.ranking) {
      map.set(row.initiative.id, {
        position: row.position,
        totalScore: row.totalScore,
      });
    }
    return map;
  }, [rankingResult]);

  const sortedInitiatives = useMemo(() => {
    const list = [...(activeCycle?.initiatives ?? [])];
    list.sort((a, b) => {
      const ra = rankByInitiativeId.get(a.id)?.position ?? 999;
      const rb = rankByInitiativeId.get(b.id)?.position ?? 999;
      return ra - rb;
    });
    return list;
  }, [activeCycle?.initiatives, rankByInitiativeId]);

  // Trava WIP = 1: verifica se já existe iniciativa em Em Andamento ou Em Teste
  const activeWipItem = useMemo(
    () =>
      sortedInitiatives.find(
        (i) =>
          i.kanbanStatus === "in_progress" || i.kanbanStatus === "testing"
      ) ?? null,
    [sortedInitiatives]
  );

  const highestTodoScore = useMemo(() => {
    const todoList = sortedInitiatives.filter(
      (i) => (i.kanbanStatus ?? "todo") === "todo"
    );
    if (todoList.length === 0) return 0;
    return Math.max(
      ...todoList.map((i) => rankByInitiativeId.get(i.id)?.totalScore ?? 0)
    );
  }, [sortedInitiatives, rankByInitiativeId]);

  function isTopVotedInTodo(item: Initiative): boolean {
    if ((item.kanbanStatus ?? "todo") !== "todo") return true;
    const score = rankByInitiativeId.get(item.id)?.totalScore ?? 0;
    if (highestTodoScore === 0) {
      const firstTodo = sortedInitiatives.find(
        (i) => (i.kanbanStatus ?? "todo") === "todo"
      );
      return firstTodo?.id === item.id;
    }
    return score === highestTodoScore;
  }

  const doneInitiatives = sortedInitiatives.filter(
    (i) => (i.kanbanStatus ?? "todo") === "done" && !i.earlyExitReason
  );

  const nextHighestVoted = useMemo(() => {
    if (!rankingResult) return null;
    return (
      rankingResult.ranking.find(
        (row) =>
          (row.initiative.kanbanStatus ?? "todo") !== "done" &&
          row.initiative.id !== activeCycle?.winningInitiativeId
      ) ??
      rankingResult.ranking.find(
        (row) => (row.initiative.kanbanStatus ?? "todo") !== "done"
      ) ??
      null
    );
  }, [rankingResult, activeCycle?.winningInitiativeId]);

  async function executeMoveOrSave(params: {
    initiativeId: string;
    kanbanStatus?: KanbanStatus;
    raciPayload?: RaciMatrix;
    justificationPayload?: string;
    earlyExitTypePayload?: EarlyExitType;
    earlyExitReasonPayload?: string;
  }) {
    if (!session) return false;
    setUpdatingId(params.initiativeId);
    setFeedback(null);
    setWipAlert(null);

    try {
      const result = await updateInitiativeClient(session.companyCode, {
        initiativeId: params.initiativeId,
        ...(params.kanbanStatus ? { kanbanStatus: params.kanbanStatus } : {}),
        ...(params.raciPayload ? { raci: params.raciPayload } : {}),
        ...(params.justificationPayload
          ? { priorityJustification: params.justificationPayload }
          : {}),
        ...(params.earlyExitTypePayload
          ? { earlyExitType: params.earlyExitTypePayload }
          : {}),
        ...(params.earlyExitReasonPayload
          ? { earlyExitReason: params.earlyExitReasonPayload }
          : {}),
      });
      if (!result.ok) {
        const msg = result.error ?? "Erro ao atualizar iniciativa.";
        setModalError(msg);
        setEarlyExitError(msg);
        setWipAlert(msg);
        return false;
      }
      if (result.workspace) {
        setWorkspace(result.workspace);
        if (params.earlyExitReasonPayload) {
          setFeedback(
            "Iniciativa movida para Concluída com registro de saída antecipada (em vermelho). Agora você pode puxar outra iniciativa."
          );
        } else if (params.kanbanStatus === "done") {
          setFeedback(
            "Iniciativa concluída com sucesso! Escolha abaixo o próximo passo da equipe."
          );
        } else if (params.kanbanStatus === "in_progress") {
          setFeedback(
            "Iniciativa movida para Em Andamento com Matriz RACI registrada!"
          );
        } else if (params.raciPayload) {
          setFeedback("Matriz RACI atualizada com sucesso!");
        }
      }
      return true;
    } catch {
      setModalError("Erro de conexão ao salvar.");
      return false;
    } finally {
      setUpdatingId(null);
    }
  }

  function handleRequestMove(item: Initiative, targetStatus: KanbanStatus) {
    setWipAlert(null);
    const currentStatus = item.kanbanStatus ?? "todo";

    // Regra WIP = 1: se já existe outra iniciativa em Em Andamento ou Em Teste, bloqueia puxar/voltar
    if (activeWipItem && activeWipItem.id !== item.id) {
      setWipAlert(
        `Ação bloqueada: já existe uma iniciativa em "${
          activeWipItem.kanbanStatus === "in_progress"
            ? "Em Andamento"
            : "Em Teste"
        }". Você deve primeiro concluir (ou cancelar/pausar/congelar) a iniciativa atual antes de puxar outra ou voltar.`
      );
      return;
    }

    // Regra: enquanto estiver em Em Andamento ou Em Teste, não pode voltar para A Fazer
    if (
      (currentStatus === "in_progress" || currentStatus === "testing") &&
      targetStatus === "todo"
    ) {
      setWipAlert(
        "Enquanto uma iniciativa estiver em Em Andamento ou Em Teste, ela não pode voltar para A Fazer. Conclua, cancele, pause ou congele primeiro."
      );
      return;
    }

    const needsJustification =
      currentStatus === "todo" &&
      targetStatus !== "todo" &&
      !isTopVotedInTodo(item) &&
      !item.priorityJustification;

    const needsRaci = targetStatus === "in_progress" && !item.raci;

    if (needsJustification || needsRaci) {
      setModalError(null);
      setJustification(item.priorityJustification ?? "");
      setRaci({
        responsible: item.raci?.responsible ?? item.whoActs ?? "",
        accountable: item.raci?.accountable ?? "",
        consulted: item.raci?.consulted ?? "",
        informed:
          item.raci?.informed ??
          "Todos os participantes do Ciclo4 (Semana 4)",
      });
      setModal({
        initiative: item,
        targetStatus,
        needsJustification,
        needsRaci,
      });
      return;
    }

    executeMoveOrSave({
      initiativeId: item.id,
      kanbanStatus: targetStatus,
    });
  }

  function handleOpenRaciEditor(item: Initiative) {
    setModalError(null);
    setJustification(item.priorityJustification ?? "");
    setRaci({
      responsible: item.raci?.responsible ?? item.whoActs ?? "",
      accountable: item.raci?.accountable ?? "",
      consulted: item.raci?.consulted ?? "",
      informed:
        item.raci?.informed ?? "Todos os participantes do Ciclo4 (Semana 4)",
    });
    setModal({
      initiative: item,
      targetStatus: null,
      needsJustification: false,
      needsRaci: true,
    });
  }

  function handleOpenEarlyExit(item: Initiative) {
    setEarlyExitError(null);
    setEarlyExitType("paused");
    setEarlyExitReason("");
    setEarlyExitItem(item);
  }

  async function handleConfirmEarlyExit(e: React.FormEvent) {
    e.preventDefault();
    if (!earlyExitItem) return;
    if (earlyExitReason.trim().length < 5) {
      setEarlyExitError(
        "Escreva o motivo pelo qual a iniciativa está sendo encerrada sem ser concluída de fato (mínimo 5 caracteres)."
      );
      return;
    }

    const ok = await executeMoveOrSave({
      initiativeId: earlyExitItem.id,
      kanbanStatus: "done",
      earlyExitTypePayload: earlyExitType,
      earlyExitReasonPayload: earlyExitReason.trim(),
    });
    if (ok) {
      setEarlyExitItem(null);
    }
  }

  async function handleConfirmModal(e: React.FormEvent) {
    e.preventDefault();
    if (!modal) return;
    setModalError(null);

    if (modal.needsJustification && justification.trim().length < 5) {
      setModalError(
        "Explique o motivo pelo qual esta iniciativa está sendo priorizada em detrimento das mais votadas (mínimo 5 caracteres)."
      );
      return;
    }

    if (
      modal.needsRaci &&
      (!raci.responsible.trim() || !raci.accountable.trim())
    ) {
      setModalError(
        "Na Matriz RACI, informe o Responsável pela Execução (R) e o Único Dono / Autoridade (A)."
      );
      return;
    }

    const ok = await executeMoveOrSave({
      initiativeId: modal.initiative.id,
      kanbanStatus: modal.targetStatus ?? undefined,
      raciPayload: modal.needsRaci ? raci : undefined,
      justificationPayload: modal.needsJustification
        ? justification.trim()
        : undefined,
    });

    if (ok) {
      setModal(null);
    }
  }

  async function handlePromoteNext() {
    if (!session || !nextHighestVoted) return;
    if (activeWipItem) {
      setWipAlert(
        "Conclua, cancele, pause ou congele a iniciativa atual em Em Andamento/Em Teste antes de seguir para a próxima."
      );
      return;
    }
    setPromoting(true);
    setFeedback(null);
    try {
      const result = await patchCycleClient(session.companyCode, {
        nextInitiativeId: nextHighestVoted.initiative.id,
      });
      if (result.ok && result.workspace) {
        setWorkspace(result.workspace);
        setFeedback(
          `Próxima iniciativa mais votada (#${nextHighestVoted.position} • ${nextHighestVoted.totalScore} pts) movida para Em Andamento!`
        );
      }
    } finally {
      setPromoting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StepperHeader
        session={session}
        cycleNumber={workspace?.currentCycleNumber ?? 1}
        initiativesCount={activeCycle?.initiatives.length ?? 0}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-3.5 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        {/* Header */}
        <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-950 text-white">
                <Kanban className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-zinc-950 sm:text-xl">
                  Quadro Kanban das Iniciativas
                </h1>
                <p className="text-xs text-zinc-500 sm:text-sm">
                  Foco único: apenas <strong>1 iniciativa por vez</strong> em Em
                  Andamento ou Em Teste. Ao entrar em Em Andamento, cadastre a{" "}
                  <strong>Matriz RACI</strong>.
                </p>
              </div>
            </div>
          </div>

          {activeWipItem && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-medium text-indigo-950">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                <strong>Foco ativo no momento:</strong>{" "}
                <em>{activeWipItem.howCanWe}</em> (
                {activeWipItem.kanbanStatus === "in_progress"
                  ? "Em Andamento"
                  : "Em Teste"}
                ). Conclua ou cancele/pause/congele esta iniciativa para liberar
                novas movimentações.
              </span>
            </div>
          )}

          {wipAlert && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{wipAlert}</span>
            </div>
          )}

          {feedback && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {feedback}
            </div>
          )}
        </section>

        {/* Post-Completion Action Bar */}
        {doneInitiatives.length > 0 && !activeWipItem && (
          <section className="rounded-3xl border-2 border-emerald-300 bg-emerald-50/80 p-6 shadow-xs">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-0.5 text-xs font-bold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {doneInitiatives.length} iniciativa(s) concluída(s)
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-emerald-950">
                  O que vocês desejam fazer após concluir?
                </h2>
                <p className="text-xs text-emerald-900 sm:text-sm">
                  Volte para criar/editar ideias, faça uma nova votação ou siga
                  direto para a próxima iniciativa mais votada do ranking.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => router.push("/ideacao")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 shadow-2xs transition hover:bg-slate-50"
                >
                  <Lightbulb className="h-4 w-4 text-amber-500" />
                  Voltar para Ideação (Criar / Editar)
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/votacao")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 shadow-2xs transition hover:bg-indigo-50"
                >
                  <Vote className="h-4 w-4" />
                  Fazer Nova Votação
                </button>

                {nextHighestVoted && (
                  <button
                    type="button"
                    disabled={promoting}
                    onClick={handlePromoteNext}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <SkipForward className="h-4 w-4" />
                    {promoting
                      ? "Avançando..."
                      : `Seguir para Próxima (#${nextHighestVoted.position} • ${nextHighestVoted.totalScore} pts)`}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* 4-Column Kanban Board */}
        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Carregando quadro Kanban...
          </div>
        ) : (
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((col) => {
              const Icon = col.icon;
              const items = sortedInitiatives.filter(
                (i) => (i.kanbanStatus ?? "todo") === col.status
              );

              return (
                <div
                  key={col.status}
                  className="flex flex-col rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs"
                >
                  <div
                    className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 ${col.headerBg}`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      <div>
                        <p className="text-sm font-extrabold">{col.title}</p>
                        <p className="text-[11px] opacity-80">{col.subtitle}</p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${col.badgeBg}`}
                    >
                      {items.length}
                    </span>
                  </div>

                  <div className="mt-3 flex-1 space-y-3">
                    {items.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-400">
                        Nenhuma iniciativa nesta coluna
                      </div>
                    ) : (
                      items.map((item) => {
                        const rankInfo = rankByInitiativeId.get(item.id);
                        const isWinner =
                          activeCycle?.winningInitiativeId === item.id;
                        const canMoveFreely = isTopVotedInTodo(item);
                        const isEarlyExit =
                          col.status === "done" && Boolean(item.earlyExitReason);
                        const blockedByOtherWip =
                          Boolean(activeWipItem) && activeWipItem?.id !== item.id;

                        // Botões disponíveis conforme a coluna e as regras
                        let targetColumns = COLUMNS.filter(
                          (c) => c.status !== col.status
                        );

                        if (col.status === "in_progress" || col.status === "testing") {
                          // Não pode voltar para A Fazer enquanto estiver em andamento ou em teste
                          targetColumns = targetColumns.filter(
                            (c) => c.status !== "todo"
                          );
                        } else if (col.status === "done") {
                          if (isEarlyExit) {
                            // Cancelada/pausada/congelada: unicamente opções para voltar
                            targetColumns = COLUMNS.filter(
                              (c) =>
                                c.status === "todo" ||
                                c.status === "in_progress" ||
                                c.status === "testing"
                            );
                          } else if (activeWipItem) {
                            // Se já existe outra em andamento/teste, não pode voltar
                            targetColumns = [];
                          }
                        }

                        return (
                          <article
                            key={item.id}
                            className={`rounded-2xl border p-3.5 transition ${
                              isEarlyExit
                                ? "border-rose-300 bg-rose-50"
                                : isWinner
                                ? "border-indigo-300 bg-indigo-50/40"
                                : "border-slate-200 bg-slate-50/60"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                {rankInfo
                                  ? `${rankInfo.position}º • ${rankInfo.totalScore} pts`
                                  : "Sem votos"}
                              </span>
                              {isEarlyExit ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  <Ban className="h-3 w-3" />
                                  {EARLY_EXIT_LABELS[
                                    item.earlyExitType ?? "paused"
                                  ]}{" "}
                                  (não concluída)
                                </span>
                              ) : (
                                isWinner && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                    <Trophy className="h-3 w-3" />
                                    Foco Atual
                                  </span>
                                )
                              )}
                            </div>

                            <h3 className="mt-2 text-xs font-bold leading-snug text-slate-900">
                              {item.howCanWe}
                            </h3>
                            <p className="mt-1 text-[11px] text-slate-600">
                              <strong>Quem:</strong> {item.whoActs}
                            </p>

                            {item.priorityJustification && (
                              <div className="mt-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-950">
                                <strong>Motivo da priorização:</strong>{" "}
                                {item.priorityJustification}
                              </div>
                            )}

                            {isEarlyExit && item.earlyExitReason && (
                              <div className="mt-1.5 rounded-lg border border-rose-300 bg-white/80 px-2.5 py-1.5 text-[11px] text-rose-900">
                                <strong>Motivo (não concluída de fato):</strong>{" "}
                                {item.earlyExitReason}
                              </div>
                            )}

                            {item.raci && (
                              <div className="mt-2 rounded-lg border border-indigo-100 bg-white px-2.5 py-2 text-[10px] text-slate-700">
                                <div className="mb-1 flex items-center justify-between font-bold text-indigo-800">
                                  <span className="inline-flex items-center gap-1">
                                    <Users className="h-3 w-3" />
                                    Matriz RACI
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenRaciEditor(item)}
                                    className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline"
                                  >
                                    <Pencil className="h-2.5 w-2.5" />
                                    Editar
                                  </button>
                                </div>
                                <p>
                                  <strong>R (Execução):</strong>{" "}
                                  {item.raci.responsible}
                                </p>
                                <p>
                                  <strong>A (Único Dono):</strong>{" "}
                                  {item.raci.accountable}
                                </p>
                                {item.raci.consulted && (
                                  <p>
                                    <strong>C (Consultado):</strong>{" "}
                                    {item.raci.consulted}
                                  </p>
                                )}
                                {item.raci.informed && (
                                  <p>
                                    <strong>I (Informado):</strong>{" "}
                                    {item.raci.informed}
                                  </p>
                                )}
                              </div>
                            )}

                            {!item.raci &&
                              (col.status === "in_progress" ||
                                col.status === "testing") && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenRaciEditor(item)}
                                  className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/60 px-2 py-1.5 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100"
                                >
                                  <Users className="h-3 w-3" />
                                  Cadastrar Matriz RACI
                                </button>
                              )}

                            <div className="mt-3 flex flex-wrap gap-1 border-t border-slate-200/70 pt-2.5">
                              {targetColumns.map((target) => {
                                const needsJustif =
                                  col.status === "todo" &&
                                  !canMoveFreely &&
                                  !item.priorityJustification;
                                const isBlocked =
                                  blockedByOtherWip || needsJustif;

                                return (
                                  <button
                                    key={target.status}
                                    type="button"
                                    disabled={updatingId === item.id}
                                    title={
                                      blockedByOtherWip
                                        ? "Bloqueado: conclua a iniciativa ativa primeiro"
                                        : needsJustif
                                        ? "Não é a mais votada — clique para justificar o motivo"
                                        : `Mover para ${target.title}`
                                    }
                                    onClick={() =>
                                      handleRequestMove(item, target.status)
                                    }
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition disabled:opacity-50 ${
                                      blockedByOtherWip
                                        ? "border-slate-200 bg-slate-100 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                                        : needsJustif
                                        ? "border-amber-200 bg-amber-50/70 text-amber-900 hover:bg-amber-100"
                                        : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                                    }`}
                                  >
                                    {isBlocked && (
                                      <Lock className="h-2.5 w-2.5" />
                                    )}
                                    → {target.title}
                                  </button>
                                );
                              })}

                              {(col.status === "in_progress" ||
                                col.status === "testing") && (
                                <button
                                  type="button"
                                  disabled={updatingId === item.id}
                                  onClick={() => handleOpenEarlyExit(item)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                                >
                                  <Ban className="h-2.5 w-2.5" />
                                  Cancelar / Pausar / Congelar
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>

      {/* Modal: Matriz RACI & Priority Justification */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {modal.targetStatus
                    ? `Mover para ${
                        COLUMNS.find((c) => c.status === modal.targetStatus)
                          ?.title ?? ""
                      }`
                    : "Matriz RACI da Iniciativa"}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  {modal.initiative.howCanWe}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmModal} className="mt-5 space-y-4">
              {modal.needsJustification && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-amber-900">
                    Justificativa de Priorização (Obrigatória) *
                  </label>
                  <p className="mt-1 text-xs text-amber-900/80">
                    Esta iniciativa não foi a mais votada no ranking. Explique
                    por que ela está sendo priorizada em detrimento das demais
                    (ficará registrado no Kanban e no histórico):
                  </p>
                  <textarea
                    required
                    rows={3}
                    value={justification}
                    onChange={(e) => setJustification(e.target.value)}
                    placeholder="Ex.: Surgiu uma exigência urgente de cliente/fiscalização nesta semana..."
                    className="mt-2 w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500"
                  />
                </div>
              )}

              {modal.needsRaci && (
                <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-900">
                      Matriz RACI — Defina pessoas por papel
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Todo item deve ter um <strong>Único Dono (A)</strong>{" "}
                      separado de quem executa (R), é consultado (C) e informado
                      (I).
                    </p>
                    {workspace && workspace.participants.length > 0 && (
                      <p className="mt-1 text-[11px] text-indigo-700">
                        Participantes:{" "}
                        {workspace.participants.map((p) => p.name).join(", ")}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      R — Responsável (Execução) *
                    </label>
                    <input
                      type="text"
                      required
                      value={raci.responsible}
                      onChange={(e) =>
                        setRaci({ ...raci, responsible: e.target.value })
                      }
                      placeholder="Quem executa no dia a dia"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      A — Autoridade / Único Dono *
                    </label>
                    <input
                      type="text"
                      required
                      value={raci.accountable}
                      onChange={(e) =>
                        setRaci({ ...raci, accountable: e.target.value })
                      }
                      placeholder="Apenas 1 pessoa que responde pela entrega"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        C — Consultado
                      </label>
                      <input
                        type="text"
                        value={raci.consulted}
                        onChange={(e) =>
                          setRaci({ ...raci, consulted: e.target.value })
                        }
                        placeholder="Quem é ouvido antes"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        I — Informado
                      </label>
                      <input
                        type="text"
                        value={raci.informed}
                        onChange={(e) =>
                          setRaci({ ...raci, informed: e.target.value })
                        }
                        placeholder="Quem recebe o monitoramento"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {modalError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {modalError}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={updatingId === modal.initiative.id}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
                >
                  {updatingId === modal.initiative.id
                    ? "Salvando..."
                    : "Confirmar e Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Cancelar / Pausar / Congelar (Saída Antecipada -> Vermelho em Concluída) */}
      {earlyExitItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-rose-900">
                  Encerrar sem conclusão real
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  {earlyExitItem.howCanWe}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEarlyExitItem(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmEarlyExit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Situação *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["cancelled", "paused", "frozen"] as EarlyExitType[]).map(
                    (type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setEarlyExitType(type)}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          earlyExitType === type
                            ? "border-rose-600 bg-rose-600 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-rose-50"
                        }`}
                      >
                        {EARLY_EXIT_LABELS[type]}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-rose-900">
                  Motivo (por que foi movida para Concluída sem ser concluída
                  de fato) *
                </label>
                <textarea
                  required
                  rows={3}
                  value={earlyExitReason}
                  onChange={(e) => setEarlyExitReason(e.target.value)}
                  placeholder="Ex.: Pausada por falta de fornecedor nesta semana..."
                  className="w-full rounded-xl border border-rose-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-rose-500"
                />
              </div>

              {earlyExitError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  {earlyExitError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEarlyExitItem(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={updatingId === earlyExitItem.id}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  Mover para Concluída (em Vermelho)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
