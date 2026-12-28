const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const m = require('./metricas');
const casos = require('./casos.json');

test('métricas de ranking', () => {
  const nomes = ['A', 'B', 'C', 'D'];
  assert.strictEqual(m.hitAtK(nomes, ['C'], 2), 0);
  assert.strictEqual(m.hitAtK(nomes, ['C'], 3), 1);
  assert.strictEqual(m.reciprocalRank(nomes, ['B', 'C']), 0.5);
  assert.strictEqual(m.recallAtK(nomes, ['A', 'D'], 3), 0.5);
  assert.strictEqual(m.recallAtK([], ['A'], 5), 0);
});

test('comparação ignora acento e caixa', () => {
  assert.strictEqual(m.hitAtK(['cafe em graos'], ['Café em grãos'], 1), 1);
});

test('percentil e números novos', () => {
  assert.strictEqual(m.percentil([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 50), 5);
  assert.deepStrictEqual(m.numerosNovos('pacote de 250 g', 'pacote de 250 g com 24 horas'), ['24']);
});

test('avaliarResposta: recusa, esperado e revisão manual', () => {
  assert.strictEqual(m.avaliarResposta({ tipo: 'fora_de_escopo' }, 'Não tenho essa informação.').ok, true);
  assert.strictEqual(m.avaliarResposta({ tipo: 'fora_de_escopo' }, 'Chega em 3 dias.').ok, false);
  assert.strictEqual(m.avaliarResposta({ tipo: 'produto', esperado: ['199,90'] }, 'Custa R$ 199,90 [1]').ok, true);
  assert.strictEqual(m.avaliarResposta({ revisao_manual: true }, 'x').ok, null);
});

test('todos os produtos esperados existem no seed da loja', () => {
  const seed = fs.readFileSync(path.join(__dirname, '../api/src/handlers/seed.js'), 'utf8');
  for (const caso of casos.busca) {
    for (const nome of caso.relevantes) assert.ok(seed.includes(`['${nome}'`), `não está no seed: ${nome}`);
  }
});
