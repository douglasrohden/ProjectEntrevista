# ADR-004: Validação obrigatória de XML via XSD

**Status:** Aceito  
**Data:** 2026-05-16

---

## Contexto

O diagrama original indica no **XML Importer**: **"XSD opcional"**.

O enunciado do Módulo 2 exige:

- Endpoint separado para XML + identificador do registro
- **Validação do XML é obrigatória** (XSD, validação programática ou ambos)
- O candidato deve **definir e documentar o schema esperado**
- XML pode chegar **horas ou dias** após o documento

Aceitar XML sem schema permite dados inconsistentes no enriquecimento, quebrando relatórios por cliente/tipo e dificultando reprodução de bugs.

## Decisão

1. Publicar schema em [`docs/xml-schema.xsd`](./xml-schema.xsd) e documentação em [`docs/xml-schema.md`](../xml-schema.md).
2. No endpoint `POST /api/documents/{id}/enrichment`:
   - Validar **well-formedness** (parse XML)
   - Validar contra **XSD** com `lxml.etree.XMLSchema`
   - Em falha: HTTP **422 Unprocessable Entity** com corpo detalhando erros de validação
3. Após validação, converter nós relevantes para **JSON** e persistir em `documents.enrichment` (JSONB).
4. Atualizar `status` para `enriched` somente se documento estiver em `processed` (ou `enriched` para reimportação idempotente — ver api-contract).

## Alternativas consideradas

| Alternativa | Prós | Contras |
|-------------|------|---------|
| XSD opcional (diagrama) | Flexibilidade | Dados inválidos em produção |
| Apenas validação Pydantic/manual | Rápido de iterar | Sem contrato estável para o cliente |
| Apenas XSD | Contrato formal | Mensagens de erro menos amigáveis |
| **XSD + parse para JSONB** | Contrato + flexibilidade de consulta | Dois passos | **Escolhido** |

## Consequências

### Positivas

- Contrato versionável (`xml-schema.xsd` no Git)
- Cliente pode validar XML antes de enviar
- Banca avalia decisão de schema explicitamente

### Negativas

- Mudanças no schema exigem versionamento (futuro: `schema_version` no XML)
- XMLs de clientes legados precisam adaptação

### Schema definido (resumo)

Raiz: `<DocumentEnrichment>` com filhos:

- `<Client code="..."/>` — identificação do cliente
- `<Reference id="..." type="..."/>` — vínculo lógico com o documento
- `<Fields>` — lista de campos nome/valor para enriquecimento

Ver documentação completa em [xml-schema.md](../xml-schema.md).
