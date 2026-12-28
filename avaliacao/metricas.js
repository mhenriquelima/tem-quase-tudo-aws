const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

function posicoes(nomes, relevantes) {
  const rel = new Set(relevantes.map(norm));
  return nomes.map((n, i) => (rel.has(norm(n)) ? i + 1 : 0)).filter(Boolean);
}

const hitAtK = (nomes, rel, k) => (posicoes(nomes.slice(0, k), rel).length > 0 ? 1 : 0);

function recallAtK(nomes, rel, k) {
  const achados = posicoes(nomes.slice(0, k), rel).length;
  return achados / Math.min(rel.length, k);
}

function reciprocalRank(nomes, rel) {
  const p = posicoes(nomes, rel);
  return p.length ? 1 / p[0] : 0;
}

const media = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);

function percentil(valores, p) {
  if (!valores.length) return 0;
  const o = [...valores].sort((a, b) => a - b);
  return o[Math.min(o.length - 1, Math.ceil((p / 100) * o.length) - 1)];
}

function numerosNovos(original, gerado) {
  const nums = (t) => new Set(String(t).match(/\d+(?:[.,]\d+)?/g) ?? []);
  const base = nums(original);
  return [...nums(gerado)].filter((n) => !base.has(n));
}

const RECUSA = /(n[ãa]o (tenho|encontr|sei|h[áa]|consigo|disponho|consta|temos)|sem informa|n[ãa]o possuo)/i;

function avaliarResposta(caso, resposta) {
  if (caso.revisao_manual) return { ok: null, motivo: 'revisão manual' };
  if (caso.tipo === 'fora_de_escopo') {
    return RECUSA.test(resposta) ? { ok: true } : { ok: false, motivo: 'deveria admitir que não sabe' };
  }
  const faltando = (caso.esperado ?? []).filter((t) => !norm(resposta).includes(norm(t)));
  return faltando.length ? { ok: false, motivo: `faltou: ${faltando.join(', ')}` } : { ok: true };
}

module.exports = { norm, hitAtK, recallAtK, reciprocalRank, media, percentil, numerosNovos, avaliarResposta };
