# Política de Privacidade & Privacy by Design — Ciclo4

O **Ciclo4** foi arquitetado desde a primeira versão (`v0.1.0`) seguindo os princípios de **Privacy by Design** (Privacidade desde a Concepção) e alinhado à **LGPD**.

## 1. Coleta Mínima de Dados
- Não exigimos e-mail, CPF, telefone, senha pessoal ou cadastro burocrático.
- Para participar de um ciclo, são solicitados apenas o **Código da Empresa**, o **PIN de 4 dígitos** do workspace e o **Nome** (com Área opcional).

## 2. Proteção no Armazenamento e Acesso
- Os dados de cada empresa ficam isolados em `data/workspaces/{companyCode}.json`, com sanitização estrita de `companyCode` contra *path traversal*.
- O campo `pin` é validado no servidor e **removido** antes de qualquer resposta enviada ao navegador.
- No servidor web (`public/.htaccess`), o diretório `data/` possui bloqueio direto (`403 Forbidden`), impedindo o download dos arquivos JSON via HTTP.

## 3. Votação Anônima
- O Facilitador pode alternar o ciclo para **Votação Anônima**, ocultando os nomes dos participantes no Mapa de Calor (`/resultados`) e exibindo rótulos neutros (`Votante 1`, `Votante 2`, etc.).

## 4. Monitor de Acessos Únicos sem Rastreamento Pessoal
- O contador de acessos únicos (`/api/analytics`) gera um **hash SHA-256 irreversível** com sal local. Nenhum IP ou User-Agent é armazenado em texto claro.

## 5. Sandbox Local na Demonstração
- Ao utilizar **Empresa Demonstração (`exemplo-demo`)**, todas as alterações do visitante ficam isoladas exclusivamente no `sessionStorage` do próprio navegador e são descartadas ao fechar a sessão.
