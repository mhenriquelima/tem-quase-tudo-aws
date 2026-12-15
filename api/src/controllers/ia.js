const pModel = require('../models/products');
const { publicarVarios, SOURCE_CATALOGO } = require('../events/publisher');

async function reindexar(req, res, next) {
  try {
    const itens = await pModel.listarComEmbedding();
    const enviados = await publicarVarios(
      'ProdutoCriado',
      itens.map((p) => ({ produto_id: p.id })),
      SOURCE_CATALOGO
    );
    res.status(202).json({ produtos_enfileirados: enviados });
  } catch (err) {
    next(err);
  }
}

module.exports = { reindexar };
