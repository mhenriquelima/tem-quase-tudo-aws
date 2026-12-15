const {
  doc, T, idValido, condicaoFalhou, proximoId, scanTudo,
  GetCommand, PutCommand, UpdateCommand, DeleteCommand,
} = require('../db/dynamo');

const CONVERSORES = {
  nome: (v) => v,
  descricao: (v) => v,
  preco: Number,
  estoque: Number,
  categoria_id: Number,
};

function normalizar(item) {
  if (!item) return undefined;
  return {
    id: item.id,
    nome: item.nome,
    descricao: item.descricao ?? null,
    preco: item.preco,
    estoque: item.estoque,
    categoria_id: item.categoria_id ?? null,
    criado_em: item.criado_em,
    ia: item.ia ?? null,
    ia_em: item.ia_em ?? null,
  };
}

async function listarTodos({ pagina = 1, limite = 10, busca, categoria_id } = {}) {
  const page = Number(pagina) > 0 ? Number(pagina) : 1;
  const limit = Number(limite) > 0 ? Number(limite) : 10;

  let itens = await scanTudo(T.produtos);

  if (busca) {
    const termo = busca.toLowerCase();
    itens = itens.filter((p) => p.nome.toLowerCase().includes(termo));
  }
  if (categoria_id) {
    itens = itens.filter((p) => p.categoria_id === Number(categoria_id));
  }

  itens.sort((a, b) => a.id - b.id);

  const total = itens.length;
  const inicio = (page - 1) * limit;

  return {
    itens: itens.slice(inicio, inicio + limit).map(normalizar),
    pagina: page,
    limite: limit,
    total,
    totalPaginas: Math.ceil(total / limit) || 1,
  };
}

async function buscarPorId(id) {
  const chave = idValido(id);
  if (!chave) return undefined;
  const { Item } = await doc.send(new GetCommand({ TableName: T.produtos, Key: { id: chave } }));
  return normalizar(Item);
}

async function criar({ nome, descricao, preco, estoque, categoria_id }) {
  const produto = {
    id: await proximoId('produtos'),
    nome,
    descricao: descricao ?? null,
    preco: Number(preco),
    estoque: Number(estoque ?? 0),
    criado_em: new Date().toISOString(),
  };
  if (categoria_id !== undefined && categoria_id !== null && categoria_id !== '') {
    produto.categoria_id = Number(categoria_id);
  }
  await doc.send(new PutCommand({ TableName: T.produtos, Item: produto }));
  return normalizar(produto);
}

async function atualizar(id, campos) {
  const chave = idValido(id);
  if (!chave) return undefined;

  const dados = Object.entries(campos || {}).filter(
    ([campo, valor]) => campo in CONVERSORES && valor !== undefined
  );
  if (dados.length === 0) return buscarPorId(chave);

  const sets = [];
  const removes = [];
  const nomes = {};
  const valores = {};

  dados.forEach(([campo, valor], i) => {
    nomes[`#c${i}`] = campo;
    if (campo === 'categoria_id' && (valor === null || valor === '')) {
      removes.push(`#c${i}`);
      return;
    }
    valores[`:v${i}`] = valor === null ? null : CONVERSORES[campo](valor);
    sets.push(`#c${i} = :v${i}`);
  });

  const expressao = [
    sets.length ? `SET ${sets.join(', ')}` : '',
    removes.length ? `REMOVE ${removes.join(', ')}` : '',
  ].filter(Boolean).join(' ');

  try {
    const r = await doc.send(
      new UpdateCommand({
        TableName: T.produtos,
        Key: { id: chave },
        UpdateExpression: expressao,
        ConditionExpression: 'attribute_exists(id)',
        ExpressionAttributeNames: nomes,
        ...(Object.keys(valores).length ? { ExpressionAttributeValues: valores } : {}),
        ReturnValues: 'ALL_NEW',
      })
    );
    return normalizar(r.Attributes);
  } catch (err) {
    if (condicaoFalhou(err)) return undefined;
    throw err;
  }
}

async function remover(id) {
  const chave = idValido(id);
  if (!chave) return false;
  const r = await doc.send(
    new DeleteCommand({ TableName: T.produtos, Key: { id: chave }, ReturnValues: 'ALL_OLD' })
  );
  return Boolean(r.Attributes);
}

async function salvarEnriquecimento(id, { ia, embedding }) {
  const chave = idValido(id);
  if (!chave) return false;
  try {
    await doc.send(
      new UpdateCommand({
        TableName: T.produtos,
        Key: { id: chave },
        UpdateExpression: 'SET ia = :ia, embedding = :e, ia_em = :t',
        ConditionExpression: 'attribute_exists(id)',
        ExpressionAttributeValues: { ':ia': ia, ':e': embedding, ':t': new Date().toISOString() },
      })
    );
    return true;
  } catch (err) {
    if (condicaoFalhou(err)) return false;
    throw err;
  }
}

async function listarComEmbedding() {
  return scanTudo(T.produtos);
}

module.exports = { listarTodos, buscarPorId, criar, atualizar, remover, salvarEnriquecimento, listarComEmbedding, normalizar };
