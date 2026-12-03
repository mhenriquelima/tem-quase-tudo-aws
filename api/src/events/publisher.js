const { EventBridgeClient, PutEventsCommand } = require('@aws-sdk/client-eventbridge');

let client;

async function publicar(tipo, detalhe) {
  if (!process.env.BUS_NAME) return;
  try {
    client ??= new EventBridgeClient({});
    const r = await client.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: process.env.BUS_NAME,
            Source: 'tem-quase-tudo.pedidos',
            DetailType: tipo,
            Detail: JSON.stringify(detalhe),
          },
        ],
      })
    );
    if (r.FailedEntryCount) console.error('Falha ao publicar evento', tipo, JSON.stringify(r.Entries));
  } catch (err) {
    console.error('Erro ao publicar evento', tipo, err);
  }
}

module.exports = { publicar };
