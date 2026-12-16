import { NextRequest, NextResponse } from "next/server";
import { handleApiError, sanitizeWorkspaceForClient } from "@/lib/api-helpers";
import {
  openTieBreakerVoting,
  promoteNextInitiative,
  startNextCycle,
  updatePdsaTracking,
  updateVotingMode,
} from "@/lib/storage";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ companyCode: string }> }
) {
  try {
    const { companyCode } = await context.params;
    const body = await request.json();

    if (body.votingMode !== undefined) {
      const workspace = await updateVotingMode({
        companyCode,
        participantId: String(body.participantId ?? ""),
        votingMode: body.votingMode,
      });
      return NextResponse.json({
        workspace: sanitizeWorkspaceForClient(workspace),
      });
    }

    if (Array.isArray(body.tiedInitiativeIds)) {
      const workspace = await openTieBreakerVoting({
        companyCode,
        tiedInitiativeIds: body.tiedInitiativeIds.map(String),
      });
      return NextResponse.json({
        workspace: sanitizeWorkspaceForClient(workspace),
      });
    }

    if (body.nextInitiativeId) {
      const workspace = await promoteNextInitiative({
        companyCode,
        nextInitiativeId: String(body.nextInitiativeId),
      });
      return NextResponse.json({
        workspace: sanitizeWorkspaceForClient(workspace),
      });
    }

    const workspace = await updatePdsaTracking({
      companyCode,
      pdsaTracking: body.pdsaTracking ?? {},
      winningInitiativeId: body.winningInitiativeId,
    });

    return NextResponse.json({
      workspace: sanitizeWorkspaceForClient(workspace),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ companyCode: string }> }
) {
  try {
    const { companyCode } = await context.params;
    const body = await request.json().catch(() => ({}));

    const workspace = await startNextCycle({
      companyCode,
      winningInitiativeId: body.winningInitiativeId,
    });

    return NextResponse.json({
      workspace: sanitizeWorkspaceForClient(workspace),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
