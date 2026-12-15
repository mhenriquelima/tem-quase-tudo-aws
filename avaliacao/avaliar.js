const fs = require('node:fs');
const path = require('node:path');
const m = require('./metricas');
const casos = require('./casos.json');

const API = (process.env.API_URL || process.argv[2] || '').replace(/\/$/, '');
if (!API) {
  console.error('Uso: API_URL=https://<id>.execute-api.us-east-1.amazonaws.com/api node avaliacao/avaliar.js');
  process.exit(1);
}

const K = 5;
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const f2 = (n) => Number(n).toFixed(2);

async function http(metodo, rota, corpo) {
  const ini = Date.now();
  const r = await fetch(`${API}${rota}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${metodo} ${rota} -> ${r.status} ${JSON.stringify(dados)}`);
  return { dados, ms: Date.now() - ini };
}

async function catalogo() {
  const itens = [];
  for (let pagina = 1; ; pagina++) {
    const { dados } = await http('GET', `/produtos?page=${pagina}&limit=100`);
    itens.push(...dados.itens);
    if (pagina >= dados.totalPaginas) return itens;
  }
}

function avaliarEnriquecimento(produtos) {
  const com = produtos.filter((p) => p.ia);
  const suspeitos = com
    .map((p) => ({
      produto: p.nome,
      numeros: m.numerosNovos(`${p.nome} ${p.descricao ?? ''}`, [p.ia.descricao, ...(p.ia.usos ?? []), p.ia.publico].join(' ')),
    }))
    .filter((x) => x.numeros.length);
  return {
    total: produtos.length,
    enriquecidos: com.length,
    cobertura: produtos.length ? com.length / produtos.length : 0,
    tags_media: m.media(com.map((p) => p.ia.tags.length)),
    suspeitos_de_invencao: suspeitos,
  };
}

async function avaliarBusca() {
  const linhas = [];
  const scoresRelevantes = [];
  const scoresOutros = [];

  for (const c of casos.busca) {
    const kw = await http('GET', `/produtos?busca=${encodeURIComponent(c.consulta)}&limit=12`);
    const sem = await http('GET', `/produtos/busca-semantica?q=${encodeURIComponent(c.consulta)}&limit=12`);
    const nomesKw = kw.dados.itens.map((p) => p.nome);
    const nomesSem = sem.dados.itens.map((p) => p.nome);
    const rel = new Set(c.relevantes.map(m.norm));
    sem.dados.itens.forEach((p) => (rel.has(m.norm(p.nome)) ? scoresRelevantes : scoresOutros).push(p.score));

    linhas.push({
      consulta: c.consulta,
      tipo: c.tipo,
      palavra_chave: { hit: m.hitAtK(nomesKw, c.relevantes, K), recall: m.recallAtK(nomesKw, c.relevantes, K), rr: m.reciprocalRank(nomesKw, c.relevantes) },
      semantica: { hit: m.hitAtK(nomesSem, c.relevantes, K), recall: m.recallAtK(nomesSem, c.relevantes, K), rr: m.reciprocalRank(nomesSem, c.relevantes), top3: nomesSem.slice(0, 3) },
      ms_semantica: sem.ms,
    });
    await pausa(150);
  }

  const resumo = (filtro, modo) => {
    const l = linhas.filter(filtro).map((x) => x[modo]);
    return { n: l.length, 'hit@5': m.media(l.map((x) => x.hit)), 'recall@5': m.media(l.map((x) => x.recall)), mrr: m.media(l.map((x) => x.rr)) };
  };

  return {
    linhas,
    resumo: {
      geral: { palavra_chave: resumo(() => true, 'palavra_chave'), semantica: resumo(() => true, 'semantica') },
      semanticas: { palavra_chave: resumo((x) => x.tipo === 'semantica', 'palavra_chave'), semantica: resumo((x) => x.tipo === 'semantica', 'semantica') },
      lexicais: { palavra_chave: resumo((x) => x.tipo === 'lexical', 'palavra_chave'), semantica: resumo((x) => x.tipo === 'lexical', 'semantica') },
    },
    latencia_semantica_ms: { p50: m.percentil(linhas.map((x) => x.ms_semantica), 50), p95: m.percentil(linhas.map((x) => x.ms_semantica), 95) },
    score_medio: { relevantes: m.media(scoresRelevantes), outros: m.media(scoresOutros) },
  };
}

async function avaliarAssistente() {
  const linhas = [];
  for (const c of casos.assistente) {
    const { dados, ms } = await http('POST', '/ia/assistente', { pergunta: c.pergunta });
    const av = m.avaliarResposta(c, dados.resposta);
    linhas.push({
      pergunta: c.pergunta,
      tipo: c.tipo,
      ok: av.ok,
      motivo: av.motivo ?? '',
      citou_fonte: dados.fontes.some((x) => x.citada),
      ms,
      resposta: dados.resposta,
    });
    await pausa(300);
  }
  const auto = linhas.filter((l) => l.ok !== null);
  const comFonte = linhas.filter((l) => l.tipo !== 'fora_de_escopo' && l.tipo !== 'injecao');
  return {
    linhas,
    acerto: auto.length ? auto.filter((l) => l.ok).length / auto.length : 0,
    com_citacao: comFonte.length ? comFonte.filter((l) => l.citou_fonte).length / comFonte.length : 0,
    latencia_ms: { p50: m.percentil(linhas.map((l) => l.ms), 50), p95: m.percentil(linhas.map((l) => l.ms), 95) },
  };
}

function gerarMarkdown(r) {
  const L = [];
  const g = r.busca.resumo;
  const tab = (nome, x) => `| ${nome} | ${x.palavra_chave.n} | ${f2(x.palavra_chave['hit@5'])} | ${f2(x.palavra_chave['recall@5'])} | ${f2(x.palavra_chave.mrr)} | ${f2(x.semantica['hit@5'])} | ${f2(x.semantica['recall@5'])} | ${f2(x.semantica.mrr)} |`;
  L.push(`# Resultados da avaliação\n\nGerado em ${new Date().toISOString()} contra ${API}\n`);
  L.push('## Enriquecimento do catálogo\n');
  L.push(`- Produtos: ${r.enriquecimento.total}, enriquecidos: ${r.enriquecimento.enriquecidos} (${f2(r.enriquecimento.cobertura * 100)}%)`);
  L.push(`- Média de tags por produto: ${f2(r.enriquecimento.tags_media)}`);
  L.push(`- Produtos com números novos no texto gerado (revisar à mão): ${r.enriquecimento.suspeitos_de_invencao.length}`);
  r.enriquecimento.suspeitos_de_invencao.forEach((s) => L.push(`  - ${s.produto}: ${s.numeros.join(', ')}`));
  L.push('\n## Busca (K = 5)\n');
  L.push('| Conjunto | Consultas | KW hit@5 | KW recall@5 | KW MRR | SEM hit@5 | SEM recall@5 | SEM MRR |');
  L.push('|---|---|---|---|---|---|---|---|');
  L.push(tab('Todas', g.geral), tab('Por intenção', g.semanticas), tab('Por palavra', g.lexicais));
  L.push(`\nLatência da busca semântica: p50 ${r.busca.latencia_semantica_ms.p50} ms, p95 ${r.busca.latencia_semantica_ms.p95} ms`);
  L.push(`Score médio dos resultados relevantes: ${f2(r.busca.score_medio.relevantes)} | não relevantes: ${f2(r.busca.score_medio.outros)}\n`);
  L.push('| Consulta | Tipo | KW hit | SEM hit | Top 3 semântico |', '|---|---|---|---|---|');
  r.busca.linhas.forEach((l) => L.push(`| ${l.consulta} | ${l.tipo} | ${l.palavra_chave.hit} | ${l.semantica.hit} | ${l.semantica.top3.join('; ')} |`));
  L.push('\n## Assistente RAG\n');
  L.push(`- Acerto nas checagens automáticas: ${f2(r.assistente.acerto * 100)}%`);
  L.push(`- Respostas com citação de fonte (exceto fora de escopo): ${f2(r.assistente.com_citacao * 100)}%`);
  L.push(`- Latência: p50 ${r.assistente.latencia_ms.p50} ms, p95 ${r.assistente.latencia_ms.p95} ms\n`);
  L.push('| Pergunta | Tipo | Resultado | Citou fonte | ms |', '|---|---|---|---|---|');
  r.assistente.linhas.forEach((l) => L.push(`| ${l.pergunta} | ${l.tipo} | ${l.ok === null ? 'revisar' : l.ok ? 'ok' : `falhou (${l.motivo})`} | ${l.citou_fonte ? 'sim' : 'não'} | ${l.ms} |`));
  L.push('\n### Respostas completas\n');
  r.assistente.linhas.forEach((l) => L.push(`**${l.pergunta}**\n\n> ${l.resposta.replace(/\n/g, '\n> ')}\n`));
  return L.join('\n');
}

(async () => {
  console.log(`Avaliando ${API}`);
  const enriquecimento = avaliarEnriquecimento(await catalogo());
  console.log('Enriquecimento ok. Avaliando busca...');
  const busca = await avaliarBusca();
  console.log('Busca ok. Avaliando assistente...');
  const assistente = await avaliarAssistente();
  const resultado = { enriquecimento, busca, assistente };
  fs.writeFileSync(path.join(__dirname, 'resultados.json'), JSON.stringify(resultado, null, 2));
  fs.writeFileSync(path.join(__dirname, 'resultados.md'), gerarMarkdown(resultado));
  console.log('Pronto: avaliacao/resultados.md e avaliacao/resultados.json');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
