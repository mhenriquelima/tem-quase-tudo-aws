const produtos = require('../models/products');
const categorias = require('../models/categorias');
const conhecimento = require('../models/conhecimento');

const TTL_MS = 60_000;
const caches = new Map();

async function comCache(chave, carregar) {
  const c = caches.get(chave);
  if (c && Date.now() - c.em < TTL_MS) return c.valor;
  const valor = await carregar();
  caches.set(chave, { em: Date.now(), valor });
  return valor;
}

const comVetor = (itens) => itens.filter((i) => Array.isArray(i.embedding) && i.embedding.length);

const carregarProdutos = () => comCache('produtos', async () => comVetor(await produtos.listarComEmbedding()));
const carregarConhecimento = () => comCache('conhecimento', async () => comVetor(await conhecimento.listar()));
const carregarCategorias = () => comCache('categorias', () => categorias.listarTodas());

function invalidarCache() {
  caches.clear();
}

module.exports = { carregarProdutos, carregarConhecimento, carregarCategorias, invalidarCache };
