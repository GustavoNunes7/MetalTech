require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const { ready } = require('./src/database/sqlite');
const routes = require('./src/routes/index');

app.get('/teste', (_req, res) => {
  res.json({ mensagem: 'API da MetalTech funcionando!', status: 'online', porta: PORT });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'online', servico: 'FactoryTrack API', timestamp: new Date().toISOString() });
});

app.use('/api', routes);

app.use('/api/*', (_req, res) => res.status(404).json({ erro: 'Rota da API não encontrada' }));

app.use((err, _req, res, _next) => {
  console.error('Erro não tratado na API:', err);
  res.status(500).json({ erro: 'Erro interno do servidor' });
});

ready.then(() => {
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log('=================================');
    console.log('Servidor rodando na porta ' + PORT);
    console.log('API: http://localhost:' + PORT + '/api');
    console.log('Front-end: http://localhost:' + PORT);
    console.log('=================================');
  });
  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}).catch(err => {
  console.error('Erro ao inicializar banco:', err);
  process.exit(1);
});

module.exports = app;
