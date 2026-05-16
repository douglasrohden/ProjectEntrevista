# Padrões reconhecidos no processamento de texto

Documentação do motor de extração de padrões estruturados aplicado sobre `extracted_text` após OCR ou leitura de PDF.

- **Implementação prevista:** `app/services/patterns.py`
- **ADR relacionado:** [ADR-005](./adr/005-ocr-extracao-padroes.md)
- **Teste unitário obrigatório:** `tests/test_patterns.py`

---

## 1. Pipeline de processamento de texto

```
Texto bruto (OCR/PDF)
        │
        ▼
┌───────────────────┐
│  Normalização     │  espaços, quebras de linha, trim
└─────────┬─────────┘
          ▼
┌───────────────────┐
│  Extração regex   │  datas, CPF, valores monetários
└─────────┬─────────┘
          ▼
    JSONB patterns[]
```

---

## 2. Normalização

Antes da extração, o texto passa por:

| Regra | Antes | Depois |
|-------|-------|--------|
| Espaços múltiplos | `"foo    bar"` | `"foo bar"` |
| Tabs | `\t` | espaço |
| Quebras excessivas | `\n\n\n\n` | `\n\n` |
| Bordas | `"  texto  "` | `"texto"` |

---

## 3. Padrões implementados

### 3.1 Data — formato `dd/mm/aaaa`

**Tipo:** `date_br`

**Regex:**

```regex
\b(0[1-9]|[12][0-9]|3[01])/(0[1-9]|1[0-2])/(19|20)\d{2}\b
```

**Validação adicional:** checagem lógica de dia/mês (ex: rejeitar `31/02/2025`).

**Exemplos que capturam:**

- `15/03/2026`
- `01/12/2024`

**Exemplos que NÃO capturam:**

- `2026-03-15` (formato ISO — fora do escopo)
- `15-03-2026`

**Saída em `patterns`:**

```json
{
  "type": "date_br",
  "value": "15/03/2026",
  "start": 42,
  "end": 52
}
```

---

### 3.2 CPF

**Tipo:** `cpf`

**Regex (formatado):**

```regex
\b\d{3}\.\d{3}\.\d{3}-\d{2}\b
```

**Regex (somente dígitos — 11 chars):**

```regex
\b\d{11}\b
```

**Validação adicional:** dígitos verificadores (algoritmo oficial CPF); descartar sequências inválidas (`111.111.111-11`).

**Exemplos:**

- `123.456.789-09`
- `12345678909` (se passar validação de dígitos)

**Saída:**

```json
{
  "type": "cpf",
  "value": "123.456.789-09",
  "normalized": "12345678909",
  "valid": true
}
```

---

### 3.3 Valor monetário (Real brasileiro)

**Tipo:** `currency_brl`

**Regex:**

```regex
\bR\$\s?\d{1,3}(\.\d{3})*,\d{2}\b
```

**Exemplos:**

- `R$ 1.234,56`
- `R$10,00`
- `R$ 0,99`

**Normalização:** converter para número decimal string `1234.56` no campo `normalized`.

**Saída:**

```json
{
  "type": "currency_brl",
  "value": "R$ 1.234,56",
  "normalized": "1234.56"
}
```

---

## 4. Estrutura do campo `patterns` (JSONB)

Array ordenado por posição no texto:

```json
[
  {
    "type": "date_br",
    "value": "15/03/2026",
    "start": 10,
    "end": 20,
    "valid": true
  },
  {
    "type": "cpf",
    "value": "529.982.247-25",
    "normalized": "52998224725",
    "valid": true
  },
  {
    "type": "currency_brl",
    "value": "R$ 2.500,00",
    "normalized": "2500.00"
  }
]
```

---

## 5. Padrões futuros (fora do MVP)

| Tipo | Regex resumida | Motivo de adiar |
|------|----------------|-----------------|
| `cnpj` | `\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2}` | Tempo; CPF + valor já cumprem o mínimo |
| `email` | padrão RFC simplificado | Menos comum em documentos escaneados |
| `phone_br` | `\(\d{2}\) \d{4,5}-\d{4}` | Variabilidade de formato |

---

## 6. Casos especiais

| Situação | Comportamento |
|----------|---------------|
| Nenhum padrão encontrado | `patterns: []` — documento ainda `processed` (não é erro) |
| Texto vazio após OCR | `status=failed` (falha de extração, não de padrões) |
| Múltiplas ocorrências | Todas incluídas no array |
| Overlap de matches | Prioridade: CPF > data > moeda (desempate por posição) |

---

## 7. Exemplo de texto de entrada e saída

**Entrada (trecho OCR):**

```
Nota Fiscal de Serviços
Cliente: João da Silva
CPF: 529.982.247-25
Data: 15/03/2026
Valor total: R$ 2.500,00
```

**Saída `patterns`:** 1× `date_br`, 1× `cpf`, 1× `currency_brl`.
