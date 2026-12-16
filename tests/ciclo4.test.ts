import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, describe, it } from "node:test";
import { calculateCycleRanking } from "../src/lib/scoring.ts";
import {
  accessOrCreateWorkspace,
  addInitiative,
  openTieBreakerVoting,
  promoteNextInitiative,
  saveParticipantVote,
  saveTieBreakerVote,
  startNextCycle,
  StorageError,
  updateInitiative,
  updatePdsaTracking,
  updateVotingMode,
} from "../src/lib/storage.ts";
import type { Cycle, Participant } from "../src/lib/types.ts";

const TEST_COMPANY_CODE = `test-ciclo4-${Date.now().toString(36)}`;
const TEST_FILE_PATH = path.join(
  process.cwd(),
  "data",
  "workspaces",
  `${TEST_COMPANY_CODE}.json`
);

after(async () => {
  await fs.rm(TEST_FILE_PATH, { force: true });
});

describe("Ciclo4 - Scoring & Desempate (Unitário)", () => {
  const participants: Participant[] = [
    { id: "p1", name: "Ana", role: "facilitator", joinedAt: "2026-01-01T00:00:00Z" },
    { id: "p2", name: "Bruno", role: "participant", joinedAt: "2026-01-01T00:00:00Z" },
    { id: "p3", name: "Carla", role: "participant", joinedAt: "2026-01-01T00:00:00Z" },
  ];

  it("calcula pontuação, média, consenso e desempate por votantes únicos e fichas 11", () => {
    const cycle: Cycle = {
      cycleNumber: 1,
      status: "voting",
      votingMode: "open",
      startedAt: "2026-01-01T00:00:00Z",
      closedAt: null,
      winningInitiativeId: null,
      initiatives: [
        {
          id: "i1",
          howCanWe: "Iniciativa A",
          forWhom: "Clientes",
          whoActs: "Ana",
          when: "Manhã",
          expectedResult: "Meta A",
          createdByParticipantId: "p1",
          createdAt: "2026-01-01T00:01:00Z",
        },
        {
          id: "i2",
          howCanWe: "Iniciativa B",
          forWhom: "Clientes",
          whoActs: "Bruno",
          when: "Tarde",
          expectedResult: "Meta B",
          createdByParticipantId: "p2",
          createdAt: "2026-01-01T00:02:00Z",
        },
      ],
      votes: [
        {
          participantId: "p1",
          allocations: [
            { initiativeId: "i1", weight: 7 },
            { initiativeId: "i2", weight: 11 },
          ],
          isDraft: false,
          updatedAt: "2026-01-01T00:10:00Z",
        },
        {
          participantId: "p2",
          allocations: [{ initiativeId: "i1", weight: 7 }],
          isDraft: false,
          updatedAt: "2026-01-01T00:11:00Z",
        },
        {
          participantId: "p3",
          allocations: [{ initiativeId: "i2", weight: 3 }],
          isDraft: false,
          updatedAt: "2026-01-01T00:12:00Z",
        },
      ],
      pdsaTracking: {
        week1Summary: "",
        week2MvpDesign: "",
        week3Execution: "",
        week4Monitoring: "",
        week4Decision: "pending",
      },
    };

    const result = calculateCycleRanking(cycle, participants);
    // Ambas têm 14 pontos (i1: 7+7=14 com 2 votantes; i2: 11+3=14 com 2 votantes)
    // Desempate por maior quantidade de fichas 11 -> i2 vence!
    assert.equal(result.winner?.initiative.id, "i2");
    assert.equal(result.ranking[0].totalScore, 14);
    assert.equal(result.ranking[0].votersCount, 2);
    assert.equal(result.ranking[0].averageScore, 7);
    assert.equal(result.ranking[0].consensusIndex, 67);
    assert.deepEqual(result.firstPlaceTiedIds.sort(), ["i1", "i2"]);
  });
});

describe("Ciclo4 - Fluxo Completo Integrado (Storage)", () => {
  let facilitatorId = "";
  let participantId = "";
  let initiativeIds: string[] = [];

  it("cria workspace, valida PIN e distingue Facilitador de Participante", async () => {
    const created = await accessOrCreateWorkspace({
      companyCode: TEST_COMPANY_CODE,
      companyName: "Empresa Teste Ltda",
      pin: "4321",
      participantName: "Facilitadora Teste",
      participantArea: "Diretoria",
      participantRole: "facilitator",
    });

    assert.equal(created.isNewWorkspace, true);
    assert.equal(created.participant.role, "facilitator");
    facilitatorId = created.participant.id;

    await assert.rejects(
      () =>
        accessOrCreateWorkspace({
          companyCode: TEST_COMPANY_CODE,
          pin: "0000",
          participantName: "Intruso",
        }),
      (err: unknown) => err instanceof StorageError && err.statusCode === 401
    );

    const joined = await accessOrCreateWorkspace({
      companyCode: TEST_COMPANY_CODE,
      pin: "4321",
      participantName: "Colaborador Teste",
      participantArea: "Vendas",
      participantRole: "participant",
    });
    assert.equal(joined.isNewWorkspace, false);
    assert.equal(joined.participant.role, "participant");
    participantId = joined.participant.id;
  });

  it("exige 7 iniciativas para liberar votação e permite edição e Kanban", async () => {
    for (let i = 1; i <= 7; i++) {
      const ws = await addInitiative({
        companyCode: TEST_COMPANY_CODE,
        participantId: facilitatorId,
        howCanWe: `Como podemos melhorar o processo ${i}?`,
        forWhom: "Clientes",
        whoActs: `Responsável ${i}`,
        when: "Esta semana",
        expectedResult: `Resultado ${i}`,
      });
      initiativeIds = ws.cycles[0].initiatives.map((item) => item.id);
    }

    assert.equal(initiativeIds.length, 7);

    const updated = await updateInitiative({
      companyCode: TEST_COMPANY_CODE,
      initiativeId: initiativeIds[0],
      howCanWe: "Como podemos melhorar o processo 1 (Editado)?",
      kanbanStatus: "in_progress",
      raci: {
        responsible: "Colaborador Teste",
        accountable: "Facilitadora Teste",
        consulted: "Atendimento",
        informed: "Todos",
      },
      priorityJustification: "Demanda urgente de cliente estratégico",
    });
    assert.equal(
      updated.cycles[0].initiatives[0].howCanWe,
      "Como podemos melhorar o processo 1 (Editado)?"
    );
    assert.equal(updated.cycles[0].initiatives[0].kanbanStatus, "in_progress");
    assert.equal(
      updated.cycles[0].initiatives[0].raci?.accountable,
      "Facilitadora Teste"
    );
    assert.equal(
      updated.cycles[0].initiatives[0].priorityJustification,
      "Demanda urgente de cliente estratégico"
    );

    // Regra WIP=1: enquanto initiativeIds[0] está in_progress, não pode puxar initiativeIds[1]
    await assert.rejects(
      () =>
        updateInitiative({
          companyCode: TEST_COMPANY_CODE,
          initiativeId: initiativeIds[1],
          kanbanStatus: "in_progress",
        }),
      (err: unknown) => err instanceof StorageError && err.statusCode === 409
    );

    // E initiativeIds[0] não pode voltar para A Fazer
    await assert.rejects(
      () =>
        updateInitiative({
          companyCode: TEST_COMPANY_CODE,
          initiativeId: initiativeIds[0],
          kanbanStatus: "todo",
        }),
      (err: unknown) => err instanceof StorageError && err.statusCode === 409
    );

    // Saída antecipada (pausada) libera WIP para puxar outra iniciativa
    const paused = await updateInitiative({
      companyCode: TEST_COMPANY_CODE,
      initiativeId: initiativeIds[0],
      kanbanStatus: "done",
      earlyExitType: "paused",
      earlyExitReason: "Aguardando aprovação do fornecedor",
    });
    assert.equal(paused.cycles[0].initiatives[0].kanbanStatus, "done");
    assert.equal(paused.cycles[0].initiatives[0].earlyExitType, "paused");

    // Agora pode retomar initiativeIds[0] para in_progress (limpa earlyExit)
    const resumed = await updateInitiative({
      companyCode: TEST_COMPANY_CODE,
      initiativeId: initiativeIds[0],
      kanbanStatus: "in_progress",
    });
    assert.equal(resumed.cycles[0].initiatives[0].earlyExitReason, undefined);
  });

  it("impõe regras rígidas dos 5 números primos e modo aberta/anônima", async () => {
    // Participante comum não pode alterar modo de votação
    await assert.rejects(
      () =>
        updateVotingMode({
          companyCode: TEST_COMPANY_CODE,
          participantId,
          votingMode: "anonymous",
        }),
      (err: unknown) => err instanceof StorageError && err.statusCode === 403
    );

    // Facilitador pode alterar para anônima
    const modeWs = await updateVotingMode({
      companyCode: TEST_COMPANY_CODE,
      participantId: facilitatorId,
      votingMode: "anonymous",
    });
    assert.equal(modeWs.cycles[0].votingMode, "anonymous");

    // Rejeita peso não primo
    await assert.rejects(
      () =>
        saveParticipantVote({
          companyCode: TEST_COMPANY_CODE,
          participantId: facilitatorId,
          allocations: [{ initiativeId: initiativeIds[0], weight: 4 as never }],
          isDraft: true,
        }),
      (err: unknown) => err instanceof StorageError && err.statusCode === 400
    );

    // Rejeita finalizar com menos de 5 fichas
    await assert.rejects(
      () =>
        saveParticipantVote({
          companyCode: TEST_COMPANY_CODE,
          participantId: facilitatorId,
          allocations: [{ initiativeId: initiativeIds[0], weight: 11 }],
          isDraft: false,
        }),
      (err: unknown) => err instanceof StorageError && err.statusCode === 400
    );

    // Finaliza voto válido com as 5 fichas primas
    const votedWs = await saveParticipantVote({
      companyCode: TEST_COMPANY_CODE,
      participantId: facilitatorId,
      allocations: [
        { initiativeId: initiativeIds[0], weight: 11 },
        { initiativeId: initiativeIds[1], weight: 7 },
        { initiativeId: initiativeIds[2], weight: 5 },
        { initiativeId: initiativeIds[3], weight: 3 },
        { initiativeId: initiativeIds[4], weight: 2 },
      ],
      isDraft: false,
    });
    assert.equal(votedWs.cycles[0].votes.length, 1);
    assert.equal(votedWs.cycles[0].votes[0].isDraft, false);
  });

  it("suporta desempate, promoção no Kanban, PDSA e abertura do próximo ciclo", async () => {
    const tieWs = await openTieBreakerVoting({
      companyCode: TEST_COMPANY_CODE,
      tiedInitiativeIds: [initiativeIds[0], initiativeIds[1]],
    });
    assert.equal(tieWs.cycles[0].tieBreakerInitiativeIds?.length, 2);

    const tieVoted = await saveTieBreakerVote({
      companyCode: TEST_COMPANY_CODE,
      participantId: facilitatorId,
      allocations: [
        { initiativeId: initiativeIds[1], weight: 11 },
        { initiativeId: initiativeIds[0], weight: 7 },
      ],
      isDraft: false,
    });
    assert.equal(tieVoted.cycles[0].tieBreakerVotes?.length, 1);

    const promoted = await promoteNextInitiative({
      companyCode: TEST_COMPANY_CODE,
      nextInitiativeId: initiativeIds[2],
    });
    assert.equal(promoted.cycles[0].winningInitiativeId, initiativeIds[2]);

    const pdsaSaved = await updatePdsaTracking({
      companyCode: TEST_COMPANY_CODE,
      pdsaTracking: {
        companyStory: "História teste",
        week1Summary: "Resumo",
        week2MvpDesign: "MVP",
        week3Execution: "Teste real",
        week4Monitoring: "Medição compartilhada",
        week4Decision: "scale",
      },
    });
    assert.equal(pdsaSaved.cycles[0].pdsaTracking.week4Decision, "scale");

    const nextCycleWs = await startNextCycle({
      companyCode: TEST_COMPANY_CODE,
      winningInitiativeId: initiativeIds[1],
    });
    assert.equal(nextCycleWs.currentCycleNumber, 2);
    assert.equal(nextCycleWs.cycles.length, 2);
    assert.equal(nextCycleWs.cycles[0].status, "completed");
  });
});
