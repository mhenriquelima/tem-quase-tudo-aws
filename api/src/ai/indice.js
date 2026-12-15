const produtos = require('../models/products');

const TTL_MS = 60_000;
let cache = { em: 0, itens: null };

async function carregarProdutos() {
  if (cache.itens && Date.now() - cache.em < TTL_MS) return cache.itens;
  const itens = (await produtos.listarComEmbedding()).filter((p) => Array.isArray(p.embedding) && p.embedding.length);
  cache = { em: Date.now(), itens };
  return itens;
}

function invalidarCache() {
  cache = { em: 0, itens: null };
}

module.exports = { carregarProdutos, invalidarCache };
