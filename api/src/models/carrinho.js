const {
  doc, T, idValido, condicaoFalhou, buscarVarios,
  GetCommand, PutCommand, UpdateCommand,
} = require('../db/dynamo');

const chaveItem = (produto_id) => String(idValido(produto_id) ?? produto_id);

async function obterOuCriarCarrinho(usuario_id) {
  const leitura = () => doc.send(new GetCommand({ TableName: T.carrinhos, Key: { usuario_id } }));

  let { Item } = await leitura();
  if (!Item) {
    try {
      await doc.send(
        new PutCommand({
          TableName: T.carrinhos,
          Item: { usuario_id, itens: {}, criado_em: new Date().toISOString() },
          ConditionExpression: 'attribute_not_exists(usuario_id)',
        })
      );
    } catch (err) {
      if (!condicaoFalhou(err)) throw err;
    }
    ({ Item } = await leitura());
  }
  return { id: Item.usuario_id, usuario_id: Item.usuario_id, criado_em: Item.criado_em };
}

async function listarItens(carrinho_id) {
  const { Item } = await doc.send(new GetCommand({ TableName: T.carrinhos, Key: { usuario_id: carrinho_id } }));
  const entradas = Object.entries(Item?.itens ?? {}).map(([id, quantidade]) => [Number(id), quantidade]);
  if (entradas.length === 0) return [];

  const produtos = await buscarVarios(T.produtos, entradas.map(([id]) => id), 'id');
  const porId = new Map(produtos.map((p) => [p.id, p]));

  return entradas
    .filter(([id]) => porId.has(id))
    .sort((a, b) => a[0] - b[0])
    .map(([id, quantidade]) => {
      const p = porId.get(id);
      return {
        id,
        quantidade,
        produto_id: id,
        nome: p.nome,
        preco: p.preco,
        subtotal: Math.round(quantidade * p.preco * 100) / 100,
      };
    });
}

async function adicionarItem(carrinho_id, produto_id, quantidade) {
  const r = await doc.send(
    new UpdateCommand({
      TableName: T.carrinhos,
      Key: { usuario_id: carrinho_id },
      UpdateExpression: 'SET itens.#p = if_not_exists(itens.#p, :zero) + :q',
      ExpressionAttributeNames: { '#p': chaveItem(produto_id) },
      ExpressionAttributeValues: { ':zero': 0, ':q': Number(quantidade) },
      ReturnValues: 'UPDATED_NEW',
    })
  );
  const nova = Object.values(r.Attributes?.itens ?? {})[0];
  return { carrinho_id, produto_id: Number(produto_id), quantidade: nova };
}

async function atualizarQuantidade(carrinho_id, produto_id, quantidade) {
  try {
    await doc.send(
      new UpdateCommand({
        TableName: T.carrinhos,
        Key: { usuario_id: carrinho_id },
        UpdateExpression: 'SET itens.#p = :q',
        ConditionExpression: 'attribute_exists(itens.#p)',
        ExpressionAttributeNames: { '#p': chaveItem(produto_id) },
        ExpressionAttributeValues: { ':q': Number(quantidade) },
      })
    );
    return { id: Number(produto_id), carrinho_id, produto_id: Number(produto_id), quantidade: Number(quantidade) };
  } catch (err) {
    if (condicaoFalhou(err)) return undefined;
    throw err;
  }
}

async function removerItem(carrinho_id, produto_id) {
  try {
    await doc.send(
      new UpdateCommand({
        TableName: T.carrinhos,
        Key: { usuario_id: carrinho_id },
        UpdateExpression: 'REMOVE itens.#p',
        ConditionExpression: 'attribute_exists(itens.#p)',
        ExpressionAttributeNames: { '#p': chaveItem(produto_id) },
      })
    );
    return true;
  } catch (err) {
    if (condicaoFalhou(err)) return false;
    throw err;
  }
}

async function esvaziar(carrinho_id) {
  await doc.send(
    new UpdateCommand({
      TableName: T.carrinhos,
      Key: { usuario_id: carrinho_id },
      UpdateExpression: 'SET itens = :vazio',
      ExpressionAttributeValues: { ':vazio': {} },
    })
  );
}

module.exports = { obterOuCriarCarrinho, listarItens, adicionarItem, atualizarQuantidade, removerItem, esvaziar };
