# Política de Segurança — Ciclo4

## Práticas Implementadas
- **Isolamento de Segredos:** credenciais de deploy (`.env`, `.env.*`) são mantidas fora do controle de versão via `.gitignore`.
- **Escrita Atômica:** toda gravação em JSON (`src/lib/storage.ts` e `public/api/storage.php`) escreve em arquivo temporário com `LOCK_EX` e realiza `rename` atômico para evitar corrupção em acessos concorrentes.
- **Validação Server-Side:** todas as regras de negócio (PIN, 7 iniciativas, pesos primos `[2, 3, 5, 7, 11]`, WIP = 1 no Kanban, Matriz RACI e permissões de Facilitador) são validadas tanto na UI quanto nas APIs.
- **Proteção de Diretório de Dados:** `.htaccess` bloqueia acesso direto a `data/` (`403 Forbidden`) e desabilita listagem de diretórios (`Options -Indexes`).

## Reportando Vulnerabilidades
Caso identifique qualquer falha de segurança ou privacidade, abra uma issue privada ou entre em contato diretamente pelo site oficial: https://pcestari.com.br/.
