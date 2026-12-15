const { EventBridgeClient, PutEventsCommand } = require('@aws-sdk/client-eventbridge');

const SOURCE_PEDIDOS = 'tem-quase-tudo.pedidos';
const SOURCE_CATALOGO = 'tem-quase-tudo.catalogo';

let client;

async function enviar(entradas) {
  client ??= new EventBridgeClient({});
  const r = await client.send(new PutEventsCommand({ Entries: entradas }));
  if (r.FailedEntryCount) console.error('Falha ao publicar eventos', JSON.stringify(r.Entries));
  return r;
}

async function publicar(tipo, detalhe, source = SOURCE_PEDIDOS) {
  if (!process.env.BUS_NAME) return;
  try {
    await enviar([
      { EventBusName: process.env.BUS_NAME, Source: source, DetailType: tipo, Detail: JSON.stringify(detalhe) },
    ]);
  } catch (err) {
    console.error('Erro ao publicar evento', tipo, err);
  }
}

async function publicarVarios(tipo, detalhes, source = SOURCE_CATALOGO) {
  if (!process.env.BUS_NAME) return 0;
  let enviados = 0;
  for (let i = 0; i < detalhes.length; i += 10) {
    const lote = detalhes.slice(i, i + 10).map((d) => ({
      EventBusName: process.env.BUS_NAME,
      Source: source,
      DetailType: tipo,
      Detail: JSON.stringify(d),
    }));
    await enviar(lote);
    enviados += lote.length;
  }
  return enviados;
}

module.exports = { publicar, publicarVarios, SOURCE_PEDIDOS, SOURCE_CATALOGO };
