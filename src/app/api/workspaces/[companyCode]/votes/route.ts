import { NextRequest, NextResponse } from "next/server";
import { handleApiError, sanitizeWorkspaceForClient } from "@/lib/api-helpers";
import { saveParticipantVote, saveTieBreakerVote } from "@/lib/storage";
import { VoteAllocation } from "@/lib/types";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ companyCode: string }> }
) {
  try {
    const { companyCode } = await context.params;
    const body = await request.json();

    const allocations: VoteAllocation[] = Array.isArray(body.allocations)
      ? body.allocations.map((item: { initiativeId: unknown; weight: unknown }) => ({
          initiativeId: String(item.initiativeId ?? ""),
          weight: Number(item.weight) as VoteAllocation["weight"],
        }))
      : [];

    const workspace = body.isTieBreaker
      ? await saveTieBreakerVote({
          companyCode,
          participantId: String(body.participantId ?? ""),
          allocations,
          isDraft: Boolean(body.isDraft),
        })
      : await saveParticipantVote({
          companyCode,
          participantId: String(body.participantId ?? ""),
          allocations,
          isDraft: Boolean(body.isDraft),
        });

    return NextResponse.json({
      workspace: sanitizeWorkspaceForClient(workspace),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
