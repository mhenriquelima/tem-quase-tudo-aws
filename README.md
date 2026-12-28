# Tem Quase Tudo - loja headless serverless na AWS

Loja headless (React + API REST) publicada na AWS com back-end serverless orientado a eventos e infraestrutura definida em AWS CDK (TypeScript).

## Entregáveis do Desafio 1

| Item | Link |
|---|---|
| Repositório GitHub | https://github.com/mhenriquelima/tem-quase-tudo-aws |
| URL pública da loja | https://d3mgrzolh6bz8t.cloudfront.net/#/ |
| Diagrama de arquitetura | [docs/arquitetura.png](docs/arquitetura.png) (versão vetorial: [docs/arquitetura.svg](docs/arquitetura.svg)) |
| README | este arquivo (endpoints da API em [api/README.md](api/README.md)) |

![Arquitetura](docs/arquitetura.png)

## Funcionalidades

- **Cliente:** catálogo com busca, filtro por categoria e paginação; detalhe do produto; cadastro e login (JWT); carrinho; checkout; lista e detalhe dos próprios pedidos; cancelamento de pedido.
- **Admin:** CRUD de produtos e categorias (tela `/admin/produtos` no front) e mudança de status de pedidos (`pendente`, `pago`, `enviado`).
- **Página "Como eu fiz":** o diagrama de arquitetura dentro da própria loja.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `web/` | Front React 19 + Vite + Tailwind (SPA estática, `HashRouter`) |
| `api/` | API Express rodando em Lambda + handlers de eventos (pagamento, notificação) e de seed |
| `infra/` | Stack CDK (`TemQuaseTudoStack`) com todos os recursos |
| `docs/` | Diagramas de arquitetura (PNG, SVG e Mermaid da parte de IA) e relatório de avaliação |
| `avaliacao/` | Casos de teste e script que mede enriquecimento, busca semântica e assistente |

## Arquitetura

| Camada | Serviço |
|---|---|
| Front | S3 privado + CloudFront (HTTPS, OAC) |
| API | API Gateway HTTP API (rota `/{proxy+}`) → Lambda (Express via `serverless-http`) |
| Banco | DynamoDB on-demand (6 tabelas, GSIs para e-mail, nome, categoria e pedidos por usuário) |
| Eventos | EventBridge (bus próprio `tem-quase-tudo-bus`) → SQS (+ DLQ) → Lambda |
| Notificações | SNS (e-mail opcional) |
| Segredos | Secrets Manager (chave do JWT e credenciais do admin) |
| Seed | Lambda executada pelo CDK no deploy (`Trigger`): cria o admin e, se habilitado, categorias e produtos de exemplo |
| IaC | AWS CDK (TypeScript) |

Não há VPC, EC2 nem RDS: tudo é serverless e cobrado por uso.

### Síncrono vs. assíncrono

- **Síncrono:** o que o usuário precisa ver na hora (login, catálogo, carrinho, gravação do pedido e débito de estoque). O checkout é uma única transação do DynamoDB (`TransactWriteItems`): grava o pedido, debita o estoque com a condição `estoque >= quantidade` e esvazia o carrinho. Dois checkouts concorrentes nunca vendem o mesmo estoque duas vezes. Um pedido aceita no máximo 90 produtos diferentes (limite das transações do DynamoDB).
- **Assíncrono:** o que acontece depois do pedido (pagamento e notificações), desacoplado por eventos.

### Fluxo orientado a eventos

Todos os eventos usam `source = tem-quase-tudo.pedidos`.

| Evento | Publicado por | Consumido por |
|---|---|---|
| `PedidoCriado` | API (`POST /api/pedido/checkout`) | fila de Pagamento e fila de Notificação |
| `PagamentoAprovado` | Lambda Pagamento | fila de Notificação |
| `PedidoCancelado` | API (`PUT /api/pedido/:id/cancelar`) | fila de Notificação |
| `PedidoStatusAtualizado` | API (`PUT /api/pedido/:id/status`, admin) | fila de Notificação |

1. O checkout grava o pedido (status `pendente`) e publica `PedidoCriado` no EventBridge.
2. Uma regra envia o evento à **fila de Pagamento**. A **Lambda Pagamento** muda o pedido de `pendente` para `pago` (operação condicional, então reprocessar a mensagem não duplica nada) e publica `PagamentoAprovado`. O pagamento é simulado: não há gateway real, todo pedido pendente é aprovado.
3. Outra regra envia os quatro tipos de evento à **fila de Notificação**. A **Lambda Notificação** registra no CloudWatch e publica no tópico SNS (que envia o e-mail, se `notifyEmail` foi informado no deploy).
4. Ao cancelar, o pedido vira `cancelado` e o estoque dos itens volta, tudo na mesma transação. O cancelamento é permitido ao dono do pedido ou ao admin, enquanto o pedido não estiver `enviado` nem `cancelado`.

Mensagens que falham 3 vezes vão para a DLQ da respectiva fila. As Lambdas consumidoras usam `reportBatchItemFailures`, então só as mensagens com erro voltam para a fila.

### Como o front descobre a API

O CDK grava `config.json` (`apiUrl`) no bucket durante o deploy e o front o lê na inicialização. Em desenvolvimento local usa `VITE_API_URL`. Como o front usa `HashRouter`, links diretos para telas internas funcionam sem regra de reescrita no S3/CloudFront.

## Deploy

Pré-requisitos: Node 22+, AWS CLI configurado e permissão nos serviços: CloudFormation, S3, CloudFront, IAM, SSM, Lambda, API Gateway, DynamoDB, EventBridge, SQS, SNS e Secrets Manager (dá para conferir no IAM Policy Simulator).

A stack é criada na região do seu perfil da AWS CLI (ou `us-east-1`, se não houver uma configurada).

```bash
cd api && npm ci && cd ..
cd web && npm ci && npm run build && cd ..
cd infra && npm ci
npx cdk bootstrap
npx cdk deploy -c notifyEmail=seu@email.com
```

O build do front (`web/dist`) precisa existir antes do `cdk deploy`, pois o CDK publica essa pasta no S3.

Ao final, o CDK mostra:

- `LojaUrl`: URL pública da loja (domínio do CloudFront, em HTTPS). Só aparece quando o CDK hospeda o front (padrão ou `frontend=s3`)
- `ApiUrl`: URL da API
- `AdminSecretArn`: segredo com o login do admin

O segredo do admin é um JSON com `email` e `password` (e-mail padrão `admin@temquasetudo.com`):

```bash
aws secretsmanager get-secret-value --secret-id <AdminSecretArn> --query SecretString --output text
```

### Parâmetros opcionais (`-c chave=valor`)

| Parâmetro | Efeito |
|---|---|
| `notifyEmail` | Inscreve o e-mail no tópico SNS (confirme a inscrição na caixa de entrada) |
| `adminEmail` | E-mail do admin (padrão `admin@temquasetudo.com`) |
| `seedDemo=false` | Não cria categorias e produtos de exemplo (o admin é criado de qualquer forma) |
| `frontend=s3` | Plano B: S3 website público em HTTP, sem CloudFront |
| `modeloTexto` | ID do modelo/perfil de inferência do Bedrock usado no enriquecimento e no assistente (padrão `us.anthropic.claude-haiku-4-5-20251001-v1:0`) |
| `modeloEmbedding` | ID do modelo de embeddings (padrão `amazon.titan-embed-text-v2:0`) |
| `frontend=externo` | Plano B: não cria o front; use com `corsOrigin=https://seu-front` (aceita várias origens separadas por vírgula) |

A API só aceita requisições do navegador vindas de `http://localhost:5173`, da URL da loja e das origens informadas em `corsOrigin`.

### Cache e invalidação do CloudFront

Os arquivos do Vite têm hash no nome (`index-abc123.js`), então podem ficar em cache por muito tempo sem problema. Já `index.html` e `config.json` mantêm o mesmo nome com conteúdo diferente a cada deploy. Por isso o CDK invalida `/*` automaticamente depois de enviar o front (`BucketDeployment` com `distributionPaths`). Para invalidar na mão:

```bash
aws cloudfront list-distributions --query "DistributionList.Items[].{Id:Id,Dominio:DomainName}"
aws cloudfront create-invalidation --distribution-id ID_DA_DISTRIBUICAO --paths "/*"
```

### Se o CloudFront ou o S3 público estiverem bloqueados na conta

1. `npx cdk deploy -c frontend=s3`: troca o CloudFront por um S3 website público (HTTP).
2. Se o S3 público também for bloqueado: hospede o front fora (por exemplo, GitHub Pages) e suba só o back-end:

```bash
npx cdk deploy -c frontend=externo -c corsOrigin=https://SEU_USUARIO.github.io
cd ../web
VITE_API_URL=<ApiUrl> VITE_BASE=/NOME_DO_REPO/ npm run build
```

## Desenvolvimento local

São 3 terminais. No primeiro, o DynamoDB local (precisa de Docker):

```bash
docker run -p 8000:8000 amazon/dynamodb-local
```

Sem Docker, dá para usar o moto (precisa de Python): `pip install "moto[server]"` e depois `moto_server -p 8000`.

No segundo, a API (no PowerShell, use `copy` no lugar de `cp`):

```bash
cd api
cp .env.example .env
npm ci
npm run tabelas:local
npm run dev
```

`npm run tabelas:local` cria as tabelas, o admin (`admin@local.dev` / `admin123`) e alguns produtos de exemplo. A API sobe em `http://localhost:3000`.

No terceiro, o front:

```bash
cd web
cp .env.example .env
npm ci
npm run dev
```

Abra `http://localhost:5173`. Sem `BUS_NAME`, a publicação de eventos é ignorada localmente, então os pedidos ficam em `pendente` (o pagamento assíncrono só existe na AWS).

## Desafio 2 - IA no catálogo e na busca

Sobre a mesma loja foram adicionadas três capacidades com Amazon Bedrock. Diagrama detalhado em [docs/arquitetura-ia.md](docs/arquitetura-ia.md).

| Capacidade | Como funciona |
|---|---|
| **Enriquecimento do catálogo** | Criar ou editar um produto publica `ProdutoCriado`/`ProdutoAtualizado` no EventBridge, que alimenta uma fila SQS e a Lambda `EnriquecimentoFn`. Ela pede ao Claude descrição, tags, usos e público (sem inventar especificações) e gera o embedding com o Titan Text Embeddings v2. O resultado é gravado no próprio item do produto. |
| **Busca semântica** | `GET /api/produtos/busca-semantica?q=...` gera o embedding da consulta e ordena os produtos por similaridade de cosseno. No front, a opção "Busca inteligente (IA)" vem ligada por padrão. |
| **GEO (catálogo para agentes de IA)** | Cada produto vira uma página estática `/p/<id>.html` com JSON-LD `schema.org/Product`, e a loja publica `sitemap.xml`, `llms.txt` e `robots.txt`. Detalhes em [docs/geo.md](docs/geo.md). |
| **Assistente RAG** | `POST /api/ia/assistente` recupera os 5 trechos mais próximos (produtos + políticas da loja), monta o contexto com preço e estoque atuais e pede ao Claude uma resposta que só use esse contexto e cite as fontes. |

### Pré-requisitos do Bedrock

- Região com os modelos disponíveis (a stack usa `us-east-1`).
- Acesso aos modelos Claude e Titan Embeddings na conta. Se a primeira chamada retornar `AccessDeniedException`, abra o Playground do Bedrock no console, teste o modelo uma vez e confira as permissões da conta.
- Para usar outro modelo: `npx cdk deploy -c modeloTexto=us.anthropic.claude-haiku-5-5`.

### Depois do deploy

1. Entre como admin (segredo `AdminSecretArn`) e clique em **Reindexar IA** em `/admin/produtos`, ou chame `POST /api/ia/reindexar` com o token do admin. Isso indexa as políticas da loja e enfileira os produtos do seed para enriquecimento.
2. Aguarde alguns minutos (a fila processa 2 produtos por vez para respeitar a cota do Bedrock). Acompanhe pelos logs da `EnriquecimentoFn` e pela DLQ da fila.
3. Produtos criados ou editados depois disso são enriquecidos automaticamente.

### Avaliação

```bash
API_URL=https://<id>.execute-api.us-east-1.amazonaws.com/api node avaliacao/avaliar.js
```

O script gera `avaliacao/resultados.md` com hit@5, recall@5 e MRR (palavra-chave vs semântica), cobertura do enriquecimento, acerto do assistente e latência. Os números alimentam o [relatório](docs/relatorio-avaliacao.md). Testes offline: `cd api && npm test` e `node --test avaliacao/metricas.test.js`.

### Limitações da parte de IA

- Os vetores ficam no DynamoDB e a similaridade é calculada na Lambda com cache de 60 s. Funciona bem para centenas de produtos; para milhares, trocar por um índice vetorial (S3 Vectors ou OpenSearch).
- A busca semântica sempre devolve os mais próximos, mesmo para consultas sem sentido. Use `BUSCA_SCORE_MINIMO` depois de calibrar com a avaliação.
- O assistente é público e chama o Bedrock. O API Gateway limita a 10 req/s (burst 20) para controlar custo.
- Perguntas que exigem somar ou comparar o catálogo inteiro ("qual o mais barato?") dependem de o produto estar entre os 5 recuperados.
- A loja não tem política de frete ou troca; o assistente deve admitir que não sabe, e isso é testado na avaliação.

## Custos e limpeza

Estimativa para uso de demonstração: menos de US$ 1/mês. Lambda, API Gateway, DynamoDB on-demand, SQS, SNS, EventBridge, S3 e CloudFront costumam ficar em centavos (ou no free tier) nesse volume. O custo fixo são os 2 segredos do Secrets Manager (US$ 0,40 cada). As chamadas ao Bedrock (enriquecimento, embeddings, busca e assistente) são cobradas por token; para esse volume ficam em centavos, mas confira os preços dos modelos escolhidos. Confira na Calculadora de Preços da AWS.

Para remover tudo: `cd infra && npx cdk destroy`. Atenção: as tabelas do DynamoDB e o bucket do front são apagados junto com a stack, então os dados da loja se perdem.

## Limitações conhecidas

- A listagem de produtos usa Scan com filtro e paginação em memória (adequado para catálogo pequeno).
- O pagamento é simulado: a Lambda Pagamento aprova qualquer pedido pendente, sem integração com gateway.
- A publicação de eventos é feita após gravar o pedido. Se o EventBridge falhar, o pedido existe e só o evento se perde (fica no log). Um padrão outbox resolveria isso.

## API

Endpoints documentados em [api/README.md](api/README.md).
