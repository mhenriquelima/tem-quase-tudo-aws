const { doc, T, scanTudo, PutCommand } = require('../db/dynamo');

async function listar() {
  return scanTudo(T.conhecimento);
}

async function salvar({ id, titulo, texto, embedding }) {
  const item = { id, titulo, texto, embedding, atualizado_em: new Date().toISOString() };
  await doc.send(new PutCommand({ TableName: T.conhecimento, Item: item }));
  return item;
}

module.exports = { listar, salvar };
