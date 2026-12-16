# 01 — PRD (Product Requirements Document) — Ciclo4 MVP v0.1

## 1. Problema e Oportunidade
Pequenas e médias empresas (PMEs) frequentemente acumulam reclamações operacionais, ideias soltas e projetos que nunca saem do papel porque parecem grandes demais. Faltam ferramentas visuais e simples que guiem o time a:
1. Transformar queixas em desafios claros;
2. Priorizar em grupo sem viés político ou empates triviais;
3. Executar um **MVP em 1 mês** usando o ciclo contínuo **PDSA / PDCA** de 4 semanas.

## 2. Público-Alvo
- Donos de PMEs, gestores de área e colaboradores sem formação prévia em agilidade ou gestão de produtos.
- Uso presencial (reunião de alinhamento/Pitch) ou assíncrono no mesmo workspace da empresa.

## 3. Objetivo do MVP v0.1
Entregar uma aplicação web funcional, autoexplicativa e pronta para demonstração, com persistência local em JSON e 5 fluxos principais completos.

## 4. Requisitos Funcionais

### RF-01: Acesso por Empresa (`/`)
- Criar um novo workspace ou entrar em um existente informando:
  - **Código da Empresa** (ex.: `padaria-central`)
  - **PIN de 4 dígitos** (ex.: `1234`)
  - **Nome do Participante** (obrigatório)
  - **Área / Setor** (opcional)
- Validar PIN quando a empresa já existir; se não existir, criar o arquivo JSON do workspace com o ciclo 1 iniciado.
- Persistir sessão ativa no `localStorage` e registrar/atualizar o participante no JSON da empresa.
- Botão **"Carregar Empresa Demonstração"** que autentica automaticamente em `exemplo-demo.json` (8 iniciativas realistas e 4 participantes votando).

### RF-02: Guia de Orientação (`/guia`)
- Explicar em linguagem acessível o conceito de **MVP (Produto Mínimo Viável)** e de **versão utilizável em 1 mês**.
- Exibir diagrama visual interativo em **círculo contínuo (PDSA / PDCA)** com as 4 semanas clicáveis:
  - **Semana 1 — Descoberta:** Problemas e oportunidades escalonáveis.
  - **Semana 2 — Desenho da Solução:** Protótipo / MVP enxuto.
  - **Semana 3 — Aplicação:** Teste real na operação/clientes.
  - **Semana 4 — Monitoramento:** Medir, aprender e reiniciar o ciclo.

### RF-03: Ideação Estruturada (`/ideacao`)
- Formulário guiado com 5 campos obrigatórios:
  1. **Como podemos...?** (O desafio/ideia)
  2. **Para quem?** (Quem sofre ou se beneficia)
  3. **Quem atua?** (Responsável/equipe)
  4. **Quando?** (Momento do problema ou prazo)
  5. **Resultado esperado** (Como saberemos que funcionou)
- Exibir barra de progresso (`X / 7 iniciativas`).
- Travar a liberação da etapa de Votação enquanto houver menos de **7 iniciativas** no ciclo ativo.
- Permitir excluir ou revisar iniciativas cadastradas no ciclo antes da votação.

### RF-04: Votação com 5 Números Primos (`/votacao`)
- Cada participante recebe exatamente **5 fichas** com os pesos: **2, 3, 5, 7 e 11**.
- Regras validadas na interface e na API:
  - Cada número primo pode ser usado **1 única vez** por participante.
  - Cada iniciativa recebe no máximo **1 ficha** do mesmo participante.
  - É possível **Salvar Rascunho** parcialmente ou **Finalizar Voto** apenas quando todas as 5 fichas estiverem alocadas.
- Interface com fichas clicáveis mostrando claramente quais primos já foram usados e quais restam.

### RF-05: Resultados, Heatmap e Ciclo PDSA (`/resultados`)
- **Card da Iniciativa Vencedora** em destaque, com botão para iniciar/acompanhar as Semanas 2, 3 e 4.
- **Benchmark / Ranking completo** com: Posição, Iniciativa, Pontuação Total, Qtd de Votantes, Média e Índice de Consenso.
- Critério de desempate determinístico:
  1. Maior pontuação total;
  2. Maior número de votantes únicos;
  3. Maior quantidade de fichas `11`, depois `7`, `5`, `3`, `2`.
- **Heatmap (Mapa de Calor)** em tabela `Iniciativas × Participantes`, colorindo cada célula conforme o primo recebido (`2` claro até `11` intenso; vazio neutro).
- **Painel de Acompanhamento do Ciclo (Semanas 1 a 4)** permitindo editar e salvar no JSON as entregas da **Semana 2 (Desenho do MVP)**, **Semana 3 (Aplicação)** e **Semana 4 (Monitoramento / Decisão)**, além de botão para **Abrir Próximo Ciclo** mantendo o histórico de ciclos anteriores.

### RF-06: Quadro Kanban, RACI e Trava WIP = 1 (`/kanban`)
- Quadro em 4 colunas: **A Fazer**, **Em Andamento**, **Em Teste**, **Concluída**.
- **Matriz RACI** obrigatória ao mover para *Em Andamento* (`responsible`, `accountable`, `consulted`, `informed`).
- Na coluna *A Fazer*, apenas a iniciativa mais votada move livremente; qualquer outra exige **Justificativa de Priorização** (exibida no Kanban, Ranking, Ideação e Histórico).
- **Trava WIP = 1:** enquanto houver iniciativa em *Em Andamento* ou *Em Teste*, bloqueia puxar novas e impede retorno.
- **Saída Antecipada:** permite *Cancelar / Pausar / Congelar* com motivo obrigatório, exibindo o card em vermelho na coluna *Concluída* com opções exclusivas de retorno.

### RF-07: Sobre o Autor (`/autor`) e Monitor de Acessos (`/api/analytics`)
- Tela **Sobre o Autor** com trajetória e casos reais de transformação digital e agilidade.
- Monitor de acessos únicos usando hash SHA-256 irreversível (*Privacy by Design*).

## 5. Requisitos Não-Funcionais
- Escrita atômica em JSON via `src/lib/storage.ts`.
- Interface responsiva (desktop e tablet/mobile) com alto contraste e feedback visual imediato.
- Build limpo sem erros de TypeScript (`npm run build`).
