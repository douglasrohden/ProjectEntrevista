# Planejamento completo — Document Processing Platform

> **Desafio técnico:** 4 horas (limite absoluto) · 3 módulos sequenciais  
> **Objetivo deste documento:** Guia operacional minuto a minuto, checklist de entrega e critérios de sucesso.  
> **Última atualização:** 2026-05-16

---

## Sumário

1. [Visão e metas](#1-visão-e-metas)
2. [Cronograma macro (240 min)](#2-cronograma-macro-240-min)
3. [Módulo 1 — Análise e arquitetura](#3-módulo-1--análise-e-arquitetura)
4. [Módulo 2 — Core (upload, OCR, XML)](#4-módulo-2--core-upload-ocr-xml)
5. [Módulo 3 — Relatórios, Docker, documentação](#5-módulo-3--relatórios-docker-documentação)
6. [Estrutura de código a criar](#6-estrutura-de-código-a-criar)
7. [Plano de commits Git](#7-plano-de-commits-git)
8. [Plano de testes](#8-plano-de-testes)
9. [Matriz de riscos e contingências](#9-matriz-de-riscos-e-contingências)
10. [O que implementar vs só documentar](#10-o-que-implementar-vs-só-documentar)
11. [Checklist pré-entrega](#11-checklist-pré-entrega)
12. [Preparação para defesa](#12-preparação-para-defesa)
13. [Referências internas](#13-referências-internas)

---

## 1. Visão e metas

### 1.1 Problema de negócio

Automatizar: upload PDF/PNG → extração de texto e padrões → enriquecimento posterior via XML → relatórios quantitativos para Gestor.

### 1.2 Metas de entrega (ordenadas por prioridade)

| Prioridade | Meta | Critério de sucesso |
|:----------:|------|---------------------|
| P0 | `docker compose up -d --build` funciona | Eliminatório |
| P0 | Upload PDF/PNG + ID retornado | Módulo 2 |
| P0 | Processamento assíncrono com status | Módulo 2 |
| P0 | Enriquecimento XML com validação XSD | Módulo 2 |
| P1 | Relatórios + export CSV | Módulo 3 |
| P1 | Docs + 5 ADRs + diagrama revisado | Módulo 1 (35%) |
| P1 | Logs estruturados JSON | Módulo 2 |
| P2 | 2 testes (unit padrões + integração upload) | Módulo 3 |
| P2 | Auth JWT completo | Opcional |
| P3 | SPA, K8s, ELK, multi-DB | Não fazer |

### 1.3 Princípios de execução

1. **Vertical slice primeiro** — um fluxo feliz ponta a ponta antes de polish.
2. **Monólito modular** — API + Worker, não microserviços do diagrama.
3. **Um banco** — PostgreSQL; rejeitar polyglot do diagrama original.
4. **Docker cedo** — Compose básico até minuto 120.
5. **Commits incrementais** — mínimo 1 por módulo; ideal 6–8 no total.

### 1.4 Pesos da avaliação (referência)

| Critério | Peso |
|----------|------|
| Análise crítica diagrama | 15% |
| ADRs | 10% |
| Arquitetura final | 10% |
| Upload + leitura | 15% |
| Enriquecimento XML | 15% |
| Erros e logs | 10% |
| Relatórios | 10% |
| Containerização | 10% |
| Documentação GitHub | 5% |

---

## 2A. Cronograma para 3 HORAS (180 min) — LEIA ISTO SE TIVER SÓ 3H

> **Situação:** Módulo 1 (docs) já está pronto no repo → economia de **~50–60 min**.  
> **Tempo restante efetivo para código:** ~**170 min** (após commit M1).  
> **Viabilidade:** ⚠️ Apertado mas **entregável** se seguir cortes abaixo.

### Estimativa por bloco (3 horas totais)

| Bloco | Tempo | Acumulado | Entregável | Risco |
|-------|------:|----------:|------------|-------|
| Commit M1 (só git) | 5 min | 0:05 | `/docs` no GitHub | Baixo |
| Scaffold + Docker + DB + health | 35 min | 0:40 | `compose up` + `/health` | **Alto** (Tesseract) |
| Upload + processamento | 50 min | 1:30 | POST doc + `processed` | **Alto** |
| Padrões + logs JSON | 20 min | 1:50 | 2+ regex + stdout | Médio |
| XML + XSD | 25 min | 2:15 | POST enrichment | Médio |
| Relatórios (summary + list) | 25 min | 2:40 | GET reports + filtros | Médio |
| Teste unitário padrões | 10 min | 2:50 | `test_patterns.py` | Baixo |
| Validação compose + README | 10 min | 3:00 | Prova eliminatória | Alto |

**Total:** 180 min · **Sem buffer** — atraso de 15 min em Docker = cortar CSV e teste integração.

### O que CORTAR com 3 horas (aceitar débito em CHALLENGES.md)

| Cortar | Tempo economizado | Impacto na nota |
|--------|------------------:|-----------------|
| Worker + Redis → `BackgroundTasks` FastAPI | ~25 min | Baixo se documentado (ADR-002 adaptado) |
| Export CSV | ~15 min | Médio (−parte Módulo 3) |
| Teste integração upload | ~20 min | Baixo (−pontos testes) |
| PNG/OCR no primeiro passe (só PDF) | ~15 min | Médio — voltar se sobrar 10 min |
| NGINX, Auth JWT | ~30 min | Nenhum (já opcional) |
| `audit_logs` separado | ~10 min | Baixo |
| CHALLENGES detalhado | ~10 min | Bullets mínimos |

### O que NÃO cortar (eliminatório / alto peso)

1. `docker compose up -d --build`
2. Upload PDF (PNG se der tempo)
3. Texto extraído + status
4. XML + validação XSD
5. `GET /documents/{id}` e relatório mínimo (`summary`)
6. Commit M1 + pelo menos 2 commits de código

### Cronograma minuto a minuto (3h)

| Relógio | Min | Ação |
|---------|-----|------|
| 0:00 | 0 | `git commit` docs (M1) |
| 0:05 | 5 | Criar `Dockerfile`, `compose`, `app/main.py`, model Document |
| 0:25 | 25 | **TESTE:** `docker compose up` — se falhar, parar e corrigir |
| 0:40 | 40 | `POST /documents` + salvar arquivo + `pending` |
| 1:10 | 70 | Processamento (BackgroundTasks ou worker) + PDF texto |
| 1:30 | 90 | **CHECKPOINT:** upload → `processed` com texto |
| 1:50 | 110 | Padrões (data, CPF, R$) + logs JSON |
| 2:15 | 135 | XML enrichment + XSD 422 |
| 2:40 | 160 | `GET summary` + `GET documents` filtros |
| 2:50 | 170 | `test_patterns.py` |
| 3:00 | 180 | Testar compose limpo · Discord · **STOP** |

### Cenários de resultado (honesto)

| Cenário | Probabilidade | O que entrega |
|---------|:-------------:|---------------|
| **A — Ideal** | ~25% | Tudo P0 + CSV + 2 testes + PNG OCR |
| **B — Bom** | ~45% | P0 completo, summary, teste unitário, sem CSV |
| **C — Mínimo aprovável** | ~25% | Compose + upload + PDF + XML + summary básico |
| **D — Incompleto** | ~5% | Travou em Docker/OCR > 45 min |

### Atalho recomendado (ganhar ~25 min)

**Substituir Redis + Worker** por processamento em background na própria API:

```python
# FastAPI — suficiente para o desafio em 3h
@router.post("/documents")
async def upload(..., background_tasks: BackgroundTasks):
    ...
    background_tasks.add_task(process_document, doc_id)
    return {"id": doc_id, "status": "pending"}
```

Compose fica: **`api` + `postgres`** (2 serviços) — sobe mais rápido, menos debug.

Documentar em `CHALLENGES.md`: *"Com 3h, fila Redis adiada; worker seria próximo passo."*

### Comparativo 4h vs 3h

| Item | 4 horas | 3 horas |
|------|---------|---------|
| M1 documentação | 60 min | **0 min** (já feito) |
| Docker debug buffer | 15 min | **0 min** |
| Worker + Redis | Sim | **Opcional → BackgroundTasks** |
| CSV export | Sim | **Cortar** |
| Teste integração | Sim | **Cortar** |
| OCR PNG | Sim | **Se sobrar 10 min** |
| Relatórios | Completos | **summary + list** |

---

## 2. Cronograma macro (240 min)

```mermaid
gantt
    title Cronograma 4 horas
    dateFormat HH:mm
    axisFormat %H:%M

    section M1
    Revisar docs e commit           :m1a, 00:00, 15m
    Buffer M1 / iniciar código      :m1b, after m1a, 45m

    section M2
    Scaffold + DB + Compose base    :m2a, 01:00, 45m
    Upload + fila + worker OCR      :m2b, after m2a, 60m
    Padrões + logs + teste unit     :m2c, after m2b, 30m
    XML + XSD                       :m2d, after m2c, 30m

    section M3
    Relatórios + CSV                :m3a, 03:15, 35m
    Teste integração + polish       :m3b, after m3a, 25m
    README + CHALLENGES + commit    :m3c, after m3b, 20m
    Buffer / validação final        :m3d, after m3c, 15m
```

### Tabela horária sugerida

| Início | Fim | Min | Fase | Entregável |
|--------|-----|-----|------|------------|
| 0:00 | 0:15 | 15 | M1 fechamento | Commit `docs: módulo 1` |
| 0:15 | 1:00 | 45 | M2 scaffold | Compose sobe; health OK |
| 1:00 | 2:00 | 60 | M2 core | Upload → worker → `processed` |
| 2:00 | 2:30 | 30 | M2 qualidade | Padrões + logs + `test_patterns` |
| 2:30 | 3:00 | 30 | M2 XML | Enrichment + XSD 422 |
| 3:00 | 3:35 | 35 | M3 relatórios | summary + list + CSV |
| 3:35 | 4:00 | 25 | M3 fechamento | testes, README, CHALLENGES |
| 4:00 | — | — | **STOP** | Discord + link GitHub |

---

## 3. Módulo 1 — Análise e arquitetura

**Tempo:** 60 min (sugerido) · **Peso:** 35% · **Status no repo:** ✅ Documentação criada

### 3.1 Atividades

| # | Tarefa | Tempo | Status |
|---|--------|-------|--------|
| 1.1 | Ler enunciado + diagrama (4 camadas) | 10 min | ✅ |
| 1.2 | Listar problemas (mín. 4) | 15 min | ✅ `architecture.md` §3 |
| 1.3 | Diagrama revisado (Mermaid) | 10 min | ✅ |
| 1.4 | 5 ADRs | 20 min | ✅ `docs/adr/` |
| 1.5 | Schema XML + padrões | 5 min | ✅ |
| 1.6 | Commit pasta `/docs` | 5 min | ⬜ Pendente |

### 3.2 Entregáveis Módulo 1

- [x] `docs/architecture.md`
- [x] `docs/adr/001` … `005`
- [x] `docs/xml-schema.xsd` + `xml-schema.md`
- [x] `docs/patterns.md`
- [x] `docs/api-contract.md`
- [x] `docs/error-handling.md`
- [x] `docs/PLANEJAMENTO.md` (este arquivo)
- [ ] **Commit Git** antes de iniciar Módulo 2

### 3.3 Mensagem de commit sugerida

```text
docs: módulo 1 — arquitetura revisada, ADRs e contratos de API/XML
```

---

## 4. Módulo 2 — Core (upload, OCR, XML)

**Tempo:** 150 min (sugerido) · **Peso:** 40%

### 4.1 Fase 2A — Scaffold e infra base (0:15 – 1:00)

| # | Tarefa | Detalhe | Done quando |
|---|--------|---------|-------------|
| 2A.1 | Criar `app/` | Ver [§6](#6-estrutura-de-código-a-criar) | Pastas existem |
| 2A.2 | `requirements.txt` | fastapi, uvicorn, sqlalchemy, psycopg, redis, pypdf, pytesseract, pillow, lxml, structlog, pytest, httpx | `pip install` OK |
| 2A.3 | `Dockerfile` | Python 3.12 + `tesseract-ocr` + `tesseract-ocr-por` | Build OK |
| 2A.4 | `docker-compose.yml` | api, worker, postgres, redis, volumes | `compose up` sobe |
| 2A.5 | Model `Document` | Campos conforme ADR-001 | Tabela criada |
| 2A.6 | `GET /health` | DB + redis check | 200 JSON |
| 2A.7 | Commit | `feat: scaffold api, worker e docker compose` | — |

**Checkpoint 2A:** `curl localhost:8000/health` → `"status": "ok"`

### 4.2 Fase 2B — Upload e processamento (1:00 – 2:00)

| # | Tarefa | Detalhe | Done quando |
|---|--------|---------|-------------|
| 2B.1 | `POST /api/v1/documents` | multipart, magic bytes, 25MB | 201 + UUID |
| 2B.2 | Salvar em volume | path `uploads/yyyy/mm/dd/{id}/` | Arquivo no volume |
| 2B.3 | Enfileirar job Redis | `LPUSH document_jobs` | Job na fila |
| 2B.4 | Worker loop | BRPOP → process → update status | — |
| 2B.5 | PDF text extract | pypdf; fallback OCR se vazio | Texto no DB |
| 2B.6 | PNG OCR | pytesseract `por` | Texto no DB |
| 2B.7 | `GET /api/v1/documents/{id}` | Retorna status, text, patterns | 200 |
| 2B.8 | Falha OCR | `status=failed` + `error_message` | Conforme error-handling |
| 2B.9 | Commit | `feat: upload assíncrono e pipeline OCR/PDF` | — |

**Checkpoint 2B:** Upload PDF de amostra → aguardar 30s → `status=processed`

### 4.3 Fase 2C — Padrões e logs (2:00 – 2:30)

| # | Tarefa | Detalhe | Done quando |
|---|--------|---------|-------------|
| 2C.1 | `services/patterns.py` | Normalização + date_br, cpf, currency_brl | Ver patterns.md |
| 2C.2 | Persistir `patterns` JSONB | Após extração | Campo preenchido |
| 2C.3 | structlog JSON | eventos: uploaded, processing_*, failed | stdout legível |
| 2C.4 | `X-Request-ID` middleware | Propagar em logs | request_id presente |
| 2C.5 | `tests/test_patterns.py` | ≥6 casos (datas, CPF válido/inválido, R$) | pytest green |
| 2C.6 | Commit | `feat: extração de padrões e logs estruturados` | — |

**Checkpoint 2C:** `pytest tests/test_patterns.py -v` passa

### 4.4 Fase 2D — Enriquecimento XML (2:30 – 3:00)

| # | Tarefa | Detalhe | Done quando |
|---|--------|---------|-------------|
| 2D.1 | `POST .../enrichment` | multipart XML | — |
| 2D.2 | Validar XSD | `lxml` + path `docs/xml-schema.xsd` | 422 com erros |
| 2D.3 | Parse → JSONB `enrichment` | + `client_code` denormalizado | — |
| 2D.4 | Regras 404/409 | not found, not ready, failed | Conforme api-contract |
| 2D.5 | `status=enriched` | Idempotente em reimport | — |
| 2D.6 | Commit | `feat: enriquecimento XML com validação XSD` | — |

**Checkpoint 2D:** XML exemplo em `docs/samples/` → 200 enriched

---

## 5. Módulo 3 — Relatórios, Docker, documentação

**Tempo:** 90 min (sugerido) · **Peso:** 25%

### 5.1 Fase 3A — Relatórios (3:00 – 3:35)

| # | Tarefa | Endpoint | Done quando |
|---|--------|----------|-------------|
| 3A.1 | Resumo | `GET /api/v1/reports/summary` | Totais por status + por dia |
| 3A.2 | Listagem | `GET /api/v1/documents` | Filtros: status, from, to, has_enrichment |
| 3A.3 | Export CSV | `GET /api/v1/reports/export.csv` | Content-Disposition attachment |
| 3A.4 | Paginação | page, page_size máx 100 | Lista não traz extracted_text |
| 3A.5 | Commit | `feat: relatórios quantitativos e export CSV` | — |

### 5.2 Fase 3B — Testes e polish (3:35 – 3:50)

| # | Tarefa | Detalhe |
|---|--------|---------|
| 3B.1 | `tests/test_upload_flow.py` | Upload → poll status → assert processed |
| 3B.2 | Atualizar `api.http` | IDs reais após teste manual |
| 3B.3 | Samples | `samples/nota-fiscal.pdf` (gerar ou documentar) |
| 3B.4 | Revisar `.env.example` | Alinhado ao compose |

### 5.3 Fase 3C — Documentação final (3:50 – 4:00)

| # | Tarefa | Arquivo |
|---|--------|---------|
| 3C.1 | README | Instruções `docker compose up`, exemplos curl |
| 3C.2 | CHALLENGES.md | Preencher dificuldades reais |
| 3C.3 | Validar compose limpo | Máquina “fria”: só Docker |
| 3C.4 | Commit final | `chore: módulo 3 — relatórios, testes e documentação` |

### 5.4 Entregáveis Módulo 3

- [ ] `docker-compose.yml` na raiz
- [ ] `.env.example` versionado
- [ ] README completo
- [ ] CHALLENGES.md preenchido
- [ ] `api.http` funcional
- [ ] ≥1 teste unitário padrões
- [ ] ≥1 teste integração upload

---

## 6. Estrutura de código a criar

```
ProjectEntrevista/
├── docker-compose.yml
├── Dockerfile
├── requirements.txt
├── .env.example
├── README.md
├── CHALLENGES.md
├── api.http
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI app, middleware, routers
│   ├── worker.py               # Loop Redis
│   ├── config.py               # Settings from env
│   ├── logging_config.py       # structlog JSON
│   ├── db/
│   │   ├── __init__.py
│   │   ├── session.py
│   │   └── models.py           # Document, AuditLog
│   ├── schemas/
│   │   ├── document.py         # Pydantic response models
│   │   └── errors.py
│   ├── api/
│   │   ├── __init__.py
│   │   ├── deps.py             # get_db, get_redis
│   │   └── routes/
│   │       ├── health.py
│   │       ├── documents.py
│   │       └── reports.py
│   └── services/
│       ├── upload.py           # validate, store, enqueue
│       ├── storage.py          # filesystem paths
│       ├── queue.py            # redis push/pop
│       ├── processor.py        # orchestrate PDF/OCR/patterns
│       ├── pdf.py
│       ├── ocr.py
│       ├── patterns.py
│       ├── xml_enrichment.py
│       └── reports.py
├── tests/
│   ├── conftest.py
│   ├── test_patterns.py
│   └── test_upload_flow.py
├── samples/
│   ├── nota-fiscal.pdf         # criar ou gerar
│   └── scan.png
└── docs/                       # ✅ já existe
```

### Ordem de criação de arquivos

1. `config.py` → `db/models.py` → `db/session.py`
2. `services/storage.py` → `upload.py` → `queue.py`
3. `api/routes/documents.py` → `main.py`
4. `services/pdf.py` → `ocr.py` → `patterns.py` → `processor.py` → `worker.py`
5. `xml_enrichment.py` → rota enrichment
6. `reports.py` → rotas reports
7. `Dockerfile` + `docker-compose.yml`

---

## 7. Plano de commits Git

| Ordem | Momento | Mensagem sugerida |
|-------|---------|-------------------|
| 1 | Após M1 | `docs: módulo 1 — arquitetura, ADRs e planejamento` |
| 2 | Scaffold | `feat: scaffold FastAPI, worker e Docker Compose` |
| 3 | Upload | `feat: upload de documentos e fila de processamento` |
| 4 | Worker | `feat: worker OCR/PDF e extração de padrões` |
| 5 | XML | `feat: enriquecimento XML com validação XSD` |
| 6 | Reports | `feat: relatórios e exportação CSV` |
| 7 | Tests | `test: padrões unitários e fluxo de upload` |
| 8 | Final | `chore: documentação final e ajustes compose` |

**Regras:**

- Repositório **público** antes do fim.
- **Nenhum commit** após 4:00.
- Mensagens descrevem o *porquê* quando possível.

---

## 8. Plano de testes

### 8.1 Teste unitário — `test_patterns.py`

| Caso | Entrada | Esperado |
|------|---------|----------|
| Data válida | `"... 15/03/2026 ..."` | 1× `date_br` |
| Data inválida | `31/02/2025` | 0 ou `valid: false` |
| CPF formatado | `529.982.247-25` | `cpf`, `valid: true` |
| CPF inválido | `111.111.111-11` | `valid: false` |
| Moeda | `R$ 1.234,56` | `currency_brl`, normalized `1234.56` |
| Normalização | `"a    b"` | espaços colapsados |

### 8.2 Teste integração — `test_upload_flow.py`

```text
1. POST /documents com PDF fixture pequeno
2. Assert 201 + id + status=pending
3. Loop GET /documents/{id} (máx 35s, interval 2s)
4. Assert status in (processed, failed)
5. Se processed: extracted_text não vazio OU patterns não vazio
```

### 8.3 Testes manuais (api.http)

| # | Cenário | HTTP esperado |
|---|---------|---------------|
| M1 | Upload PDF válido | 201 |
| M2 | Upload .txt renomeado .pdf | 400 |
| M3 | Arquivo > 25MB | 413 |
| M4 | GET id inexistente | 404 |
| M5 | XML malformado | 422 |
| M6 | XML sem Client@code | 422 |
| M7 | XML antes de processed | 409 |
| M8 | summary + export.csv | 200 |

---

## 9. Matriz de riscos e contingências

| Risco | Prob. | Impacto | Mitigação | Plano B |
|-------|:-----:|:-------:|-----------|---------|
| Tesseract não no container | Média | Alto | Testar build min 120 | OCR stub + doc em CHALLENGES |
| OCR lento > 30s | Média | Médio | Timeout → failed | Reduzir DPI; PDF só pypdf |
| Redis indisponível | Baixa | Alto | healthcheck compose | Fila em tabela `jobs` Postgres |
| Compose não sobe | Média | **Crítico** | Testar cedo | Simplificar para 3 serviços |
| Tempo acaba no M2 | Alta | Médio | Vertical slice | Entregar M1+M2 sem CSV |
| PDF sem texto | Média | Baixo | Fallback OCR | status failed com mensagem |
| Internet cai | Baixa | Alto | Avisar fiscal | Continuar offline |

### Cortes de escopo (se atrasar)

| Tempo restante | Cortar | Manter |
|----------------|--------|--------|
| < 60 min | Auth, NGINX, reprocess | Upload + worker + XML básico |
| < 30 min | CSV export | summary JSON + compose |
| < 15 min | teste integração | unit padrões + health + upload manual |

---

## 10. O que implementar vs só documentar

### Implementar (código + compose)

- API FastAPI + Worker
- PostgreSQL + Redis + volume uploads
- Upload, OCR/PDF, padrões, XML/XSD
- Relatórios + CSV
- Logs JSON stdout
- 2 testes mínimos

### Só documentar (ADRs / architecture / CHALLENGES)

| Do diagrama original | Onde documentar |
|----------------------|-----------------|
| Kubernetes + HPA | architecture.md — evolução |
| ELK 30 dias | ADR ou CHALLENGES — stdout suficiente no MVP |
| Prometheus/Grafana | CHALLENGES — débito |
| CDN Cloudflare | architecture.md — SPA futura |
| Mongo, MySQL, ES | ADR-001 — rejeitados |
| RabbitMQ | ADR-002 — Redis escolhido |
| Notification | architecture.md — fora escopo |
| Mobile App | architecture.md — futuro |
| Job retenção 90d | ADR-003 — débito consciente |

---

## 11. Checklist pré-entrega

### Eliminação (obrigatório)

- [ ] Repositório GitHub **público**
- [ ] `docker compose up -d --build` funciona em máquina limpa
- [ ] `.env.example` presente (sem secrets reais)
- [ ] Último commit **antes** de 4:00
- [ ] Link enviado no Discord

### Módulo 1

- [ ] `/docs` com diagrama revisado
- [ ] ≥5 ADRs
- [ ] Análise diagrama (≥4 problemas)
- [ ] xml-schema + patterns documentados

### Módulo 2

- [ ] POST upload PDF e PNG
- [ ] Validação magic bytes
- [ ] Processamento assíncrono + status
- [ ] ≥2 padrões documentados e implementados
- [ ] POST enrichment + XSD
- [ ] Logs estruturados
- [ ] Erros: OCR fail, XML inválido, 404

### Módulo 3

- [ ] GET summary
- [ ] GET list com filtros
- [ ] GET export CSV (ou XLSX)
- [ ] README completo
- [ ] CHALLENGES.md preenchido
- [ ] api.http ou Postman
- [ ] test_patterns + test_upload

### Qualidade

- [ ] `curl /health` OK
- [ ] Fluxo feliz testado manualmente
- [ ] Sem secrets no Git

---

## 12. Preparação para defesa

Perguntas prováveis — ter resposta preparada:

| Pergunta | Resposta-chave |
|----------|----------------|
| Por que um banco só? | 5k/dia, relatórios SQL, menos ops |
| Por que assíncrono? | OCR 5–30s, SLA, não bloquear HTTP |
| Por que Tesseract e não Vision? | Open-source, offline, compose simples |
| Por que rejeitou Elasticsearch? | Agregações, não busca full-text complexa |
| O que faz o XSD? | Contrato; 422 antes de persistir lixo |
| Como revoga JWT sem store? | MVP stateless; produção = Redis blacklist |
| Retenção 90 dias? | ADR-003; arquivo apaga, metadados ficam |
| Join via aplicação no diagrama? | Anti-pattern; JSONB enrichment no mesmo row |

**Trecho de código para saber explicar:**

- `patterns.py` — regex e validação CPF
- `upload.py` — magic bytes
- `xml_enrichment.py` — XSD validate
- `worker.py` — loop fila

---

## 13. Referências internas

| Documento | Uso no planejamento |
|-----------|---------------------|
| [architecture.md](./architecture.md) | Diagrama e análise crítica |
| [api-contract.md](./api-contract.md) | Contrato de implementação |
| [error-handling.md](./error-handling.md) | Matriz de erros |
| [patterns.md](./patterns.md) | Regex a implementar |
| [xml-schema.md](./xml-schema.md) | Parser enrichment |
| [adr/](./adr/) | Decisões para defesa |
| [../README.md](../README.md) | Instalação final |
| [../CHALLENGES.md](../CHALLENGES.md) | Débitos pós-prova |
| [../api.http](../api.http) | Testes manuais |

---

## Controle de progresso (preencher durante a prova)

| Módulo | Início real | Fim real | Commit hash | Observações |
|--------|-------------|----------|-------------|-------------|
| M1 | | | | |
| M2A | | | | |
| M2B | | | | |
| M2C | | | | |
| M2D | | | | |
| M3 | | | | |

**Status geral:** ⬜ Não iniciado · ⬜ Em andamento · ⬜ Entregue
