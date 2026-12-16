# 02 — Fluxo de UX e Design de Interação — Ciclo4

## 1. Princípios de Design
1. **Zero fricção na entrada:** Sem e-mail, senha complexa ou cadastro longo. Código da empresa + PIN de 4 dígitos + Nome.
2. **Aprendizado no fluxo:** O usuário entende o porquê de cada etapa (MVP, 7+ ideias, pesos primos) enquanto usa.
3. **Feedback visual imediato:** Cores semânticas, barra de progresso para destravar a votação, fichas táteis de votação e mapa de calor intuitivo.
4. **Navegação previsível:** Stepper fixo no topo (`Guia → Ideação → Votação → Resultados`) mostrando exatamente onde o time está.

## 2. Mapa de Telas e Jornada

```text
[/] Acesso por Empresa
   │  (Criar / Entrar com Código + PIN + Nome)
   │  ou [Carregar Empresa Demonstração]
   ▼
[/guia] Guia de Orientação
   │  • O que é MVP em 1 mês
   │  • Diagrama circular interativo PDSA (Semanas 1 a 4)
   ▼
[/ideacao] Ideação Estruturada
   │  • Formulário guiado de 5 perguntas
   │  • Barra de progresso: mínimo 7 iniciativas para liberar votação
   ▼
[/votacao] Votação com 5 Primos (2, 3, 5, 7, 11)
   │  • Fichas clicáveis no topo/painel
   │  • Alocação 1 ficha por iniciativa, cada primo 1x
   │  • Salvar Rascunho ou Finalizar Voto (5/5)
   ▼
[/resultados] Resultados, Heatmap e Ciclo PDSA
      • Card da Iniciativa Vencedora
      • Ranking / Benchmark com Consenso e Desempate
      • Heatmap (Iniciativas × Participantes)
      • Painel Semanas 1–4 + [Iniciar Próximo Ciclo]
```

## 3. Detalhamento de Interações-Chave

### Diagrama Circular PDSA (`/guia`)
- 4 quadrantes/arcos clicáveis dispostos em círculo contínuo com setas de fluxo (Semana 1 → 2 → 3 → 4 → 1).
- Ao clicar em uma semana, o painel lateral/inferior atualiza com: objetivo, exemplo prático de PME e checklist rápido.

### Trava das 7 Iniciativas (`/ideacao` e Stepper)
- Enquanto `initiatives.length < 7`, o botão de avançar para Votação exibe quantas iniciativas ainda faltam (ex.: *"Faltam 2 iniciativas para liberar a votação"*).
- O item "Votação" no Stepper fica visualmente bloqueado com ícone de cadeado e tooltip explicativo.

### Fichas Primos (`/votacao`)
- O participante seleciona uma ficha disponível (ex.: `11`) e clica na iniciativa desejada — ou clica no seletor direto no card da iniciativa.
- Ao usar um primo em uma iniciativa, ele é marcado como "Em uso" e removido das opções disponíveis; clicar novamente permite remover/trocar a ficha com facilidade.
- Por que números primos? Pequena nota didática na tela explicando que **2, 3, 5, 7 e 11** evitam empates artificiais e forçam escolhas claras entre o que é "bom" e o que é "essencial agora".

### Heatmap (`/resultados`)
- Escala visual progressiva:
  - Vazio: neutro (`slate-50`)
  - `2`: azul/índigo bem suave
  - `3`: azul claro
  - `5`: âmbar/esmeralda intermediário
  - `7`: laranja/coral forte
  - `11`: roxo/esmeralda intenso em destaque
