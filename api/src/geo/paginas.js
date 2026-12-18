const NOME_LOJA = 'Tem Quase Tudo';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const jsonSeguro = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');
const brl = (v) => `R$ ${Number(v).toFixed(2).replace('.', ',')}`;
const curto = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

const urlPagina = (base, id) => `${base}/p/${id}.html`;
const urlLoja = (base, id) => `${base}/#/produtos/${id}`;

function textoDescricao(p) {
  return [p.descricao, p.ia?.descricao].filter(Boolean).join(' ');
}

function jsonLdProduto(p, categoria, base) {
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nome,
    description: textoDescricao(p) || p.nome,
    sku: String(p.id),
    url: urlPagina(base, p.id),
    offers: {
      '@type': 'Offer',
      price: Number(p.preco).toFixed(2),
      priceCurrency: 'BRL',
      itemCondition: 'https://schema.org/NewCondition',
      availability: p.estoque > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: urlLoja(base, p.id),
      seller: { '@type': 'Organization', name: NOME_LOJA },
    },
  };
  if (categoria) ld.category = categoria;
  if (p.ia?.tags?.length) ld.keywords = p.ia.tags.join(', ');
  if (p.ia?.publico) ld.audience = { '@type': 'Audience', audienceType: p.ia.publico };
  return ld;
}

function paginaProduto(p, categoria, base) {
  const descricaoMeta = curto(p.ia?.descricao || p.descricao || p.nome, 160);
  const disponivel = p.estoque > 0;
  const usos = p.ia?.usos?.length
    ? `<h2>Bons usos</h2><ul>${p.ia.usos.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>`
    : '';
  const publico = p.ia?.publico ? `<p><strong>Para quem:</strong> ${esc(p.ia.publico)}</p>` : '';
  const tags = p.ia?.tags?.length ? `<p><strong>Palavras-chave:</strong> ${esc(p.ia.tags.join(', '))}</p>` : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.nome)} | ${NOME_LOJA}</title>
<meta name="description" content="${esc(descricaoMeta)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${esc(urlPagina(base, p.id))}">
<meta property="og:type" content="product">
<meta property="og:title" content="${esc(p.nome)}">
<meta property="og:description" content="${esc(descricaoMeta)}">
<meta property="og:url" content="${esc(urlPagina(base, p.id))}">
<meta property="product:price:amount" content="${Number(p.preco).toFixed(2)}">
<meta property="product:price:currency" content="BRL">
<script type="application/ld+json">${jsonSeguro(jsonLdProduto(p, categoria, base))}</script>
</head>
<body>
<header><a href="${esc(base)}/">${NOME_LOJA}</a>${categoria ? ` &rsaquo; ${esc(categoria)}` : ''}</header>
<main>
<article>
<h1>${esc(p.nome)}</h1>
<p><strong>Preço:</strong> ${brl(p.preco)}</p>
<p><strong>Disponibilidade:</strong> ${disponivel ? 'Disponível' : 'Esgotado'}</p>
${p.descricao ? `<p>${esc(p.descricao)}</p>` : ''}
${p.ia?.descricao ? `<p>${esc(p.ia.descricao)}</p>` : ''}
${publico}
${usos}
${tags}
<p><a href="${esc(urlLoja(base, p.id))}">Ver e comprar na loja</a></p>
</article>
</main>
</body>
</html>
`;
}

function sitemap(produtos, base) {
  const itens = produtos.map((p) => {
    const data = String(p.ia_em ?? p.criado_em ?? '').slice(0, 10);
    return `<url><loc>${esc(urlPagina(base, p.id))}</loc>${data ? `<lastmod>${data}</lastmod>` : ''}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${esc(base)}/</loc></url>
${itens.join('\n')}
</urlset>
`;
}

function llmsTxt(produtos, categoriasPorId, base) {
  const grupos = new Map();
  for (const p of produtos) {
    const nome = categoriasPorId.get(p.categoria_id) ?? 'Outros';
    if (!grupos.has(nome)) grupos.set(nome, []);
    grupos.get(nome).push(p);
  }
  const secoes = [...grupos.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
    .map(([nome, lista]) => {
      const linhas = lista
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        .map((p) => {
          const desc = curto(p.ia?.descricao || p.descricao || '', 110);
          return `- [${p.nome}](${urlPagina(base, p.id)}): ${desc ? `${desc} ` : ''}${brl(p.preco)}${p.estoque > 0 ? '' : ' (esgotado)'}`;
        });
      return `## ${nome}\n\n${linhas.join('\n')}`;
    });

  return `# ${NOME_LOJA}

> Loja online brasileira de uso geral, com produtos de eletrônicos, casa, livros, papelaria, cozinha, moda, calçados, beleza, saúde, esportes e brinquedos. Preços em reais (BRL). Cada produto tem uma página própria com dados estruturados (schema.org/Product).

Para comprar, abra a página do produto e siga o link para a loja. O pagamento da loja é uma simulação de demonstração.

${secoes.join('\n\n')}

## Informações

- [Mapa do site](${base}/sitemap.xml)
`;
}

function robotsTxt(base) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`;
}

module.exports = { paginaProduto, jsonLdProduto, sitemap, llmsTxt, robotsTxt, esc };
