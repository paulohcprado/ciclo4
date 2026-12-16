import { NextRequest, NextResponse } from "next/server";
import { handleApiError, sanitizeWorkspaceForClient } from "@/lib/api-helpers";
import { addInitiative, deleteInitiative, updateInitiative } from "@/lib/storage";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ companyCode: string }> }
) {
  try {
    const { companyCode } = await context.params;
    const body = await request.json();

    const workspace = await addInitiative({
      companyCode,
      participantId: String(body.participantId ?? ""),
      howCanWe: String(body.howCanWe ?? ""),
      forWhom: String(body.forWhom ?? ""),
      whoActs: String(body.whoActs ?? ""),
      when: String(body.when ?? ""),
      expectedResult: String(body.expectedResult ?? ""),
    });

    return NextResponse.json({
      workspace: sanitizeWorkspaceForClient(workspace),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ companyCode: string }> }
) {
  try {
    const { companyCode } = await context.params;
    const body = await request.json();

    const workspace = await updateInitiative({
      companyCode,
      initiativeId: String(body.initiativeId ?? ""),
      howCanWe: body.howCanWe !== undefined ? String(body.howCanWe) : undefined,
      forWhom: body.forWhom !== undefined ? String(body.forWhom) : undefined,
      whoActs: body.whoActs !== undefined ? String(body.whoActs) : undefined,
      when: body.when !== undefined ? String(body.when) : undefined,
      expectedResult:
        body.expectedResult !== undefined
          ? String(body.expectedResult)
          : undefined,
      kanbanStatus: body.kanbanStatus,
      raci: body.raci,
      priorityJustification:
        body.priorityJustification !== undefined
          ? String(body.priorityJustification)
          : undefined,
      earlyExitType: body.earlyExitType,
      earlyExitReason:
        body.earlyExitReason !== undefined
          ? String(body.earlyExitReason)
          : undefined,
    });

    return NextResponse.json({
      workspace: sanitizeWorkspaceForClient(workspace),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ companyCode: string }> }
) {
  try {
    const { companyCode } = await context.params;
    const { searchParams } = new URL(request.url);
    const initiativeId = searchParams.get("initiativeId") ?? "";

    const workspace = await deleteInitiative({
      companyCode,
      initiativeId,
    });

    return NextResponse.json({
      workspace: sanitizeWorkspaceForClient(workspace),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
