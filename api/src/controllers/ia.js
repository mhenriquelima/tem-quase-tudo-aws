const pModel = require('../models/products');
const cModel = require('../models/conhecimento');
const { publicarVarios, SOURCE_CATALOGO } = require('../events/publisher');
const { gerarEmbedding } = require('../ai/bedrock');
const { DOCUMENTOS } = require('../ai/conhecimento');
const { invalidarCache } = require('../ai/indice');
const { responder } = require('../ai/rag');

async function reindexar(req, res, next) {
  try {
    for (const d of DOCUMENTOS) {
      await cModel.salvar({ ...d, embedding: await gerarEmbedding(`${d.titulo}. ${d.texto}`) });
    }
    const itens = await pModel.listarComEmbedding();
    const enviados = await publicarVarios(
      'ProdutoCriado',
      itens.map((p) => ({ produto_id: p.id })),
      SOURCE_CATALOGO
    );
    invalidarCache();
    res.status(202).json({ documentos_indexados: DOCUMENTOS.length, produtos_enfileirados: enviados });
  } catch (err) {
    next(err);
  }
}

async function assistente(req, res, next) {
  try {
    const pergunta = typeof req.body?.pergunta === 'string' ? req.body.pergunta.trim() : '';
    if (pergunta.length < 3 || pergunta.length > 500) {
      return res.status(400).json({ erro: 'A pergunta deve ter de 3 a 500 caracteres' });
    }
    res.json(await responder({ pergunta, historico: req.body.historico }));
  } catch (err) {
    next(err);
  }
}

module.exports = { reindexar, assistente };
