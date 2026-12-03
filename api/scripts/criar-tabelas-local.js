require('dotenv').config();
const bcrypt = require('bcryptjs');
const { DynamoDBClient, CreateTableCommand } = require('@aws-sdk/client-dynamodb');
const { T } = require('../src/db/dynamo');
const users = require('../src/models/users');

const client = new DynamoDBClient({
  endpoint: process.env.DYNAMODB_ENDPOINT || 'http://localhost:8000',
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
});

const chave = (nome, tipo, key = 'HASH') => ({ attr: { AttributeName: nome, AttributeType: tipo }, key: { AttributeName: nome, KeyType: key } });

const tabelas = [
  { nome: T.usuarios, pk: chave('id', 'N'), gsis: [{ nome: 'email-index', pk: chave('email', 'S') }] },
  { nome: T.categorias, pk: chave('id', 'N'), gsis: [{ nome: 'nome-index', pk: chave('nome', 'S') }] },
  { nome: T.produtos, pk: chave('id', 'N'), gsis: [{ nome: 'categoria-index', pk: chave('categoria_id', 'N') }] },
  { nome: T.carrinhos, pk: chave('usuario_id', 'N'), gsis: [] },
  { nome: T.pedidos, pk: chave('id', 'N'), gsis: [{ nome: 'usuario-index', pk: chave('usuario_id', 'N'), sk: chave('criado_em', 'S', 'RANGE') }] },
  { nome: T.contadores, pk: chave('nome', 'S'), gsis: [] },
];

async function criar({ nome, pk, gsis }) {
  const atributos = new Map([[pk.attr.AttributeName, pk.attr]]);
  gsis.forEach((g) => [g.pk, g.sk].filter(Boolean).forEach((c) => atributos.set(c.attr.AttributeName, c.attr)));

  try {
    await client.send(
      new CreateTableCommand({
        TableName: nome,
        BillingMode: 'PAY_PER_REQUEST',
        AttributeDefinitions: [...atributos.values()],
        KeySchema: [pk.key],
        ...(gsis.length
          ? {
              GlobalSecondaryIndexes: gsis.map((g) => ({
                IndexName: g.nome,
                KeySchema: [g.pk.key, ...(g.sk ? [g.sk.key] : [])],
                Projection: { ProjectionType: 'ALL' },
              })),
            }
          : {}),
      })
    );
    console.log('criada:', nome);
  } catch (err) {
    if (err.name !== 'ResourceInUseException') throw err;
    console.log('já existe:', nome);
  }
}

async function main() {
  for (const t of tabelas) await criar(t);

  const email = process.env.ADMIN_EMAIL || 'admin@local.dev';
  if (!(await users.buscarPorEmail(email))) {
    await users.criar({
      nome: 'Admin',
      email,
      senha_hash: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10),
      papel: 'admin',
    });
    console.log('admin criado:', email);
  }

  process.env.SEED_DEMO = 'true';
  await require('../src/handlers/seed').handler();
  console.log('produtos de exemplo prontos');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
