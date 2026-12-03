const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

const cache = new Map();
let client;

async function getSecret(arn) {
  if (!cache.has(arn)) {
    client ??= new SecretsManagerClient({});
    const p = client
      .send(new GetSecretValueCommand({ SecretId: arn }))
      .then((r) => {
        try { return JSON.parse(r.SecretString); } catch { return r.SecretString; }
      });
    p.catch(() => cache.delete(arn));
    cache.set(arn, p);
  }
  return cache.get(arn);
}

async function carregarSegredos() {
  if (process.env.JWT_SECRET_ARN && !process.env.JWT_SECRET) {
    const s = await getSecret(process.env.JWT_SECRET_ARN);
    process.env.JWT_SECRET = typeof s === 'string' ? s : s.password;
  }
}

module.exports = { getSecret, carregarSegredos };
