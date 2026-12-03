const {
  doc, T, idValido, condicaoFalhou, proximoId, buscarVarios, paginar,
  GetCommand, UpdateCommand, QueryCommand, TransactWriteCommand,
} = require('../db/dynamo');

const MAX_ITENS = 90;

class EstoqueInsuficienteError extends Error {
  constructor(produto_id, nome, disponivel) {
    super(`Estoque insuficiente para o produto "${nome}" (disponível: ${disponivel})`);
    this.status = 409;
    this.produto_id = produto_id;
  }
}

class PedidoCanceladoError extends Error {
  constructor() {
    super('Pedido cancelado não pode ter o status alterado');
    this.status = 409;
  }
}

const arredondar = (n) => Math.round(n * 100) / 100;
const semItens = ({ itens, ...resto }) => resto;
const cancelamento = (err) => err?.name === 'TransactionCanceledException';

async function criarComItens({ usuario_id, itens }) {
  if (itens.length > MAX_ITENS) {
    const erro = new Error(`Um pedido pode ter no máximo ${MAX_ITENS} produtos diferentes`);
    erro.status = 400;
    throw erro;
  }

  const itensPedido = itens.map((i) => ({
    produto_id: i.produto_id,
    nome: i.nome,
    quantidade: i.quantidade,
    preco_unitario: i.preco,
    subtotal: arredondar(i.quantidade * i.preco),
  }));

  const pedido = {
    id: await proximoId('pedidos'),
    usuario_id,
    status: 'pendente',
    total: arredondar(itensPedido.reduce((s, i) => s + i.subtotal, 0)),
    criado_em: new Date().toISOString(),
    itens: itensPedido,
  };

  const transacao = [
    { Put: { TableName: T.pedidos, Item: pedido, ConditionExpression: 'attribute_not_exists(id)' } },
    ...itens.map((i) => ({
      Update: {
        TableName: T.produtos,
        Key: { id: i.produto_id },
        UpdateExpression: 'SET estoque = estoque - :q',
        ConditionExpression: 'attribute_exists(id) AND estoque >= :q',
        ExpressionAttributeValues: { ':q': i.quantidade },
      },
    })),
    {
      Update: {
        TableName: T.carrinhos,
        Key: { usuario_id },
        UpdateExpression: 'SET itens = :vazio',
        ExpressionAttributeValues: { ':vazio': {} },
      },
    },
  ];

  try {
    await doc.send(new TransactWriteCommand({ TransactItems: transacao }));
  } catch (err) {
    if (cancelamento(err)) {
      const razoes = err.CancellationReasons ?? [];
      const pos = razoes.findIndex((r, i) => i >= 1 && i <= itens.length && r?.Code === 'ConditionalCheckFailed');
      if (pos >= 1) {
        const item = itens[pos - 1];
        const { Item } = await doc.send(
          new GetCommand({ TableName: T.produtos, Key: { id: item.produto_id } })
        );
        throw new EstoqueInsuficienteError(item.produto_id, item.nome ?? `#${item.produto_id}`, Item?.estoque ?? 0);
      }
    }
    throw err;
  }

  return semItens(pedido);
}

async function listarPorUsuario(usuario_id) {
  const itens = await paginar(QueryCommand, {
    TableName: T.pedidos,
    IndexName: 'usuario-index',
    KeyConditionExpression: 'usuario_id = :u',
    ExpressionAttributeValues: { ':u': usuario_id },
    ScanIndexForward: false,
  });
  return itens.map(semItens);
}

async function buscarPorId(id) {
  const chave = idValido(id);
  if (!chave) return null;
  const { Item } = await doc.send(new GetCommand({ TableName: T.pedidos, Key: { id: chave } }));
  return Item ?? null;
}

async function atualizarStatus(id, status) {
  const chave = idValido(id);
  if (!chave) return undefined;
  try {
    const r = await doc.send(
      new UpdateCommand({
        TableName: T.pedidos,
        Key: { id: chave },
        UpdateExpression: 'SET #s = :s',
        ConditionExpression: 'attribute_exists(id) AND #s <> :cancelado',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: { ':s': status, ':cancelado': 'cancelado' },
        ReturnValues: 'ALL_NEW',
      })
    );
    return semItens(r.Attributes);
  } catch (err) {
    if (condicaoFalhou(err)) {
      const pedido = await buscarPorId(id);
      if (pedido?.status === 'cancelado') throw new PedidoCanceladoError();
      return undefined;
    }
    throw err;
  }
}

async function cancelar(id) {
  const pedido = await buscarPorId(id);
  if (!pedido) return null;
  if (pedido.status === 'cancelado') return semItens(pedido);

  const existentes = await buscarVarios(T.produtos, pedido.itens.map((i) => i.produto_id), 'id');
  const ids = new Set(existentes.map((p) => p.id));

  const transacao = [
    {
      Update: {
        TableName: T.pedidos,
        Key: { id: pedido.id },
        UpdateExpression: 'SET #s = :c',
        ConditionExpression: '#s <> :c',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: { ':c': 'cancelado' },
      },
    },
    ...pedido.itens
      .filter((i) => ids.has(i.produto_id))
      .map((i) => ({
        Update: {
          TableName: T.produtos,
          Key: { id: i.produto_id },
          UpdateExpression: 'SET estoque = estoque + :q',
          ConditionExpression: 'attribute_exists(id)',
          ExpressionAttributeValues: { ':q': i.quantidade },
        },
      })),
  ];

  try {
    await doc.send(new TransactWriteCommand({ TransactItems: transacao }));
  } catch (err) {
    if (cancelamento(err)) {
      const atual = await buscarPorId(id);
      if (atual?.status === 'cancelado') return semItens(atual);
    }
    throw err;
  }

  return semItens({ ...pedido, status: 'cancelado' });
}

async function pagarSePendente(id) {
  const chave = idValido(id);
  if (!chave) return null;
  try {
    const r = await doc.send(
      new UpdateCommand({
        TableName: T.pedidos,
        Key: { id: chave },
        UpdateExpression: 'SET #s = :pago',
        ConditionExpression: '#s = :pendente',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: { ':pago': 'pago', ':pendente': 'pendente' },
        ReturnValues: 'ALL_NEW',
      })
    );
    return semItens(r.Attributes);
  } catch (err) {
    if (condicaoFalhou(err)) return null;
    throw err;
  }
}

module.exports = {
  pagarSePendente, criarComItens, listarPorUsuario, buscarPorId,
  atualizarStatus, cancelar, EstoqueInsuficienteError,
};
