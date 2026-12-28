import client from './client';

export const buscarSemantico = (q, limit = 12, categoria_id) =>
  client.get('/produtos/busca-semantica', { params: { q, limit, categoria_id } }).then((r) => r.data);

export const perguntarAssistente = (pergunta, historico = []) =>
  client.post('/ia/assistente', { pergunta, historico }).then((r) => r.data);

export const reindexarIA = () => client.post('/ia/reindexar').then((r) => r.data);
