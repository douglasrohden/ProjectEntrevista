# Architecture Decision Records (ADRs)

Índice das decisões arquiteturais do projeto **Document Processing Platform**.

| ADR | Título | Status |
|-----|--------|--------|
| [001](./001-persistencia-unificada-postgresql.md) | Persistência unificada em PostgreSQL | Aceito |
| [002](./002-processamento-assincrono.md) | Processamento assíncrono com fila Redis | Aceito |
| [003](./003-armazenamento-arquivos-e-retencao.md) | Armazenamento em volume Docker e retenção 90 dias | Aceito |
| [004](./004-validacao-xml-xsd.md) | Validação obrigatória de XML via XSD | Aceito |
| [005](./005-ocr-extracao-padroes.md) | OCR Tesseract e padrões por regex | Aceito |
| [006](./006-stack-nextjs-fullstack.md) | Stack full-stack Next.js | Aceito |

## Formato

Cada ADR contém:

1. **Contexto** — problema e forças em jogo  
2. **Decisão** — o que foi escolhido  
3. **Alternativas consideradas** — opções rejeitadas  
4. **Consequências** — trade-offs positivos e negativos  

## Diagrama e análise completa

Ver [architecture.md](../architecture.md).
