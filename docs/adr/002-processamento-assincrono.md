# ADR-002: Processamento assíncrono com fila Redis

**Status:** Aceito  
**Data:** 2026-05-16

---

## Contexto

No diagrama original, o bloco **Processing** está explicitamente marcado como **"Síncrono"**, em cadeia linear:

`Upload Service → OCR/Parser → Processing → XML Importer → Report Service`

Requisitos e volumetria:

- Tempo aceitável de processamento: **até 30 segundos por documento**
- OCR em PNG e PDFs escaneados pode levar **5–20 segundos**
- Upload via HTTP não deve bloquear o cliente até o fim do OCR
- Até **100 usuários simultâneos** podem gerar picos de upload

Processamento síncrono na requisição `POST /upload` causaria timeouts de gateway (30–60s), má experiência do Operador e impossibilidade de escalar workers independentemente da API.

O diagrama lista **RabbitMQ** como "opcional" e "avaliar necessidade" — omissão crítica para um pipeline de OCR.

## Decisão

1. `POST /api/documents` persiste o arquivo, cria registro com `status=pending`, enfileira job no **Redis** e retorna **`201 Created`** com `{ "id": "<uuid>" }` imediatamente.
2. Processo **Worker** (mesma codebase, container separado no Compose) consome a fila, transiciona `pending → processing → processed|failed`.
3. Timeout por job: **30 segundos** (configurável via env); ao exceder, `status=failed` com log estruturado.

## Alternativas consideradas

| Alternativa | Prós | Contras |
|-------------|------|---------|
| Manter síncrono | Implementação mais simples | Timeouts; não cumpre SLA de UX |
| RabbitMQ | Broker robusto, DLQ nativo | Mais um serviço pesado no Compose para o desafio |
| Fila em tabela Postgres (`jobs`) | Um container a menos | Polling; mais carga no DB |
| Celery + Redis | Padrão Python maduro | Mais boilerplate que worker custom leve |
| AWS SQS / cloud | Escalável | Fora do escopo "máquina limpa + Docker" |

**Escolha:** Redis + worker Python leve (ou `arq`/`rq` se preferir biblioteca).

## Consequências

### Positivas

- API responsiva; Operador consulta status via `GET /api/documents/{id}`
- Possibilidade de escalar réplicas do `worker` no futuro
- Falhas de OCR isoladas por job sem derrubar a API

### Negativas

- Consistência eventual: entre upload e `processed` há janela de segundos
- Necessidade de endpoint de status e tratamento de `pending` prolongado

### Implementação

- Fila: lista Redis `document_jobs` ou stream
- Payload do job: `{ "document_id": "<uuid>" }`
- Idempotência: worker verifica `status` antes de processar (evita duplicata)
