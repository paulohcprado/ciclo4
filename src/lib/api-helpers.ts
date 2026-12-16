import { NextResponse } from "next/server";
import { StorageError } from "./storage";
import { Workspace } from "./types";

export function sanitizeWorkspaceForClient(workspace: Workspace) {
  const { pin: _pin, ...safeWorkspace } = workspace;
  return safeWorkspace;
}

export function handleApiError(error: unknown) {
  if (error instanceof StorageError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }
  console.error("Erro inesperado na API Ciclo4:", error);
  return NextResponse.json(
    { error: "Erro interno ao processar a solicitação." },
    { status: 500 }
  );
}
