// Autenticação por sessão tradicional armazenada no SQLite.
// O navegador recebe apenas um cookie HttpOnly; o identificador bruto nunca é salvo no banco.
const sessoes = require('../services/sessionService');

function autenticar(req, res, next) {
  const identificador = sessoes.lerCookie(req);
  const usuario = identificador ? sessoes.buscar(identificador) : null;

  if (!usuario) {
    return res.status(401).json({ erro: 'Sessão não encontrada ou expirada. Faça login novamente.' });
  }

  req.usuario = usuario;
  req.sessionId = identificador;
  next();
}

module.exports = autenticar;
