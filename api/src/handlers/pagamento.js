const pedidos = require('../models/pedido');
const { publicar } = require('../events/publisher');

exports.handler = async (event) => {
  const falhas = [];

  for (const record of event.Records) {
    try {
      const { detail } = JSON.parse(record.body);
      const pedido = await pedidos.pagarSePendente(detail.pedido_id);
      if (pedido) {
        await publicar('PagamentoAprovado', {
          pedido_id: pedido.id,
          usuario_id: pedido.usuario_id,
          total: pedido.total,
        });
      }
    } catch (err) {
      console.error('Erro ao processar pagamento', record.messageId, err);
      falhas.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures: falhas };
};
