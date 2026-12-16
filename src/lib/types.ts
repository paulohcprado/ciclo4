export const PRIME_WEIGHTS = [2, 3, 5, 7, 11] as const;
export type PrimeWeight = (typeof PRIME_WEIGHTS)[number];

export const MIN_INITIATIVES_FOR_VOTING = 7;

export type Week4Decision = "pending" | "scale" | "adjust" | "discard";
export type ParticipantRole = "facilitator" | "participant";
export type VotingMode = "open" | "anonymous";
export type KanbanStatus = "todo" | "in_progress" | "testing" | "done";
export type EarlyExitType = "cancelled" | "paused" | "frozen";

export interface Participant {
  id: string;
  name: string;
  area?: string;
  role: ParticipantRole;
  joinedAt: string;
}

export interface RaciMatrix {
  responsible: string;
  accountable: string;
  consulted: string;
  informed: string;
}

export interface Initiative {
  id: string;
  howCanWe: string;
  forWhom: string;
  whoActs: string;
  when: string;
  expectedResult: string;
  kanbanStatus?: KanbanStatus;
  raci?: RaciMatrix;
  priorityJustification?: string;
  earlyExitType?: EarlyExitType;
  earlyExitReason?: string;
  createdByParticipantId: string;
  createdAt: string;
}

export interface VoteAllocation {
  initiativeId: string;
  weight: PrimeWeight;
}

export interface Vote {
  participantId: string;
  allocations: VoteAllocation[];
  isDraft: boolean;
  updatedAt: string;
}

export interface PdsaTracking {
  companyStory?: string;
  week1Summary: string;
  week2MvpDesign: string;
  week3Execution: string;
  week4Monitoring: string;
  week4Decision: Week4Decision;
}

export type CycleStatus = "ideation" | "voting" | "pdsa" | "completed";

export interface Cycle {
  cycleNumber: number;
  status: CycleStatus;
  votingMode: VotingMode;
  startedAt: string;
  closedAt: string | null;
  winningInitiativeId: string | null;
  tieBreakerInitiativeIds?: string[] | null;
  tieBreakerVotes?: Vote[];
  initiatives: Initiative[];
  votes: Vote[];
  pdsaTracking: PdsaTracking;
}

export interface Workspace {
  companyCode: string;
  companyName: string;
  pin: string;
  createdAt: string;
  updatedAt: string;
  currentCycleNumber: number;
  participants: Participant[];
  cycles: Cycle[];
}

export interface ActiveSession {
  companyCode: string;
  companyName: string;
  participantId: string;
  participantName: string;
  participantArea?: string;
  participantRole: ParticipantRole;
}

export interface InitiativeScore {
  position: number;
  initiative: Initiative;
  totalScore: number;
  votersCount: number;
  averageScore: number;
  consensusIndex: number;
  weightCounts: Record<PrimeWeight, number>;
  votesByParticipant: Record<string, PrimeWeight | null>;
}

export interface RankingResult {
  ranking: InitiativeScore[];
  winner: InitiativeScore | null;
  firstPlaceTiedIds: string[];
  finalizedVotersCount: number;
  draftVotersCount: number;
  finalizedVoterIds: string[];
}
