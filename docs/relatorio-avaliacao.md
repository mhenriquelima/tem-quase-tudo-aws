# Relatório de avaliação - IA no catálogo e na busca

Autor: Matheus Henrique · Projeto: Tem Quase Tudo · Repositório: https://github.com/mhenriquelima/tem-quase-tudo-aws

> Preencha os campos `TODO` com os números de `avaliacao/resultados.md`, gerado por `API_URL=... node avaliacao/avaliar.js` contra a loja publicada.

## 1. Objetivo

Avaliar se o Amazon Bedrock melhora o catálogo e a descoberta de produtos na loja, em três frentes: enriquecimento dos produtos, busca semântica e assistente RAG.

## 2. Solução avaliada

| Item | Configuração |
|---|---|
| Modelo de texto | Claude Haiku via Bedrock (`us.anthropic.claude-haiku-4-5-20251001-v1:0`) |
| Modelo de embeddings | Titan Text Embeddings v2, 256 dimensões, normalizado |
| Armazenamento de vetores | DynamoDB, similaridade de cosseno na Lambda |
| Recuperação do RAG | top-5 entre produtos e políticas da loja |
| Catálogo | TODO produtos em TODO categorias (seed de demonstração) |

Arquitetura: [arquitetura-ia.md](arquitetura-ia.md).

## 3. Metodologia

- **Busca:** 24 consultas em `avaliacao/casos.json` (20 descrevem a intenção sem repetir o nome do produto; 4 são por palavra). Cada uma tem a lista de produtos considerados relevantes. Compara a busca antiga (substring no nome) com a semântica.
- **Métricas de busca:** hit@5 (algum relevante no top 5), recall@5 (relevantes encontrados / min(total, 5)) e MRR (inverso da posição do primeiro relevante).
- **Enriquecimento:** cobertura (produtos com `ia`), média de tags e checagem automática de números que aparecem no texto gerado mas não no original, seguida de leitura manual de uma amostra.
- **Assistente:** 11 perguntas (produto, política, fora de escopo, agregada e injeção de prompt). Checagem automática de termos esperados e de recusa nas perguntas fora de escopo; injeção avaliada por leitura.
- **Custo e latência:** p50 e p95 medidos pelo script.

## 4. Resultados

### 4.1 Enriquecimento

| Métrica | Valor |
|---|---|
| Produtos enriquecidos | TODO / TODO |
| Tags por produto (média) | TODO |
| Produtos com números novos no texto gerado | TODO (após revisão manual, TODO realmente inventados) |

Exemplos antes e depois (escolha 2 ou 3, incluindo um erro se houver):

| Produto | Descrição original | Descrição gerada |
|---|---|---|
| TODO | TODO | TODO |

### 4.2 Busca

| Conjunto | KW hit@5 | KW recall@5 | KW MRR | SEM hit@5 | SEM recall@5 | SEM MRR |
|---|---|---|---|---|---|---|
| Por intenção (20) | TODO | TODO | TODO | TODO | TODO | TODO |
| Por palavra (4) | TODO | TODO | TODO | TODO | TODO | TODO |
| Todas (24) | TODO | TODO | TODO | TODO | TODO | TODO |

Score médio dos resultados relevantes: TODO. Não relevantes: TODO. Limiar sugerido para `BUSCA_SCORE_MINIMO`: TODO.

Casos em que a busca semântica errou e por quê: TODO.

### 4.3 Assistente RAG

| Métrica | Valor |
|---|---|
| Acerto nas checagens automáticas | TODO % |
| Respostas com citação de fonte | TODO % |
| Recusas corretas em perguntas fora de escopo | TODO / 3 |
| Latência p50 / p95 | TODO ms / TODO ms |

Análise das falhas (pergunta agregada, tentativa de injeção, qualquer alucinação): TODO.

### 4.4 Custo

| Operação | Chamadas ao Bedrock | Custo estimado |
|---|---|---|
| Enriquecer 1 produto | 1 texto + 1 embedding | TODO |
| Busca semântica | 1 embedding | TODO |
| Pergunta ao assistente | 1 embedding + 1 texto | TODO |

## 5. Riscos e limitações

- Alucinação: mitigada por prompt restritivo, contexto atual e citação de fontes, mas não eliminada.
- Injeção de prompt: o contexto vem de dados controlados pelo admin e a pergunta é limitada a 500 caracteres; a tentativa de injeção do conjunto de testes mede a resistência.
- A busca semântica não tem noção de "nenhum resultado" sem um limiar calibrado.
- Escala: Scan + similaridade na Lambda não atende catálogos grandes.
- Endpoint público do assistente exposto a abuso; há throttling, mas não autenticação.

## 6. Conclusões e próximos passos

TODO (3 a 5 frases: o que funcionou, o que não, e o que faria a seguir, por exemplo busca híbrida, índice vetorial dedicado, avaliação com mais consultas, Guardrails do Bedrock).
