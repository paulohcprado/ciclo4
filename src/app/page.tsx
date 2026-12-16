"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  KeyRound,
  Link2,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { Ciclo4Logo } from "@/components/Ciclo4Logo";
import { VisitorMonitor } from "@/components/VisitorMonitor";
import { apiUrl, BASE_PATH } from "@/lib/api-url";
import { getActiveSession, saveActiveSession } from "@/lib/session";
import { resetDemoSession } from "@/lib/workspace-client";
import { ActiveSession, ParticipantRole } from "@/lib/types";

export default function AccessPage() {
  const router = useRouter();
  const [companyCode, setCompanyCode] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [pin, setPin] = useState("");
  const [participantName, setParticipantName] = useState("");
  const [participantArea, setParticipantArea] = useState("");
  const [participantRole, setParticipantRole] =
    useState<ParticipantRole>("facilitator");
  const [invitedCompany, setInvitedCompany] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existingSession, setExistingSession] = useState<ActiveSession | null>(
    null
  );

  // Shareable link card state right after workspace creation
  const [createdShareUrl, setCreatedShareUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setExistingSession(getActiveSession());

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const empresaParam = params.get("empresa");
      const pinParam = params.get("pin");

      if (empresaParam) {
        setCompanyCode(empresaParam);
        setInvitedCompany(empresaParam);
        setParticipantRole("participant");
      }
      if (pinParam) {
        setPin(pinParam.replace(/\D/g, "").slice(0, 4));
      }
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(apiUrl("/api/workspaces"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyCode,
          companyName: companyName || undefined,
          pin,
          participantName,
          participantArea: participantArea || undefined,
          participantRole,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Não foi possível acessar o workspace.");
        return;
      }

      saveActiveSession({
        companyCode: data.workspace.companyCode,
        companyName: data.workspace.companyName,
        participantId: data.participant.id,
        participantName: data.participant.name,
        participantArea: data.participant.area,
        participantRole: data.participant.role ?? participantRole,
      });

      if (data.isNewWorkspace && typeof window !== "undefined") {
        const shareUrl = `${window.location.origin}${BASE_PATH}/?empresa=${encodeURIComponent(
          data.workspace.companyCode
        )}`;
        setCreatedShareUrl(shareUrl);
        return;
      }

      router.push("/guia");
    } catch {
      setError("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadDemo() {
    setError(null);
    setDemoLoading(true);
    resetDemoSession();

    try {
      const response = await fetch(apiUrl("/api/workspaces/exemplo-demo"));
      const data = await response.json();
      if (!response.ok || !data.workspace) {
        setError(data.error ?? "Não foi possível carregar a demonstração.");
        return;
      }

      const ana = data.workspace.participants?.[0] ?? {
        id: "part-ana",
        name: "Ana Clara",
        area: "Atendimento",
        role: "facilitator",
      };

      saveActiveSession({
        companyCode: data.workspace.companyCode,
        companyName: data.workspace.companyName,
        participantId: ana.id,
        participantName: ana.name,
        participantArea: ana.area,
        participantRole: ana.role ?? "facilitator",
      });

      router.push("/guia");
    } catch {
      setError("Erro ao carregar a empresa demonstração.");
    } finally {
      setDemoLoading(false);
    }
  }

  async function copyGeneratedLink() {
    if (!createdShareUrl) return;
    try {
      await navigator.clipboard.writeText(createdShareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      window.prompt("Copie o link abaixo:", createdShareUrl);
    }
  }

  return (
    <main className="min-h-screen bg-[#F4F5F7] px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl">
        {/* Top Bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-5">
          <div className="flex items-center gap-3">
            <Ciclo4Logo size={38} />
            <div>
              <span className="text-lg font-bold tracking-tight text-zinc-950">
                Ciclo4
              </span>
              <p className="text-xs text-zinc-500">
                PDSA / PDCA em ciclos de 4 semanas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/autor"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              <Award className="h-3.5 w-3.5 text-zinc-500" />
              Sobre o Autor
            </Link>

            <button
              type="button"
              onClick={handleLoadDemo}
              disabled={demoLoading}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-900 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {demoLoading
                ? "Carregando..."
                : "Carregar Empresa Demonstração"}
            </button>
          </div>
        </div>

        {invitedCompany && !createdShareUrl && (
          <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-950">
            <Link2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>
              Você acessou um link de convite para a empresa{" "}
              <strong className="font-mono">{invitedCompany}</strong>. Informe o
              PIN de 4 dígitos e seu nome para cadastrar iniciativas e votar.
            </span>
          </div>
        )}

        {existingSession && !createdShareUrl && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-5 py-3.5">
            <div className="flex items-center gap-2.5 text-sm text-indigo-950">
              <CheckCircle2 className="h-5 w-5 text-indigo-600" />
              <span>
                Sessão ativa em{" "}
                <strong>{existingSession.companyName}</strong> como{" "}
                <strong>{existingSession.participantName}</strong> (
                {existingSession.participantRole === "facilitator"
                  ? "Facilitador"
                  : "Participante"}
                ).
              </span>
            </div>
            <button
              type="button"
              onClick={() => router.push("/guia")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Continuar no Ciclo
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Value Proposition */}
          <div className="space-y-6 lg:col-span-6 lg:pt-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100/80 px-3.5 py-1 text-xs font-semibold text-indigo-800">
              MVP v0.1 • Gestão Prática em 1 Mês
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              Saia das reclamações e rode um{" "}
              <span className="text-indigo-600">MVP real em 4 semanas</span>.
            </h1>

            <p className="text-base leading-relaxed text-slate-600">
              O Ciclo4 ajuda pequenas e médias empresas a transformar dores do
              dia a dia em decisões claras, votadas pela equipe com números
              primos e testadas na prática em apenas 1 mês.
            </p>

            <div className="space-y-3 pt-2">
              {[
                {
                  title: "1. Perfis de Facilitador e Participantes",
                  desc: "O facilitador cria o espaço, gera o link de convite, define votação aberta ou anônima e conta com IA no acompanhamento.",
                },
                {
                  title: "2. Votação com 5 Números Primos",
                  desc: "Cada pessoa distribui fichas 2, 3, 5, 7 e 11 — sem empates artificiais.",
                },
                {
                  title: "3. Ciclo PDSA de 4 Semanas",
                  desc: "Acompanhe desenho do MVP, teste real e decisão de escalar ou ajustar.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-2xs"
                >
                  <p className="text-sm font-bold text-slate-900">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Login / Create Workspace or Shareable Link Card */}
          <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-6">
            {createdShareUrl ? (
              <div className="space-y-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Empresa cadastrada com sucesso!
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Compartilhe o link abaixo com sua equipe para que todos
                    possam cadastrar iniciativas e participar da votação.
                  </p>
                </div>

                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-800">
                    Link de Convite da Equipe
                  </p>
                  <p className="mt-1.5 break-all rounded-xl border border-indigo-100 bg-white px-3 py-2 font-mono text-xs text-slate-800">
                    {createdShareUrl}
                  </p>
                  <p className="mt-2 text-xs text-indigo-900">
                    Informe também o PIN de acesso:{" "}
                    <strong className="font-mono">{pin}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={copyGeneratedLink}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-4 w-4" />
                        Link copiado para a área de transferência!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copiar Link para Compartilhar
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => router.push("/guia")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  Ir para o Guia e Iniciar o Ciclo
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-bold text-slate-900">
                  Entrar ou criar workspace da empresa
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Se o código ainda não existir, criaremos um novo espaço e
                  geraremos o link para você compartilhar com a equipe.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {/* Profile Role Selector */}
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Seu Perfil neste Ciclo *
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setParticipantRole("facilitator")}
                        className={`flex items-center gap-2 rounded-xl border p-3 text-left transition ${
                          participantRole === "facilitator"
                            ? "border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-600"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Crown
                          className={`h-4 w-4 shrink-0 ${
                            participantRole === "facilitator"
                              ? "text-amber-500"
                              : "text-slate-400"
                          }`}
                        />
                        <div>
                          <p className="text-xs font-bold">Facilitador</p>
                          <p className="text-[11px] text-slate-500">
                            Configura, compartilha e usa IA
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setParticipantRole("participant")}
                        className={`flex items-center gap-2 rounded-xl border p-3 text-left transition ${
                          participantRole === "participant"
                            ? "border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-600"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Users
                          className={`h-4 w-4 shrink-0 ${
                            participantRole === "participant"
                              ? "text-indigo-600"
                              : "text-slate-400"
                          }`}
                        />
                        <div>
                          <p className="text-xs font-bold">Participante</p>
                          <p className="text-[11px] text-slate-500">
                            Sugere ideias e vota
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Código da Empresa *
                    </label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={companyCode}
                        onChange={(e) => setCompanyCode(e.target.value)}
                        placeholder="ex.: padaria-central"
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        PIN de 4 dígitos *
                      </label>
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="password"
                          required
                          maxLength={4}
                          pattern="\d{4}"
                          inputMode="numeric"
                          value={pin}
                          onChange={(e) =>
                            setPin(
                              e.target.value.replace(/\D/g, "").slice(0, 4)
                            )
                          }
                          placeholder="1234"
                          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm tracking-widest text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Nome da Empresa{" "}
                        <span className="font-normal text-slate-400">
                          (se nova)
                        </span>
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Ex.: Padaria Central"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Seu Nome *
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={participantName}
                          onChange={(e) => setParticipantName(e.target.value)}
                          placeholder="Ex.: Maria Silva"
                          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Área / Setor{" "}
                        <span className="font-normal text-slate-400">
                          (opcional)
                        </span>
                      </label>
                      <div className="relative">
                        <Briefcase className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={participantArea}
                          onChange={(e) => setParticipantArea(e.target.value)}
                          placeholder="Ex.: Vendas"
                          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
                  >
                    {loading ? "Acessando..." : "Entrar no Ciclo4"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="mt-6 border-t border-slate-100 pt-5 text-center">
                  <p className="text-xs text-slate-500">
                    Quer apenas explorar um caso pronto para Pitch?
                  </p>
                  <button
                    type="button"
                    onClick={handleLoadDemo}
                    disabled={demoLoading}
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    <Sparkles className="h-4 w-4" />
                    Abrir Padaria & Café Central (8 iniciativas e 4 votantes)
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-5">
          <VisitorMonitor />
          <p className="text-xs text-zinc-500">
            Ciclo4 • É grátis e sempre será.
          </p>
        </footer>
      </div>
    </main>
  );
}
