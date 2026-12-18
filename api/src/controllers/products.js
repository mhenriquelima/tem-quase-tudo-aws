const pModel = require ('../models/products');
const { publicar, SOURCE_CATALOGO } = require('../events/publisher');
const { buscaSemantica } = require('../ai/busca');

const CAMPOS_SEMANTICOS = ['nome', 'descricao', 'categoria_id'];

async function avisarAlteracao(produto, campos) {
  await publicar('ProdutoAlterado', { produto_id: produto.id }, SOURCE_CATALOGO);
  if (CAMPOS_SEMANTICOS.some((c) => campos?.[c] !== undefined)) {
    await publicar('ProdutoAtualizado', { produto_id: produto.id }, SOURCE_CATALOGO);
  }
}

async function index(req, res, next) {
    try {
        const pagina = Number.parseInt(req.query.page ?? '1', 10) || 1;
        const limite = Number.parseInt(req.query.limit ?? '10', 10) || 10;
        const busca = req.query.busca?.trim() || undefined;
        const categoria_id = Number.parseInt(req.query.categoria_id, 10) || undefined;
        const produtos = await pModel.listarTodos({ pagina, limite, busca, categoria_id });
        res.json(produtos)
    } catch (err) {
        next(err);
    }
};

async function semantica(req, res, next) {
    try {
        const q = req.query.q?.trim();
        if (!q || q.length < 2 || q.length > 200) {
            return res.status(400).json({ erro: 'Informe q com 2 a 200 caracteres' });
        }
        const limite = Math.min(Number.parseInt(req.query.limit ?? '12', 10) || 12, 30);
        const categoria_id = Number.parseInt(req.query.categoria_id, 10) || undefined;
        const itens = await buscaSemantica(q, { limite, categoria_id });
        res.json({ consulta: q, itens });
    } catch (err) {
        next(err);
    }
};

async function show(req, res, next) {
    try {
        const produto = await pModel.buscarPorId(req.params.id);
        if (!produto)
            return res.status(404).json({erro: 'Produto não encontrado'});
        res.json(produto);
    } catch (err) {
        next(err);
    }
};

async function store(req, res, next) {
  try {
    const novoProduto = await pModel.criar(req.body);
    await publicar('ProdutoCriado', { produto_id: novoProduto.id }, SOURCE_CATALOGO);
    res.status(201).json(novoProduto);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const produtoAtualizado = await pModel.atualizar(req.params.id, req.body);
    if (!produtoAtualizado) return res.status(404).json({ erro: 'Produto não encontrado' });
    await avisarAlteracao(produtoAtualizado, req.body);
    res.json(produtoAtualizado);
  } catch (err) {
    next(err);
  }
};

async function patch(req, res, next) {
  try {
    const produtoAtualizado = await pModel.atualizar(req.params.id, req.body);
    if (!produtoAtualizado) return res.status(404).json({ erro: 'Produto não encontrado' });
    await avisarAlteracao(produtoAtualizado, req.body);
    res.json(produtoAtualizado);
  } catch (err) {
    next(err);
  }
}

async function destroy(req, res, next) {
  try {
    const removido = await pModel.remover(req.params.id);
    if (!removido) return res.status(404).json({ erro: 'Produto não encontrado' });
    await publicar('ProdutoRemovido', { produto_id: Number(req.params.id) }, SOURCE_CATALOGO);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

module.exports = { index, semantica, show, store, update, patch, destroy };