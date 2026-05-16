# Contrato de API REST

**Base URL (local):** `http://localhost:8000`  
**Prefixo:** `/api/v1`  
**Formato padrão:** JSON (`Content-Type: application/json`)  
**Uploads:** `multipart/form-data`

> Implementação prevista em FastAPI. OpenAPI automático em `/docs` (Swagger UI).

---

## 1. Health check

### `GET /health`

Verifica se a API está no ar.

**Resposta 200:**

```json
{
  "status": "ok",
  "version": "1.0.0",
  "database": "connected"
}
```

---

## 2. Documentos

### 2.1 Upload de documento

#### `POST /api/v1/documents`

Envia PDF ou PNG para processamento assíncrono.

**Request:** `multipart/form-data`

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| `file` | file | Sim | PDF ou PNG, máx. 25 MB |

**Validação servidor:**

- Magic bytes: `%PDF` para PDF; `\x89PNG` para PNG
- Tamanho ≤ `MAX_FILE_SIZE_MB` (25)
- Rejeitar outros tipos mesmo com MIME falsificado

**Resposta 201 Created:**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "pending",
  "filename": "nota-fiscal.pdf",
  "created_at": "2026-05-16T14:00:00Z"
}
```

**Erros:**

| Código | Condição |
|--------|----------|
| 400 | Arquivo ausente, tipo inválido, tamanho excedido |
| 413 | Payload too large |
| 500 | Erro interno ao persistir |

---

### 2.2 Consultar documento

#### `GET /api/v1/documents/{id}`

Retorna estado e resultado do processamento.

**Resposta 200 (processado):**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "processed",
  "filename": "nota-fiscal.pdf",
  "mime_type": "application/pdf",
  "size_bytes": 204800,
  "extracted_text": "Nota Fiscal...",
  "patterns": [
    { "type": "date_br", "value": "15/03/2026", "valid": true }
  ],
  "enrichment": null,
  "error_message": null,
  "client_code": null,
  "created_at": "2026-05-16T14:00:00Z",
  "processed_at": "2026-05-16T14:00:28Z"
}
```

**Erros:**

| Código | Condição |
|--------|----------|
| 404 | UUID inexistente |

---

### 2.3 Listar documentos

#### `GET /api/v1/documents`

**Query parameters:**

| Parâmetro | Tipo | Descrição |
|-----------|------|-----------|
| `status` | string | Filtrar: `pending`, `processing`, `processed`, `failed`, `enriched` |
| `from` | date (ISO) | Data inicial (`created_at >= from`) |
| `to` | date (ISO) | Data final |
| `has_enrichment` | boolean | `true` = com XML; `false` = sem |
| `client_code` | string | Código do cliente (após enriquecimento) |
| `page` | int | Página (padrão 1) |
| `page_size` | int | Itens por página (padrão 20, máx. 100) |

**Resposta 200:**

```json
{
  "items": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "status": "enriched",
      "filename": "nota-fiscal.pdf",
      "client_code": "ACME01",
      "created_at": "2026-05-16T14:00:00Z",
      "has_enrichment": true
    }
  ],
  "total": 150,
  "page": 1,
  "page_size": 20
}
```

> Listagem **não** retorna `extracted_text` completo (performance).

---

### 2.4 Enriquecimento via XML

#### `POST /api/v1/documents/{id}/enrichment`

**Request:** `multipart/form-data`

| Campo | Tipo | Obrigatório |
|-------|------|-------------|
| `file` | file (.xml) | Sim |

**Resposta 200 OK:**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "enriched",
  "enrichment": {
    "client": { "code": "ACME01", "name": "ACME Corporation" },
    "reference": { "id": "INV-2026-0042", "type": "invoice" },
    "fields": { "total_amount": "1500.00" }
  }
}
```

**Erros:** ver [error-handling.md](./error-handling.md).

---

## 3. Relatórios

### 3.1 Resumo quantitativo

#### `GET /api/v1/reports/summary`

**Query parameters:**

| Parâmetro | Tipo | Descrição |
|-----------|------|-----------|
| `from` | date | Período inicial |
| `to` | date | Período final |
| `group_by` | string | `day`, `week`, `month` (opcional) |

**Resposta 200:**

```json
{
  "period": { "from": "2026-05-01", "to": "2026-05-16" },
  "totals": {
    "documents": 320,
    "by_status": {
      "pending": 5,
      "processing": 2,
      "processed": 180,
      "failed": 8,
      "enriched": 125
    }
  },
  "by_period": [
    { "date": "2026-05-15", "count": 45 },
    { "date": "2026-05-16", "count": 38 }
  ]
}
```

---

### 3.2 Exportação CSV

#### `GET /api/v1/reports/export.csv`

Mesmos filtros de listagem (`from`, `to`, `status`, `has_enrichment`).

**Resposta 200:**

- `Content-Type: text/csv`
- `Content-Disposition: attachment; filename="documents-report.csv"`

**Colunas CSV:**

```
id,filename,status,client_code,created_at,processed_at,has_enrichment,pattern_count
```

---

## 4. Códigos HTTP — resumo

| Código | Uso |
|--------|-----|
| 200 | Sucesso (GET, enrichment) |
| 201 | Documento criado (upload) |
| 400 | Validação de entrada |
| 404 | Recurso não encontrado |
| 409 | Conflito de estado |
| 413 | Arquivo muito grande |
| 422 | XML inválido |
| 500 | Erro interno |

---

## 5. Headers recomendados

| Header | Descrição |
|--------|-----------|
| `X-Request-ID` | Correlation ID (gerado se ausente) |
| `Accept` | `application/json` ou `text/csv` |

---

## 6. Exemplos

Ver [api.http](../api.http) na raiz do repositório.
