const { doc, T, idValido, proximoId, GetCommand, PutCommand, QueryCommand } = require('../db/dynamo');

function publico({ senha_hash, ...resto }) {
  return resto;
}

async function buscarPorId(id) {
  const chave = idValido(id);
  if (!chave) return undefined;
  const { Item } = await doc.send(new GetCommand({ TableName: T.usuarios, Key: { id: chave } }));
  return Item ? publico(Item) : undefined;
}

async function buscarPorEmail(email) {
  if (typeof email !== 'string') return undefined;
  const { Items } = await doc.send(
    new QueryCommand({
      TableName: T.usuarios,
      IndexName: 'email-index',
      KeyConditionExpression: 'email = :e',
      ExpressionAttributeValues: { ':e': email },
      Limit: 1,
    })
  );
  return Items?.[0];
}

async function criar({ nome, email, senha_hash, papel }) {
  const usuario = {
    id: await proximoId('usuarios'),
    nome,
    email,
    senha_hash,
    papel: papel ?? 'cliente',
    criado_em: new Date().toISOString(),
  };
  await doc.send(
    new PutCommand({
      TableName: T.usuarios,
      Item: usuario,
      ConditionExpression: 'attribute_not_exists(id)',
    })
  );
  return publico(usuario);
}

module.exports = { buscarPorId, buscarPorEmail, criar };
