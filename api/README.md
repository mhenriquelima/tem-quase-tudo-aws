# Tem Quase Tudo API

API REST da loja Tem Quase Tudo (usuarios, produtos, categorias, carrinho e pedidos). Em producao roda em AWS Lambda; veja o README da raiz para o deploy.

## Requisitos

- Node.js 22+
- Docker (apenas para rodar o DynamoDB Local em desenvolvimento)
- Postman (opcional, para testar os endpoints)

## Execucao local

```bash
docker run -p 8000:8000 amazon/dynamodb-local
cp .env.example .env
npm install
npm run tabelas:local
npm run dev
```

`npm run tabelas:local` cria as tabelas no DynamoDB Local e um admin (`admin@local.dev` / `admin123`, ajustavel por `ADMIN_EMAIL` e `ADMIN_PASSWORD`).

A API ficara disponivel em `http://localhost:3000`. Em producao ela roda em AWS Lambda com DynamoDB; veja o README da raiz.

## Persistencia

Uma tabela DynamoDB por entidade (usuarios, categorias, produtos, carrinhos, pedidos) mais uma tabela de contadores que gera os ids numericos. O checkout usa `TransactWriteItems`: grava o pedido, debita o estoque com condicao `estoque >= quantidade` e esvazia o carrinho de forma atomica. Os itens do pedido ficam dentro do proprio pedido, com nome e preco congelados.

A listagem de produtos usa Scan com filtro e paginacao em memoria, adequado para catalogos pequenos.

## Resumo dos endpoints

| Metodo | Endpoint | Autenticacao |
| --- | --- | --- |
| GET | `/api` | Publico |
| POST | `/api/users/registro` | Publico |
| POST | `/api/users/login` | Publico |
| GET | `/api/users/me` | Bearer token |
| GET | `/api/produtos` | Publico |
| GET | `/api/produtos/busca-semantica?q=` | Publico |
| GET | `/api/produtos/:id` | Publico |
| POST | `/api/produtos` | Admin |
| PUT | `/api/produtos/:id` | Admin |
| PATCH | `/api/produtos/:id` | Admin |
| DELETE | `/api/produtos/:id` | Admin |
| GET | `/api/categorias` | Publico |
| GET | `/api/categorias/:id` | Publico |
| POST | `/api/categorias` | Admin |
| PUT | `/api/categorias/:id` | Admin |
| PATCH | `/api/categorias/:id` | Admin |
| DELETE | `/api/categorias/:id` | Admin |
| GET | `/api/carrinho` | Bearer token |
| POST | `/api/carrinho/itens` | Bearer token |
| PUT | `/api/carrinho/itens/:produtoId` | Bearer token |
| DELETE | `/api/carrinho/itens/:produtoId` | Bearer token |
| POST | `/api/pedido/checkout` | Bearer token |
| GET | `/api/pedido` | Bearer token |
| GET | `/api/pedido/:id` | Bearer token |
| PUT | `/api/pedido/:id/status` | Admin (`pendente`, `pago` ou `enviado`) |
| PUT | `/api/pedido/:id/cancelar` | Bearer token (dono do pedido ou admin) |

## Autenticacao

### Registrar usuario

**POST** `/api/users/registro`

Body JSON:

```json
{
  "nome": "Maria Silva",
  "email": "maria@teste.com",
  "senha": "123456"
}
```

O usuario novo e criado com o papel `cliente`.

### Fazer login

**POST** `/api/users/login`

Body JSON:

```json
{
  "email": "maria@teste.com",
  "senha": "123456"
}
```

A resposta contem um `token`. No Postman, use a aba **Authorization**, selecione **Bearer Token** e cole esse valor no campo **Token**.

### Consultar usuario autenticado

**GET** `/api/users/me`

Envie o header:

```http
Authorization: Bearer SEU_TOKEN
```

## Produtos

Leitura publica. Criacao, alteracao (`PUT` completo ou `PATCH` parcial) e exclusao exigem token de admin.

### Listar produtos

**GET** `/api/produtos`

Parametros de query (todos opcionais):

| Parametro | Padrao | Efeito |
| --- | --- | --- |
| `page` | `1` | Pagina |
| `limit` | `10` | Itens por pagina |
| `busca` | - | Filtra pelo nome (contem, sem diferenciar maiusculas) |
| `categoria_id` | - | Filtra por categoria |

A resposta traz `itens`, `pagina`, `limite`, `total` e `totalPaginas`.

### Busca semantica

**GET** `/api/produtos/busca-semantica?q=presente para quem gosta de cafe&limit=12&categoria_id=`

Retorna `{ consulta, itens }`, com os produtos ordenados por similaridade (campo `score`). `q` aceita de 2 a 200 caracteres.

### Reindexar catalogo (admin)

**POST** `/api/ia/reindexar` gera os embeddings das politicas da loja e enfileira todos os produtos para enriquecimento. Responde `202`.

## Assistente

**POST** `/api/ia/assistente`

```json
{ "pergunta": "Como cancelo um pedido?", "historico": [{ "role": "user", "content": "..." }, { "role": "assistant", "content": "..." }] }
```

Retorna `{ resposta, fontes: [{ n, tipo, id, titulo, score, citada }] }`. `pergunta` aceita de 3 a 500 caracteres; `historico` e opcional (ultimas 6 mensagens).

## Categorias

Apenas leitura e consulta sao publicas. Criacao, alteracao e exclusao exigem um token de usuario com papel `admin`.

### Listar categorias

**GET** `/api/categorias`

### Buscar categoria por ID

**GET** `/api/categorias/1`

### Criar categoria

**POST** `/api/categorias`

Headers:

```http
Content-Type: application/json
Authorization: Bearer SEU_TOKEN_ADMIN
```

Body JSON:

```json
{
  "nome": "Eletronicos"
}
```

### Atualizar categoria

**PUT** `/api/categorias/1`

Body JSON:

```json
{
  "nome": "Informatica"
}
```

Envie tambem o header `Authorization` com o token de admin.

### Excluir categoria

**DELETE** `/api/categorias/1`

Envie o header `Authorization` com o token de admin. A resposta esperada e `204 No Content`.

## Criar um administrador

O cadastro publico sempre cria usuarios como `cliente`. O admin e criado automaticamente: no deploy (Lambda de seed, com a senha no Secrets Manager) e no ambiente local (`npm run tabelas:local`). Faca login com ele em:

```http
POST /api/users/login
```

O login deve retornar `"papel": "admin"` dentro de `user`.
