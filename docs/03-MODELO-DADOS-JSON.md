# 03 — Modelo de Dados JSON — Ciclo4

Os dados de cada empresa são armazenados em:
`data/workspaces/{companyCode}.json`

## Estrutura do Arquivo

```json
{
  "companyCode": "exemplo-demo",
  "companyName": "Padaria & Café Central",
  "pin": "1234",
  "createdAt": "2026-12-01T10:00:00.000Z",
  "updatedAt": "2026-12-14T20:00:00.000Z",
  "currentCycleNumber": 1,
  "participants": [
    {
      "id": "part-ana",
      "name": "Ana Clara",
      "area": "Atendimento",
      "joinedAt": "2026-12-01T10:05:00.000Z"
    }
  ],
  "cycles": [
    {
      "cycleNumber": 1,
      "status": "voting",
      "startedAt": "2026-12-01T10:00:00.000Z",
      "closedAt": null,
      "winningInitiativeId": null,
      "initiatives": [
        {
          "id": "init-1",
          "howCanWe": "Como podemos reduzir a fila do caixa no horário de pico da manhã?",
          "forWhom": "Clientes apressados entre 7h e 9h e operadores de caixa",
          "whoActs": "Ana Clara e equipe de Atendimento",
          "when": "Segundas a sextas, das 7h às 9h (testar por 2 semanas)",
          "expectedResult": "Reduzir o tempo médio de espera no caixa de 6 min para menos de 2 min",
          "createdByParticipantId": "part-ana",
          "createdAt": "2026-12-01T10:15:00.000Z"
        }
      ],
      "votes": [
        {
          "participantId": "part-ana",
          "allocations": [
            { "initiativeId": "init-1", "weight": 11 },
            { "initiativeId": "init-2", "weight": 7 },
            { "initiativeId": "init-3", "weight": 5 },
            { "initiativeId": "init-4", "weight": 3 },
            { "initiativeId": "init-5", "weight": 2 }
          ],
          "isDraft": false,
          "updatedAt": "2026-12-02T14:00:00.000Z"
        }
      ],
      "pdsaTracking": {
        "week1Summary": "8 desafios mapeados pelo time com foco em atendimento, desperdício e delivery.",
        "week2MvpDesign": "",
        "week3Execution": "",
        "week4Monitoring": "",
        "week4Decision": "pending"
      }
    }
  ]
}
```

## Regras de Validação (`src/lib/storage.ts`)
1. `companyCode`: apenas `[a-z0-9-]`, entre 2 e 40 caracteres.
2. `pin`: exatamente 4 dígitos numéricos (`^\d{4}$`).
3. `votes`:
   - `weight` deve pertencer a `[2, 3, 5, 7, 11]`.
   - Sem pesos repetidos no mesmo `allocations` de um participante.
   - Sem `initiativeId` repetido no mesmo `allocations` de um participante.
   - `initiativeId` deve existir em `cycle.initiatives`.
   - Se `isDraft === false`, `allocations.length` deve ser exatamente `5`.
4. `week4Decision`: `'pending' | 'scale' | 'adjust' | 'discard'`.
5. Escrita atômica: gravar em `{companyCode}.json.{pid}.{timestamp}.tmp` e executar `fs.rename` para o arquivo final.
