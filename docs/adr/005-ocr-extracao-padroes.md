# ADR-005: OCR com Tesseract e extração de padrões por regex

**Status:** Aceito  
**Data:** 2026-05-16

---

## Contexto

Requisitos do Módulo 2:

- **PDF:** extrair texto contido
- **PNG:** OCR (Tesseract, Google Vision ou equivalente — escolha justificada)
- **Processamento mínimo:** normalização de espaços; **pelo menos 2 padrões estruturados** documentados
- Falhas de OCR devem ter resposta clara

O diagrama menciona **Tesseract / PyPDF** sem definir estratégia para PDF escaneado vs. PDF com texto nativo.

## Decisão

### Extração de texto

| Tipo | Estratégia |
|------|------------|
| **PDF** | 1) Tentar extração de texto com **pypdf** (camada de texto). 2) Se texto vazio ou &lt; 50 caracteres, renderizar páginas e aplicar **Tesseract** (PDF escaneado). |
| **PNG** | **Tesseract 5** via `pytesseract`; pré-processamento opcional com Pillow (escala de cinza, contraste). |

**Justificativa vs. Google Vision:** Tesseract é open-source, roda 100% no container, sem API key nem dependência de rede — critério de uso comercial e reprodutibilidade do `docker compose up`.

### Normalização

- Colapsar múltiplos espaços/tabs em um espaço
- Normalizar quebras de linha para `\n`
- `strip()` nas bordas

### Padrões estruturados (mínimo 3 — acima do exigido)

Documentados em [patterns.md](../patterns.md):

1. **Data** — `dd/mm/aaaa`
2. **CPF** — `000.000.000-00` ou 11 dígitos
3. **Valor monetário** — `R$ 1.234,56`

Opcional futuro: CNPJ, e-mail.

### Falha de OCR

- `status=failed`
- `error_message` com causa (ex: "OCR returned empty text", "Tesseract not available")
- Log ERROR com `document_id`, `filename`, `duration_ms`, exceção

## Alternativas consideradas

| Alternativa | Prós | Contras |
|-------------|------|---------|
| Google Vision API | Alta acurácia | Custo; rede; chave secreta |
| pdfplumber apenas | Melhor layout em PDFs | Mesma limitação em escaneados |
| spaCy NER | Entidades genéricas | Overkill; mais deps; tempo na prova |
| 2 padrões apenas | Mínimo do edital | 3 padrões demonstram rigor sem custo extra |

## Consequências

### Positivas

- Pipeline unificado no worker
- Testes unitários isolados no módulo `patterns` (sem Tesseract)
- Comportamento previsível na defesa oral

### Negativas

- Qualidade OCR depende de DPI e qualidade da imagem
- PDFs complexos podem exigir pdfplumber em iteração futura

### Teste unitário obrigatório

Arquivo: `tests/test_patterns.py` — casos com texto sintético contendo data, CPF e valor.
