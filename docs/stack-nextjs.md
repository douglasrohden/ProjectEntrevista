# Stack Next.js — Document Processing Platform

## Visão geral

Stack **full-stack Next.js** utilizando o ecossistema Node de ponta a ponta: UI, API Route Handlers, worker e fila.

```mermaid
flowchart TB
    subgraph client [Cliente]
        UI[Next.js App Router<br/>page.tsx]
        HTTP[api.http / Postman]
    end

    subgraph next [Next.js 15]
        API[Route Handlers<br/>/api/v1/*]
    end

    subgraph workers [Background]
        W[BullMQ Worker<br/>worker/index.ts]
    end

    subgraph infra [Infraestrutura]
        PG[(PostgreSQL 16)]
        RD[(Redis 7)]
        VOL[(Volume uploads)]
    end

    UI --> API
    HTTP --> API
    API --> PG
    API --> VOL
    API -->|enqueue| RD
    RD --> W
    W --> PG
    W --> VOL
```

## Tecnologias

| Camada | Tecnologia | Função |
|--------|------------|--------|
| Framework | **Next.js 15** (App Router) | UI + API REST |
| Linguagem | **TypeScript 5** | Tipagem end-to-end |
| UI | **React 19** | Página de upload/status |
| ORM | **Prisma 6** | PostgreSQL, migrations |
| Fila | **BullMQ** + **ioredis** | Processamento assíncrono |
| PDF | **pdf-parse** | Texto nativo em PDF |
| OCR | **tesseract.js** | PNG e PDF escaneado (WASM) |
| XML | **fast-xml-parser** + **xmllint** (libxml2) | Parse + XSD |
| Validação | **Zod** (opcional futuro) | Schemas TypeScript |
| Logs | **pino** | JSON estruturado |
| Testes | **Vitest** | Unitários |
| Container | **Docker Compose** | web + worker + postgres + redis |

## Estrutura do projeto

```
src/
├── app/
│   ├── page.tsx                    # UI upload / status / XML
│   ├── layout.tsx
│   └── api/
│       ├── health/route.ts
│       └── v1/
│           ├── documents/route.ts
│           ├── documents/[id]/route.ts
│           ├── documents/[id]/enrichment/route.ts
│           └── reports/...
├── lib/                            # Lógica compartilhada (API + worker)
│   ├── patterns.ts
│   ├── processor.ts
│   ├── pdf.ts, ocr.ts, xml.ts
│   └── queue.ts
worker/
└── index.ts                        # Consumidor BullMQ
prisma/
└── schema.prisma
```

## Por que Next.js full-stack?

| Vantagem | Detalhe |
|----------|---------|
| Um repositório | UI + API + tipos compartilhados |
| Route Handlers | Substituem FastAPI/Express para o desafio |
| Deploy | `output` Node padrão; Compose com `npm start` |
| Avaliação | SPA do diagrama original atendida com `page.tsx` |
| Worker separado | OCR longo fora do request HTTP (BullMQ) |

## Comandos

```bash
# Desenvolvimento local (requer Postgres + Redis rodando)
cp .env.example .env
npm install
npx prisma db push
npm run dev          # http://localhost:3000
npm run worker       # terminal separado

# Produção / desafio
docker compose up -d --build
```

## Endpoints

Base: `http://localhost:3000`

| Método | Rota |
|--------|------|
| GET | `/api/health` |
| POST | `/api/v1/documents` |
| GET | `/api/v1/documents` |
| GET | `/api/v1/documents/{id}` |
| POST | `/api/v1/documents/{id}/enrichment` |
| GET | `/api/v1/reports/summary` |
| GET | `/api/v1/reports/export.csv` |

## ADR relacionado

Ver [ADR-006](./adr/006-stack-nextjs-fullstack.md).

## Estimativa com 3 horas

| Bloco | Tempo |
|-------|------|
| `npm install` + Prisma | 10 min |
| Docker compose debug | 25 min |
| Ajustes OCR/XML | 30 min |
| Testes manuais UI + api.http | 15 min |

> Scaffold já criado — foco em **subir compose** e **validar fluxo feliz**.
