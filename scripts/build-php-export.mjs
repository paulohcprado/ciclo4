import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const apiBackupDir = path.join(root, ".api-backup-tmp");
const nextDir = path.join(root, ".next");
const outDir = path.join(root, "out");

let backedUp = false;

try {
  if (fs.existsSync(nextDir)) {
    fs.rmSync(nextDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  if (fs.existsSync(outDir)) {
    fs.rmSync(outDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  if (fs.existsSync(apiDir)) {
    if (fs.existsSync(apiBackupDir)) {
      fs.rmSync(apiBackupDir, { recursive: true, force: true });
    }
    fs.cpSync(apiDir, apiBackupDir, { recursive: true });
    fs.rmSync(apiDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    backedUp = true;
  }

  console.log("Executando next build (export estático /ciclo4)...");
  execSync("npx.cmd next build", {
    stdio: "inherit",
    env: {
      ...process.env,
      STATIC_EXPORT: "1",
      NEXT_PUBLIC_BASE_PATH: "/ciclo4",
    },
  });

  const srcData = path.join(root, "data", "workspaces", "exemplo-demo.json");
  const destDataDir = path.join(outDir, "data", "workspaces");
  fs.mkdirSync(destDataDir, { recursive: true });
  if (fs.existsSync(srcData)) {
    fs.copyFileSync(srcData, path.join(destDataDir, "exemplo-demo.json"));
  }

  console.log("Build estático + API PHP gerado com sucesso em: out/");
} finally {
  if (backedUp && fs.existsSync(apiBackupDir)) {
    if (!fs.existsSync(apiDir)) {
      fs.cpSync(apiBackupDir, apiDir, { recursive: true });
    }
    fs.rmSync(apiBackupDir, { recursive: true, force: true });
  }
}
