# ADR-001: Persistência unificada em PostgreSQL

**Status:** Aceito  
**Data:** 2026-05-16  
**Decisores:** Equipe do desafio técnico

---

## Contexto

O diagrama de referência propõe cinco mecanismos de persistência simultâneos:

- **MongoDB** — coleção de documentos e conteúdo extraído
- **PostgreSQL** — usuários, auditoria, controle de quantidade, relatórios agregados
- **MySQL** — tabela `importacao_xml` com "join via aplicação"
- **Elasticsearch** — cluster de 3 nós, marcado como "obrigatório", indexa tudo
- **Filesystem local** — arquivos brutos em `/var/uploads`

Para uma volumetria de **até 5.000 documentos/dia** (~0,06 doc/s em média) e relatórios baseados em agregações (`COUNT`, `GROUP BY`, filtros por status e período), essa fragmentação introduz:

- Complexidade operacional (backup, migração, monitoramento de 4 engines)
- Consistência eventual entre stores sem transação distribuída
- Joins na camada de aplicação entre MySQL e PostgreSQL
- Custo de infraestrutura desproporcional (especialmente cluster ES de 3 nós)

O desafio exige "ao menos um banco de dados" e alerta que múltiplos bancos precisam de justificativa forte.

## Decisão

Utilizar **PostgreSQL 16** como única base de dados relacional para:

- Metadados e estado dos documentos
- Texto extraído (`TEXT`)
- Padrões identificados e dados de enriquecimento XML (`JSONB`)
- Logs de auditoria
- Suporte a relatórios quantitativos via SQL

Arquivos brutos (PDF, PNG, XML enviados) permanecem em **volume Docker** com caminho referenciado na tabela `documents` (ver ADR-003).

## Alternativas consideradas

| Alternativa | Prós | Contras | Motivo da rejeição |
|-------------|------|---------|-------------------|
| Manter diagrama original (4 DBs + ES) | Separação teórica por tipo de dado | Ops pesado; joins na app | Desproporcional à volumetria |
| MongoDB + Postgres | Flexibilidade de schema em docs | Dois bancos; relatórios cruzados difíceis | JSONB no Postgres cobre documentos semi-estruturados |
| Elasticsearch para busca full-text | Busca textual avançada | Cluster 3 nós para 5k/dia | `ILIKE`, `tsvector` ou JSONB suficientes no escopo |
| SQLite | Zero config | Concorrência limitada; menos realista para 50–100 usuários | Postgres no Docker é padrão corporativo |

## Consequências

### Positivas

- Um único ponto de backup lógico (dump Postgres + volume de arquivos)
- Transações ACID ao atualizar status + metadados
- Relatórios e listagens com filtros em uma única query
- Alinhamento com requisito de simplicidade no `docker compose up`

### Negativas

- Busca full-text em texto livre menos sofisticada que Elasticsearch
- JSONB muito grande pode impactar performance de listagem (mitigação: paginação, não retornar `extracted_text` em listagens)

### Riscos mitigados

- Índices em `(status)`, `(created_at)`, `(client_code)` para relatórios
- Paginação obrigatória em `GET /documents`
