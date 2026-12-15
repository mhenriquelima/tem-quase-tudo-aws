const { BedrockRuntimeClient, ConverseCommand, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');

const MODELO_TEXTO = process.env.BEDROCK_MODELO_TEXTO || 'us.anthropic.claude-haiku-4-5-20251001-v1:0';
const MODELO_EMBEDDING = process.env.BEDROCK_MODELO_EMBEDDING || 'amazon.titan-embed-text-v2:0';
const DIMENSOES = 256;

let client;
const runtime = () => (client ??= new BedrockRuntimeClient({}));

async function gerarTexto({ system, mensagens, maxTokens = 600, temperatura = 0.2 }) {
  const r = await runtime().send(
    new ConverseCommand({
      modelId: MODELO_TEXTO,
      system: system ? [{ text: system }] : undefined,
      messages: mensagens.map((m) => ({ role: m.role, content: [{ text: m.content }] })),
      inferenceConfig: { maxTokens, temperature: temperatura },
    })
  );
  return r.output.message.content.map((c) => c.text ?? '').join('').trim();
}

async function gerarEmbedding(texto) {
  const r = await runtime().send(
    new InvokeModelCommand({
      modelId: MODELO_EMBEDDING,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({ inputText: String(texto).slice(0, 8000), dimensions: DIMENSOES, normalize: true }),
    })
  );
  return JSON.parse(Buffer.from(r.body).toString('utf8')).embedding;
}

module.exports = { gerarTexto, gerarEmbedding, MODELO_TEXTO, MODELO_EMBEDDING, DIMENSOES };
