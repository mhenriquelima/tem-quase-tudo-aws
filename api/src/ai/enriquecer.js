const bedrock = require('./bedrock');
const { extrairJson } = require('./json');

const SYSTEM = `Você enriquece o catálogo de uma loja online brasileira.
Receberá nome, categoria e descrição de um produto e deve responder SOMENTE com um JSON válido, sem texto antes ou depois.
Regras:
- Escreva em português do Brasil.
- Use apenas informações presentes nos dados. NÃO invente medidas, potência, material, marca, garantia ou qualquer especificação técnica.
- Se algo não estiver nos dados, omita ou use termos genéricos.
Formato:
{"descricao":"2 a 3 frases atraentes","tags":["5 a 8 palavras-chave de busca, minúsculas"],"usos":["2 a 4 situações de uso ou presentes"],"publico":"para quem o produto serve, em uma frase curta"}`;

function normalizarSaida(bruto) {
  const lista = (v, max) =>
    (Array.isArray(v) ? v : [])
      .map((x) => String(x).trim())
      .filter(Boolean)
      .slice(0, max);
  const ia = {
    descricao: String(bruto.descricao ?? '').trim().slice(0, 600),
    tags: lista(bruto.tags, 8).map((t) => t.toLowerCase()),
    usos: lista(bruto.usos, 4),
    publico: String(bruto.publico ?? '').trim().slice(0, 200),
  };
  if (!ia.descricao || ia.tags.length === 0) throw new Error('Enriquecimento incompleto');
  return ia;
}

function textoParaEmbedding(produto, categoriaNome, ia) {
  return [
    produto.nome,
    categoriaNome,
    produto.descricao,
    ia.descricao,
    ia.tags.join(', '),
    ia.usos.join('; '),
    ia.publico,
  ]
    .filter(Boolean)
    .join('. ');
}

async function enriquecerProduto(produto, categoriaNome, deps = bedrock) {
  const entrada = `Nome: ${produto.nome}\nCategoria: ${categoriaNome ?? 'sem categoria'}\nDescrição: ${produto.descricao ?? '(sem descrição)'}`;
  const resposta = await deps.gerarTexto({
    system: SYSTEM,
    mensagens: [{ role: 'user', content: entrada }],
    maxTokens: 500,
    temperatura: 0.3,
  });
  const ia = normalizarSaida(extrairJson(resposta));
  const embedding = await deps.gerarEmbedding(textoParaEmbedding(produto, categoriaNome, ia));
  return { ia, embedding };
}

module.exports = { enriquecerProduto, textoParaEmbedding, normalizarSaida };
