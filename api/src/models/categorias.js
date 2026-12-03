const {
  doc, T, idValido, condicaoFalhou, proximoId, scanTudo,
  GetCommand, PutCommand, UpdateCommand, DeleteCommand, QueryCommand,
} = require('../db/dynamo');

class CategoriaDuplicadaError extends Error {
  constructor() {
    super('Categoria já existe');
    this.code = 'DUPLICADA';
  }
}

async function nomeEmUso(nome, ignorarId) {
  const { Items } = await doc.send(
    new QueryCommand({
      TableName: T.categorias,
      IndexName: 'nome-index',
      KeyConditionExpression: 'nome = :n',
      ExpressionAttributeValues: { ':n': nome },
    })
  );
  return (Items ?? []).some((c) => c.id !== ignorarId);
}

async function listarTodas() {
  const itens = await scanTudo(T.categorias);
  return itens.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

async function buscarPorId(id) {
  const chave = idValido(id);
  if (!chave) return undefined;
  const { Item } = await doc.send(new GetCommand({ TableName: T.categorias, Key: { id: chave } }));
  return Item;
}

async function criar({ nome }) {
  if (await nomeEmUso(nome)) throw new CategoriaDuplicadaError();
  const categoria = { id: await proximoId('categorias'), nome, criado_em: new Date().toISOString() };
  await doc.send(new PutCommand({ TableName: T.categorias, Item: categoria }));
  return categoria;
}

async function atualizar(id, dados) {
  const chave = idValido(id);
  if (!chave) return undefined;

  const nome = dados?.nome;
  if (nome === undefined || nome === null) return buscarPorId(chave);
  if (await nomeEmUso(nome, chave)) throw new CategoriaDuplicadaError();

  try {
    const r = await doc.send(
      new UpdateCommand({
        TableName: T.categorias,
        Key: { id: chave },
        UpdateExpression: 'SET nome = :n',
        ConditionExpression: 'attribute_exists(id)',
        ExpressionAttributeValues: { ':n': nome },
        ReturnValues: 'ALL_NEW',
      })
    );
    return r.Attributes;
  } catch (err) {
    if (condicaoFalhou(err)) return undefined;
    throw err;
  }
}

async function remover(id) {
  const chave = idValido(id);
  if (!chave) return false;

  const r = await doc.send(
    new DeleteCommand({ TableName: T.categorias, Key: { id: chave }, ReturnValues: 'ALL_OLD' })
  );
  if (!r.Attributes) return false;

  const { Items } = await doc.send(
    new QueryCommand({
      TableName: T.produtos,
      IndexName: 'categoria-index',
      KeyConditionExpression: 'categoria_id = :c',
      ExpressionAttributeValues: { ':c': chave },
    })
  );
  for (const produto of Items ?? []) {
    await doc.send(
      new UpdateCommand({
        TableName: T.produtos,
        Key: { id: produto.id },
        UpdateExpression: 'REMOVE categoria_id',
      })
    );
  }
  return true;
}

module.exports = { listarTodas, buscarPorId, criar, atualizar, remover, CategoriaDuplicadaError };
