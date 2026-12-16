import { apiUrl } from "./api-url";
import {
  Cycle,
  EarlyExitType,
  Initiative,
  KanbanStatus,
  MIN_INITIATIVES_FOR_VOTING,
  PRIME_WEIGHTS,
  PdsaTracking,
  PrimeWeight,
  RaciMatrix,
  VoteAllocation,
  VotingMode,
  Workspace,
} from "./types";

export type ClientWorkspace = Omit<Workspace, "pin">;

const DEMO_CODE = "exemplo-demo";
const DEMO_STORAGE_KEY = "ciclo4_demo_workspace_v1";

function isDemo(companyCode: string): boolean {
  return companyCode.trim().toLowerCase() === DEMO_CODE;
}

function getDemoFromSession(): ClientWorkspace | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DEMO_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ClientWorkspace) : null;
  } catch {
    return null;
  }
}

function saveDemoToSession(ws: ClientWorkspace): ClientWorkspace {
  if (typeof window !== "undefined") {
    ws.updatedAt = new Date().toISOString();
    window.sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(ws));
  }
  return ws;
}

export function resetDemoSession(): void {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
  }
}

function getActiveCycle(ws: ClientWorkspace): Cycle {
  const cycle = ws.cycles.find((c) => c.cycleNumber === ws.currentCycleNumber);
  if (!cycle) throw new Error("Ciclo ativo não encontrado.");
  return cycle;
}

export async function fetchWorkspaceClient(
  companyCode: string
): Promise<{ ok: boolean; workspace?: ClientWorkspace; error?: string }> {
  if (isDemo(companyCode)) {
    const cached = getDemoFromSession();
    if (cached) {
      return { ok: true, workspace: cached };
    }
  }

  const res = await fetch(apiUrl(`/api/workspaces/${companyCode}`));
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data.error ?? "Erro ao carregar empresa." };
  }

  if (isDemo(companyCode) && data.workspace) {
    saveDemoToSession(data.workspace);
  }
  return { ok: true, workspace: data.workspace };
}

export async function addInitiativeClient(
  companyCode: string,
  payload: {
    participantId: string;
    howCanWe: string;
    forWhom: string;
    whoActs: string;
    when: string;
    expectedResult: string;
  }
): Promise<{ ok: boolean; workspace?: ClientWorkspace; error?: string }> {
  if (!isDemo(companyCode)) {
    const res = await fetch(
      apiUrl(`/api/workspaces/${companyCode}/initiatives`),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json().catch(() => ({}));
    return res.ok
      ? { ok: true, workspace: data.workspace }
      : { ok: false, error: data.error ?? "Erro ao salvar iniciativa." };
  }

  const loaded = await fetchWorkspaceClient(companyCode);
  if (!loaded.ok || !loaded.workspace) return loaded;
  const ws = structuredClone(loaded.workspace);
  const cycle = getActiveCycle(ws);

  const fields = {
    howCanWe: payload.howCanWe.trim(),
    forWhom: payload.forWhom.trim(),
    whoActs: payload.whoActs.trim(),
    when: payload.when.trim(),
    expectedResult: payload.expectedResult.trim(),
  };
  if (
    !fields.howCanWe ||
    !fields.forWhom ||
    !fields.whoActs ||
    !fields.when ||
    !fields.expectedResult
  ) {
    return { ok: false, error: "Todos os 5 campos da iniciativa são obrigatórios." };
  }

  const newInit: Initiative = {
    id: `init-${Date.now().toString(36)}`,
    ...fields,
    kanbanStatus: "todo",
    createdByParticipantId: payload.participantId,
    createdAt: new Date().toISOString(),
  };
  cycle.initiatives.push(newInit);
  if (
    cycle.initiatives.length >= MIN_INITIATIVES_FOR_VOTING &&
    cycle.status === "ideation"
  ) {
    cycle.status = "voting";
  }

  return { ok: true, workspace: saveDemoToSession(ws) };
}

export async function updateInitiativeClient(
  companyCode: string,
  payload: {
    initiativeId: string;
    howCanWe?: string;
    forWhom?: string;
    whoActs?: string;
    when?: string;
    expectedResult?: string;
    kanbanStatus?: KanbanStatus;
    raci?: RaciMatrix;
    priorityJustification?: string;
    earlyExitType?: EarlyExitType;
    earlyExitReason?: string;
  }
): Promise<{ ok: boolean; workspace?: ClientWorkspace; error?: string }> {
  if (!isDemo(companyCode)) {
    const res = await fetch(
      apiUrl(`/api/workspaces/${companyCode}/initiatives`),
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json().catch(() => ({}));
    return res.ok
      ? { ok: true, workspace: data.workspace }
      : { ok: false, error: data.error ?? "Erro ao atualizar iniciativa." };
  }

  const loaded = await fetchWorkspaceClient(companyCode);
  if (!loaded.ok || !loaded.workspace) return loaded;
  const ws = structuredClone(loaded.workspace);
  const cycle = getActiveCycle(ws);
  const item = cycle.initiatives.find((i) => i.id === payload.initiativeId);
  if (!item) return { ok: false, error: "Iniciativa não encontrada." };

  if (payload.howCanWe !== undefined) item.howCanWe = payload.howCanWe.trim();
  if (payload.forWhom !== undefined) item.forWhom = payload.forWhom.trim();
  if (payload.whoActs !== undefined) item.whoActs = payload.whoActs.trim();
  if (payload.when !== undefined) item.when = payload.when.trim();
  if (payload.expectedResult !== undefined) {
    item.expectedResult = payload.expectedResult.trim();
  }

  if (payload.kanbanStatus !== undefined) {
    const currentStatus = item.kanbanStatus ?? "todo";
    const activeOther = cycle.initiatives.find(
      (i) =>
        i.id !== item.id &&
        (i.kanbanStatus === "in_progress" || i.kanbanStatus === "testing")
    );
    if (
      activeOther &&
      (payload.kanbanStatus === "in_progress" ||
        payload.kanbanStatus === "testing" ||
        payload.kanbanStatus === "todo")
    ) {
      return {
        ok: false,
        error:
          "Já existe uma iniciativa em Andamento ou em Teste. Conclua, cancele, pause ou congele a atual antes de mover outra.",
      };
    }
    if (
      (currentStatus === "in_progress" || currentStatus === "testing") &&
      payload.kanbanStatus === "todo"
    ) {
      return {
        ok: false,
        error:
          "Enquanto uma atividade estiver em Andamento ou em Teste, ela não pode voltar para A Fazer.",
      };
    }
    if (
      payload.kanbanStatus === "done" &&
      payload.earlyExitReason !== undefined
    ) {
      item.earlyExitType = payload.earlyExitType ?? "paused";
      item.earlyExitReason = payload.earlyExitReason.trim();
    } else {
      delete item.earlyExitType;
      delete item.earlyExitReason;
    }
    item.kanbanStatus = payload.kanbanStatus;
  }

  if (payload.raci !== undefined) {
    item.raci = {
      responsible: payload.raci.responsible.trim(),
      accountable: payload.raci.accountable.trim(),
      consulted: (payload.raci.consulted ?? "").trim(),
      informed: (payload.raci.informed ?? "").trim(),
    };
  }
  if (payload.priorityJustification !== undefined) {
    item.priorityJustification = payload.priorityJustification.trim();
  }

  return { ok: true, workspace: saveDemoToSession(ws) };
}

export async function deleteInitiativeClient(
  companyCode: string,
  initiativeId: string
): Promise<{ ok: boolean; workspace?: ClientWorkspace; error?: string }> {
  if (!isDemo(companyCode)) {
    const res = await fetch(
      apiUrl(
        `/api/workspaces/${companyCode}/initiatives?initiativeId=${encodeURIComponent(
          initiativeId
        )}`
      ),
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => ({}));
    return res.ok
      ? { ok: true, workspace: data.workspace }
      : { ok: false, error: data.error ?? "Erro ao remover iniciativa." };
  }

  const loaded = await fetchWorkspaceClient(companyCode);
  if (!loaded.ok || !loaded.workspace) return loaded;
  const ws = structuredClone(loaded.workspace);
  const cycle = getActiveCycle(ws);
  cycle.initiatives = cycle.initiatives.filter((i) => i.id !== initiativeId);
  cycle.votes = cycle.votes.map((v) => {
    const filtered = v.allocations.filter((a) => a.initiativeId !== initiativeId);
    return {
      ...v,
      allocations: filtered,
      isDraft: filtered.length === 5 ? v.isDraft : true,
    };
  });
  if (cycle.initiatives.length < MIN_INITIATIVES_FOR_VOTING) {
    cycle.status = "ideation";
  }
  return { ok: true, workspace: saveDemoToSession(ws) };
}

export async function saveVoteClient(
  companyCode: string,
  payload: {
    participantId: string;
    allocations: VoteAllocation[];
    isDraft: boolean;
    isTieBreaker?: boolean;
  }
): Promise<{ ok: boolean; workspace?: ClientWorkspace; error?: string }> {
  if (!isDemo(companyCode)) {
    const res = await fetch(apiUrl(`/api/workspaces/${companyCode}/votes`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok
      ? { ok: true, workspace: data.workspace }
      : { ok: false, error: data.error ?? "Erro ao salvar votação." };
  }

  const loaded = await fetchWorkspaceClient(companyCode);
  if (!loaded.ok || !loaded.workspace) return loaded;
  const ws = structuredClone(loaded.workspace);
  const cycle = getActiveCycle(ws);

  const usedWeights = new Set<PrimeWeight>();
  const usedInits = new Set<string>();
  for (const a of payload.allocations) {
    if (!PRIME_WEIGHTS.includes(a.weight)) {
      return { ok: false, error: "Peso primo inválido." };
    }
    if (usedWeights.has(a.weight) || usedInits.has(a.initiativeId)) {
      return { ok: false, error: "Ficha ou iniciativa duplicada." };
    }
    usedWeights.add(a.weight);
    usedInits.add(a.initiativeId);
  }

  const targetList = payload.isTieBreaker
    ? (cycle.tieBreakerVotes = cycle.tieBreakerVotes ?? [])
    : cycle.votes;
  const idx = targetList.findIndex(
    (v) => v.participantId === payload.participantId
  );
  const record = {
    participantId: payload.participantId,
    allocations: payload.allocations,
    isDraft: payload.isDraft,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) targetList[idx] = record;
  else targetList.push(record);

  return { ok: true, workspace: saveDemoToSession(ws) };
}

export async function patchCycleClient(
  companyCode: string,
  payload: {
    participantId?: string;
    votingMode?: VotingMode;
    tiedInitiativeIds?: string[];
    nextInitiativeId?: string;
    pdsaTracking?: PdsaTracking;
    winningInitiativeId?: string | null;
  }
): Promise<{ ok: boolean; workspace?: ClientWorkspace; error?: string }> {
  if (!isDemo(companyCode)) {
    const res = await fetch(apiUrl(`/api/workspaces/${companyCode}/cycle`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok
      ? { ok: true, workspace: data.workspace }
      : { ok: false, error: data.error ?? "Erro ao atualizar ciclo." };
  }

  const loaded = await fetchWorkspaceClient(companyCode);
  if (!loaded.ok || !loaded.workspace) return loaded;
  const ws = structuredClone(loaded.workspace);
  const cycle = getActiveCycle(ws);

  if (payload.votingMode !== undefined) {
    cycle.votingMode = payload.votingMode;
  } else if (payload.tiedInitiativeIds !== undefined) {
    cycle.tieBreakerInitiativeIds = payload.tiedInitiativeIds;
    cycle.tieBreakerVotes = [];
  } else if (payload.nextInitiativeId !== undefined) {
    const target = cycle.initiatives.find(
      (i) => i.id === payload.nextInitiativeId
    );
    if (!target) return { ok: false, error: "Iniciativa não encontrada." };
    cycle.winningInitiativeId = target.id;
    if (!target.kanbanStatus || target.kanbanStatus === "todo") {
      target.kanbanStatus = "in_progress";
    }
  } else if (payload.pdsaTracking !== undefined) {
    cycle.pdsaTracking = { ...payload.pdsaTracking };
    if (payload.winningInitiativeId !== undefined) {
      cycle.winningInitiativeId = payload.winningInitiativeId;
    }
  }

  return { ok: true, workspace: saveDemoToSession(ws) };
}

export async function startNextCycleClient(
  companyCode: string,
  winningInitiativeId: string | null
): Promise<{ ok: boolean; workspace?: ClientWorkspace; error?: string }> {
  if (!isDemo(companyCode)) {
    const res = await fetch(apiUrl(`/api/workspaces/${companyCode}/cycle`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ winningInitiativeId }),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok
      ? { ok: true, workspace: data.workspace }
      : { ok: false, error: data.error ?? "Erro ao abrir próximo ciclo." };
  }

  const loaded = await fetchWorkspaceClient(companyCode);
  if (!loaded.ok || !loaded.workspace) return loaded;
  const ws = structuredClone(loaded.workspace);
  const currentCycle = getActiveCycle(ws);
  const now = new Date().toISOString();

  currentCycle.status = "completed";
  currentCycle.closedAt = now;
  if (winningInitiativeId) {
    currentCycle.winningInitiativeId = winningInitiativeId;
  }

  const nextNum = ws.currentCycleNumber + 1;
  ws.currentCycleNumber = nextNum;
  ws.cycles.push({
    cycleNumber: nextNum,
    status: "ideation",
    votingMode: currentCycle.votingMode ?? "open",
    startedAt: now,
    closedAt: null,
    winningInitiativeId: null,
    initiatives: [],
    votes: [],
    pdsaTracking: {
      companyStory: currentCycle.pdsaTracking.companyStory ?? "",
      week1Summary: "",
      week2MvpDesign: "",
      week3Execution: "",
      week4Monitoring: "",
      week4Decision: "pending",
    },
  });

  return { ok: true, workspace: saveDemoToSession(ws) };
}
