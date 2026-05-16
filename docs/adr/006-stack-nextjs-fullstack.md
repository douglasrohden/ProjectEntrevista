# ADR-006: Stack full-stack Next.js

**Status:** Aceito  
**Data:** 2026-05-16

---

## Contexto

O desafio permite linguagem e framework livres. A proposta inicial usava Python/FastAPI. A decisão de adotar **Next.js completo** atende:

- Diagrama original com **SPA Web**
- Um único repositório TypeScript
- API REST via **Route Handlers** (App Router)
- Ecossistema npm para PDF (`pdf-parse`) e OCR (`tesseract.js`)

Restrições mantidas: PostgreSQL único, processamento assíncrono, XSD obrigatório, `docker compose up`.

## Decisão

1. **Next.js 15** com App Router para UI (`src/app/page.tsx`) e API (`src/app/api/**`).
2. **Prisma** como ORM para PostgreSQL.
3. **BullMQ + Redis** para fila; processo **worker** separado (`worker/index.ts`) — OCR não roda no request HTTP.
4. Bibliotecas: `pdf-parse`, `tesseract.js`, `xsd-schema-validator`, `fast-xml-parser`, `pino`.
5. **Docker Compose:** serviços `web`, `worker`, `postgres`, `redis`.

## Alternativas consideradas

| Alternativa | Motivo da rejeição |
|-------------|-------------------|
| Next.js só frontend + FastAPI | Dois deploys; mais tempo em 3h |
| API Routes síncronas com OCR | Timeout; viola SLA |
| Server Actions para upload | Menos explícito para coleção Postman/api.http |
| NestJS | Mais boilerplate que Route Handlers |
| Python + Next frontend | Duas stacks; mais contexto na defesa |

## Consequências

### Positivas

- UI integrada para demo na prova
- Tipos compartilhados entre API e libs
- Alinhamento com perfil frontend/fullstack JS

### Negativas

- `tesseract.js` WASM: imagem Docker maior; OCR pode ser mais lento que binário nativo
- XSD via `xsd-schema-validator` depende de `libxml2-utils` no container
- Worker precisa container separado (não roda no mesmo processo que `next start` em produção)

### Mitigações

- `libxml2-utils` no Dockerfile
- Volume compartilhado `uploads_data` entre web e worker
- Logs pino em JSON no stdout
