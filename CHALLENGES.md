# Desafios, débitos técnicos e decisões retrospectivas

Este arquivo documenta dificuldades encontradas, trade-offs conscientes e o que seria feito diferente com mais tempo — requisito do Módulo 3 do desafio técnico.

> **Nota:** Seções marcadas com *(a preencher durante implementação)* devem ser atualizadas ao longo da prova.

---

## 1. Dificuldades encontradas

### 1.1 Análise do diagrama original *(Módulo 1)*

- **Ambiguidade intencional:** componentes "opcionais" (RabbitMQ, Redis) coexistem com pipeline síncrono — exige decisão explícita em vez de copiar o desenho.
- **Polyglot persistence:** distinguir o que é requisito de negócio vs. over-engineering do diagrama demandou leitura cuidadosa da volumetria (5k docs/dia).

### 1.2 Implementação *(a preencher)*

- [ ] OCR/Tesseract no Docker (tamanho da imagem, locale `por`)
- [ ] PDF escaneado vs. texto nativo
- [ ] Tempo de build da imagem com dependências do Tesseract

### 1.3 Containerização *(a preencher)*

- [ ] Tempo de `docker compose up --build` na primeira execução
- [ ] Healthcheck entre api → postgres → redis

---

## 2. Débitos técnicos assumidos conscientemente

| Débito | Motivo | Mitigação futura |
|--------|--------|------------------|
| Autenticação JWT omitida ou simplificada | Foco no fluxo documental em 4h | OAuth2 + RBAC por persona |
| Job de expiração de arquivos (90d) não automatizado | Tempo | Cron + `DELETE` de arquivos expirados |
| Sem reprocessamento de documentos `failed` | Escopo | `POST /documents/{id}/reprocess` |
| NGINX como gateway opcional | API exposta direto na 8000 | Adicionar serviço nginx no compose |
| Paginação simples offset/limit | Suficiente para volume do desafio | Cursor-based pagination |
| Um worker apenas | Dimensionamento do desafio | Escalar réplicas do worker |
| Sem testes E2E de XML | Prioridade upload + padrões | pytest com XML fixture |
| Blacklist de tokens inexistente | JWT stateless no MVP | Redis para revogação |

---

## 3. O que faria diferente com mais tempo

### Curto prazo (+2–4 horas)

1. **MinIO** em vez de volume local — alinhamento com cloud e backup S3.
2. **Endpoint de reprocessamento** para Operador corrigir falhas de OCR.
3. **SPA mínima** (upload + tabela de status) para demo visual na defesa.
4. **Mais testes de integração** — XML inválido, 404, 409.

### Médio prazo (+1–2 dias)

1. **Métricas Prometheus** + dashboards (tempo de OCR, taxa de falha).
2. **Dead-letter queue** no Redis para jobs falhos após N tentativas.
3. **Versionamento do XSD** com suporte a múltiplas versões no parser.
4. **CI GitHub Actions** — lint, test, build image.

### Longo prazo (produção)

1. **Kubernetes** com HPA no worker baseado no tamanho da fila.
2. **Read replica** Postgres para relatórios pesados.
3. **Auditoria completa** com retenção legal (LGPD — direito ao esquecimento).
4. **Notificações** (e-mail/webhook) quando documento atinge `processed` ou `failed`.

---

## 4. Decisões que manteria

- **PostgreSQL único** — proporcional à volumetria e aos relatórios SQL.
- **Processamento assíncrono** — única forma de cumprir SLA de 30s sem travar HTTP.
- **Tesseract** — reprodutível no Docker sem API externa.
- **XSD versionado no repositório** — contrato claro para o cliente.
- **Monólito modular** — adequado ao time e ao prazo.

---

## 5. Decisões do diagrama que rejeitei (e por quê)

Ver tabela completa em [docs/architecture.md](docs/architecture.md#3-análise-crítica-do-diagrama-original).

Resumo: rejeição de Elasticsearch, MongoDB, MySQL separado, processamento síncrono e XSD opcional — todos desalinhados com **5k docs/dia**, **simplicidade operacional** e **requisitos explícitos do enunciado**.

---

## 6. Registro de tempo (opcional)

| Módulo | Tempo planejado | Tempo real |
|--------|-----------------|------------|
| 1 — Arquitetura | 60 min | |
| 2 — Core | 150 min | |
| 3 — Relatórios + Docker | 90 min | |
