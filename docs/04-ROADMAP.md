# 04 — Roadmap de Evolução — Ciclo4

## v0.1 — MVP Local (Atual)
- Acesso simplificado por Código da Empresa + PIN de 4 dígitos.
- Workspace de demonstração pronto para Pitch (`exemplo-demo.json`).
- Guia interativo de MVP e ciclo PDSA de 4 semanas.
- Ideação guiada em 5 perguntas com trava mínima de 7 iniciativas.
- Votação com 5 números primos (`2, 3, 5, 7, 11`), rascunho e finalização.
- Resultados com Card da Vencedora, Benchmark/Ranking com desempate e Índice de Consenso, Heatmap `Iniciativas × Participantes` e Painel PDSA (Semanas 1 a 4) com abertura de novo ciclo preservando histórico.
- Persistência em JSON local com escrita atômica.

## v0.2 — Colaboração e Exportação
- Exportação de relatório do ciclo em PDF / Markdown para atas de reunião.
- Edição inline de iniciativas já cadastradas e comentários rápidos por iniciativa.
- Indicador em tempo real de quem já finalizou o voto no ciclo atual.

## v0.3 — Persistência em Banco e Multi-dispositivo
- Adaptador de `storage.ts` para PostgreSQL / SQLite mantendo os mesmos contratos de `types.ts`.
- Links de convite diretos com código preenchido automaticamente.
- Dashboard comparativo entre ciclos (histórico de decisões: escalou, ajustou ou descartou).

## Entregues adicionalmente na v0.1 (Evolução Contínua)
- Perfis de **Facilitador** e **Participante** com link compartilhável (`/?empresa=...`).
- Opção de **Votação Aberta ou Anônima** e rodada automática de **Desempate** para 1º lugar empatado.
- Quadro **Kanban** com **Matriz RACI**, justificativa de priorização, trava `WIP = 1` e saída antecipada em vermelho.
- **Assistente de IA com Microfone** no Painel PDSA.
- Export estático + backend **PHP** para hospedagem compartilhada (`pcestari.com.br/ciclo4`).
- Tela **Sobre o Autor** (`/autor`), **Monitor de Acessos Únicos** (SHA-256) e **Sandbox de Sessão** para `exemplo-demo`.
- Suíte de testes unitários e integrados (`npm test`) e CI/CD no GitHub.
