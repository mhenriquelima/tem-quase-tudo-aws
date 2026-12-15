const test = require('node:test');
const assert = require('node:assert');
const { enriquecerProduto, normalizarSaida } = require('../src/ai/enriquecer');

const produto = { id: 1, nome: 'Café em grãos', descricao: 'Café torrado de origem brasileira, pacote de 250 g' };

test('enriquecerProduto monta o resultado e gera embedding do texto enriquecido', async () => {
  let textoEmbedding = '';
  const deps = {
    gerarTexto: async () =>
      '```json\n{"descricao":"Café torrado brasileiro.","tags":["Café","Grãos"],"usos":["Café coado"],"publico":"Quem gosta de café"}\n```',
    gerarEmbedding: async (t) => {
      textoEmbedding = t;
      return [0.1, 0.2];
    },
  };
  const r = await enriquecerProduto(produto, 'Alimentos e bebidas', deps);
  assert.deepStrictEqual(r.ia.tags, ['café', 'grãos']);
  assert.deepStrictEqual(r.embedding, [0.1, 0.2]);
  assert.match(textoEmbedding, /Café em grãos/);
  assert.match(textoEmbedding, /Quem gosta de café/);
});

test('saída incompleta do modelo é rejeitada (a mensagem volta para a fila)', async () => {
  assert.throws(() => normalizarSaida({ descricao: '', tags: [] }));
  const deps = { gerarTexto: async () => 'não sei', gerarEmbedding: async () => [] };
  await assert.rejects(enriquecerProduto(produto, 'X', deps));
});
