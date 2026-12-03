const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');

const sns = new SNSClient({});

const TITULOS = {
  PedidoCriado: 'Pedido recebido',
  PagamentoAprovado: 'Pagamento aprovado',
  PedidoCancelado: 'Pedido cancelado',
  PedidoStatusAtualizado: 'Status do pedido atualizado',
};

exports.handler = async (event) => {
  const falhas = [];

  for (const record of event.Records) {
    try {
      const evento = JSON.parse(record.body);
      const tipo = evento['detail-type'];
      const titulo = TITULOS[tipo] ?? tipo;
      const mensagem = `${titulo}\n${JSON.stringify(evento.detail, null, 2)}`;
      console.log('NOTIFICACAO', tipo, JSON.stringify(evento.detail));

      if (process.env.TOPIC_ARN) {
        await sns.send(
          new PublishCommand({
            TopicArn: process.env.TOPIC_ARN,
            Subject: `Tem Quase Tudo - ${titulo} #${evento.detail.pedido_id}`,
            Message: mensagem,
          })
        );
      }
    } catch (err) {
      console.error('Erro ao notificar', record.messageId, err);
      falhas.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures: falhas };
};
