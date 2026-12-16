# Guia de Contribuição — Ciclo4

Obrigado pelo interesse em contribuir com o **Ciclo4**!

## Como Rodar Localmente

```powershell
# 1. Instalar dependências
npm install

# 2. Rodar testes unitários e integrados
npm test

# 3. Iniciar servidor de desenvolvimento (Node.js)
npm run dev
```

## Build Estático + API PHP (Hospedagem Compartilhada)

```powershell
npm run build:php
```

Gera a pasta `out/` pronta para publicação em subcaminho (`/ciclo4`).

## Regras para Pull Requests
1. Crie uma branch descritiva a partir da `main` (ex.: `feat/nova-melhoria` ou `docs/atualiza-guias`).
2. Garanta que `npm test` e `npm run build` passem sem erros.
3. Mantenha toda a interface e documentação em **Português (PT-BR)**, clara para usuários leigos.
4. Preserve os princípios de **Privacy by Design** e nunca faça commit de arquivos `.env`.
