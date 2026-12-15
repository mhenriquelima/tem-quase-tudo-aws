function extrairJson(texto) {
  const limpo = String(texto).replace(/```(?:json)?/gi, '').trim();
  const inicio = limpo.indexOf('{');
  const fim = limpo.lastIndexOf('}');
  if (inicio === -1 || fim <= inicio) throw new Error('Resposta do modelo sem JSON');
  return JSON.parse(limpo.slice(inicio, fim + 1));
}

module.exports = { extrairJson };
