const DOCUMENTOS = [
  {
    id: 'como-comprar',
    titulo: 'Como comprar na loja',
    texto:
      'Para comprar, crie uma conta ou entre com seu login. Em cada produto use o botão Adicionar para colocá-lo no carrinho. No carrinho, revise as quantidades e finalize o pedido. Sem login é possível navegar e buscar produtos, mas não adicionar ao carrinho.',
  },
  {
    id: 'pagamento',
    titulo: 'Pagamento',
    texto:
      'A loja é uma demonstração: o pagamento é simulado. Depois que o pedido é criado ele fica pendente e, em instantes, o pagamento é aprovado automaticamente e o status muda para pago. Nenhum dado de cartão é solicitado.',
  },
  {
    id: 'status-do-pedido',
    titulo: 'Status do pedido',
    texto:
      'Um pedido passa pelos status pendente, pago e enviado. Um pedido também pode ficar cancelado. Acompanhe tudo na página Meus pedidos, onde também é possível abrir o detalhe de cada pedido.',
  },
  {
    id: 'cancelamento',
    titulo: 'Cancelamento de pedidos',
    texto:
      'Você pode cancelar um pedido em Meus pedidos enquanto ele não tiver sido enviado. Pedidos com status enviado ou já cancelado não podem ser cancelados. Ao cancelar, as unidades voltam para o estoque.',
  },
  {
    id: 'estoque',
    titulo: 'Estoque e disponibilidade',
    texto:
      'Produtos sem unidades aparecem como Esgotado e não podem ser adicionados ao carrinho. Quando restam poucas unidades (cinco ou menos) a loja mostra o aviso de últimas unidades.',
  },
  {
    id: 'notificacoes',
    titulo: 'Notificações do pedido',
    texto:
      'A cada etapa do pedido (pedido recebido, pagamento aprovado, status atualizado ou cancelamento) a loja gera uma notificação automática.',
  },
];

module.exports = { DOCUMENTOS };
