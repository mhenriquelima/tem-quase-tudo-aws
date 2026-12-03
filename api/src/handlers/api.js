const serverless = require('serverless-http');
const app = require('../app');
const { carregarSegredos } = require('../config/secrets');

const proxy = serverless(app);
let pronto;

exports.handler = async (event, context) => {
  pronto ??= carregarSegredos().catch((err) => { pronto = undefined; throw err; });
  await pronto;
  return proxy(event, context);
};
