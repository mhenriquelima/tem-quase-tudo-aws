const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

require('dotenv').config();

const prRoutes = require('./routes/products');
const peRoutes = require('./routes/pedido');
const catRoutes = require('./routes/categorias');
const carRoute = require('./routes/carrinho');
const uRoutes = require('./routes/auth');
const iaRoutes = require('./routes/ia');
const errHandler = require('./middlewares/errHandler');
const corpoDaLambda = require('./middlewares/corpo');

const app = express();
const corsOrigin = process.env.CORS_ORIGIN?.trim() || '*';
const allowedOrigins = corsOrigin === '*' ? '*' : corsOrigin.split(',').map((origin) => origin.trim());

app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(corpoDaLambda);

app.get('/api', (req, res) => {
  res.json({ status: 'API Tem Quase Tudo no ar' });
});

app.use('/api/produtos', prRoutes);
app.use('/api/pedido', peRoutes)
app.use('/api/categorias', catRoutes);
app.use('/api/carrinho', carRoute);
app.use('/api/users', uRoutes);
app.use('/api/ia', iaRoutes);

app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
});

app.use(errHandler);

module.exports = app;
