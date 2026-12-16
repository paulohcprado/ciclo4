# Regras do Projeto Ciclo4 (.antigravity/rules.md)

## 1. Idioma e Tom de Voz
- Toda a interface do usuário, mensagens de erro, placeholders e documentação devem estar em **Português (PT-BR)**.
- Linguagem **simples, acolhedora e didática** para usuários leigos em metodologias ágeis (PMEs). Evitar jargão técnico desnecessário na UI.

## 2. Stack e Dependências
- **Next.js (App Router)** com **TypeScript** estrito.
- **Tailwind CSS** para estilização.
- **lucide-react** para iconografia.
- Não adicionar bancos de dados externos, ORMs ou serviços de autenticação na v0.1.

## 3. Persistência e Integridade
- Toda persistência do MVP v0.1 deve ficar isolada em `src/lib/storage.ts`.
- Os dados são gravados em `data/workspaces/{companyCode}.json`.
- A escrita deve ser **atômica** (escrever em arquivo temporário e renomear) e passar por **validação de schema** antes de persistir.
- `companyCode` deve ser sanitizado (slug seguro: letras minúsculas, números e hífen) para evitar path traversal.
- O arquivo `data/workspaces/exemplo-demo.json` deve permanecer funcional para demonstração em Pitch.

## 4. Regras de Negócio Invioláveis (UI + API)
- **Ideação:** Cada iniciativa exige 5 campos obrigatórios (`howCanWe`, `forWhom`, `whoActs`, `when`, `expectedResult`). A votação só é liberada quando o ciclo ativo possuir **pelo menos 7 iniciativas**.
- **Votação com Primos:**
  - Pesos fixos permitidos: **`[2, 3, 5, 7, 11]`**.
  - Cada número primo pode ser usado **no máximo 1 vez** por participante no ciclo.
  - Cada iniciativa pode receber **no máximo 1 ficha** do mesmo participante.
  - Finalização do voto exige todas as **5 fichas alocadas** (rascunho parcial pode ser salvo como `isDraft: true`).
- **Desempate e Ranking (`src/lib/scoring.ts`):**
  1. Maior pontuação total (soma dos pesos primos recebidos).
  2. Maior número de votantes únicos.
  3. Maior quantidade de fichas `11`, depois `7`, depois `5`, depois `3`, depois `2`.
  4. Ordem alfabética/criação como último critério determinístico.

## 5. Experiência de Uso
- Navegação superior em **Stepper** claro: `Guia → Ideação → Votação → Resultados`, com indicação do workspace e participante ativo.
- Sessão ativa salva no `localStorage` (`ciclo4_session`) contendo `companyCode`, `participantId`, `participantName`, `participantArea`.
