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

// Manipulador de Rotas
router.post('/auth/login', async (req, res) => {


  // Verificação do email e da senha para caso o código tem um problema
  try { // Caso dê erro no código
    const { email, senha } = req.body;
    if (!email || !senha) return res.status(400).json({ erro: 'E-mail e senha são obrigatórios' });

    const usuario = await Usuario.findByEmail(email);
    if (!usuario || usuario.ativo !== 1) return res.status(401).json({ erro: 'Credenciais inválidas ou usuário inativo' });
    if (!process.env.JWT_SECRET) return res.status(500).json({ erro: 'JWT_SECRET não configurado no servidor' });

    const ok = await Usuario.verificarSenha(senha, usuario.senha);
    if (!ok) return res.status(401).json({ erro: 'Credenciais inválidas' });

    const token = jwt.sign(
      { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );


    // Envia uma resposta do Json  para o Front-end
    res.json({ token, usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil } });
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
    if (!req.body.nome || !String(req.body.nome).trim())
      return res.status(400).json({ erro: 'Nome é obrigatório' });
    res.status(201).json(await Metal.create(req.body));
  } catch (e) { res.status(500).json({ erro: e.message }); }
});




// Requisição da Json no caminho das metais consultando pelo id da Metal caso dê erro, e tentando atualizar
router.put('/metais/:id', auth, async (req, res) => {
  try {
    // CORREÇÃO: Mudado de 'Metais.update' para 'Metal.update' (no singular)
    const p = await Metal.update(req.params.id, req.body);
    if (!p) return res.status(404).json({ erro: 'Metal não encontrada' });
    res.json(p);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});




// Requisição da Json no caminho das metais consultando pelo id da Metais caso dê erro, e depois deletando a metal como opção
router.delete('/metais/:id', auth, async (req, res) => {
  try {
    const ok = await Metal.delete(req.params.id);
    if (!ok) return res.status(404).json({ erro: 'Metal não encontrada' });
    res.json({ mensagem: 'Metal deletada' });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});




// Requisição da Json no caminho dos clientes no banco de dados caso dê erro
router.get('/clientes', auth, async (req, res) => {
  try { res.json(await Cliente.findAll(req.query.busca)); }
  catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos clientes consultando pelo id do cliente caso dê erro
router.get('/clientes/:id', auth, async (req, res) => {
  try {
    const c = await Cliente.findById(req.params.id);
    if (!c) return res.status(404).json({ erro: 'Cliente não encontrado' });
    res.json(c);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos clientes verificando se foi digitado o Nome e o telefone do cliente
router.post('/clientes', auth, async (req, res) => {
  try {
    if (!req.body.nome || !req.body.telefone)
      return res.status(400).json({ erro: 'Nome e telefone são obrigatórios' });
    res.status(201).json(await Cliente.create(req.body));
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos clientes consultando pelo id do cliente caso dê erro, e tentando atualizar
router.put('/clientes/:id', auth, async (req, res) => {
  try {
    const c = await Cliente.update(req.params.id, req.body);
    if (!c) return res.status(404).json({ erro: 'Cliente não encontrado' });
    res.json(c);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});


// Requisição da Json no caminho dos clientes consultando pelo id do cliente caso dê erro, e depois deletando o cliente como opção
router.delete('/clientes/:id', auth, async (req, res) => {
  try {
    const ok = await Cliente.delete(req.params.id);
    if (!ok) return res.status(404).json({ erro: 'Cliente não encontrado' });
    res.json({ mensagem: 'Cliente deletado' });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});





// Requisição da Json no caminho dos pedidos no banco de dados caso dê erro
router.get('/pedidos', auth, async (req, res) => {
  try {
    const filtros = {};
    if (req.query.garcom) filtros.garcomId = req.query.garcom;
    if (req.query.entregador) filtros.entregadorId = req.query.entregador;
    res.json(await Pedido.findAll(filtros));
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos pedidos consultando pelo id do pedido caso dê erro
router.get('/pedidos/:id', auth, async (req, res) => {
  try {
    const p = await Pedido.findById(req.params.id);
    if (!p) return res.status(404).json({ erro: 'Pedido não encontrado' });
    res.json(p);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});



// Requisição da Json no caminho dos clientes verificando se foi digitado o Nome ddo cliente, os itens e a forma de pagamento
router.post('/pedidos', auth, async (req, res) => {
  try {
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

    const {
      nome,
      telefone,
      email,
      senha,
      endereco
    } = req.body;

    if (!nome || !telefone || !email || !senha) {
      return res.status(400).json({
        erro: 'Preencha todos os campos obrigatórios'
      });
    }

    const existente =
      await Usuario.findByEmail(email);

    if (existente) {
      return res.status(400).json({
        erro: 'E-mail já cadastrado'
      });
    }

    const usuario = await Usuario.create({
      nome,
      email,
      senha,
      perfil: 'Cliente'
    });

    const cliente = await Cliente.create({
      nome,
      telefone,
      endereco
    });

    res.status(201).json({
      usuario,
      cliente
    });

  } catch (e) {

    res.status(500).json({
      erro: e.message
    });

  }

});



/* ============================================================
 * FACTORYTRACK — Produtos e Ordens de Produção
 * ============================================================ */
const { query, get, run, transaction } = require('../database/sqlite');

const STATUS_PRODUCAO = ['Aguardando Produção', 'Em Produção', 'Finalizado'];
const ehAdmin = req => req.usuario?.perfil === 'Administrador';

function formatarOrdem(row) {
  return {
    id: row.id,
    _id: row.id,
    numero: row.numero,
    cliente: row.cliente,
    produtoId: row.produto_id,
    produto: row.produto_nome,
    quantidade: row.quantidade,
    prazo: row.prazo,
    status: row.status,
    observacoes: row.observacoes,
    criadoPor: row.criado_por,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    dataInicio: row.data_inicio,
    dataFinalizacao: row.data_finalizacao
  };
}

router.get('/auth/me', auth, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuario.id);
    if (!usuario || !usuario.ativo) return res.status(401).json({ erro: 'Usuário inativo ou inexistente' });
    res.json({ usuario });
  } catch (e) { res.status(500).json({ erro: 'Não foi possível validar a sessão' }); }
});

// Catálogo de produtos industriais.
router.get('/produtos', auth, (_req, res) => {
  const rows = query('SELECT id, nome, descricao, unidade, ativo, created_at, updated_at FROM produtos WHERE ativo = 1 ORDER BY nome');
  res.json(rows.map(p => ({ ...p, _id: p.id, ativo: p.ativo === 1 })));
});

router.get('/produtos/:id', auth, (req, res) => {
  const p = get('SELECT id, nome, descricao, unidade, ativo, created_at, updated_at FROM produtos WHERE id = ?', [req.params.id]);
  if (!p || !p.ativo) return res.status(404).json({ erro: 'Produto não encontrado' });
  res.json({ ...p, _id: p.id, ativo: p.ativo === 1 });
});

router.post('/produtos', auth, (req, res) => {
  const { nome, descricao = '', unidade = 'un' } = req.body || {};
  if (!nome || !String(nome).trim()) return res.status(400).json({ erro: 'Nome do produto é obrigatório' });
  if (!ehAdmin(req)) return res.status(403).json({ erro: 'Apenas administradores podem cadastrar produtos' });
  try {
    const result = run('INSERT INTO produtos (nome, descricao, unidade) VALUES (?, ?, ?)', [String(nome).trim(), String(descricao), String(unidade).trim() || 'un']);
    const p = get('SELECT * FROM produtos WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json({ ...p, _id: p.id, ativo: true });
  } catch (e) { res.status(400).json({ erro: 'Não foi possível cadastrar o produto' }); }
});

router.put('/produtos/:id', auth, (req, res) => {
  if (!ehAdmin(req)) return res.status(403).json({ erro: 'Apenas administradores podem alterar produtos' });
  const atual = get('SELECT * FROM produtos WHERE id = ?', [req.params.id]);
  if (!atual) return res.status(404).json({ erro: 'Produto não encontrado' });
  const { nome = atual.nome, descricao = atual.descricao, unidade = atual.unidade, ativo = atual.ativo } = req.body || {};
  if (!String(nome).trim()) return res.status(400).json({ erro: 'Nome do produto é obrigatório' });
  run("UPDATE produtos SET nome = ?, descricao = ?, unidade = ?, ativo = ?, updated_at = datetime('now') WHERE id = ?",
    [String(nome).trim(), String(descricao), String(unidade), ativo ? 1 : 0, req.params.id]);
  const p = get('SELECT * FROM produtos WHERE id = ?', [req.params.id]);
  res.json({ ...p, _id: p.id, ativo: p.ativo === 1 });
});

router.delete('/produtos/:id', auth, (req, res) => {
  if (!ehAdmin(req)) return res.status(403).json({ erro: 'Apenas administradores podem inativar produtos' });
  const p = get('SELECT id FROM produtos WHERE id = ?', [req.params.id]);
  if (!p) return res.status(404).json({ erro: 'Produto não encontrado' });
  run("UPDATE produtos SET ativo = 0, updated_at = datetime('now') WHERE id = ?", [req.params.id]);
  res.json({ mensagem: 'Produto inativado' });
});

// Lista com filtros e detalhes; histórico é consultado separadamente.
router.get('/ordens-producao', auth, (req, res) => {
  const filtros = [];
  const params = [];
  if (req.query.status) {
    if (!STATUS_PRODUCAO.includes(req.query.status)) return res.status(400).json({ erro: 'Filtro de status inválido' });
    filtros.push('o.status = ?'); params.push(req.query.status);
  }
  if (req.query.busca) {
    filtros.push('(o.numero LIKE ? OR o.cliente LIKE ? OR o.produto_nome LIKE ?)');
    const termo = '%' + String(req.query.busca).trim() + '%';
    params.push(termo, termo, termo);
  }
  const where = filtros.length ? 'WHERE ' + filtros.join(' AND ') : '';
  const rows = query(`SELECT o.* FROM ordens_producao o ${where} ORDER BY CASE WHEN o.status = 'Finalizado' THEN 1 ELSE 0 END, o.prazo ASC, o.created_at DESC`, params);
  res.json(rows.map(formatarOrdem));
});

router.get('/ordens-producao/:id', auth, (req, res) => {
  const row = get('SELECT * FROM ordens_producao WHERE id = ?', [req.params.id]);
  if (!row) return res.status(404).json({ erro: 'Ordem de produção não encontrada' });
  res.json(formatarOrdem(row));
});

router.post('/ordens-producao', auth, (req, res) => {
  const { cliente, produtoId, produto, quantidade, prazo, observacoes = '' } = req.body || {};
  const qtd = Number(quantidade);
  if (!cliente || !String(cliente).trim()) return res.status(400).json({ erro: 'Cliente é obrigatório' });
  if (!Number.isInteger(Number(produtoId)) && !produto) return res.status(400).json({ erro: 'Selecione um produto cadastrado' });
  if (!Number.isInteger(qtd) || qtd < 1) return res.status(400).json({ erro: 'Quantidade deve ser um número inteiro maior que zero' });
  if (!prazo || Number.isNaN(Date.parse(prazo))) return res.status(400).json({ erro: 'Prazo válido é obrigatório' });
  const catalogo = produtoId ? get('SELECT * FROM produtos WHERE id = ? AND ativo = 1', [produtoId]) : null;
  if (produtoId && !catalogo) return res.status(400).json({ erro: 'Produto não encontrado ou inativo' });
  if (!catalogo && produto) return res.status(400).json({ erro: 'Cadastre o produto no catálogo antes de criar a ordem' });
  try {
    const result = transaction(() => {
      const ultimo = get('SELECT COALESCE(MAX(id), 0) + 1 AS proximo FROM ordens_producao').proximo;
      const numero = 'OP-' + String(ultimo).padStart(6, '0');
      const nomeProduto = catalogo.nome;
      const insert = run(`INSERT INTO ordens_producao (numero, cliente, produto_id, produto_nome, quantidade, prazo, observacoes, criado_por)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [numero, String(cliente).trim(), catalogo.id, nomeProduto, qtd, new Date(prazo).toISOString(), String(observacoes), req.usuario.id]);
      run(`INSERT INTO historico_ordens (ordem_id, status_anterior, status_novo, alterado_por, observacao)
        VALUES (?, NULL, ?, ?, ?)`, [insert.lastInsertRowid, 'Aguardando Produção', req.usuario.id, 'Ordem criada']);
      return insert.lastInsertRowid;
    });
    const row = get('SELECT * FROM ordens_producao WHERE id = ?', [result]);
    res.status(201).json(formatarOrdem(row));
  } catch (e) {
    console.error('Falha ao criar ordem:', e);
    res.status(500).json({ erro: 'Não foi possível registrar a ordem de produção' });
  }
});

router.patch('/ordens-producao/:id/status', auth, (req, res) => {
  const { status, observacao = '' } = req.body || {};
  if (!STATUS_PRODUCAO.includes(status)) return res.status(400).json({ erro: 'Status inválido' });
  const atual = get('SELECT * FROM ordens_producao WHERE id = ?', [req.params.id]);
  if (!atual) return res.status(404).json({ erro: 'Ordem de produção não encontrada' });
  if (atual.status === 'Finalizado' && status !== 'Finalizado') {
    return res.status(409).json({ erro: 'Uma ordem finalizada não pode voltar para produção' });
  }
  const ordemId = Number(req.params.id);
  try {
    transaction(() => {
      run(`UPDATE ordens_producao SET status = ?, updated_at = datetime('now'),
        data_inicio = CASE WHEN ? = 'Em Produção' AND data_inicio IS NULL THEN datetime('now') ELSE data_inicio END,
        data_finalizacao = CASE WHEN ? = 'Finalizado' THEN datetime('now') ELSE data_finalizacao END
        WHERE id = ?`, [status, status, status, ordemId]);
      run(`INSERT INTO historico_ordens (ordem_id, status_anterior, status_novo, alterado_por, observacao)
        VALUES (?, ?, ?, ?, ?)`, [ordemId, atual.status, status, req.usuario.id, String(observacao)]);
    });
    res.json(formatarOrdem(get('SELECT * FROM ordens_producao WHERE id = ?', [ordemId])));
  } catch (e) {
    console.error('Falha ao atualizar status:', e);
    res.status(500).json({ erro: 'Não foi possível atualizar o status da ordem' });
  }
});

router.get('/ordens-producao/:id/historico', auth, (req, res) => {
  const existe = get('SELECT id FROM ordens_producao WHERE id = ?', [req.params.id]);
  if (!existe) return res.status(404).json({ erro: 'Ordem de produção não encontrada' });
  const rows = query(`SELECT h.id, h.status_anterior AS statusAnterior, h.status_novo AS statusNovo,
    h.observacao, h.created_at AS createdAt, u.nome AS usuario
    FROM historico_ordens h LEFT JOIN usuarios u ON u.id = h.alterado_por
    WHERE h.ordem_id = ? ORDER BY h.created_at DESC, h.id DESC`, [req.params.id]);
  res.json(rows);
});


// Exportar um objeto de rotas
module.exports = router;
