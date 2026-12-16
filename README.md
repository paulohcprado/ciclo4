# Ciclo4 — MVP v0.1

[![Ciclo4 CI](https://github.com/paulohcprado/ciclo4/actions/workflows/ci.yml/badge.svg)](https://github.com/paulohcprado/ciclo4/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> Plataforma web simples e visual para PMEs aplicarem ciclos contínuos de 4 semanas (**PDSA / PDCA**) para descobrir problemas, priorizar iniciativas com números primos e rodar MVPs em 1 mês.
> **É grátis e sempre será. Para sempre.** • Projeto Piloto para Incubadora de Startups 2027.

🌐 **Em produção:** https://pcestari.com.br/ciclo4/

---

## Visão Geral

O **Ciclo4** transforma reclamações operacionais do dia a dia em experimentos práticos de **4 semanas**:

- **Semana 1 — Descoberta:** Levantar desafios estruturados (mínimo 7) e priorizar em equipe com horizontalidade (voto igual para todos).
- **Semana 2 — Desenho da Solução:** Definir o menor produto viável (MVP) com **Matriz RACI** e Único Dono.
- **Semana 3 — Aplicação:** Colocar o MVP em prática no mundo real com foco único (`WIP = 1`).
- **Semana 4 — Monitoramento:** Medir o que foi idealizado, compartilhar com todos os participantes e decidir se escala, ajusta ou descarta — reiniciando o ciclo com histórico preservado.

---

## Stack & Arquitetura

- **Frontend:** Next.js (App Router) + React + TypeScript + Tailwind CSS + `lucide-react`
- **Tipografia & Identidade:** `IBM Plex Sans` + `IBM Plex Mono` + Logo vetorial PDCA (`Ciclo4Logo`)
- **Persistência Dual (Node.js + PHP):**
  - Local/Node.js: `src/lib/storage.ts` + `src/app/api/*` gravando atomicamente em `data/workspaces/{companyCode}.json`
  - Produção Estática + PHP (`pcestari.com.br/ciclo4`): `public/api/*.php` + `.htaccess` (com proteção `403` em `data/`)
- **Sandbox Demo:** `exemplo-demo` roda isolado em `sessionStorage` por navegador (`src/lib/workspace-client.ts`)
- **Privacy by Design:** coleta mínima, votação anônima opcional e monitor de acessos únicos via hash SHA-256 irreversível (`/api/analytics`)

---

## Telas da Plataforma

1. **`/` — Acesso por Empresa:** Código + PIN de 4 dígitos, perfis **Facilitador** e **Participante**, link compartilhável e botão **Carregar Empresa Demonstração**.
2. **`/guia` — Guia de Orientação:** 3 abas cobrindo Ciclo de 4 Semanas (diagrama circular interativo), Números Primos & Matriz RACI, Transformação Digital, Design Sprint, Business Agility, exemplos de mercado e *Privacy by Design*.
3. **`/ideacao` — Ideação Estruturada:** formulário guiado de 5 perguntas, botão *"Usar exemplo"*, edição/exclusão e trava de 7 iniciativas.
4. **`/votacao` — Votação com 5 Números Primos (`2, 3, 5, 7, 11`):** modo Aberta/Anônima e rodada automática de **Desempate** quando a 1ª colocada empatar.
5. **`/resultados` — Resultados, Heatmap & PDSA:** Card da Vencedora, abas de Ranking/Consenso, Mapa de Calor escalável (rolagem nos nomes + Resumo por Peso) e Painel PDSA com **Assistente de IA + Microfone (`pt-BR`)** + Histórico.
6. **`/kanban` — Quadro Kanban:** 4 colunas, **Matriz RACI** obrigatória ao iniciar execução, justificativa obrigatória para priorizar fora da ordem mais votada, trava `WIP = 1` e saída antecipada (*Cancelar / Pausar / Congelar*) em vermelho com motivo.
7. **`/autor` — Sobre o Autor:** trajetória de 21 anos de Paulo Henrique Cestari Prado e casos reais (Yamaha Motor Brasil, Transpetro, Smurfit WestRock, SME-SP, Colep, Porto Seguro, Bunge, AutoSeg/LuizaLabs, Hero Brasil e Prest-Serv).

---

## Comandos Úteis

```powershell
# Instalar dependências
npm install

# Rodar testes unitários e integrados
npm test

# Desenvolvimento local (Node.js)
npm run dev

# Build estático + API PHP (out/)
npm run build:php
```

---

## Governança e Documentação

- [CHANGELOG.md](CHANGELOG.md) — Histórico de entregas
- [PRIVACY.md](PRIVACY.md) — Política de Privacy by Design
- [SECURITY.md](SECURITY.md) — Práticas de segurança
- [CONTRIBUTING.md](CONTRIBUTING.md) — Como contribuir
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — Código de conduta
- [LICENSE](LICENSE) — Licença MIT
- Pasta [docs/](docs/01-PRD.md) — PRD, Fluxo UX, Modelo JSON e Roadmap
