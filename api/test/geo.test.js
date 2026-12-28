const test = require('node:test');
const assert = require('node:assert');
const { paginaProduto, sitemap, llmsTxt, robotsTxt } = require('../src/geo/paginas');

const BASE = 'https://loja.example.net';
const produto = {
  id: 7, nome: 'Café "Premium" <b>', descricao: 'Café torrado & moído', preco: 32.9, estoque: 3, categoria_id: 6,
  criado_em: '2026-12-01T10:00:00Z',
  ia: { descricao: 'Café brasileiro encorpado.', tags: ['café', 'grãos'], usos: ['coar'], publico: 'quem gosta de café', },
  ia_em: '2026-12-10T10:00:00Z',
};

function jsonLd(html) {
  const m = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
  return JSON.parse(m[1]);
}

test('página do produto tem JSON-LD válido com preço, moeda e disponibilidade', () => {
  const ld = jsonLd(paginaProduto(produto, 'Alimentos', BASE));
  assert.strictEqual(ld['@type'], 'Product');
  assert.strictEqual(ld.offers.price, '32.90');
  assert.strictEqual(ld.offers.priceCurrency, 'BRL');
  assert.match(ld.offers.availability, /InStock/);
  assert.strictEqual(ld.url, `${BASE}/p/7.html`);
  assert.strictEqual(ld.keywords, 'café, grãos');
});

test('produto sem estoque aparece como OutOfStock', () => {
  const ld = jsonLd(paginaProduto({ ...produto, estoque: 0 }, null, BASE));
  assert.match(ld.offers.availability, /OutOfStock/);
});

test('conteúdo do produto é escapado no HTML e no JSON-LD', () => {
  const html = paginaProduto({ ...produto, nome: '</script><script>alert(1)</script>' }, null, BASE);
  assert.ok(!html.includes('<script>alert(1)'));
  assert.doesNotThrow(() => jsonLd(html));
  assert.match(paginaProduto(produto, null, BASE), /Café &quot;Premium&quot; &lt;b&gt;/);
});

test('página funciona sem enriquecimento (Bedrock indisponível)', () => {
  const html = paginaProduto({ ...produto, ia: null, ia_em: null }, 'Alimentos', BASE);
  assert.match(html, /<h1>/);
  assert.strictEqual(jsonLd(html).description, 'Café torrado & moído');
});

test('sitemap lista a home e cada produto com lastmod', () => {
  const xml = sitemap([produto], BASE);
  assert.match(xml, new RegExp(`<loc>${BASE}/</loc>`));
  assert.match(xml, /<loc>https:\/\/loja\.example\.net\/p\/7\.html<\/loc><lastmod>2026-12-10<\/lastmod>/);
});

test('llms.txt agrupa por categoria e marca esgotados', () => {
  const txt = llmsTxt([produto, { ...produto, id: 8, nome: 'Chá', estoque: 0 }], new Map([[6, 'Alimentos']]), BASE);
  assert.match(txt, /^# Tem Quase Tudo/);
  assert.match(txt, /## Alimentos/);
  assert.match(txt, /\[Chá\]\(https:\/\/loja\.example\.net\/p\/8\.html\).*\(esgotado\)/);
});

test('robots.txt aponta para o sitemap', () => {
  assert.match(robotsTxt(BASE), /Sitemap: https:\/\/loja\.example\.net\/sitemap\.xml/);
});
