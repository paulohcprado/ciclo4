import { NextRequest, NextResponse } from "next/server";
import { handleApiError, sanitizeWorkspaceForClient } from "@/lib/api-helpers";
import { accessOrCreateWorkspace } from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await accessOrCreateWorkspace({
      companyCode: String(body.companyCode ?? ""),
      companyName: body.companyName ? String(body.companyName) : undefined,
      pin: String(body.pin ?? ""),
      participantName: String(body.participantName ?? ""),
      participantArea: body.participantArea
        ? String(body.participantArea)
        : undefined,
      participantRole:
        body.participantRole === "facilitator" ||
        body.participantRole === "participant"
          ? body.participantRole
          : undefined,
    });

    return NextResponse.json({
      workspace: sanitizeWorkspaceForClient(result.workspace),
      participant: result.participant,
      isNewWorkspace: result.isNewWorkspace,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
