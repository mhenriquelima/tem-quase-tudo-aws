const test = require('node:test');
const assert = require('node:assert');
const { buscaSemantica } = require('../src/ai/busca');

const catalogo = [
  { id: 1, nome: 'Café em grãos', preco: 32.9, estoque: 10, categoria_id: 6, embedding: [1, 0, 0] },
  { id: 2, nome: 'Chá de camomila', preco: 12.9, estoque: 10, categoria_id: 6, embedding: [0.8, 0.6, 0] },
  { id: 3, nome: 'Mouse sem fio', preco: 79.9, estoque: 10, categoria_id: 1, embedding: [0, 0, 1] },
];

const deps = { gerarEmbedding: async () => [1, 0, 0], carregarProdutos: async () => catalogo };

test('busca semântica ordena por similaridade e não vaza o embedding', async () => {
  const r = await buscaSemantica('algo para beber de manhã', { limite: 2, deps });
  assert.deepStrictEqual(r.map((p) => p.id), [1, 2]);
  assert.ok(r[0].score > r[1].score);
  assert.strictEqual(r[0].embedding, undefined);
});

test('busca semântica filtra por categoria', async () => {
  const r = await buscaSemantica('qualquer coisa', { categoria_id: 1, deps });
  assert.deepStrictEqual(r.map((p) => p.id), [3]);
});
