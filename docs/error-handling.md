# Tratamento de erros e falhas

Matriz de comportamento do sistema para cenários de falha exigidos pelo desafio técnico.

---

## 1. Formato padrão de erro

Todas as respostas de erro (exceto CSV) seguem:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Descrição legível para o operador",
    "details": {},
    "request_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7"
  }
}
```

| Campo | Descrição |
|-------|-----------|
| `code` | Constante máquina (enum interno) |
| `message` | Texto humano |
| `details` | Contexto adicional (lista de erros XSD, limites, etc.) |
| `request_id` | Correlation ID do log |

---

## 2. Upload de arquivos

| Cenário | HTTP | `code` | Ação no sistema |
|---------|------|--------|-----------------|
| Campo `file` ausente | 400 | `MISSING_FILE` | Não cria registro |
| Extensão/MIME não PDF nem PNG | 400 | `INVALID_FILE_TYPE` | Não cria registro |
| Magic bytes não conferem | 400 | `INVALID_FILE_SIGNATURE` | Não cria registro |
| Arquivo > 25 MB | 413 | `FILE_TOO_LARGE` | Não cria registro |
| Disco/volume cheio | 500 | `STORAGE_ERROR` | Log ERROR; não cria registro |
| Sucesso | 201 | — | `status=pending`; job enfileirado |

---

## 3. Processamento (OCR / PDF)

| Cenário | HTTP no upload | Status final | `error_message` (exemplo) |
|---------|----------------|--------------|---------------------------|
| OCR retorna texto vazio | 201 (upload OK) | `failed` | `OCR produced empty text` |
| Tesseract indisponível | 201 | `failed` | `OCR engine unavailable` |
| PDF corrompido | 201 | `failed` | `Unable to parse PDF` |
| Timeout > 30s | 201 | `failed` | `Processing timeout exceeded` |
| Exceção inesperada | 201 | `failed` | `Internal processing error` |
| Sucesso | 201 | `processed` | `null` |

**Logs (todos os casos de falha):**

```json
{
  "level": "ERROR",
  "event": "document.processing_failed",
  "document_id": "550e8400-e29b-41d4-a716-446655440000",
  "filename": "scan.png",
  "duration_ms": 12500,
  "error": "OCR produced empty text",
  "stack_trace": "..."
}
```

**Operador:** consulta `GET /documents/{id}` — `status=failed` com mensagem clara.

**Recuperação futura (débito técnico):** endpoint `POST /documents/{id}/reprocess` não implementado no MVP.

---

## 4. Enriquecimento XML

| Cenário | HTTP | `code` | Efeito no registro |
|---------|------|--------|-------------------|
| UUID inexistente | 404 | `DOCUMENT_NOT_FOUND` | — |
| Documento `pending`/`processing` | 409 | `DOCUMENT_NOT_READY` | Sem alteração |
| Documento `failed` | 409 | `DOCUMENT_PROCESSING_FAILED` | Sem alteração |
| Arquivo não XML / malformado | 422 | `XML_PARSE_ERROR` | Sem alteração |
| XML fora do XSD | 422 | `XML_VALIDATION_ERROR` | `details.validation_errors[]` |
| Documento `processed` | 200 | — | `status=enriched`; `enrichment` preenchido |
| Documento já `enriched` | 200 | — | Substitui `enrichment` (idempotente) |
| Campo `file` ausente | 400 | `MISSING_FILE` | — |

**Exemplo 422 (XSD):**

```json
{
  "error": {
    "code": "XML_VALIDATION_ERROR",
    "message": "XML does not conform to schema",
    "details": {
      "validation_errors": [
        "line 4: Element 'Client': Missing required attribute 'code'"
      ]
    },
    "request_id": "..."
  }
}
```

---

## 5. Consultas e relatórios

| Cenário | HTTP | Comportamento |
|---------|------|---------------|
| `from` > `to` | 400 | `INVALID_DATE_RANGE` |
| `page_size` > 100 | 400 | `INVALID_PAGINATION` |
| Sem resultados | 200 | Lista vazia / totais zero |
| Erro de query DB | 500 | Log ERROR; mensagem genérica |

---

## 6. Logs estruturados

### 6.1 Eventos obrigatórios

| Evento | Nível | Quando |
|--------|-------|--------|
| `document.uploaded` | INFO | Após 201 |
| `document.job_enqueued` | INFO | Job na fila |
| `document.processing_started` | INFO | Worker inicia |
| `document.processing_completed` | INFO | `processed` |
| `document.processing_failed` | ERROR | `failed` |
| `document.enrichment_completed` | INFO | XML OK |
| `document.enrichment_rejected` | WARNING | 422 |

### 6.2 Campos mínimos

```json
{
  "timestamp": "2026-05-16T14:00:00.000Z",
  "level": "INFO",
  "event": "document.uploaded",
  "request_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "document_id": "550e8400-e29b-41d4-a716-446655440000",
  "filename": "nota.pdf",
  "mime_type": "application/pdf",
  "size_bytes": 204800,
  "duration_ms": 45
}
```

---

## 7. Falhas de infraestrutura

| Componente | Comportamento |
|------------|---------------|
| PostgreSQL down | API `/health` retorna 503; uploads falham com 503 |
| Redis down | Upload retorna 503 (não enfileira) ou fallback síncrono documentado em CHALLENGES |
| Volume read-only | Upload 500 `STORAGE_ERROR` |

---

## 8. Referência rápida — decisão do Operador

```mermaid
flowchart TD
    A[Upload PDF/PNG] --> B{201?}
    B -->|Não| C[Corrigir arquivo e reenviar]
    B -->|Sim| D[Aguardar / GET status]
    D --> E{status?}
    E -->|processed| F[Enviar XML]
    E -->|failed| G[Ver error_message / novo upload]
    E -->|pending/processing| H[Aguardar]
    F --> I{200?}
    I -->|Sim| J[Concluído enriched]
    I -->|422| K[Corrigir XML contra XSD]
    I -->|404| L[Verificar UUID]
    I -->|409| M[Aguardar processamento]
```
