"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Globe,
  Hash,
  Lightbulb,
  LineChart,
  Play,
  RefreshCw,
  Rocket,
  Scale,
  ShieldCheck,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import { fetchWorkspaceClient } from "@/lib/workspace-client";
import { StepperHeader } from "@/components/StepperHeader";
import { getActiveSession } from "@/lib/session";
import { ActiveSession, Workspace } from "@/lib/types";

type GuideTab = "ciclo" | "regras" | "mercado";

interface WeekInfo {
  week: number;
  pdsaCode: string;
  title: string;
  subtitle: string;
  color: string;
  bgLight: string;
  icon: typeof Compass;
  description: string;
  example: string;
  deliverable: string;
}

const WEEKS: WeekInfo[] = [
  {
    week: 1,
    pdsaCode: "PLAN • Descoberta",
    title: "Semana 1: Descoberta",
    subtitle: "Problemas e itens escalonáveis",
    color: "text-blue-700",
    bgLight: "bg-slate-50 border-slate-200",
    icon: Compass,
    description:
      "O time transforma reclamações do dia a dia em desafios claros e escolhe em conjunto o que tem maior potencial de impacto rápido.",
    example:
      "Ex.: 'Como podemos reduzir a fila do caixa entre 7h e 9h sem contratar mais pessoas?'",
    deliverable:
      "Pelo menos 7 iniciativas cadastradas e 1 vencedora priorizada com os números primos.",
  },
  {
    week: 2,
    pdsaCode: "PLAN/DO • Desenho",
    title: "Semana 2: Desenho da Solução",
    subtitle: "Protótipo / MVP enxuto",
    color: "text-sky-700",
    bgLight: "bg-slate-50 border-slate-200",
    icon: Wrench,
    description:
      "Em vez de construir um sistema perfeito, desenhamos a menor versão utilizável possível (MVP) que possa ficar pronta em poucos dias.",
    example:
      "Ex.: Uma comanda impressa simples + QR Code Pix no balcão expresso, sem esperar software caro.",
    deliverable:
      "Escopo do MVP definido, Matriz RACI preenchida e material pronto para testar.",
  },
  {
    week: 3,
    pdsaCode: "DO • Aplicação",
    title: "Semana 3: Aplicação",
    subtitle: "Teste real na operação",
    color: "text-amber-700",
    bgLight: "bg-slate-50 border-slate-200",
    icon: Play,
    description:
      "Colocamos o MVP para rodar no mundo real com clientes ou equipe, anotando o que funcionou, onde travou e o feedback direto de quem usou.",
    example:
      "Ex.: Rodar o balcão expresso durante 5 dias úteis no horário de pico e cronometrar a fila.",
    deliverable:
      "Experimento executado na prática e evidências reais coletadas.",
  },
  {
    week: 4,
    pdsaCode: "STUDY/ACT • Monitoramento",
    title: "Semana 4: Monitoramento",
    subtitle: "Medir, aprender e compartilhar",
    color: "text-emerald-700",
    bgLight: "bg-slate-50 border-slate-200",
    icon: LineChart,
    description:
      "Medimos o que foi idealizado comparando o antes e o depois com indicadores simples. Esse monitoramento deve ser compartilhado de forma transparente com todos os participantes do Ciclo4 para decidirem juntos: Escalar, Ajustar ou Descartar.",
    example:
      "Como medir: cronometrar a fila antes (6 min) × depois (1m40s) e compartilhar o resultado com toda a equipe.",
    deliverable:
      "Medição registrada, monitoramento compartilhado com todos e decisão tomada para o próximo ciclo.",
  },
];

export default function GuiaPage() {
  const router = useRouter();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [workspace, setWorkspace] = useState<Omit<Workspace, "pin"> | null>(
    null
  );
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<GuideTab>("ciclo");

  useEffect(() => {
    const active = getActiveSession();
    if (!active) {
      router.replace("/");
      return;
    }
    setSession(active);

    fetchWorkspaceClient(active.companyCode)
      .then((res) => {
        if (res.ok && res.workspace) setWorkspace(res.workspace);
      })
      .catch(() => {});
  }, [router]);

  const activeCycle = workspace?.cycles.find(
    (c) => c.cycleNumber === workspace.currentCycleNumber
  );
  const activeWeekInfo =
    WEEKS.find((w) => w.week === selectedWeek) ?? WEEKS[0];
  const ActiveIcon = activeWeekInfo.icon;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <StepperHeader
        session={session}
        cycleNumber={workspace?.currentCycleNumber ?? 1}
        initiativesCount={activeCycle?.initiatives.length ?? 0}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-3.5 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        {/* Clean Header Card + Tabs */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                <Rocket className="h-3.5 w-3.5" />
                Guia do Método Ciclo4
              </span>
              <h1 className="mt-2.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
                Entenda o MVP em 1 mês e as regras do ciclo
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Navegue pelas 3 abas abaixo para entender o ciclo PDSA/PDCA, a
                votação em números primos, a Matriz RACI e a nossa arquitetura
                de privacidade.
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push("/ideacao")}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700 sm:text-sm"
            >
              <Lightbulb className="h-4 w-4" />
              Ir para Ideação
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* 3 Clean Tabs */}
          <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto border-t border-slate-100 pt-4">
            {[
              { id: "ciclo" as GuideTab, label: "1. Ciclo de 4 Semanas (MVP)" },
              {
                id: "regras" as GuideTab,
                label: "2. Votação Primos & Matriz RACI",
              },
              {
                id: "mercado" as GuideTab,
                label: "3. Exemplos, Privacidade & Histórico",
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {/* TAB 1: O Ciclo de 4 Semanas + MVP */}
        {activeTab === "ciclo" && (
          <div className="space-y-6">
            <section className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                  Jeito Tradicional (Arriscado)
                </span>
                <h2 className="mt-1 text-base font-bold text-slate-900">
                  Meses planejando um projeto &ldquo;perfeito&rdquo;
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  A equipe discute muito, gasta orçamento alto e só descobre se
                  o cliente queria aquilo depois de 6 meses.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                  Jeito Ciclo4 (MVP em 1 Mês)
                </span>
                <h2 className="mt-1 text-base font-bold text-slate-900">
                  Versão utilizável em 4 semanas (PDSA / PDCA)
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  <strong>MVP</strong> é a versão mais simples de uma solução que
                  já resolve o problema na prática em 1 mês: Semana 1 descobre,
                  2 desenha, 3 testa e 4 mede.
                </p>
              </div>
            </section>

            {/* Interactive Circular PDSA Diagram */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold text-slate-900">
                  Diagrama Interativo: Ciclo Contínuo de 4 Semanas
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Clique em qualquer quadrante do círculo para ver o objetivo e
                  o entregável da semana.
                </p>
              </div>

              <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="flex flex-col items-center justify-center lg:col-span-5">
                  <div className="relative h-64 w-64 sm:h-72 sm:w-72">
                    <svg
                      viewBox="0 0 240 240"
                      className="h-full w-full"
                      aria-label="Diagrama circular PDSA de 4 semanas"
                    >
                      <path
                        d="M 120 8 A 112 112 0 0 0 8 120 L 66 120 A 54 54 0 0 1 120 66 Z"
                        fill={selectedWeek === 4 ? "#059669" : "#ecfdf5"}
                        className="cursor-pointer transition-all duration-200 hover:opacity-90"
                        onClick={() => setSelectedWeek(4)}
                      />
                      <path
                        d="M 120 8 A 112 112 0 0 1 232 120 L 174 120 A 54 54 0 0 0 120 66 Z"
                        fill={selectedWeek === 1 ? "#2563eb" : "#eff6ff"}
                        className="cursor-pointer transition-all duration-200 hover:opacity-90"
                        onClick={() => setSelectedWeek(1)}
                      />
                      <path
                        d="M 232 120 A 112 112 0 0 1 120 232 L 120 174 A 54 54 0 0 0 174 120 Z"
                        fill={selectedWeek === 2 ? "#0284c7" : "#f0f9ff"}
                        className="cursor-pointer transition-all duration-200 hover:opacity-90"
                        onClick={() => setSelectedWeek(2)}
                      />
                      <path
                        d="M 120 232 A 112 112 0 0 1 8 120 L 66 120 A 54 54 0 0 0 120 174 Z"
                        fill={selectedWeek === 3 ? "#d97706" : "#fffbeb"}
                        className="cursor-pointer transition-all duration-200 hover:opacity-90"
                        onClick={() => setSelectedWeek(3)}
                      />

                      <text
                        x="178"
                        y="58"
                        textAnchor="middle"
                        className={`pointer-events-none text-[11px] font-bold ${
                          selectedWeek === 1 ? "fill-white" : "fill-blue-900"
                        }`}
                      >
                        Sem 1
                      </text>
                      <text
                        x="178"
                        y="71"
                        textAnchor="middle"
                        className={`pointer-events-none text-[9px] font-medium ${
                          selectedWeek === 1 ? "fill-blue-100" : "fill-blue-700"
                        }`}
                      >
                        Descoberta
                      </text>

                      <text
                        x="178"
                        y="175"
                        textAnchor="middle"
                        className={`pointer-events-none text-[11px] font-bold ${
                          selectedWeek === 2 ? "fill-white" : "fill-sky-900"
                        }`}
                      >
                        Sem 2
                      </text>
                      <text
                        x="178"
                        y="188"
                        textAnchor="middle"
                        className={`pointer-events-none text-[9px] font-medium ${
                          selectedWeek === 2 ? "fill-sky-100" : "fill-sky-700"
                        }`}
                      >
                        Desenho MVP
                      </text>

                      <text
                        x="62"
                        y="175"
                        textAnchor="middle"
                        className={`pointer-events-none text-[11px] font-bold ${
                          selectedWeek === 3 ? "fill-white" : "fill-amber-900"
                        }`}
                      >
                        Sem 3
                      </text>
                      <text
                        x="62"
                        y="188"
                        textAnchor="middle"
                        className={`pointer-events-none text-[9px] font-medium ${
                          selectedWeek === 3
                            ? "fill-amber-100"
                            : "fill-amber-700"
                        }`}
                      >
                        Aplicação
                      </text>

                      <text
                        x="62"
                        y="58"
                        textAnchor="middle"
                        className={`pointer-events-none text-[11px] font-bold ${
                          selectedWeek === 4 ? "fill-white" : "fill-emerald-900"
                        }`}
                      >
                        Sem 4
                      </text>
                      <text
                        x="62"
                        y="71"
                        textAnchor="middle"
                        className={`pointer-events-none text-[9px] font-medium ${
                          selectedWeek === 4
                            ? "fill-emerald-100"
                            : "fill-emerald-700"
                        }`}
                      >
                        Monitorar
                      </text>

                      <circle cx="120" cy="120" r="44" fill="#ffffff" />
                      <circle
                        cx="120"
                        cy="120"
                        r="44"
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="2"
                      />
                    </svg>

                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <RefreshCw className="h-4 w-4 text-blue-600" />
                      <span className="mt-1 text-xs font-extrabold text-slate-900">
                        PDSA
                      </span>
                      <span className="text-[10px] font-medium text-slate-500">
                        Ciclo Contínuo
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                    {WEEKS.map((w) => (
                      <button
                        key={w.week}
                        type="button"
                        onClick={() => setSelectedWeek(w.week)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          selectedWeek === w.week
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        Semana {w.week}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div
                    className={`rounded-2xl border p-5 sm:p-6 ${activeWeekInfo.bgLight}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white">
                        <ActiveIcon
                          className={`h-5 w-5 ${activeWeekInfo.color}`}
                        />
                      </div>
                      <div>
                        <p
                          className={`text-[11px] font-bold uppercase tracking-wider ${activeWeekInfo.color}`}
                        >
                          {activeWeekInfo.pdsaCode}
                        </p>
                        <h3 className="text-lg font-extrabold text-slate-900">
                          {activeWeekInfo.title}
                        </h3>
                      </div>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-slate-700">
                      {activeWeekInfo.description}
                    </p>

                    <div className="mt-4 space-y-2.5">
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Exemplo Prático
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-800 sm:text-sm">
                          {activeWeekInfo.example}
                        </p>
                      </div>

                      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Entrega da Semana
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-slate-800 sm:text-sm">
                            {activeWeekInfo.deliverable}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: Regras de Votação, Horizontalidade & Matriz RACI */}
        {activeTab === "regras" && (
          <div className="space-y-6">
            <section className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
                    <Hash className="h-4 w-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    Por que usamos Números Primos (2, 3, 5, 7 e 11)?
                  </h2>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Se todo mundo desse notas de 1 a 5, quase tudo empataria. Os{" "}
                  <strong>números primos (2, 3, 5, 7 e 11)</strong> não são
                  múltiplos entre si e criam saltos claros de peso — isso
                  diferencia cada iniciativa e força escolhas reais entre o que
                  é desejável (2 ou 3) e o que é prioridade máxima no mês (11).
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                    <Scale className="h-4 w-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    Horizontalidade, 4+ Participantes e Respeito à Votação
                  </h2>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Recomendamos <strong>pelo menos 4 participantes</strong> de
                  áreas diferentes. O <strong>voto de todos vale igual</strong>,
                  independente do cargo — valorizamos a horizontalidade. Cada
                  departamento prioriza uma dor diferente; por isso,{" "}
                  <strong>respeite o resultado da votação</strong> para gerar
                  reflexão coletiva e evolução contínua.
                </p>
              </div>
            </section>

            {/* Matriz RACI */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Todo item precisa de um Único Dono — Matriz RACI
                </h2>
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                Mesmo que uma pessoa participe de mais de uma iniciativa, é
                fundamental separar os papéis entre pessoas diferentes para
                evitar que &ldquo;todo mundo ache que o outro vai fazer&rdquo;.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    letter: "R",
                    title: "Responsável (Execução)",
                    desc: "Quem coloca a mão na massa e executa o teste do MVP no dia a dia.",
                  },
                  {
                    letter: "A",
                    title: "Autoridade (Único Dono)",
                    desc: "Apenas 1 pessoa que responde pela entrega final, destrava barreiras e presta contas.",
                  },
                  {
                    letter: "C",
                    title: "Consultado",
                    desc: "Especialistas ou colegas de outras áreas ouvidos antes de decidir ou ajustar.",
                  },
                  {
                    letter: "I",
                    title: "Informado",
                    desc: "Todos os participantes do Ciclo4 que acompanham os resultados da Semana 4.",
                  },
                ].map((role) => (
                  <div
                    key={role.letter}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-xs font-black text-white">
                        {role.letter}
                      </span>
                      <h3 className="text-xs font-bold text-slate-900">
                        {role.title}
                      </h3>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {role.desc}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: Mercado, Privacy by Design & Alerta de Detalhamento */}
        {activeTab === "mercado" && (
          <div className="space-y-6">
            <section className="grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: Globe,
                  title: "Transformação Digital",
                  desc: "Usar tecnologia acessível (WhatsApp, Pix, automações simples) para eliminar atritos e atender melhor o cliente.",
                },
                {
                  icon: Zap,
                  title: "Design Sprint",
                  desc: "Sair do problema até um protótipo testado com clientes reais em poucos dias, sem desperdiçar meses.",
                },
                {
                  icon: Building2,
                  title: "Business Agility",
                  desc: "Toda a PME se adapta rápido às mudanças do mercado em ciclos curtos de 4 semanas com base em dados reais.",
                },
              ].map((pillar) => {
                const PIcon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <PIcon className="h-5 w-5 text-blue-600" />
                    <h3 className="mt-2.5 text-sm font-bold text-slate-900">
                      {pillar.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {pillar.desc}
                    </p>
                  </div>
                );
              })}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">
                Grandes empresas com grandes resultados usam essa metodologia
              </h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {[
                  {
                    company: "Magazine Luiza (Magalu)",
                    tag: "Transformação Digital BR",
                    story:
                      "Integrou lojas físicas ao digital com squads multidisciplinares testando melhorias contínuas na jornada do cliente.",
                  },
                  {
                    company: "Nubank",
                    tag: "MVP + Business Agility",
                    story:
                      "Começou com um único MVP enxuto (cartão roxo sem anuidade via app) e expandiu apenas após validar cada etapa com dados reais.",
                  },
                  {
                    company: "Airbnb",
                    tag: "MVP Antes de Escalar",
                    story:
                      "Validou a demanda com um site simples oferecendo 3 colchões infláveis antes de construir a plataforma global.",
                  },
                  {
                    company: "Toyota",
                    tag: "Ciclo PDSA / PDCA",
                    story:
                      "Deu voz a quem está na operação para apontar problemas, testar melhorias em ciclos curtos e padronizar o que funciona.",
                  },
                ].map((c) => (
                  <div
                    key={c.company}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        {c.company}
                      </h3>
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                        {c.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {c.story}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-base font-bold text-slate-900">
                    Privacy by Design desde a v0.1
                  </h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  A privacidade faz parte da arquitetura desde a{" "}
                  <strong>primeira versão</strong> do Ciclo4: coleta mínima (sem
                  CPF ou e-mail), dados isolados por empresa, proteção contra
                  acesso direto aos JSONs e opção de{" "}
                  <strong>votação anônima</strong>.
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  <h2 className="text-base font-bold text-amber-950">
                    Transparência e Detalhamento no Histórico
                  </h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-amber-900 sm:text-sm">
                  Mesmo com sugestões da <strong>Inteligência Artificial</strong>
                  , quanto mais detalhados forem o{" "}
                  <strong>
                    Resumo, Desenho, Aplicação Real, Monitoramento e Histórico
                  </strong>
                  , mais transparentes e assertivos serão os próximos ciclos.
                </p>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
