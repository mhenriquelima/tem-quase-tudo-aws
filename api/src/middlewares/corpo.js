function corpoDaLambda(req, res, next) {
  if (!Buffer.isBuffer(req.body)) return next();

  const texto = req.body.toString('utf8');
  const tipo = req.headers['content-type'] || '';

  try {
    if (!texto) {
      req.body = {};
    } else if (tipo.includes('application/json')) {
      req.body = JSON.parse(texto);
    } else if (tipo.includes('application/x-www-form-urlencoded')) {
      req.body = Object.fromEntries(new URLSearchParams(texto));
    } else {
      req.body = {};
    }
    next();
  } catch {
    res.status(400).json({ erro: 'JSON inválido' });
  }
}

module.exports = corpoDaLambda;
