const produtos = require('../models/products');
const categorias = require('../models/categorias');
const { enriquecerProduto } = require('../ai/enriquecer');
const { publicar, SOURCE_CATALOGO } = require('../events/publisher');

exports.handler = async (event) => {
  const falhas = [];

  for (const record of event.Records) {
    try {
      const { detail } = JSON.parse(record.body);
      const produto = await produtos.buscarPorId(detail.produto_id);
      if (!produto) continue;

      const categoria = produto.categoria_id ? await categorias.buscarPorId(produto.categoria_id) : null;
      const resultado = await enriquecerProduto(produto, categoria?.nome);
      await produtos.salvarEnriquecimento(produto.id, resultado);
      await publicar('ProdutoEnriquecido', { produto_id: produto.id }, SOURCE_CATALOGO);
    } catch (err) {
      console.error('Erro ao enriquecer produto', record.messageId, err);
      falhas.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures: falhas };
};
