// Importar frameworks
const express  = require('express');
const jwt      = require('jsonwebtoken');
const router   = express.Router();
const auth     = require('../middlewares/auth');

// Caminho para os Models JS
const Usuario  = require('../models/Usuario');
const Metal    = require('../models/Metal');
const Cliente  = require('../models/Cliente');
const Pedido   = require('../models/Pedido');
const { query, get, run } = require('../database/sqlite');

// Manipulador de Rotas
router.post('/auth/login', async (req, res) => {


  // Verificação do email e da senha para caso o código tem um problema
  try { // Caso dê erro no código
    const { email, senha } = req.body;
    if (!email || !senha) return res.status(400).json({ erro: 'E-mail e senha são obrigatórios' });

    const usuario = await Usuario.findByEmail(email);
    if (!usuario || usuario.ativo !== 1) return res.status(401).json({ erro: 'Credenciais inválidas' });

    const ok = await Usuario.verificarSenha(senha, usuario.senha);
    if (!ok) return res.status(401).json({ erro: 'Credenciais inválidas' });

    if (!process.env.JWT_SECRET) return res.status(500).json({ erro: 'JWT_SECRET não configurado' });
    const cliente = usuario.perfil === 'Cliente' ? get('SELECT id FROM clientes WHERE usuario_id = ?', [usuario.id]) : null;
    const token = jwt.sign(
      { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil, clienteId: cliente?.id || null },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );


    // Envia uma resposta do Json  para o Front-end
    res.json({ token, usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil, clienteId: cliente?.id || null } });
  } catch (e) { res.status(500).json({ erro: e.message }); } 

});


//  Requisição da Json no Caminho das metais no banco de dados caso dê erro
router.get('/metais', auth, async (req, res) => {
  try { res.json(await Metal.findAll()); }
  catch (e) { res.status(500).json({ erro: e.message }); }
});


// Requisição da Json no caminho das metais consultando pelo id da Metal caso dê erro
router.get('/metais/:id', auth, async (req, res) => {
  try {
    const p = await Metal.findById(req.params.id);
    if (!p) return res.status(404).json({ erro: 'Metal não encontrada' });
    res.json(p);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho das metais verificando se foi digitado o Nome e composição do metal
router.post('/metais', auth, async (req, res) => {
  try {
    if (req.usuario.perfil !== 'Administrador') return res.status(403).json({ erro: 'Apenas administradores podem cadastrar metais' });
    if (!req.body.nome == '')
      return res.status(400).json({ erro: 'Nome é obrigatórios' });
    res.status(201).json(await Metal.create(req.body));
  } catch (e) { res.status(500).json({ erro: e.message }); }
});




// Requisição da Json no caminho das metais consultando pelo id da Metal caso dê erro, e tentando atualizar
router.put('/metais/:id', auth, async (req, res) => {
  try {
    if (req.usuario.perfil !== 'Administrador') return res.status(403).json({ erro: 'Apenas administradores podem alterar metais' });
    // CORREÇÃO: Mudado de 'Metais.update' para 'Metal.update' (no singular)
    const p = await Metal.update(req.params.id, req.body);
    if (!p) return res.status(404).json({ erro: 'Metal não encontrada' });
    res.json(p);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});




// Requisição da Json no caminho das metais consultando pelo id da Metais caso dê erro, e depois deletando a metal como opção
router.delete('/metais/:id', auth, async (req, res) => {
  try {
    if (req.usuario.perfil !== 'Administrador') return res.status(403).json({ erro: 'Apenas administradores podem excluir metais' });
    const ok = await Metal.delete(req.params.id);
    if (!ok) return res.status(404).json({ erro: 'Metal não encontrada' });
    res.json({ mensagem: 'Metal deletada' });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});




// Requisição da Json no caminho dos clientes no banco de dados caso dê erro
router.get('/clientes', auth, async (req, res) => {
  try {
    if (req.usuario.perfil === 'Cliente') return res.status(403).json({ erro: 'Acesso restrito à equipe administrativa' });
    res.json(await Cliente.findAll(req.query.busca)); }
  catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos clientes consultando pelo id do cliente caso dê erro
router.get('/clientes/:id', auth, async (req, res) => {
  try {
    if (req.usuario.perfil === 'Cliente') return res.status(403).json({ erro: 'Acesso restrito à equipe administrativa' });
    const c = await Cliente.findById(req.params.id);
    if (!c) return res.status(404).json({ erro: 'Cliente não encontrado' });
    res.json(c);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos clientes verificando se foi digitado o Nome e o telefone do cliente
router.post('/clientes', auth, async (req, res) => {
  try {
    if (req.usuario.perfil === 'Cliente') return res.status(403).json({ erro: 'Acesso restrito à equipe administrativa' });
    if (!req.body.nome || !req.body.telefone)
      return res.status(400).json({ erro: 'Nome e telefone são obrigatórios' });
    res.status(201).json(await Cliente.create(req.body));
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos clientes consultando pelo id do cliente caso dê erro, e tentando atualizar
router.put('/clientes/:id', auth, async (req, res) => {
  try {
    if (req.usuario.perfil === 'Cliente') return res.status(403).json({ erro: 'Acesso restrito à equipe administrativa' });
    const c = await Cliente.update(req.params.id, req.body);
    if (!c) return res.status(404).json({ erro: 'Cliente não encontrado' });
    res.json(c);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});


// Requisição da Json no caminho dos clientes consultando pelo id do cliente caso dê erro, e depois deletando o cliente como opção
router.delete('/clientes/:id', auth, async (req, res) => {
  try {
    if (req.usuario.perfil !== 'Administrador') return res.status(403).json({ erro: 'Apenas administradores podem inativar clientes' });
    const cliente = await Cliente.findById(req.params.id);
    if (!cliente) return res.status(404).json({ erro: 'Cliente não encontrado' });
    await Cliente.update(req.params.id, { ativo: false });
    if (cliente.usuarioId) run("UPDATE usuarios SET ativo = 0, updated_at = datetime('now') WHERE id = ?", [cliente.usuarioId]);
    res.json({ mensagem: 'Cliente e acesso inativados; histórico preservado' });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});





// Requisição da Json no caminho dos pedidos no banco de dados caso dê erro
router.get('/pedidos', auth, async (req, res) => {
  try {
    const filtros = {};
    if (req.usuario.perfil === 'Cliente') return res.status(403).json({ erro: 'Use a rota de seus pedidos' });
    if (req.query.garcom) filtros.garcomId = req.query.garcom;
    res.json(await Pedido.findAll(filtros));
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos pedidos consultando pelo id do pedido caso dê erro
router.get('/pedidos/:id', auth, async (req, res) => {
  try {
    if (req.usuario.perfil === 'Cliente') return res.status(403).json({ erro: 'Use a rota de seus pedidos' });
    const p = await Pedido.findById(req.params.id);
    if (!p) return res.status(404).json({ erro: 'Pedido não encontrado' });
    res.json(p);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos clientes verificando se foi digitado o Nome ddo cliente, os itens e a forma de pagamento
router.post('/pedidos', auth, async (req, res) => {
  try {
    if (req.usuario.perfil === 'Cliente') return res.status(403).json({ erro: 'Use a rota de criação de pedidos da sua conta' });
    const { cliente, itens, formaPagamento } = req.body;
    if (!cliente || !itens?.length || !formaPagamento)
      return res.status(400).json({ erro: 'cliente, itens e formaPagamento são obrigatórios' });



    // Criação de novo pedido um novo e caso dê erro na criaçã
    const novo = await Pedido.create({
      clienteId:      cliente,
      itens,
      taxaEntrega:    req.body.taxaEntrega,
      formaPagamento,
      troco:          req.body.troco,
      observacoes:    req.body.observacoes,
      mesa:           req.body.mesa,
      origem:         req.body.origem,
      garcomId:       req.body.garcom || req.usuario?.id,
    });
    res.status(201).json(novo);
  } catch (e) { res.status(400).json({ erro: e.message }); }
});






// Atualizar parcialmente o status de um pedido específico. 
router.patch('/pedidos/:id/status', auth, async (req, res) => {
  try {
    if (req.usuario.perfil === 'Cliente') return res.status(403).json({ erro: 'Clientes não podem alterar o status de pedidos' });
    const validos = ['recebido','em_preparo','saiu_entrega','entregue','cancelado'];
    if (!validos.includes(req.body.status))
      return res.status(400).json({ erro: 'Status inválido' });
    const p = await Pedido.updateStatus(req.params.id, req.body.status);
    if (!p) return res.status(404).json({ erro: 'Pedido não encontrado' });
    res.json(p);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos pedidos consultando pelo id do pedido0 caso dê erro, e depois deletando o pedido como opção

router.delete('/pedidos/:id', auth, async (req, res) => {
  try {
    if (req.usuario.perfil !== 'Administrador') return res.status(403).json({ erro: 'Apenas administradores podem excluir pedidos' });
    const ok = await Pedido.delete(req.params.id);
    if (!ok) return res.status(404).json({ erro: 'Pedido não encontrado' });
    res.json({ mensagem: 'Pedido deletado' });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição para apenas os Administradores poderem acessar
router.get('/usuarios', auth, async (req, res) => {
  try {
    if (req.usuario.perfil !== 'Administrador')
      return res.status(403).json({ erro: 'Acesso restrito a Administradores' });
    res.json(await Usuario.findAll());
  } catch (e) { res.status(500).json({ erro: e.message }); }
});


// Requisição para apenas os Administradores poderem acessar e o gerenciamento de cadastros
router.post('/usuarios', auth, async (req, res) => {
  try {
    if (req.usuario.perfil !== 'Administrador')
      return res.status(403).json({ erro: 'Acesso restrito a Administradores' });
    const { nome, email, senha, perfil } = req.body;
    if (!nome || !email || !senha)
      return res.status(400).json({ erro: 'Nome, email e senha são obrigatórios' });
    res.status(201).json(await Usuario.create({ nome, email, senha, perfil }));
  } catch (e) {
    if (e.message?.includes('UNIQUE')) return res.status(400).json({ erro: 'E-mail já cadastrado' });
    res.status(500).json({ erro: e.message });
  }
});


// Requisição para apenas os Administradores poderem acessar e o gerenciamento de cadastros, como atualizar cadastros
router.put('/usuarios/:id', auth, async (req, res) => {
  try {
    if (req.usuario.perfil !== 'Administrador')
      return res.status(403).json({ erro: 'Acesso restrito a Administradores' });
    const u = await Usuario.update(req.params.id, req.body);
    if (!u) return res.status(404).json({ erro: 'Usuário não encontrado' });
    res.json(u);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});




// Requisição para apenas os Administradores poderem acessar e o gerenciamento de cadastros, como deletar cadastros

router.delete('/usuarios/:id', auth, async (req, res) => {
  try {
    if (req.usuario.perfil !== 'Administrador')
      return res.status(403).json({ erro: 'Acesso restrito a Administradores' });
    const ok = await Usuario.delete(req.params.id);
    if (!ok) return res.status(404).json({ erro: 'Usuário não encontrado' });
    res.json({ mensagem: 'Usuário deletado' });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});


router.post('/cadastro', async (req, res) => {
  try {
    const { nome, telefone, email, senha, endereco = {} } = req.body || {};
    if (!nome?.trim() || !telefone?.trim() || !email?.trim() || !senha) {
      return res.status(400).json({ erro: 'Nome, telefone, e-mail e senha são obrigatórios' });
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return res.status(400).json({ erro: 'Informe um e-mail válido' });
    if (String(senha).length < 8) return res.status(400).json({ erro: 'A senha deve ter pelo menos 8 caracteres' });
    if (await Usuario.findByEmail(email)) return res.status(409).json({ erro: 'E-mail já cadastrado' });
    const usuario = await Usuario.create({ nome: nome.trim(), email: email.trim().toLowerCase(), senha, perfil: 'Cliente' });
    const cliente = await Cliente.create({ nome: nome.trim(), telefone: telefone.trim(), endereco });
    run('UPDATE clientes SET usuario_id = ?, email = ? WHERE id = ?', [usuario.id, usuario.email, cliente.id]);
    const token = jwt.sign({ id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: 'Cliente', clienteId: cliente.id },
      process.env.JWT_SECRET, { expiresIn: '8h' });
    res.status(201).json({ mensagem: 'Conta criada com sucesso', token, usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: 'Cliente', clienteId: cliente.id } });
  } catch (e) {
    if (e.message?.includes('UNIQUE')) return res.status(409).json({ erro: 'E-mail já cadastrado' });
    console.error('Erro no cadastro de cliente:', e);
    res.status(500).json({ erro: 'Não foi possível criar a conta' });
  }
});

router.get('/meus-dados', auth, async (req, res) => {
  if (req.usuario.perfil !== 'Cliente') return res.status(403).json({ erro: 'Rota exclusiva para clientes' });
  const cliente = get('SELECT c.*, u.email AS email FROM clientes c LEFT JOIN usuarios u ON u.id = c.usuario_id WHERE c.usuario_id = ?', [req.usuario.id]);
  if (!cliente) return res.status(404).json({ erro: 'Cadastro de cliente não encontrado' });
  res.json({ ...cliente, _id: cliente.id, endereco: JSON.parse(cliente.endereco || '{}') });
});

router.put('/meus-dados', auth, async (req, res) => {
  if (req.usuario.perfil !== 'Cliente') return res.status(403).json({ erro: 'Rota exclusiva para clientes' });
  const cliente = get('SELECT * FROM clientes WHERE usuario_id = ?', [req.usuario.id]);
  if (!cliente) return res.status(404).json({ erro: 'Cadastro de cliente não encontrado' });
  const { nome, telefone, endereco } = req.body || {};
  const endAtual = JSON.parse(cliente.endereco || '{}');
  run(`UPDATE clientes SET nome = ?, telefone = ?, endereco = ?, updated_at = datetime('now') WHERE id = ?`,
    [String(nome ?? cliente.nome).trim(), String(telefone ?? cliente.telefone).trim(), JSON.stringify(endereco ? { ...endAtual, ...endereco } : endAtual), cliente.id]);
  const atualizado = get('SELECT c.*, u.email AS email FROM clientes c LEFT JOIN usuarios u ON u.id = c.usuario_id WHERE c.id = ?', [cliente.id]);
  res.json({ ...atualizado, _id: atualizado.id, endereco: JSON.parse(atualizado.endereco || '{}') });
});

router.get('/meus-pedidos', auth, async (req, res) => {
  if (req.usuario.perfil !== 'Cliente') return res.status(403).json({ erro: 'Rota exclusiva para clientes' });
  const cliente = get('SELECT id FROM clientes WHERE usuario_id = ?', [req.usuario.id]);
  if (!cliente) return res.status(404).json({ erro: 'Cadastro de cliente não encontrado' });
  res.json(await Pedido.findAll({ clienteId: cliente.id }));
});

router.post('/meus-pedidos', auth, async (req, res) => {
  if (req.usuario.perfil !== 'Cliente') return res.status(403).json({ erro: 'Rota exclusiva para clientes' });
  const cliente = get('SELECT id FROM clientes WHERE usuario_id = ?', [req.usuario.id]);
  if (!cliente) return res.status(404).json({ erro: 'Cadastro de cliente não encontrado' });
  const { itens, formaPagamento } = req.body || {};
  if (!Array.isArray(itens) || !itens.length || !formaPagamento) return res.status(400).json({ erro: 'Adicione itens e escolha a forma de pagamento' });
  if (itens.some(i => !['P','M','G'].includes(i.tamanho) || !Number.isInteger(Number(i.quantidade)) || Number(i.quantidade) < 1)) return res.status(400).json({ erro: 'Revise os tamanhos e quantidades dos itens' });
  try {
    const novo = await Pedido.create({ clienteId: cliente.id, itens, formaPagamento, taxaEntrega: 0, troco: 0,
      observacoes: String(req.body.observacoes || ''), origem: 'online' });
    res.status(201).json(novo);
  } catch (e) { res.status(400).json({ erro: e.message }); }
});

router.get('/dashboard/metrics', auth, (req, res) => {
  if (req.usuario.perfil !== 'Administrador') return res.status(403).json({ erro: 'Acesso restrito a Administradores' });
  const meses = query(`SELECT strftime('%Y-%m', created_at) AS mes, COUNT(*) AS pedidos,
    ROUND(COALESCE(SUM(total), 0), 2) AS faturamento
    FROM pedidos WHERE date(created_at) >= date('now', '-5 months', 'start of month')
    GROUP BY strftime('%Y-%m', created_at) ORDER BY mes`);
  const mapa = new Map(meses.map(x => [x.mes, x]));
  const labels = [];
  const pedidos = [];
  const faturamento = [];
  const nomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const agora = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    labels.push(nomes[d.getMonth()] + '/' + String(d.getFullYear()).slice(-2));
    pedidos.push(Number(mapa.get(key)?.pedidos || 0));
    faturamento.push(Number(mapa.get(key)?.faturamento || 0));
  }
  res.json({ labels, pedidos, faturamento });
});

// Exportar um objeto de rotas
module.exports = router;
