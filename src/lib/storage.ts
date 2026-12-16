import fs from "node:fs/promises";
import path from "node:path";
import {
  Cycle,
  EarlyExitType,
  Initiative,
  KanbanStatus,
  MIN_INITIATIVES_FOR_VOTING,
  PRIME_WEIGHTS,
  Participant,
  ParticipantRole,
  PdsaTracking,
  PrimeWeight,
  RaciMatrix,
  VoteAllocation,
  VotingMode,
  Workspace,
} from "./types";

const WORKSPACES_DIR = path.join(process.cwd(), "data", "workspaces");

export class StorageError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "StorageError";
    this.statusCode = statusCode;
  }
}

export function sanitizeCompanyCode(raw: string): string {
  const normalized = raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!/^[a-z0-9-]{2,40}$/.test(normalized)) {
    throw new StorageError(
      "O código da empresa deve ter entre 2 e 40 caracteres (letras, números ou hífen).",
      400
    );
  }
  return normalized;
}

export function validatePin(pin: string): string {
  const cleaned = pin.trim();
  if (!/^\d{4}$/.test(cleaned)) {
    throw new StorageError("O PIN deve conter exatamente 4 dígitos numéricos.", 400);
  }
  return cleaned;
}

function getWorkspacePath(companyCode: string): string {
  const safeCode = sanitizeCompanyCode(companyCode);
  return path.join(WORKSPACES_DIR, `${safeCode}.json`);
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

export function validateWorkspaceSchema(data: unknown): Workspace {
  if (!data || typeof data !== "object") {
    throw new StorageError("Estrutura de workspace inválida.", 500);
  }

  const ws = data as Workspace;

  if (typeof ws.companyCode !== "string" || !/^[a-z0-9-]{2,40}$/.test(ws.companyCode)) {
    throw new StorageError("companyCode inválido no arquivo JSON.", 500);
  }
  if (typeof ws.companyName !== "string" || ws.companyName.trim().length === 0) {
    throw new StorageError("companyName inválido no arquivo JSON.", 500);
  }
  if (typeof ws.pin !== "string" || !/^\d{4}$/.test(ws.pin)) {
    throw new StorageError("PIN inválido no arquivo JSON.", 500);
  }
  if (!Array.isArray(ws.participants) || !Array.isArray(ws.cycles) || ws.cycles.length === 0) {
    throw new StorageError("Participantes ou ciclos ausentes no workspace.", 500);
  }

  for (const participant of ws.participants) {
    if (participant.role !== "facilitator" && participant.role !== "participant") {
      participant.role = "participant";
    }
  }

  for (const cycle of ws.cycles) {
    if (
      typeof cycle.cycleNumber !== "number" ||
      !Array.isArray(cycle.initiatives) ||
      !Array.isArray(cycle.votes) ||
      !cycle.pdsaTracking
    ) {
      throw new StorageError("Ciclo com estrutura inválida no workspace.", 500);
    }
    if (cycle.votingMode !== "open" && cycle.votingMode !== "anonymous") {
      cycle.votingMode = "open";
    }
  }

  return ws;
}

export async function readWorkspace(companyCode: string): Promise<Workspace | null> {
  const filePath = getWorkspacePath(companyCode);
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return validateWorkspaceSchema(parsed);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    if (error instanceof StorageError) {
      throw error;
    }
    throw new StorageError("Não foi possível ler os dados da empresa.", 500);
  }
}

export async function writeWorkspaceAtomic(workspace: Workspace): Promise<Workspace> {
  const validated = validateWorkspaceSchema(workspace);
  validated.updatedAt = new Date().toISOString();

  await fs.mkdir(WORKSPACES_DIR, { recursive: true });
  const filePath = getWorkspacePath(validated.companyCode);
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;

  const serialized = JSON.stringify(validated, null, 2);
  await fs.writeFile(tempPath, serialized, "utf-8");
  await fs.rename(tempPath, filePath);

  return validated;
}

export function getActiveCycle(workspace: Workspace): Cycle {
  const found = workspace.cycles.find(
    (c) => c.cycleNumber === workspace.currentCycleNumber
  );
  if (!found) {
    throw new StorageError("Ciclo ativo não encontrado.", 404);
  }
  return found;
}

export async function accessOrCreateWorkspace(params: {
  companyCode: string;
  companyName?: string;
  pin: string;
  participantName: string;
  participantArea?: string;
  participantRole?: ParticipantRole;
}): Promise<{ workspace: Workspace; participant: Participant; isNewWorkspace: boolean }> {
  const safeCode = sanitizeCompanyCode(params.companyCode);
  const validPin = validatePin(params.pin);
  const participantName = params.participantName.trim();
  const participantArea = params.participantArea?.trim() || undefined;
  const requestedRole: ParticipantRole =
    params.participantRole === "facilitator" ? "facilitator" : "participant";

  if (participantName.length < 2) {
    throw new StorageError("Informe o nome do participante (mínimo 2 letras).", 400);
  }

  const existing = await readWorkspace(safeCode);
  const now = new Date().toISOString();

  if (existing) {
    if (existing.pin !== validPin) {
      throw new StorageError("PIN incorreto para esta empresa.", 401);
    }

    let participant = existing.participants.find(
      (p) => p.name.toLowerCase() === participantName.toLowerCase()
    );

    if (!participant) {
      participant = {
        id: createId("part"),
        name: participantName,
        area: participantArea,
        role: requestedRole,
        joinedAt: now,
      };
      existing.participants.push(participant);
    } else {
      if (participantArea && participant.area !== participantArea) {
        participant.area = participantArea;
      }
      if (params.participantRole) {
        participant.role = requestedRole;
      }
    }

    const saved = await writeWorkspaceAtomic(existing);
    return { workspace: saved, participant, isNewWorkspace: false };
  }

  const participant: Participant = {
    id: createId("part"),
    name: participantName,
    area: participantArea,
    role: params.participantRole ?? "facilitator",
    joinedAt: now,
  };

  const displayName =
    params.companyName?.trim() ||
    safeCode
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  const newWorkspace: Workspace = {
    companyCode: safeCode,
    companyName: displayName,
    pin: validPin,
    createdAt: now,
    updatedAt: now,
    currentCycleNumber: 1,
    participants: [participant],
    cycles: [
      {
        cycleNumber: 1,
        status: "ideation",
        votingMode: "open",
        startedAt: now,
        closedAt: null,
        winningInitiativeId: null,
        initiatives: [],
        votes: [],
        pdsaTracking: {
          companyStory: "",
          week1Summary: "",
          week2MvpDesign: "",
          week3Execution: "",
          week4Monitoring: "",
          week4Decision: "pending",
        },
      },
    ],
  };

  const saved = await writeWorkspaceAtomic(newWorkspace);
  return { workspace: saved, participant, isNewWorkspace: true };
}

export async function addInitiative(params: {
  companyCode: string;
  participantId: string;
  howCanWe: string;
  forWhom: string;
  whoActs: string;
  when: string;
  expectedResult: string;
}): Promise<Workspace> {
  const workspace = await readWorkspace(params.companyCode);
  if (!workspace) {
    throw new StorageError("Empresa não encontrada.", 404);
  }

  const fields = {
    howCanWe: params.howCanWe.trim(),
    forWhom: params.forWhom.trim(),
    whoActs: params.whoActs.trim(),
    when: params.when.trim(),
    expectedResult: params.expectedResult.trim(),
  };

  if (
    !fields.howCanWe ||
    !fields.forWhom ||
    !fields.whoActs ||
    !fields.when ||
    !fields.expectedResult
  ) {
    throw new StorageError(
      "Todos os 5 campos da iniciativa são obrigatórios.",
      400
    );
  }

  const cycle = getActiveCycle(workspace);
  const newInitiative: Initiative = {
    id: createId("init"),
    ...fields,
    kanbanStatus: "todo",
    createdByParticipantId: params.participantId,
    createdAt: new Date().toISOString(),
  };

  cycle.initiatives.push(newInitiative);
  if (
    cycle.initiatives.length >= MIN_INITIATIVES_FOR_VOTING &&
    cycle.status === "ideation"
  ) {
    cycle.status = "voting";
  }

  return writeWorkspaceAtomic(workspace);
}

export async function deleteInitiative(params: {
  companyCode: string;
  initiativeId: string;
}): Promise<Workspace> {
  const workspace = await readWorkspace(params.companyCode);
  if (!workspace) {
    throw new StorageError("Empresa não encontrada.", 404);
  }

  const cycle = getActiveCycle(workspace);
  const exists = cycle.initiatives.some((i) => i.id === params.initiativeId);
  if (!exists) {
    throw new StorageError("Iniciativa não encontrada.", 404);
  }

  cycle.initiatives = cycle.initiatives.filter((i) => i.id !== params.initiativeId);
  // Remove any vote allocations pointing to the deleted initiative
  cycle.votes = cycle.votes.map((vote) => ({
    ...vote,
    allocations: vote.allocations.filter(
      (a) => a.initiativeId !== params.initiativeId
    ),
    isDraft:
      vote.allocations.filter((a) => a.initiativeId !== params.initiativeId)
        .length === 5
        ? vote.isDraft
        : true,
  }));

  if (cycle.initiatives.length < MIN_INITIATIVES_FOR_VOTING) {
    cycle.status = "ideation";
  }

  return writeWorkspaceAtomic(workspace);
}

export async function updateInitiative(params: {
  companyCode: string;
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
}): Promise<Workspace> {
  const workspace = await readWorkspace(params.companyCode);
  if (!workspace) {
    throw new StorageError("Empresa não encontrada.", 404);
  }

  const cycle = getActiveCycle(workspace);
  const initiative = cycle.initiatives.find(
    (i) => i.id === params.initiativeId
  );
  if (!initiative) {
    throw new StorageError("Iniciativa não encontrada.", 404);
  }

  if (params.howCanWe !== undefined) {
    const val = params.howCanWe.trim();
    if (!val) throw new StorageError("O campo 'Como podemos...?' é obrigatório.", 400);
    initiative.howCanWe = val;
  }
  if (params.forWhom !== undefined) {
    const val = params.forWhom.trim();
    if (!val) throw new StorageError("O campo 'Para quem?' é obrigatório.", 400);
    initiative.forWhom = val;
  }
  if (params.whoActs !== undefined) {
    const val = params.whoActs.trim();
    if (!val) throw new StorageError("O campo 'Quem atua?' é obrigatório.", 400);
    initiative.whoActs = val;
  }
  if (params.when !== undefined) {
    const val = params.when.trim();
    if (!val) throw new StorageError("O campo 'Quando?' é obrigatório.", 400);
    initiative.when = val;
  }
  if (params.expectedResult !== undefined) {
    const val = params.expectedResult.trim();
    if (!val) throw new StorageError("O campo 'Resultado esperado' é obrigatório.", 400);
    initiative.expectedResult = val;
  }
  if (params.kanbanStatus !== undefined) {
    const validStatuses: KanbanStatus[] = [
      "todo",
      "in_progress",
      "testing",
      "done",
    ];
    if (!validStatuses.includes(params.kanbanStatus)) {
      throw new StorageError("Status Kanban inválido.", 400);
    }

    const currentStatus = initiative.kanbanStatus ?? "todo";
    const activeOther = cycle.initiatives.find(
      (i) =>
        i.id !== initiative.id &&
        (i.kanbanStatus === "in_progress" || i.kanbanStatus === "testing")
    );

    // Regra: enquanto houver uma iniciativa em andamento ou em teste, não pode puxar nova nem voltar
    if (
      activeOther &&
      (params.kanbanStatus === "in_progress" ||
        params.kanbanStatus === "testing" ||
        params.kanbanStatus === "todo")
    ) {
      throw new StorageError(
        "Já existe uma iniciativa em Andamento ou em Teste. Conclua, cancele, pause ou congele a atual antes de mover outra.",
        409
      );
    }

    // Regra: a iniciativa em andamento/teste não pode voltar para A Fazer
    if (
      (currentStatus === "in_progress" || currentStatus === "testing") &&
      params.kanbanStatus === "todo"
    ) {
      throw new StorageError(
        "Enquanto uma atividade estiver em Andamento ou em Teste, ela não pode voltar para A Fazer. Conclua, cancele, pause ou congele primeiro.",
        409
      );
    }

    if (params.kanbanStatus === "done" && params.earlyExitReason !== undefined) {
      const reason = params.earlyExitReason.trim();
      if (!reason) {
        throw new StorageError(
          "Informe o motivo pelo qual a iniciativa foi cancelada, pausada ou congelada.",
          400
        );
      }
      initiative.earlyExitType = params.earlyExitType ?? "paused";
      initiative.earlyExitReason = reason;
    } else if (params.kanbanStatus === "done") {
      // Conclusão normal limpa eventual saída antecipada anterior
      delete initiative.earlyExitType;
      delete initiative.earlyExitReason;
    } else {
      // Ao retomar de Concluída (vermelha) para todo / in_progress / testing
      delete initiative.earlyExitType;
      delete initiative.earlyExitReason;
    }

    initiative.kanbanStatus = params.kanbanStatus;
  }
  if (params.raci !== undefined) {
    const r = params.raci;
    if (!r.responsible?.trim() || !r.accountable?.trim()) {
      throw new StorageError(
        "Na Matriz RACI, informe pelo menos o Responsável (Execução) e o Único Dono (Autoridade).",
        400
      );
    }
    initiative.raci = {
      responsible: r.responsible.trim(),
      accountable: r.accountable.trim(),
      consulted: (r.consulted ?? "").trim(),
      informed: (r.informed ?? "").trim(),
    };
  }
  if (params.priorityJustification !== undefined) {
    const j = params.priorityJustification.trim();
    if (!j) {
      throw new StorageError(
        "Informe a justificativa para priorizar esta iniciativa em detrimento das mais votadas.",
        400
      );
    }
    initiative.priorityJustification = j;
  }

  return writeWorkspaceAtomic(workspace);
}

export async function saveParticipantVote(params: {
  companyCode: string;
  participantId: string;
  allocations: VoteAllocation[];
  isDraft: boolean;
}): Promise<Workspace> {
  const workspace = await readWorkspace(params.companyCode);
  if (!workspace) {
    throw new StorageError("Empresa não encontrada.", 404);
  }

  const participantExists = workspace.participants.some(
    (p) => p.id === params.participantId
  );
  if (!participantExists) {
    throw new StorageError("Participante não pertence a esta empresa.", 403);
  }

  const cycle = getActiveCycle(workspace);
  if (cycle.initiatives.length < MIN_INITIATIVES_FOR_VOTING) {
    throw new StorageError(
      `A votação só é liberada com pelo menos ${MIN_INITIATIVES_FOR_VOTING} iniciativas cadastradas.`,
      400
    );
  }

  const usedWeights = new Set<PrimeWeight>();
  const usedInitiatives = new Set<string>();
  const validInitiativeIds = new Set(cycle.initiatives.map((i) => i.id));

  for (const alloc of params.allocations) {
    if (!PRIME_WEIGHTS.includes(alloc.weight)) {
      throw new StorageError(
        `Peso inválido (${alloc.weight}). Use apenas os números primos 2, 3, 5, 7 ou 11.`,
        400
      );
    }
    if (usedWeights.has(alloc.weight)) {
      throw new StorageError(
        `O peso primo ${alloc.weight} só pode ser usado uma única vez.`,
        400
      );
    }
    if (!validInitiativeIds.has(alloc.initiativeId)) {
      throw new StorageError("Iniciativa votada não existe neste ciclo.", 400);
    }
    if (usedInitiatives.has(alloc.initiativeId)) {
      throw new StorageError(
        "Cada iniciativa pode receber no máximo 1 ficha do mesmo participante.",
        400
      );
    }
    usedWeights.add(alloc.weight);
    usedInitiatives.add(alloc.initiativeId);
  }

  if (!params.isDraft && params.allocations.length !== PRIME_WEIGHTS.length) {
    throw new StorageError(
      "Para finalizar o voto, você precisa alocar todas as 5 fichas (2, 3, 5, 7 e 11).",
      400
    );
  }

  const now = new Date().toISOString();
  const existingVoteIdx = cycle.votes.findIndex(
    (v) => v.participantId === params.participantId
  );

  const voteRecord = {
    participantId: params.participantId,
    allocations: params.allocations,
    isDraft: params.isDraft,
    updatedAt: now,
  };

  if (existingVoteIdx >= 0) {
    cycle.votes[existingVoteIdx] = voteRecord;
  } else {
    cycle.votes.push(voteRecord);
  }

  return writeWorkspaceAtomic(workspace);
}

export async function updatePdsaTracking(params: {
  companyCode: string;
  pdsaTracking: PdsaTracking;
  winningInitiativeId?: string | null;
}): Promise<Workspace> {
  const workspace = await readWorkspace(params.companyCode);
  if (!workspace) {
    throw new StorageError("Empresa não encontrada.", 404);
  }

  const cycle = getActiveCycle(workspace);
  cycle.pdsaTracking = {
    companyStory: params.pdsaTracking.companyStory ?? cycle.pdsaTracking.companyStory ?? "",
    week1Summary: params.pdsaTracking.week1Summary ?? "",
    week2MvpDesign: params.pdsaTracking.week2MvpDesign ?? "",
    week3Execution: params.pdsaTracking.week3Execution ?? "",
    week4Monitoring: params.pdsaTracking.week4Monitoring ?? "",
    week4Decision: params.pdsaTracking.week4Decision ?? "pending",
  };

  if (params.winningInitiativeId !== undefined) {
    cycle.winningInitiativeId = params.winningInitiativeId;
  }

  if (cycle.status === "voting" || cycle.status === "ideation") {
    cycle.status = "pdsa";
  }

  return writeWorkspaceAtomic(workspace);
}

export async function updateVotingMode(params: {
  companyCode: string;
  participantId: string;
  votingMode: VotingMode;
}): Promise<Workspace> {
  const workspace = await readWorkspace(params.companyCode);
  if (!workspace) {
    throw new StorageError("Empresa não encontrada.", 404);
  }

  const requester = workspace.participants.find(
    (p) => p.id === params.participantId
  );
  if (!requester || requester.role !== "facilitator") {
    throw new StorageError(
      "Apenas o Facilitador pode alterar entre votação aberta e anônima.",
      403
    );
  }

  if (params.votingMode !== "open" && params.votingMode !== "anonymous") {
    throw new StorageError("Modo de votação inválido.", 400);
  }

  const cycle = getActiveCycle(workspace);
  cycle.votingMode = params.votingMode;
  return writeWorkspaceAtomic(workspace);
}

export async function openTieBreakerVoting(params: {
  companyCode: string;
  tiedInitiativeIds: string[];
}): Promise<Workspace> {
  const workspace = await readWorkspace(params.companyCode);
  if (!workspace) {
    throw new StorageError("Empresa não encontrada.", 404);
  }
  if (!Array.isArray(params.tiedInitiativeIds) || params.tiedInitiativeIds.length < 2) {
    throw new StorageError(
      "É necessário haver pelo menos 2 iniciativas empatadas em 1º lugar para abrir desempate.",
      400
    );
  }

  const cycle = getActiveCycle(workspace);
  const validIds = new Set(cycle.initiatives.map((i) => i.id));
  const filtered = params.tiedInitiativeIds.filter((id) => validIds.has(id));
  if (filtered.length < 2) {
    throw new StorageError("Iniciativas de desempate inválidas.", 400);
  }

  cycle.tieBreakerInitiativeIds = filtered;
  cycle.tieBreakerVotes = [];
  return writeWorkspaceAtomic(workspace);
}

export async function saveTieBreakerVote(params: {
  companyCode: string;
  participantId: string;
  allocations: VoteAllocation[];
  isDraft: boolean;
}): Promise<Workspace> {
  const workspace = await readWorkspace(params.companyCode);
  if (!workspace) {
    throw new StorageError("Empresa não encontrada.", 404);
  }
  const participantExists = workspace.participants.some(
    (p) => p.id === params.participantId
  );
  if (!participantExists) {
    throw new StorageError("Participante não pertence a esta empresa.", 403);
  }

  const cycle = getActiveCycle(workspace);
  const tiedIds = cycle.tieBreakerInitiativeIds ?? [];
  if (tiedIds.length < 2) {
    throw new StorageError("Não há votação de desempate aberta neste ciclo.", 400);
  }

  const tiedSet = new Set(tiedIds);
  const usedWeights = new Set<PrimeWeight>();
  const usedInitiatives = new Set<string>();

  for (const alloc of params.allocations) {
    if (!PRIME_WEIGHTS.includes(alloc.weight)) {
      throw new StorageError(
        `Peso inválido (${alloc.weight}). Use apenas 2, 3, 5, 7 ou 11.`,
        400
      );
    }
    if (usedWeights.has(alloc.weight)) {
      throw new StorageError(
        `O peso primo ${alloc.weight} só pode ser usado uma única vez.`,
        400
      );
    }
    if (!tiedSet.has(alloc.initiativeId)) {
      throw new StorageError(
        "No desempate, vote apenas nas iniciativas empatadas em 1º lugar.",
        400
      );
    }
    if (usedInitiatives.has(alloc.initiativeId)) {
      throw new StorageError(
        "Cada iniciativa empatada recebe no máximo 1 ficha.",
        400
      );
    }
    usedWeights.add(alloc.weight);
    usedInitiatives.add(alloc.initiativeId);
  }

  const requiredCount = Math.min(tiedIds.length, PRIME_WEIGHTS.length);
  if (!params.isDraft && params.allocations.length !== requiredCount) {
    throw new StorageError(
      `No desempate, aloque uma ficha prima distinta para cada uma das ${requiredCount} iniciativas empatadas.`,
      400
    );
  }

  const now = new Date().toISOString();
  const list = cycle.tieBreakerVotes ?? [];
  const idx = list.findIndex((v) => v.participantId === params.participantId);
  const record = {
    participantId: params.participantId,
    allocations: params.allocations,
    isDraft: params.isDraft,
    updatedAt: now,
  };
  if (idx >= 0) {
    list[idx] = record;
  } else {
    list.push(record);
  }
  cycle.tieBreakerVotes = list;
  return writeWorkspaceAtomic(workspace);
}

export async function promoteNextInitiative(params: {
  companyCode: string;
  nextInitiativeId: string;
}): Promise<Workspace> {
  const workspace = await readWorkspace(params.companyCode);
  if (!workspace) {
    throw new StorageError("Empresa não encontrada.", 404);
  }
  const cycle = getActiveCycle(workspace);
  const target = cycle.initiatives.find((i) => i.id === params.nextInitiativeId);
  if (!target) {
    throw new StorageError("Próxima iniciativa não encontrada.", 404);
  }

  cycle.winningInitiativeId = target.id;
  if (!target.kanbanStatus || target.kanbanStatus === "todo") {
    target.kanbanStatus = "in_progress";
  }
  return writeWorkspaceAtomic(workspace);
}

export async function startNextCycle(params: {
  companyCode: string;
  winningInitiativeId?: string | null;
}): Promise<Workspace> {
  const workspace = await readWorkspace(params.companyCode);
  if (!workspace) {
    throw new StorageError("Empresa não encontrada.", 404);
  }

  const currentCycle = getActiveCycle(workspace);
  const now = new Date().toISOString();

  currentCycle.status = "completed";
  currentCycle.closedAt = now;
  if (params.winningInitiativeId) {
    currentCycle.winningInitiativeId = params.winningInitiativeId;
  }

  const nextCycleNumber = workspace.currentCycleNumber + 1;
  workspace.currentCycleNumber = nextCycleNumber;
  workspace.cycles.push({
    cycleNumber: nextCycleNumber,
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

  return writeWorkspaceAtomic(workspace);
}
