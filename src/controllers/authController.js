const Usuario = require('../models/Usuario');
const Cliente = require('../models/Cliente');
const { get, run } = require('../database/sqlite');
const sessoes = require('../services/sessionService');

function usuarioPublico(usuario, clienteId = null) {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
    clienteId
  };
}

async function login(req, res) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const senha = String(req.body?.senha || '');
    if (!email || !senha) return res.status(400).json({ erro: 'E-mail e senha são obrigatórios' });

    const usuario = await Usuario.findByEmail(email);
    if (!usuario || usuario.ativo !== 1) return res.status(401).json({ erro: 'Credenciais inválidas' });
    if (!await Usuario.verificarSenha(senha, usuario.senha)) {
      return res.status(401).json({ erro: 'Credenciais inválidas' });
    }

    const cliente = usuario.perfil === 'Cliente'
      ? get('SELECT id FROM clientes WHERE usuario_id = ?', [usuario.id])
      : null;
    const clienteId = cliente?.id || null;
    const identificador = sessoes.criar(usuario.id);
    sessoes.definirCookie(res, identificador);
    return res.json({ usuario: usuarioPublico(usuario, clienteId) });
  } catch (erro) {
    console.error('Erro no login:', erro);
    return res.status(500).json({ erro: 'Não foi possível entrar no sistema' });
  }
}

function me(req, res) {
  return res.json({ usuario: usuarioPublico(req.usuario, req.usuario.clienteId) });
}

function logout(req, res) {
  const identificador = sessoes.lerCookie(req);
  sessoes.remover(identificador);
  sessoes.limparCookie(res);
  return res.json({ mensagem: 'Sessão encerrada com sucesso' });
}

async function cadastro(req, res) {
  try {
    const { nome, telefone, email, senha, endereco = {} } = req.body || {};
    const nomeFinal = String(nome || '').trim();
    const telefoneFinal = String(telefone || '').trim();
    const emailFinal = String(email || '').trim().toLowerCase();
    if (!nomeFinal || !telefoneFinal || !emailFinal || !senha) {
      return res.status(400).json({ erro: 'Nome, telefone, e-mail e senha são obrigatórios' });
    }
    if (!/^\S+@\S+\.\S+$/.test(emailFinal)) return res.status(400).json({ erro: 'Informe um e-mail válido' });
    if (String(senha).length < 8) return res.status(400).json({ erro: 'A senha deve ter pelo menos 8 caracteres' });
    if (await Usuario.findByEmail(emailFinal)) return res.status(409).json({ erro: 'E-mail já cadastrado' });

    const usuario = await Usuario.create({ nome: nomeFinal, email: emailFinal, senha, perfil: 'Cliente' });
    const cliente = await Cliente.create({ nome: nomeFinal, telefone: telefoneFinal, endereco });
    run('UPDATE clientes SET usuario_id = ?, email = ? WHERE id = ?', [usuario.id, usuario.email, cliente.id]);

    const identificador = sessoes.criar(usuario.id);
    sessoes.definirCookie(res, identificador);
    return res.status(201).json({
      mensagem: 'Conta criada com sucesso',
      usuario: usuarioPublico(usuario, cliente.id)
    });
  } catch (erro) {
    if (erro.message?.includes('UNIQUE')) return res.status(409).json({ erro: 'E-mail já cadastrado' });
    console.error('Erro no cadastro de cliente:', erro);
    return res.status(500).json({ erro: 'Não foi possível criar a conta' });
  }
}

module.exports = { login, me, logout, cadastro };
