# Arquitetura da parte de IA (Desafio 2)

```mermaid
flowchart TB
  subgraph E["Enriquecimento assíncrono"]
    A["Admin cria ou edita produto"] --> API1["ApiFn (Lambda)"]
    API1 -->|"ProdutoCriado / ProdutoAtualizado"| EB["EventBridge"]
    EB --> Q["SQS + DLQ"]
    Q --> EN["EnriquecimentoFn (Lambda)"]
    EN -->|"Converse: descrição, tags, usos"| CL["Bedrock: Claude Haiku"]
    EN -->|"InvokeModel: embedding"| TI["Bedrock: Titan Embeddings v2"]
    EN -->|"ia + embedding"| P[("DynamoDB: Produtos")]
  end

  subgraph B["Busca semântica"]
    U1["Cliente digita a consulta"] --> API2["ApiFn (Lambda)"]
    API2 -->|"embedding da consulta"| TI
    API2 -->|"cosseno top-k"| P
  end

  subgraph R["Assistente RAG"]
    U2["Cliente pergunta no chat"] --> API3["ApiFn (Lambda)"]
    API3 -->|"embedding da pergunta"| TI
    API3 -->|"recupera produtos"| P
    API3 -->|"recupera políticas"| K[("DynamoDB: Conhecimento")]
    API3 -->|"contexto + pergunta"| CL
    CL -->|"resposta com fontes [n]"| API3
  end
```

## Decisões

| Decisão | Motivo |
|---|---|
| Enriquecer por evento e não dentro do `POST /produtos` | A chamada ao modelo leva segundos e pode falhar; o admin não deve esperar nem perder o cadastro por isso. A fila reprocessa e a DLQ guarda o que falhou. |
| Salvar o resultado direto no DynamoDB, sem republicar evento | Evita loop infinito (atualizar produto publicaria outro evento de atualização). |
| Embeddings de 256 dimensões normalizadas | Mantém o item pequeno no DynamoDB e faz do cosseno um produto escalar; a perda de qualidade para catálogo pequeno é mínima. |
| Vetores no DynamoDB, similaridade na Lambda | Sem serviço novo nem custo fixo. Escala bem para centenas de produtos. |
| Preço e estoque lidos ao responder, não do texto indexado | O embedding só captura significado; fatos que mudam vêm do banco na hora. |
| Políticas da loja em tabela própria | O assistente responde sobre a loja inteira, não só sobre produtos. |
| Prompt que proíbe inventar e exige citação | Reduz alucinação e permite verificar a origem de cada afirmação. |
| Throttling no API Gateway | O endpoint do assistente é público e cada chamada custa. |
