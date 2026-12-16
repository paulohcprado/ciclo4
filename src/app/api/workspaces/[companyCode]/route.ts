import { NextRequest, NextResponse } from "next/server";
import { handleApiError, sanitizeWorkspaceForClient } from "@/lib/api-helpers";
import { readWorkspace } from "@/lib/storage";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ companyCode: string }> }
) {
  try {
    const { companyCode } = await context.params;
    const workspace = await readWorkspace(companyCode);

    if (!workspace) {
      return NextResponse.json(
        { error: "Empresa não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      workspace: sanitizeWorkspaceForClient(workspace),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
