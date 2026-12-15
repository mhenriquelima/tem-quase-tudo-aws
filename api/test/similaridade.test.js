const test = require('node:test');
const assert = require('node:assert');
const { cosseno, topK } = require('../src/ai/similaridade');
const { extrairJson } = require('../src/ai/json');

test('cosseno de vetores iguais é 1 e de ortogonais é 0', () => {
  assert.ok(Math.abs(cosseno([1, 2, 3], [1, 2, 3]) - 1) < 1e-9);
  assert.strictEqual(cosseno([1, 0], [0, 1]), 0);
  assert.strictEqual(cosseno([0, 0], [1, 1]), 0);
});

test('topK ordena por similaridade e ignora itens sem embedding', () => {
  const itens = [
    { id: 'a', embedding: [1, 0] },
    { id: 'b', embedding: [0.9, 0.1] },
    { id: 'c', embedding: [0, 1] },
    { id: 'd' },
  ];
  const r = topK([1, 0], itens, 2);
  assert.deepStrictEqual(r.map((x) => x.item.id), ['a', 'b']);
});

test('topK respeita o score mínimo', () => {
  const r = topK([1, 0], [{ id: 'a', embedding: [0, 1] }], 5, 0.5);
  assert.strictEqual(r.length, 0);
});

test('extrairJson aceita cerca de markdown e texto em volta', () => {
  assert.deepStrictEqual(extrairJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepStrictEqual(extrairJson('Claro! {"a":[1,2]} pronto'), { a: [1, 2] });
  assert.throws(() => extrairJson('sem json'));
});
