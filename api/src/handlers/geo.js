const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const produtos = require('../models/products');
const categorias = require('../models/categorias');
const { paginaProduto, sitemap, llmsTxt } = require('../geo/paginas');

const s3 = new S3Client({});
const BUCKET = process.env.SITE_BUCKET;
const BASE = (process.env.SITE_URL || '').replace(/\/$/, '');

const enviar = (chave, corpo, tipo) =>
  s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: chave,
      Body: corpo,
      ContentType: tipo,
      CacheControl: 'public, max-age=300',
    })
  );

async function atualizarIndices() {
  const { itens } = await produtos.listarTodos({ limite: Number.MAX_SAFE_INTEGER });
  const cats = await categorias.listarTodas();
  const porId = new Map(cats.map((c) => [c.id, c.nome]));
  await enviar('sitemap.xml', sitemap(itens, BASE), 'application/xml; charset=utf-8');
  await enviar('llms.txt', llmsTxt(itens, porId, BASE), 'text/plain; charset=utf-8');
}

exports.handler = async (event) => {
  const falhas = [];

  for (const record of event.Records) {
    try {
      const evento = JSON.parse(record.body);
      const id = Number(evento.detail.produto_id);
      const chave = `p/${id}.html`;
      const produto = evento['detail-type'] === 'ProdutoRemovido' ? null : await produtos.buscarPorId(id);

      if (produto) {
        const categoria = produto.categoria_id ? await categorias.buscarPorId(produto.categoria_id) : null;
        await enviar(chave, paginaProduto(produto, categoria?.nome, BASE), 'text/html; charset=utf-8');
      } else {
        await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: chave }));
      }
      await atualizarIndices();
    } catch (err) {
      console.error('Erro ao gerar páginas GEO', record.messageId, err);
      falhas.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures: falhas };
};
