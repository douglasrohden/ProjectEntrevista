# Documentação do projeto

Índice central da documentação do **Document Processing Platform** (Módulo 1 + referência para Módulos 2 e 3).

## Entrega do Módulo 1

| Requisito do desafio | Arquivo |
|----------------------|---------|
| Análise crítica do diagrama original | [architecture.md §3](./architecture.md#3-análise-crítica-do-diagrama-original) |
| Diagrama arquitetural revisado | [architecture.md §2](./architecture.md#2-diagrama-arquitetural-revisado) · [diagram-architecture.mmd](./diagram-architecture.mmd) |
| ADRs (mínimo 5) | [adr/](./adr/) |
| Schema XML esperado | [xml-schema.md](./xml-schema.md) · [xml-schema.xsd](./xml-schema.xsd) |
| Padrões reconhecidos | [patterns.md](./patterns.md) |

## Referência de implementação (Módulos 2 e 3)

| Tópico | Arquivo |
|--------|---------|
| Contrato de API | [api-contract.md](./api-contract.md) |
| Tratamento de erros | [error-handling.md](./error-handling.md) |
| Exemplo XML válido | [samples/enrichment-example.xml](./samples/enrichment-example.xml) |
| Exemplos HTTP | [../api.http](../api.http) |

## ADRs

1. [001 — PostgreSQL único](./adr/001-persistencia-unificada-postgresql.md)
2. [002 — Processamento assíncrono](./adr/002-processamento-assincrono.md)
3. [003 — Armazenamento e retenção](./adr/003-armazenamento-arquivos-e-retencao.md)
4. [004 — Validação XML XSD](./adr/004-validacao-xml-xsd.md)
5. [005 — OCR e padrões](./adr/005-ocr-extracao-padroes.md)

## Volumetria considerada

| Métrica | Valor | Onde documentado |
|---------|-------|------------------|
| Docs/dia | 5.000 | [architecture.md §1.2](./architecture.md#12-volumetria-de-referência) |
| Tamanho máx. | 25 MB | [api-contract.md](./api-contract.md) |
| SLA processamento | 30 s | [ADR-002](./adr/002-processamento-assincrono.md) |
| Retenção brutos | 90 dias | [ADR-003](./adr/003-armazenamento-arquivos-e-retencao.md) |

## Stack Next.js

Documentação técnica: [stack-nextjs.md](./stack-nextjs.md) · ADR-006

## Planejamento da prova (4 horas)

**Guia operacional completo:** [PLANEJAMENTO.md](./PLANEJAMENTO.md) — cronograma, tarefas por fase, commits, testes, riscos e checklist pré-entrega.

## Próximos passos (código)

1. Seguir [PLANEJAMENTO.md §4–5](./PLANEJAMENTO.md#4-módulo-2--core-upload-ocr-xml)
2. Implementar `app/` conforme [api-contract.md](./api-contract.md)
3. `docker-compose.yml` na raiz
4. Testes em `tests/`
5. Atualizar [CHALLENGES.md](../CHALLENGES.md) durante a prova
