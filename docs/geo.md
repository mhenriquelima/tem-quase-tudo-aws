# GEO: catálogo preparado para agentes de IA

**Problema:** a loja é uma SPA com `HashRouter` (`/#/produtos/5`). Crawlers e agentes de IA geralmente não executam JavaScript e ignoram o que vem depois do `#`, então enxergariam uma página vazia.

**Solução:** cada produto ganha uma página HTML estática e indexável, gerada por evento.

| Arquivo | Conteúdo |
|---|---|
| `/p/<id>.html` | HTML semântico com título, preço, disponibilidade, descrição enriquecida, usos, público e tags, mais JSON-LD `schema.org/Product` com `Offer` (preço em BRL, disponibilidade e link para a loja) |
| `/sitemap.xml` | Home e todas as páginas de produto, com `lastmod` |
| `/llms.txt` | Catálogo resumido em Markdown, agrupado por categoria, para LLMs |
| `/robots.txt` | Libera o acesso e aponta o sitemap |

## Como é gerado

```
Admin cria/edita/remove produto -> EventBridge -> SQS -> GeoFn -> S3 (/p, sitemap, llms.txt) -> CloudFront
Enriquecimento termina          -> ProdutoEnriquecido ----^
```

- A GeoFn não depende do Bedrock: sem enriquecimento a página sai com a descrição original. Quando o enriquecimento termina, a página é regerada com o texto da IA.
- O CloudFront usa cache de 5 minutos nesses caminhos, então as páginas atualizam sem invalidação.
- O deploy do front não apaga o que a GeoFn gerou (`exclude` no `BucketDeployment`).
- Gerar as páginas de todos os produtos: `POST /api/ia/reindexar` (admin).

## Como verificar (antes e depois)

```bash
curl -s https://<loja>/p/1.html | grep -c 'application/ld+json'   # 1
curl -s https://<loja>/llms.txt | head
curl -s https://<loja>/sitemap.xml | head
curl -s https://<loja>/robots.txt
```

Teste de agente: peça a uma IA com navegação (ex.: "Leia https://<loja>/llms.txt e me indique um presente para quem gosta de café") e compare com o resultado antes do deploy do GEO. Esses resultados alimentam a planilha antes/depois do workshop.

## Limitações

- Disponibilidade e preço refletem o último evento do catálogo. Vendas que zeram o estoque não regeneram a página.
- Sem imagens reais dos produtos (a loja usa miniaturas geradas), então o JSON-LD não traz `image`.
- Um evento regenera o sitemap e o `llms.txt` lendo o catálogo inteiro; adequado a catálogos pequenos.
