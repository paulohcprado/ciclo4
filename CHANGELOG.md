# Changelog — Ciclo4

Todas as mudanças notáveis do projeto **Ciclo4** são documentadas neste arquivo.

## [0.1.0] — 2026-12-15

### Adicionado
- **Acesso por Empresa (`/`):** criação e login por Código da Empresa + PIN de 4 dígitos, perfis de **Facilitador** e **Participante**, geração de link compartilhável (`/?empresa=...`) e modo **Empresa Demonstração** (`exemplo-demo.json`) isolado por sessão (`sessionStorage`) para testes seguros.
- **Guia de Orientação (`/guia`):** organizado em 3 abas com diagrama circular interativo PDSA/PDCA de 4 semanas, conceitos de MVP em 1 mês, Transformação Digital, Design Sprint, Business Agility, exemplos de mercado, regra de 4+ participantes, horizontalidade, números primos, Matriz RACI, Privacy by Design e alerta de detalhamento do histórico.
- **Ideação Estruturada (`/ideacao`):** formulário guiado em 5 perguntas obrigatórias, botão **"Usar exemplo"**, edição inline, exclusão e trava mínima de 7 iniciativas.
- **Votação com 5 Números Primos (`/votacao`):** fichas clicáveis `2, 3, 5, 7 e 11`, modo **Votação Aberta vs Anônima** (controlado pelo Facilitador), rascunho/finalização e rodada automática de **Desempate** quando a 1ª colocada empatar.
- **Resultados, Heatmap e PDSA (`/resultados`):** Card da Iniciativa Vencedora, abas de **Ranking & Consenso**, **Mapa de Calor (Heatmap)** escalável com rolagem nos nomes e **Resumo por Peso**, **Assistente de IA do Facilitador com Microfone** (Web Speech API `pt-BR`), Painel PDSA (Semanas 1 a 4) e Histórico de Ciclos.
- **Quadro Kanban (`/kanban`):** 4 colunas (*A Fazer*, *Em Andamento*, *Em Teste*, *Concluída*), **Matriz RACI** obrigatória ao iniciar execução, trava na coluna *A Fazer* exigindo justificativa para priorizar fora da ordem mais votada, trava de foco único (`WIP = 1`), saída antecipada (*Cancelar / Pausar / Congelar* em vermelho com motivo) e painel pós-conclusão.
- **Sobre o Autor (`/autor`):** trajetória de 21 anos de Paulo Henrique Cestari Prado com casos reais (Yamaha Motor Brasil, Transpetro, Smurfit WestRock, SME-SP, Colep, Bunge, Porto Seguro, AutoSeg/LuizaLabs, Hero Brasil e Prest-Serv).
- **Monitor de Acessos Únicos (`/api/analytics`):** contador com *Privacy by Design* usando hash SHA-256 irreversível.
- **Identidade Visual & Responsividade:** Logo vetorial PDCA (`Ciclo4Logo`), tipografia `IBM Plex Sans` + `IBM Plex Mono`, estética sóbria e cabeçalho compacto para Android/Mobile.
- **Build & Deploy PHP + Testes:** export estático (`npm run build:php`), backend PHP equivalente em `public/api/`, `.htaccess` com proteção de `data/` e suíte de testes unitários e integrados (`npm test`).
