import {
  Cycle,
  InitiativeScore,
  PRIME_WEIGHTS,
  Participant,
  PrimeWeight,
  RankingResult,
} from "./types";

const DESCENDING_PRIMES: readonly PrimeWeight[] = [11, 7, 5, 3, 2];

/**
 * Calcula o ranking completo do ciclo com base nos votos finalizados.
 * Critérios de desempate:
 * 1. Maior pontuação total
 * 2. Maior número de votantes únicos
 * 3. Maior quantidade de fichas 11, depois 7, 5, 3 e 2
 * 4. Ordem de criação da iniciativa
 */
export function calculateCycleRanking(
  cycle: Cycle,
  participants: Participant[]
): RankingResult {
  const finalizedVotes = cycle.votes.filter((v) => !v.isDraft);
  const draftVotes = cycle.votes.filter((v) => v.isDraft);
  const finalizedVoterIds = finalizedVotes.map((v) => v.participantId);
  const finalizedVotersCount = finalizedVotes.length;

  const scores: InitiativeScore[] = cycle.initiatives.map((initiative) => {
    const weightCounts: Record<PrimeWeight, number> = {
      2: 0,
      3: 0,
      5: 0,
      7: 0,
      11: 0,
    };

    const votesByParticipant: Record<string, PrimeWeight | null> = {};
    for (const participant of participants) {
      votesByParticipant[participant.id] = null;
    }

    let totalScore = 0;
    let votersCount = 0;

    for (const vote of finalizedVotes) {
      const allocation = vote.allocations.find(
        (a) => a.initiativeId === initiative.id
      );
      if (allocation && PRIME_WEIGHTS.includes(allocation.weight)) {
        totalScore += allocation.weight;
        votersCount += 1;
        weightCounts[allocation.weight] += 1;
        votesByParticipant[vote.participantId] = allocation.weight;
      }
    }

    const averageScore =
      votersCount > 0 ? Number((totalScore / votersCount).toFixed(2)) : 0;

    const consensusIndex =
      finalizedVotersCount > 0
        ? Math.round((votersCount / finalizedVotersCount) * 100)
        : 0;

    return {
      position: 0,
      initiative,
      totalScore,
      votersCount,
      averageScore,
      consensusIndex,
      weightCounts,
      votesByParticipant,
    };
  });

  const finalizedTieVotes = (cycle.tieBreakerVotes ?? []).filter(
    (v) => !v.isDraft
  );
  const tieBreakerScores: Record<string, number> = {};
  for (const tv of finalizedTieVotes) {
    for (const alloc of tv.allocations) {
      tieBreakerScores[alloc.initiativeId] =
        (tieBreakerScores[alloc.initiativeId] ?? 0) + alloc.weight;
    }
  }

  scores.sort((a, b) => {
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    const tbA = tieBreakerScores[a.initiative.id] ?? 0;
    const tbB = tieBreakerScores[b.initiative.id] ?? 0;
    if (tbB !== tbA) {
      return tbB - tbA;
    }
    if (b.votersCount !== a.votersCount) {
      return b.votersCount - a.votersCount;
    }
    for (const prime of DESCENDING_PRIMES) {
      if (b.weightCounts[prime] !== a.weightCounts[prime]) {
        return b.weightCounts[prime] - a.weightCounts[prime];
      }
    }
    return a.initiative.createdAt.localeCompare(b.initiative.createdAt);
  });

  scores.forEach((item, index) => {
    item.position = index + 1;
  });

  const winner =
    scores.length > 0 && scores[0].totalScore > 0 ? scores[0] : null;

  const firstPlaceTiedIds =
    winner && winner.totalScore > 0
      ? scores
          .filter(
            (s) =>
              s.totalScore === winner.totalScore &&
              (tieBreakerScores[s.initiative.id] ?? 0) ===
                (tieBreakerScores[winner.initiative.id] ?? 0)
          )
          .map((s) => s.initiative.id)
      : [];

  return {
    ranking: scores,
    winner,
    firstPlaceTiedIds: firstPlaceTiedIds.length > 1 ? firstPlaceTiedIds : [],
    finalizedVotersCount,
    draftVotersCount: draftVotes.length,
    finalizedVoterIds,
  };
}
