// ============================================================
// Cliente.js — Model de Cliente (sql.js)
// ============================================================

const { ready, query, run, get } = require('../database/sqlite');

function formatarCliente(row) { //as caracteristicas do login de cliente
  if (!row) return null;
  return {
    _id:        row.id,
    id:         row.id,
    nome:       row.nome,
    email:      row.email || null,
    usuarioId:  row.usuario_id || null,
    telefone:   row.telefone,
    endereco:   JSON.parse(row.endereco || '{}'),
    observacoes: row.observacoes,
    ativo:      row.ativo === 1,
    createdAt:  row.created_at,
    updatedAt:  row.updated_at,
  };
}

const Cliente = {
  //busca pelo cliente

  async findAll(busca = '') {
    await ready;
    let rows;
    if (busca) {
      const t = `%${busca}%`;
      rows = query(
        'SELECT c.*, u.email AS email FROM clientes c LEFT JOIN usuarios u ON u.id = c.usuario_id WHERE c.ativo = 1 AND (c.nome LIKE ? OR c.telefone LIKE ? OR u.email LIKE ?) ORDER BY c.nome',
        [t, t, t]
      );
    } else {
      rows = query('SELECT c.*, u.email AS email FROM clientes c LEFT JOIN usuarios u ON u.id = c.usuario_id WHERE c.ativo = 1 ORDER BY c.nome');
    }
    return rows.map(formatarCliente);
  },

  async findById(id) {
    await ready;
    return formatarCliente(get('SELECT c.*, u.email AS email FROM clientes c LEFT JOIN usuarios u ON u.id = c.usuario_id WHERE c.id = ?', [id]));
  },

  async create({ nome, telefone, endereco = {}, observacoes = '' }) {
    await ready;
    const info = run(
      'INSERT INTO clientes (nome, telefone, endereco, observacoes) VALUES (?, ?, ?, ?)',
      [nome.trim(), telefone.trim(), JSON.stringify(endereco), observacoes]
    ); //dados do cliente
    return this.findById(info.lastInsertRowid);
  },

  //atualiza dados do cliente
  async update(id, { nome, telefone, endereco, observacoes, ativo }) {
    await ready;
    const atual = get('SELECT * FROM clientes WHERE id = ?', [id]);
    if (!atual) return null;

    const endAtual = JSON.parse(atual.endereco || '{}');
    const endFinal = endereco ? { ...endAtual, ...endereco } : endAtual;

    run(`
      UPDATE clientes SET
        nome        = ?,
        telefone    = ?,
        endereco    = ?,
        observacoes = ?,
        ativo       = ?,
        updated_at  = datetime('now')
      WHERE id = ?
    `, [
      nome        ?? atual.nome,
      telefone    ?? atual.telefone,
      JSON.stringify(endFinal),
      observacoes ?? atual.observacoes,
      ativo !== undefined ? (ativo ? 1 : 0) : atual.ativo,
      id
    ]); 

    return this.findById(id);
  },

  async delete(id) {
    //deleta o cliente
    await ready;
    const info = run('DELETE FROM clientes WHERE id = ?', [id]);
    return info.changes > 0;
  },
};

module.exports = Cliente;
