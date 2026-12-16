"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Lightbulb,
  Lock,
  Pencil,
  Plus,
  Target,
  Trash2,
  Unlock,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { StepperHeader } from "@/components/StepperHeader";
import {
  addInitiativeClient,
  deleteInitiativeClient,
  fetchWorkspaceClient,
  updateInitiativeClient,
} from "@/lib/workspace-client";
import { getActiveSession } from "@/lib/session";
import {
  ActiveSession,
  MIN_INITIATIVES_FOR_VOTING,
  Workspace,
} from "@/lib/types";

export default function IdeacaoPage() {
  const router = useRouter();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [workspace, setWorkspace] = useState<Omit<Workspace, "pin"> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [howCanWe, setHowCanWe] = useState("");
  const [forWhom, setForWhom] = useState("");
  const [whoActs, setWhoActs] = useState("");
  const [when, setWhen] = useState("");
  const [expectedResult, setExpectedResult] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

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
  const initiatives = activeCycle?.initiatives ?? [];
  const count = initiatives.length;
  const remaining = Math.max(0, MIN_INITIATIVES_FOR_VOTING - count);
  const unlocked = count >= MIN_INITIATIVES_FOR_VOTING;
  const progressPercent = Math.min(
    100,
    Math.round((count / MIN_INITIATIVES_FOR_VOTING) * 100)
  );

  function fillExample() {
    setEditingId(null);
    setHowCanWe(
      "Como podemos confirmar os agendamentos pelo WhatsApp 24h antes para evitar faltas?"
    );
    setForWhom("Clientes agendados e equipe de recepção");
    setWhoActs("Ana (Recepção)");
    setWhen("Todos os dias às 17h para os horários do dia seguinte");
    setExpectedResult(
      "Reduzir faltas sem aviso em 40% já nas primeiras 2 semanas de teste"
    );
  }

  function startEditing(item: {
    id: string;
    howCanWe: string;
    forWhom: string;
    whoActs: string;
    when: string;
    expectedResult: string;
  }) {
    setEditingId(item.id);
    setHowCanWe(item.howCanWe);
    setForWhom(item.forWhom);
    setWhoActs(item.whoActs);
    setWhen(item.when);
    setExpectedResult(item.expectedResult);
    setError(null);
    setSuccessMsg(null);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function cancelEditing() {
    setEditingId(null);
    setHowCanWe("");
    setForWhom("");
    setWhoActs("");
    setWhen("");
    setExpectedResult("");
  }

  async function handleAddInitiative(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const result = editingId
        ? await updateInitiativeClient(session.companyCode, {
            initiativeId: editingId,
            howCanWe,
            forWhom,
            whoActs,
            when,
            expectedResult,
          })
        : await addInitiativeClient(session.companyCode, {
            participantId: session.participantId,
            howCanWe,
            forWhom,
            whoActs,
            when,
            expectedResult,
          });

      if (!result.ok || !result.workspace) {
        setError(result.error ?? "Erro ao salvar iniciativa.");
        return;
      }

      setWorkspace(result.workspace);
      setEditingId(null);
      setHowCanWe("");
      setForWhom("");
      setWhoActs("");
      setWhen("");
      setExpectedResult("");
      setSuccessMsg(
        editingId
          ? "Iniciativa atualizada com sucesso!"
          : "Iniciativa adicionada ao ciclo com sucesso!"
      );
    } catch {
      setError("Erro de conexão ao salvar iniciativa.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(initiativeId: string) {
    if (!session) return;
    setError(null);
    setSuccessMsg(null);

    try {
      const result = await deleteInitiativeClient(
        session.companyCode,
        initiativeId
      );
      if (!result.ok || !result.workspace) {
        setError(result.error ?? "Não foi possível remover a iniciativa.");
        return;
      }
      setWorkspace(result.workspace);
    } catch {
      setError("Erro ao remover iniciativa.");
    }
  }

  function getParticipantName(id: string): string {
    return (
      workspace?.participants.find((p) => p.id === id)?.name ?? "Participante"
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StepperHeader
        session={session}
        cycleNumber={workspace?.currentCycleNumber ?? 1}
        initiativesCount={count}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-3.5 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        {/* Progress & Lock Gate Banner */}
        <section
          className={`rounded-3xl border p-6 shadow-xs transition ${
            unlocked
              ? "border-emerald-200 bg-emerald-50/80"
              : "border-amber-200 bg-amber-50/70"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                  unlocked
                    ? "bg-emerald-600 text-white"
                    : "bg-amber-500 text-white"
                }`}
              >
                {unlocked ? (
                  <Unlock className="h-5 w-5" />
                ) : (
                  <Lock className="h-5 w-5" />
                )}
              </div>
              <div>
                <h1 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                  {unlocked
                    ? `Votação liberada! (${count} iniciativas cadastradas)`
                    : `Faltam ${remaining} iniciativa${
                        remaining > 1 ? "s" : ""
                      } para liberar a votação`}
                </h1>
                <p className="mt-0.5 text-sm text-slate-600">
                  {unlocked
                    ? "Vocês já atingiram o mínimo de 7 desafios estruturados. Podem continuar adicionando ou ir direto para a votação."
                    : "Para evitar escolher sempre a primeira ideia que aparece, o Ciclo4 pede pelo menos 7 iniciativas antes de abrir a votação."}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!unlocked}
              onClick={() => router.push("/votacao")}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-xs transition ${
                unlocked
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "cursor-not-allowed bg-slate-200 text-slate-500"
              }`}
            >
              Avançar para Votação
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Progresso mínimo para votação</span>
              <span>
                {count} / {MIN_INITIATIVES_FOR_VOTING} iniciativas
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-white/80 ring-1 ring-slate-200/70">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  unlocked ? "bg-emerald-600" : "bg-amber-500"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </section>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Guided 5-Field Form */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Lightbulb className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {editingId
                      ? "Editar iniciativa"
                      : "Transforme uma dor em desafio"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Preencha os 5 campos obrigatórios em linguagem simples.
                  </p>
                </div>
              </div>
              {!editingId && (
                <button
                  type="button"
                  onClick={fillExample}
                  className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Usar exemplo
                </button>
              )}
            </div>

            {editingId && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800">
                <span>Editando iniciativa selecionada</span>
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="inline-flex items-center gap-1 text-indigo-700 hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancelar
                </button>
              </div>
            )}

            <form onSubmit={handleAddInitiative} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  1. Como podemos...? *
                </label>
                <textarea
                  required
                  rows={2}
                  value={howCanWe}
                  onChange={(e) => setHowCanWe(e.target.value)}
                  placeholder="Ex.: Como podemos reduzir a fila do caixa entre 7h e 9h?"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  2. Para quem? *
                </label>
                <input
                  type="text"
                  required
                  value={forWhom}
                  onChange={(e) => setForWhom(e.target.value)}
                  placeholder="Quem sofre com o problema ou se beneficia?"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  3. Quem atua? *
                </label>
                <input
                  type="text"
                  required
                  value={whoActs}
                  onChange={(e) => setWhoActs(e.target.value)}
                  placeholder="Responsável ou equipe que vai testar"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  4. Quando? *
                </label>
                <input
                  type="text"
                  required
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                  placeholder="Momento do problema ou prazo do teste"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  5. Resultado esperado *
                </label>
                <textarea
                  required
                  rows={2}
                  value={expectedResult}
                  onChange={(e) => setExpectedResult(e.target.value)}
                  placeholder="Como saberemos que o MVP funcionou?"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}
              {successMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {successMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {submitting
                  ? "Salvando..."
                  : editingId
                  ? "Salvar Alterações"
                  : "Adicionar Iniciativa"}
              </button>
            </form>
          </section>

          {/* List of Initiatives */}
          <section className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Iniciativas do Ciclo ({count})
              </h2>
            </div>

            {loading ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Carregando iniciativas...
              </div>
            ) : count === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <Lightbulb className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  Nenhuma iniciativa cadastrada ainda neste ciclo.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Use o formulário ao lado para transformar o primeiro problema
                  em desafio.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {initiatives.map((item, idx) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-indigo-200"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700">
                          #{idx + 1}
                        </span>
                        <h3 className="text-base font-bold text-slate-900">
                          {item.howCanWe}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditing(item)}
                          title="Editar iniciativa"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          title="Remover iniciativa"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-2.5 text-xs text-slate-600 sm:grid-cols-2">
                      <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-2.5">
                        <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <div>
                          <span className="font-semibold text-slate-700">
                            Para quem:{" "}
                          </span>
                          {item.forWhom}
                        </div>
                      </div>
                      <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-2.5">
                        <UserCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <div>
                          <span className="font-semibold text-slate-700">
                            Quem atua:{" "}
                          </span>
                          {item.whoActs}
                        </div>
                      </div>
                      <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-2.5">
                        <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <div>
                          <span className="font-semibold text-slate-700">
                            Quando:{" "}
                          </span>
                          {item.when}
                        </div>
                      </div>
                      <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 p-2.5">
                        <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <div>
                          <span className="font-semibold text-emerald-800">
                            Resultado:{" "}
                          </span>
                          <span className="text-emerald-950">
                            {item.expectedResult}
                          </span>
                        </div>
                      </div>
                    </div>

                    {item.priorityJustification && (
                      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                        <strong>Motivo da priorização no Kanban:</strong>{" "}
                        {item.priorityJustification}
                      </div>
                    )}

                    {item.raci && (
                      <div className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2 text-xs text-indigo-950">
                        <strong>Matriz RACI:</strong> R: {item.raci.responsible}{" "}
                        • A (Único Dono): {item.raci.accountable}
                        {item.raci.consulted
                          ? ` • C: ${item.raci.consulted}`
                          : ""}
                        {item.raci.informed
                          ? ` • I: ${item.raci.informed}`
                          : ""}
                      </div>
                    )}

                    <p className="mt-3 text-[11px] text-slate-400">
                      Sugerida por{" "}
                      <span className="font-medium text-slate-600">
                        {getParticipantName(item.createdByParticipantId)}
                      </span>
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
