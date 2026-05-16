# Schema XML de Enriquecimento

Este documento descreve o contrato XML aceito pelo endpoint `POST /api/documents/{id}/enrichment`.

- **Arquivo XSD:** [xml-schema.xsd](./xml-schema.xsd)
- **Validação:** obrigatória contra o XSD antes de persistir (ver [ADR-004](./adr/004-validacao-xml-xsd.md))

---

## 1. Visão geral

O XML de enriquecimento traz metadados de negócio enviados pelo cliente **após** o upload do documento digitalizado. Ele não substitui o OCR; **complementa** o registro com campos estruturados confiáveis (código do cliente, tipo de documento, campos contábeis/fiscais).

O vínculo com o documento processado é feito pelo **`id` UUID** retornado no upload (path parameter), não pelo conteúdo do XML.

---

## 2. Estrutura do documento

### 2.1 Elemento raiz: `DocumentEnrichment`

| Atributo | Obrigatório | Descrição |
|----------|-------------|-----------|
| `version` | Não | Versão do schema (padrão `1.0`) |

**Filhos (ordem obrigatória):**

1. `Client`
2. `Reference`
3. `Fields`
4. `Metadata` (opcional)

---

### 2.2 `Client`

Identifica o cliente dono do documento.

| Atributo | Obrigatório | Tipo | Descrição |
|----------|-------------|------|-----------|
| `code` | Sim | string | Código alfanumérico maiúsculo, 2–20 chars (ex: `ACME01`) |
| `name` | Não | string | Nome legível do cliente |

---

### 2.3 `Reference`

Referência lógica do documento no sistema do cliente.

| Atributo | Obrigatório | Tipo | Descrição |
|----------|-------------|------|-----------|
| `id` | Sim | string | ID interno do cliente |
| `type` | Sim | enum | `invoice`, `contract`, `receipt`, `statement`, `other` |
| `externalId` | Não | string | ID em sistema externo |

---

### 2.4 `Fields`

Container de campos dinâmicos. Mínimo **1** `Field`.

#### Elemento `Field`

| Atributo | Obrigatório | Descrição |
|----------|-------------|-----------|
| `name` | Sim | Identificador snake_case (ex: `total_amount`) |
| `label` | Não | Rótulo para exibição |
| *(texto)* | — | Valor do campo |

**Campos recomendados** (não obrigatórios no XSD, boas práticas):

| name | Exemplo de valor |
|------|------------------|
| `issue_date` | `2026-03-15` |
| `total_amount` | `1500.00` |
| `currency` | `BRL` |
| `tax_id` | `12.345.678/0001-90` |

---

### 2.5 `Metadata` (opcional)

| Elemento | Tipo | Descrição |
|----------|------|-----------|
| `ImportedAt` | dateTime ISO 8601 | Quando o cliente gerou o XML |
| `SourceSystem` | string | Sistema de origem (ex: `ERP-SAP`) |
| `Notes` | string | Observações livres |

---

## 3. Exemplo válido

```xml
<?xml version="1.0" encoding="UTF-8"?>
<DocumentEnrichment version="1.0">
  <Client code="ACME01" name="ACME Corporation"/>
  <Reference id="INV-2026-0042" type="invoice" externalId="EXT-9981"/>
  <Fields>
    <Field name="issue_date" label="Data de emissão">2026-03-15</Field>
    <Field name="total_amount" label="Valor total">1500.00</Field>
    <Field name="currency" label="Moeda">BRL</Field>
    <Field name="tax_id" label="CNPJ">12.345.678/0001-90</Field>
  </Fields>
  <Metadata>
    <ImportedAt>2026-03-16T10:30:00</ImportedAt>
    <SourceSystem>ERP-Cliente</SourceSystem>
    <Notes>Enviado após conferência manual</Notes>
  </Metadata>
</DocumentEnrichment>
```

---

## 4. Representação JSON persistida

Após validação, o conteúdo é normalizado para JSONB em `documents.enrichment`:

```json
{
  "version": "1.0",
  "client": {
    "code": "ACME01",
    "name": "ACME Corporation"
  },
  "reference": {
    "id": "INV-2026-0042",
    "type": "invoice",
    "externalId": "EXT-9981"
  },
  "fields": {
    "issue_date": "2026-03-15",
    "total_amount": "1500.00",
    "currency": "BRL",
    "tax_id": "12.345.678/0001-90"
  },
  "metadata": {
    "importedAt": "2026-03-16T10:30:00",
    "sourceSystem": "ERP-Cliente",
    "notes": "Enviado após conferência manual"
  },
  "imported_at": "2026-05-16T14:00:00Z"
}
```

O campo `imported_at` é adicionado pelo servidor no momento da importação.

---

## 5. Regras de negócio no endpoint

| Regra | Comportamento |
|-------|---------------|
| Documento inexistente | `404 Not Found` |
| Documento em `pending` ou `processing` | `409 Conflict` — aguardar processamento |
| Documento em `failed` | `409 Conflict` — OCR falhou; corrigir antes de enriquecer |
| XML malformado | `422 Unprocessable Entity` |
| XML fora do XSD | `422` com lista de erros |
| Documento já `enriched` | `200 OK` — substitui enrichment (idempotente; log de auditoria) |

---

## 6. Evolução do schema

- Mudanças breaking: incrementar `version` no atributo raiz e publicar novo XSD (`xml-schema-v2.xsd`).
- Campos novos em `Fields` são forward-compatible se o parser ignorar campos desconhecidos em relatórios.
