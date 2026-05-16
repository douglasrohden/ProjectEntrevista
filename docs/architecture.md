# Arquitetura do Sistema — Document Processing Platform

> **Projeto:** Plataforma de ingestão, processamento e enriquecimento de documentos digitais (PDF/PNG) com dados XML de referência.  
> **Contexto:** Desafio técnico — gestão documental automatizada.  
> **Status:** Proposta revisada (Módulo 1) — substitui o diagrama de referência original.

---

## 1. Visão geral

O sistema elimina o processamento manual de documentos digitalizados: o **Operador** faz upload de PDF/PNG, o sistema extrai texto e padrões estruturados, e posteriormente enriquece o registro com um XML enviado pelo cliente. O **Gestor** consulta relatórios quantitativos; o **Administrador** gerencia usuários e auditoria (escopo simplificado no MVP do desafio).

### 1.1 Personas

| Persona | Responsabilidades |
|---------|-------------------|
| **Operador** | Upload individual ou em lote; acompanha status; corrige falhas (reprocessamento manual futuro) |
| **Gestor** | Relatórios consolidados por período, tipo e cliente |
| **Administrador** | Usuários, logs de auditoria, configuração |

### 1.2 Volumetria de referência

| Métrica | Valor | Implicação arquitetural |
|---------|-------|-------------------------|
| Documentos/dia | até 5.000 | ~0,06 doc/s em média; picos ~2–5 doc/s |
| Tamanho médio | 2 MB (máx. 25 MB) | ~10 GB/dia de entrada bruta no pior caso |
| Usuários simultâneos | 50–100 | API stateless; pool de conexões DB |
| SLA processamento | até 30 s/doc | Worker assíncrono; não bloquear HTTP |
| Retenção brutos | 90 dias (ver ADR-003) | Job de expiração ou política documentada |

---

## 2. Diagrama arquitetural revisado

```mermaid
flowchart TB
    subgraph clients [Camada Cliente]
        HTTP[Cliente HTTP<br/>Postman / .http / SPA futura]
    end

    subgraph edge [Camada de Borda — opcional no MVP]
        NGX[NGINX<br/>rate limit + TLS]
    end

    subgraph application [Camada Aplicação — Monólito Modular]
        API[API REST<br/>FastAPI]
        WRK[Worker<br/>processamento assíncrono]
        API -->|enfileira job| Q[(Redis)]
        Q --> WRK
        WRK --> PDF[Extrator PDF<br/>pypdf / pdfplumber]
        WRK --> OCR[OCR PNG<br/>Tesseract]
        WRK --> PAT[Motor de padrões<br/>regex]
        API --> XML[Importador XML<br/>lxml + XSD]
    end

    subgraph persistence [Camada Persistência]
        PG[(PostgreSQL 16)]
        VOL[(Volume Docker<br/>/data/uploads)]
    end

    HTTP --> NGX
    NGX --> API
    HTTP -.->|MVP direto| API
    API --> PG
    API --> VOL
    WRK --> PG
    WRK --> VOL
    XML --> PG
    API --> XML
```

### 2.1 Fluxo de dados

```
┌─────────┐    POST /documents     ┌─────┐    INSERT pending    ┌──────────┐
│ Cliente │ ──────────────────────► │ API │ ───────────────────► │ Postgres │
└─────────┘    201 + {id}          └─────┘    salva arquivo     └──────────┘
                                        │              │
                                        │              ▼
                                        │         ┌──────────┐
                                        └────────►│  Redis   │
                                                  │  (fila)  │
                                                  └────┬─────┘
                                                       │
                                                       ▼
                                                  ┌─────────┐
                                                  │ Worker  │
                                                  │ OCR/PDF │
                                                  │ Padrões │
                                                  └────┬────┘
                                                       │
                              status: processed/failed ▼
                                                  ┌──────────┐
                                                  │ Postgres │
                                                  └──────────┘

┌─────────┐  POST /documents/{id}/enrichment   ┌─────┐  valida XSD   ┌──────────┐
│ Cliente │ ─────────────────────────────────► │ API │ ────────────► │ Postgres │
└─────────┘  (horas ou dias depois)           └─────┘  merge JSONB  └──────────┘
```

---

## 3. Análise crítica do diagrama original

O diagrama de referência (`diagrama_arquitetura.pdf`) contém decisões intencionalmente problemáticas. Abaixo, cada ponto identificado com a decisão tomada neste projeto.

| # | Item no diagrama original | Problema | Decisão | Justificativa |
|---|---------------------------|----------|---------|---------------|
| 1 | 4 bancos (Mongo, Postgres, MySQL, ES) + filesystem | Complexidade operacional desproporcional; dados fragmentados; "join via aplicação" | **ALTERAR** → PostgreSQL único | 5k docs/dia não justifica polyglot persistence; relatórios são SQL agregado |
| 2 | Elasticsearch cluster 3 nós "obrigatório" | Superdimensionado vs. volumetria | **REMOVER** | `COUNT`/`GROUP BY` e índices B-tree/JSONB cobrem relatórios e listagens |
| 3 | MongoDB para conteúdo extraído | Duplicação com Postgres; single instance sem HA | **REMOVER** | `extracted_text TEXT` + `patterns JSONB` no mesmo registro |
| 4 | MySQL `importacao_xml` | Segundo SGBD relacional para relação 1:1 | **REMOVER** | Campo `enrichment JSONB` no documento |
| 5 | Processamento "Síncrono" | OCR 5–20s bloqueia request; risco de timeout | **ALTERAR** → assíncrono com fila | SLA 30s por documento; API retorna imediatamente com `id` |
| 6 | RabbitMQ "opcional" / Redis "TTL ?" | Componentes críticos indefinidos | **ALTERAR** → Redis explícito como fila | Simples no Docker Compose; worker desacoplado |
| 7 | Disco local sem backup/expiração | Incompatível com containers; sem política de retenção | **ALTERAR** → volume Docker + retenção 90d | Requisito pede retenção definida; volume persistido no compose |
| 8 | XSD opcional | Risco de dados XML inválidos no enriquecimento | **ALTERAR** → XSD obrigatório | Requisito Módulo 2: validação obrigatória |
| 9 | Auth JWT "sem store de tokens" | Revogação impossível; sessões comprometidas persistem | **ALTERAR** → JWT stateless MVP; audit log no DB | Escopo desafio: auth simplificada; produção usaria blacklist Redis |
| 10 | Microserviços (Upload, OCR, Processing, XML, Report) | Overhead de deploy/rede para equipe pequena | **ALTERAR** → monólito modular | Um `docker compose up`; pacotes internos por responsabilidade |
| 11 | Notification "trigger não definido" | Escopo indefinido | **REMOVER** | Fora dos requisitos funcionais do desafio |
| 12 | Mobile App "escopo futuro" | Não avaliado | **MANTER** como futuro | Cliente HTTP (.http/Postman) no MVP |
| 13 | API Gateway NGINX | Útil em produção | **MANTER** como opcional | No MVP, rate limit pode ser middleware FastAPI; NGINX no compose se houver tempo |
| 14 | Postgres single instance | Sem HA | **ACEITAR** no desafio | HA exigiria réplica; volumetria permite single node no MVP |

---

## 4. Stack tecnológica

| Componente | Tecnologia | Versão alvo |
|------------|------------|-------------|
| Linguagem | Python | 3.12 |
| Framework API | FastAPI | 0.115+ |
| ASGI Server | Uvicorn | 0.30+ |
| Banco de dados | PostgreSQL | 16 |
| ORM | SQLAlchemy | 2.x |
| Fila | Redis | 7 |
| PDF | pypdf / pdfplumber | latest stable |
| OCR | Tesseract + pytesseract | 5.x |
| XML | lxml + XSD | — |
| Logs | structlog (JSON) | — |
| Testes | pytest + httpx | — |
| Containers | Docker Compose | v2 |

Ver [README.md](../README.md) para instruções de execução.

---

## 5. Modelo de dados (conceitual)

### 5.1 Tabela `documents`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `id` | UUID PK | Identificador retornado no upload |
| `filename` | VARCHAR | Nome original |
| `mime_type` | VARCHAR | MIME validado no servidor |
| `size_bytes` | BIGINT | Tamanho do arquivo |
| `storage_path` | VARCHAR | Caminho no volume |
| `status` | ENUM | `pending`, `processing`, `processed`, `failed`, `enriched` |
| `extracted_text` | TEXT | Texto após OCR/extração PDF |
| `patterns` | JSONB | Lista de padrões identificados |
| `enrichment` | JSONB | Dados parseados do XML (após enriquecimento) |
| `error_message` | TEXT | Detalhe em caso de falha |
| `client_code` | VARCHAR | Opcional: código do cliente (do XML) |
| `created_at` | TIMESTAMPTZ | Upload |
| `updated_at` | TIMESTAMPTZ | Última alteração |
| `processed_at` | TIMESTAMPTZ | Fim do processamento |

### 5.2 Tabela `audit_logs` (Administrador)

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `id` | BIGSERIAL PK | — |
| `action` | VARCHAR | Ex: `document.upload`, `document.enrich` |
| `resource_id` | UUID | ID do documento |
| `payload` | JSONB | Contexto da ação |
| `created_at` | TIMESTAMPTZ | — |

---

## 6. Estados do documento

```mermaid
stateDiagram-v2
    [*] --> pending: Upload aceito
    pending --> processing: Worker inicia
    processing --> processed: OCR/PDF + padrões OK
    processing --> failed: Erro irrecuperável
    processed --> enriched: XML válido importado
    enriched --> enriched: Reimport XML (idempotente — ver API)
    failed --> [*]
    enriched --> [*]
```

---

## 7. Segurança (escopo desafio)

- Validação de tipo por **magic bytes**, não apenas `Content-Type` do cliente.
- Tamanho máximo **25 MB** por arquivo.
- Variáveis sensíveis via `.env` (ver `.env.example`).
- Autenticação JWT: **simplificada ou omitida no MVP**; endpoints públicos documentados no README. Em produção: OAuth2/JWT + RBAC por persona.

---

## 8. Observabilidade

- Logs estruturados em JSON: `timestamp`, `level`, `correlation_id`, `document_id`, `event`, `duration_ms`, `error`.
- Níveis: INFO (fluxo normal), WARNING (retry, OCR baixa confiança), ERROR (falha com stack/contexto).
- Correlation ID propagado do header `X-Request-ID` ou gerado na API.

---

## 9. Referências internas

- [ADRs](./adr/) — decisões arquiteturais detalhadas
- [Schema XML](./xml-schema.md) — contrato de enriquecimento
- [Padrões reconhecidos](./patterns.md) — regex e exemplos
- [Contrato de API](./api-contract.md) — endpoints e códigos HTTP
- [Tratamento de erros](./error-handling.md) — matriz de falhas

---

## 10. Diagrama original vs. proposta (resumo visual)

| Camada | Original | Proposta |
|--------|----------|----------|
| Cliente | SPA + Mobile futuro | HTTP client (.http) + SPA futuro |
| Gateway | NGINX obrigatório | NGINX opcional / middleware |
| Aplicação | 5+ serviços síncronos | API + Worker (monólito) |
| Mensageria | RabbitMQ opcional | Redis (fila explícita) |
| Cache | Redis indefinido | Sem cache no MVP (ou cache de relatórios futuro) |
| Persistência | 5 stores | PostgreSQL + volume arquivos |
