const bedrock = require('./bedrock');
const { topK } = require('./similaridade');
const { carregarProdutos } = require('./indice');
const { normalizar } = require('../models/products');

const SCORE_MINIMO = Number(process.env.BUSCA_SCORE_MINIMO || 0);

async function buscaSemantica(consulta, { limite = 12, categoria_id, deps = {} } = {}) {
  const embed = deps.gerarEmbedding ?? bedrock.gerarEmbedding;
  const carregar = deps.carregarProdutos ?? carregarProdutos;

  const vetor = await embed(consulta);
  let candidatos = await carregar();
  if (categoria_id) candidatos = candidatos.filter((p) => p.categoria_id === Number(categoria_id));

  return topK(vetor, candidatos, limite, SCORE_MINIMO).map(({ item, score }) => ({
    ...normalizar(item),
    score: Number(score.toFixed(4)),
  }));
}

module.exports = { buscaSemantica };
