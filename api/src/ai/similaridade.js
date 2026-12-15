function produtoEscalar(a, b) {
  const n = Math.min(a.length, b.length);
  let soma = 0;
  for (let i = 0; i < n; i++) soma += a[i] * b[i];
  return soma;
}

function cosseno(a, b) {
  let ab = 0, aa = 0, bb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    ab += a[i] * b[i];
    aa += a[i] * a[i];
    bb += b[i] * b[i];
  }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

function topK(consulta, itens, k = 5, scoreMinimo = 0) {
  return itens
    .filter((it) => Array.isArray(it.embedding) && it.embedding.length)
    .map((it) => ({ item: it, score: cosseno(consulta, it.embedding) }))
    .filter((r) => r.score >= scoreMinimo)
    .sort((x, y) => y.score - x.score)
    .slice(0, k);
}

module.exports = { produtoEscalar, cosseno, topK };
