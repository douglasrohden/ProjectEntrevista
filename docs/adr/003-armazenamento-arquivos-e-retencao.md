# ADR-003: Armazenamento de arquivos em volume Docker e política de retenção

**Status:** Aceito  
**Data:** 2026-05-16

---

## Contexto

O diagrama original armazena arquivos brutos em **filesystem local** (`/var/uploads`) com anotações:

- **"sem expiração"**
- **"sem backup"**

Problemas:

1. Em ambientes **containerizados**, filesystem efêmero perde dados ao recriar o container sem volume.
2. O enunciado exige **"retenção de arquivos brutos: definir e justificar"** — ausência de política é omissão grave.
3. Sem backup, perda do volume implica perda irreversível dos originais (texto extraído pode permanecer no DB).

Volumetria: 5.000 docs × 2 MB médio ≈ **10 GB/dia** de entrada; sem expiração, crescimento ilimitado.

## Decisão

1. Armazenar arquivos em **volume Docker nomeado** montado em `/data/uploads` (configurável via `UPLOAD_DIR`).
2. Estrutura de paths: `/data/uploads/{yyyy}/{mm}/{dd}/{document_id}/{filename}`.
3. Persistir `storage_path` na tabela `documents`.
4. **Política de retenção de brutos: 90 dias** após `created_at`.
   - Após 90 dias: remover arquivo do volume; **manter** no PostgreSQL: `extracted_text`, `patterns`, `enrichment`, metadados.
   - Justificativa: equilíbrio entre auditoria/recuperação e custo de storage; texto e metadados atendem relatórios e consultas do Gestor.

5. Backup (fora do escopo de implementação no desafio, documentado como débito): snapshot do volume + dump Postgres diário.

## Alternativas consideradas

| Alternativa | Prós | Contras |
|-------------|------|---------|
| Disco local sem volume (diagrama) | Simples | Não sobrevive a `docker compose down` sem volume |
| MinIO / S3 | Escalável, durável | Mais serviços no Compose; mais tempo na prova |
| Armazenar binário no Postgres BYTEA | Um único backup | DB inchado; performance de listagem |
| Retenção 30 dias | Menor custo | Prazo curto para setor documental |
| Retenção indefinida | Nunca perde original | ~300 GB/mês na volumetria máxima |

## Consequências

### Positivas

- `docker compose up` com volume persistente `uploads_data`
- Política explícita e defensável na banca
- Reprocessamento possível dentro da janela de 90 dias

### Negativas

- Job de expiração não obrigatório no Módulo 2 (documentar em CHALLENGES.md como débito)
- Sem S3, sem CDN; download de original via API serve arquivo do volume

### Variáveis de ambiente

```env
UPLOAD_DIR=/data/uploads
RETENTION_DAYS=90
MAX_FILE_SIZE_MB=25
```
