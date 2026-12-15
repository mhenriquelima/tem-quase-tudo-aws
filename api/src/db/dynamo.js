require('dotenv').config();
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  ScanCommand,
  BatchGetCommand,
  TransactWriteCommand,
} = require('@aws-sdk/lib-dynamodb');

const endpoint = process.env.DYNAMODB_ENDPOINT;

const base = new DynamoDBClient(
  endpoint
    ? {
        endpoint,
        region: process.env.AWS_REGION || 'us-east-1',
        credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
      }
    : {}
);

const doc = DynamoDBDocumentClient.from(base, {
  marshallOptions: { removeUndefinedValues: true },
});

const T = {
  usuarios: process.env.TBL_USUARIOS || 'tqt-usuarios',
  categorias: process.env.TBL_CATEGORIAS || 'tqt-categorias',
  produtos: process.env.TBL_PRODUTOS || 'tqt-produtos',
  carrinhos: process.env.TBL_CARRINHOS || 'tqt-carrinhos',
  pedidos: process.env.TBL_PEDIDOS || 'tqt-pedidos',
  contadores: process.env.TBL_CONTADORES || 'tqt-contadores',
  conhecimento: process.env.TBL_CONHECIMENTO || 'tqt-conhecimento',
};

function idValido(valor) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function condicaoFalhou(err) {
  return err?.name === 'ConditionalCheckFailedException';
}

async function proximoId(nome) {
  const r = await doc.send(
    new UpdateCommand({
      TableName: T.contadores,
      Key: { nome },
      UpdateExpression: 'ADD valor :um',
      ExpressionAttributeValues: { ':um': 1 },
      ReturnValues: 'UPDATED_NEW',
    })
  );
  return r.Attributes.valor;
}

async function paginar(Comando, params) {
  const itens = [];
  let chave;
  do {
    const r = await doc.send(new Comando({ ...params, ExclusiveStartKey: chave }));
    itens.push(...(r.Items ?? []));
    chave = r.LastEvaluatedKey;
  } while (chave);
  return itens;
}

const scanTudo = (TableName) => paginar(ScanCommand, { TableName });

async function buscarVarios(TableName, chaves, campo) {
  const unicas = [...new Set(chaves)];
  const itens = [];
  for (let i = 0; i < unicas.length; i += 100) {
    const lote = unicas.slice(i, i + 100);
    let pendentes = { [TableName]: { Keys: lote.map((v) => ({ [campo]: v })) } };
    while (pendentes && Object.keys(pendentes).length) {
      const r = await doc.send(new BatchGetCommand({ RequestItems: pendentes }));
      itens.push(...(r.Responses?.[TableName] ?? []));
      pendentes = r.UnprocessedKeys && Object.keys(r.UnprocessedKeys).length ? r.UnprocessedKeys : null;
    }
  }
  return itens;
}

module.exports = {
  doc,
  T,
  idValido,
  condicaoFalhou,
  proximoId,
  paginar,
  scanTudo,
  buscarVarios,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  ScanCommand,
  TransactWriteCommand,
};
