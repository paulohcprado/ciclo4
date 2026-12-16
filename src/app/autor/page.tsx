"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Building2,
  Cpu,
  Factory,
  Fuel,
  GraduationCap,
  Layers,
  Shield,
  Smartphone,
} from "lucide-react";
import { StepperHeader } from "@/components/StepperHeader";
import { getActiveSession } from "@/lib/session";
import { ActiveSession } from "@/lib/types";

const FEATURED_CASES = [
  {
    company: "Grupo Yamaha Brasil",
    period: "2026 – atual",
    role: "Gerente Sênior de Projetos de Transformação de Negócios",
    icon: Factory,
    highlight: "Transformação Digital em Fábrica & PCPM",
    summary:
      "Liderança na digitalização de processos industriais e de Planejamento e Controle da Produção e Materiais (PCPM), conectando governança executiva, chão de fábrica e operação com entregas estruturadas.",
    metrics: ["Digitalização PCPM", "Chão de Fábrica", "Governança Executiva"],
  },
  {
    company: "Transpetro — Petrobras Transporte S.A.",
    period: "2025 – 2026",
    role: "Gerente Sênior de Projetos e Portfólio de Engenharia Industrial",
    icon: Fuel,
    highlight: "100 mil litros identificados em 5 dias",
    summary:
      "Sistema de monitoramento de combustíveis desenvolvido em menos de 5 meses que, com alertas proativos, identificou 100 mil litros de desvio de combustíveis no DF apenas 5 dias após entrar em operação. Também liderou sistema mobile de manutenção preventiva integrado ao SAP (-10% em horas-homem/ano).",
    metrics: ["< 5 meses até produção", "100 mil L protegidos", "Mobile + SAP"],
  },
  {
    company: "Smurfit WestRock Packaging LATAM",
    period: "2023 – 2025",
    role: "Gerente Sênior de Projetos de Serviços de Engenharia e Portfólio",
    icon: Layers,
    highlight: "+R$ 20M de economia no 1º ano",
    summary:
      "Responsável por portfólio de célula ágil para soluções internas e externas em diversos segmentos, estruturando priorização inteligente de demandas, aceleração comercial e manufatura com redução de custos acima de R$ 20 milhões, -80% no tempo de decisão e ROI médio de 8% por contrato.",
    metrics: ["Célula Ágil", "+R$ 20M Economia", "-80% Tempo de Decisão"],
  },
  {
    company: "Prefeitura de São Paulo (SME-SP)",
    period: "2022",
    role: "Gerente Sênior de Projetos de Desenvolvimento Ágil",
    icon: GraduationCap,
    highlight: "1,2 milhão de alunos em 5 meses",
    summary:
      "Da idealização até produção em apenas 5 meses durante o lockdown da pandemia: sistema de estudo remoto para o Ensino Fundamental da rede municipal atingindo 1,2 milhão de alunos, com aulas online com os próprios professores, apps Android e sistema de avaliação em tempo real via Scrum Escalado (Nexus).",
    metrics: ["1,2M de alunos", "5 meses (Lockdown)", "Aulas + Avaliações"],
  },
  {
    company: "Colep (Provider Indústrias)",
    period: "2013 – 2018",
    role: "Coordenador de Projetos PMO",
    icon: Smartphone,
    highlight: "Android do zero + Equipamentos Legados OEM",
    summary:
      "Automação industrial completa reduzindo perdas operacionais em 22%: desenvolvimento do zero de sistema em Android para movimentações de estoque (WMS/FIFO) e integração direta com equipamentos legados de chão de fábrica — balanças, panelas industriais e linhas de produção em sistemas OEM.",
    metrics: ["Android Estoque", "Balanças & Panelas OEM", "-22% Perdas"],
  },
];

const OTHER_EXPERIENCES = [
  {
    company: "Bunge Alimentos (2022 – 2023)",
    detail:
      "Portal digital de priorização financeira (ROI) e governança de portfólio SAP LATAM.",
  },
  {
    company: "Porto / Porto Seguro (2021 – 2022)",
    detail:
      "Implantação de Segurança (PAM) em solução que gerenciava diariamente e diretamente 35 milhões de brasileiros e 29 empresas do grupo contra ransomware; portfólio de R$ 15M/ano.",
  },
  {
    company: "AutoSeg / LuizaLabs (2019 – 2021)",
    detail:
      "Liderança de 5 squads (35 profissionais) com Nexus, reduzindo ramp-up em 60% e garantias em 30%.",
  },
  {
    company: "Hero Brasil / Kiviks (2012 – 2013)",
    detail:
      "Coordenação de projetos de TI e implantação integrada de ERP, WMS, MRP, BI e TMS em indústria.",
  },
  {
    company: "Prest-Serv Jundiaí (2008 – 2012)",
    detail:
      "Sistemas logísticos e de chão de fábrica, piloto estadual de NF-e (SP/PR) e automação com OCR.",
  },
];

export default function AutorPage() {
  const [session, setSession] = useState<ActiveSession | null>(null);

  useEffect(() => {
    setSession(getActiveSession());
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <StepperHeader session={session} />

      <main className="mx-auto max-w-5xl space-y-6 px-3.5 py-5 sm:px-6 sm:py-8">
        {/* Back link */}
        <div>
          <Link
            href={session ? "/guia" : "/"}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para o Ciclo4
          </Link>
        </div>

        {/* Hero Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
                <Award className="h-3.5 w-3.5 text-blue-600" />
                Idealizador do Ciclo4
              </span>
              <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Paulo Henrique Cestari Prado
              </h1>
              <p className="mt-1 text-sm font-medium text-blue-700">
                Gerente Sênior de Projetos, Portfólio &amp; PMO • 21 anos
                conectando chão de fábrica, tecnologia e agilidade
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                O <strong>Ciclo4</strong> nasceu da prática real em indústrias
                multinacionais, setor público e operações complexas: transformar
                problemas urgentes em <strong>MVPs entregues em semanas</strong>
                , com priorização transparente, foco único na execução e
                resultados mensuráveis — agora acessível para qualquer PME.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href="https://pcestari.com.br/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Site Pessoal
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.linkedin.com/in/paulohcp/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                LinkedIn
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
            {[
              "PMP (PMI)",
              "PSM II (Scrum.org)",
              "Management 3.0",
              "Nexus / SAFe",
              "Lean Six Sigma",
              "PMO / VMO",
              "Indústria 4.0 & OEM",
              "MBA Liderança Corporativa",
              "MBA Gestão Estratégica",
            ].map((badge) => (
              <span
                key={badge}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
              >
                {badge}
              </span>
            ))}
          </div>
        </section>

        {/* Featured Cases */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Casos Reais de Transformação Digital, Agilidade e Entrega Rápida
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {FEATURED_CASES.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.company}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900">
                            {item.company}
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            {item.role} • {item.period}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 inline-block rounded-md bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
                      {item.highlight}
                    </p>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {item.summary}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                    {item.metrics.map((m) => (
                      <span
                        key={m}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Other Multinational & Enterprise Passages */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-slate-700" />
            <h2 className="text-base font-bold text-slate-900">
              Outras Passagens em Indústrias Multinacionais e Grandes Operações
            </h2>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {OTHER_EXPERIENCES.map((exp) => (
              <div
                key={exp.company}
                className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
              >
                <span className="shrink-0 text-xs font-bold text-slate-900 sm:w-64">
                  {exp.company}
                </span>
                <span className="text-xs leading-relaxed text-slate-600">
                  {exp.detail}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <Shield className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Iniciou a carreira em 2005 como Aprendiz na{" "}
                <strong>thyssenkrupp</strong>, unindo base técnica de chão de
                fábrica com gestão executiva de portfólio.
              </span>
            </div>
            <a
              href="https://pcestari.com.br/portfolio/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
            >
              Ver Portfólio PMO completo
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
