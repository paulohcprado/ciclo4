"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Crown,
  Kanban,
  Lightbulb,
  Lock,
  LogOut,
  Share2,
  User,
  Vote,
} from "lucide-react";
import { Ciclo4Logo } from "@/components/Ciclo4Logo";
import { VisitorMonitor } from "@/components/VisitorMonitor";
import { BASE_PATH } from "@/lib/api-url";
import { clearActiveSession } from "@/lib/session";
import { ActiveSession, MIN_INITIATIVES_FOR_VOTING } from "@/lib/types";

interface StepperHeaderProps {
  session: ActiveSession | null;
  cycleNumber?: number;
  initiativesCount?: number;
}

export function StepperHeader({
  session,
  cycleNumber = 1,
  initiativesCount = 0,
}: StepperHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const votingUnlocked = initiativesCount >= MIN_INITIATIVES_FOR_VOTING;

  const steps = [
    {
      href: "/guia",
      label: "1. Guia",
      icon: BookOpen,
      locked: false,
      hint: "Método",
    },
    {
      href: "/ideacao",
      label: "2. Ideação",
      icon: Lightbulb,
      locked: false,
      hint: `${initiativesCount}/${MIN_INITIATIVES_FOR_VOTING}`,
    },
    {
      href: "/votacao",
      label: "3. Votação",
      icon: votingUnlocked ? Vote : Lock,
      locked: !votingUnlocked,
      hint: votingUnlocked
        ? "Primos"
        : `${MIN_INITIATIVES_FOR_VOTING - initiativesCount} rest.`,
    },
    {
      href: "/resultados",
      label: "4. Resultados",
      icon: BarChart3,
      locked: false,
      hint: "PDSA",
    },
    {
      href: "/kanban",
      label: "5. Kanban",
      icon: Kanban,
      locked: false,
      hint: "Execução",
    },
  ];

  function handleLogout() {
    clearActiveSession();
    router.push("/");
  }

  async function handleCopyShareLink() {
    if (!session || typeof window === "undefined") return;
    const url = `${window.location.origin}${BASE_PATH}/?empresa=${encodeURIComponent(
      session.companyCode
    )}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copie o link para compartilhar com a equipe:", url);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-3.5 py-2 sm:px-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <Link href="/guia" className="flex min-w-0 items-center gap-2.5">
            <Ciclo4Logo size={30} className="shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-zinc-950 sm:text-base">
                  Ciclo4
                </span>
                <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600">
                  C#{cycleNumber}
                </span>
                {session?.companyCode === "exemplo-demo" && (
                  <span
                    title="As alterações na Empresa Demonstração ficam apenas nesta sessão e voltam ao normal ao reabrir"
                    className="hidden rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-800 sm:inline"
                  >
                    Demo Local
                  </span>
                )}
                {session && (
                  <span className="hidden items-center gap-1 truncate text-xs text-zinc-500 sm:flex">
                    <span className="text-zinc-300">/</span>
                    <Building2 className="h-3 w-3 shrink-0" />
                    <span className="truncate">{session.companyName}</span>
                  </span>
                )}
              </div>
              {session && (
                <p className="truncate text-[11px] text-zinc-500 sm:hidden">
                  {session.companyName}
                </p>
              )}
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5">
            <VisitorMonitor compact />
            <Link
              href="/autor"
              title="Sobre o Autor — Paulo H. Cestari Prado"
              className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition ${
                pathname === "/autor"
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              <Award className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Sobre o Autor</span>
            </Link>

            {session && (
              <>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  title="Copiar link de convite"
                  className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition ${
                    copied
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="hidden sm:inline">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5 text-zinc-500" />
                      <span className="hidden md:inline">Compartilhar</span>
                    </>
                  )}
                </button>

                <div className="flex h-7 items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 text-xs font-medium text-zinc-700">
                  {session.participantRole === "facilitator" ? (
                    <Crown className="h-3 w-3 shrink-0 text-amber-600" />
                  ) : (
                    <User className="h-3 w-3 shrink-0 text-zinc-500" />
                  )}
                  <span className="max-w-[72px] truncate sm:max-w-none">
                    {session.participantName.split(" ")[0]}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sair ou trocar de empresa"
                  className="inline-flex h-7 items-center rounded-md border border-zinc-200 px-2 text-xs text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Navigation Stepper */}
        <nav
          aria-label="Etapas do Ciclo4"
          className="no-scrollbar mt-2 flex items-center gap-1 overflow-x-auto pb-0.5 md:grid md:grid-cols-5 md:gap-1.5 md:overflow-visible md:pb-0"
        >
          {steps.map((step) => {
            const Icon = step.icon;
            const isActive = pathname === step.href;

            if (step.locked) {
              return (
                <div
                  key={step.href}
                  title={step.hint}
                  className="flex shrink-0 cursor-not-allowed items-center justify-between gap-2 rounded-md border border-dashed border-zinc-200 bg-zinc-50/60 px-2.5 py-1.5 text-zinc-400"
                >
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    {step.label}
                  </span>
                  <span className="hidden font-mono text-[10px] md:inline">
                    {step.hint}
                  </span>
                </div>
              );
            }

            return (
              <Link
                key={step.href}
                href={step.href}
                className={`flex shrink-0 items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 transition ${
                  isActive
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
                }`}
              >
                <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium">
                  {step.href === "/ideacao" && votingUnlocked && !isActive ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                  )}
                  {step.label}
                </span>
                <span
                  className={`hidden font-mono text-[10px] md:inline ${
                    isActive ? "text-zinc-300" : "text-zinc-400"
                  }`}
                >
                  {step.hint}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
