const crypto = require('crypto');
const { get, run } = require('../database/sqlite');

const COOKIE_NAME = 'metaltech.sid';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function hashIdentificador(identificador) {
  return crypto.createHash('sha256').update(identificador).digest('hex');
}

function criar(usuarioId) {
  const identificador = crypto.randomBytes(32).toString('hex');
  run("DELETE FROM sessoes WHERE expires_at <= datetime('now')");
  run(
    "INSERT INTO sessoes (token_hash, usuario_id, expires_at) VALUES (?, ?, datetime('now', '+8 hours'))",
    [hashIdentificador(identificador), usuarioId]
  );
  return identificador;
}

function buscar(identificador) {
  const sessao = get(`
    SELECT u.id, u.nome, u.email, u.perfil, u.ativo,
           c.id AS clienteId
    FROM sessoes s
    INNER JOIN usuarios u ON u.id = s.usuario_id
    LEFT JOIN clientes c ON c.usuario_id = u.id
    WHERE s.token_hash = ?
      AND s.expires_at > datetime('now')
      AND u.ativo = 1
    LIMIT 1
  `, [hashIdentificador(identificador)]);

  if (!sessao) return null;
  return {
    id: sessao.id,
    nome: sessao.nome,
    email: sessao.email,
    perfil: sessao.perfil,
    clienteId: sessao.clienteId || null
  };
}

function remover(identificador) {
  if (!identificador) return;
  run('DELETE FROM sessoes WHERE token_hash = ?', [hashIdentificador(identificador)]);
}

function lerCookie(req) {
  const cookies = String(req.headers.cookie || '').split(';');
  const item = cookies.map(parte => parte.trim()).find(parte => parte.startsWith(COOKIE_NAME + '='));
  if (!item) return null;
  try { return decodeURIComponent(item.slice(COOKIE_NAME.length + 1)); }
  catch (_) { return null; }
}

function definirCookie(res, identificador) {
  res.cookie(COOKIE_NAME, identificador, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_MS,
    path: '/'
  });
}

function limparCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/'
  });
}

module.exports = { criar, buscar, remover, lerCookie, definirCookie, limparCookie };
