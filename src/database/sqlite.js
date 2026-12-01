// ============================================================
// sqlite.js — Conexão com SQLite usando sql.js
// sql.js é SQLite compilado para WebAssembly (puro JS),
// não precisa de Visual Studio nem de compilação nativa.
// ============================================================

const initSqlJs = require('sql.js');
const fs        = require('fs');
const path      = require('path');

const DB_PATH = process.env.DB_PATH
  || path.join(__dirname, '..', '..', 'metalDados.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

// Módulo singleton — exporta { db, ready }
// "ready" é uma Promise que resolve quando o banco estiver pronto.
// Todos os models devem aguardar essa Promise antes de usar o db.

const state = { db: null, inTransaction: false };

const ready = (async () => {
  const SQL = await initSqlJs();

  // Se o arquivo já existe, carrega do disco
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    state.db = new SQL.Database(fileBuffer);
  } else {
    state.db = new SQL.Database();
  }

  const db = state.db;

  // Ativa chaves estrangeiras
  db.run('PRAGMA foreign_keys = ON');

  // ── Criação das tabelas ────────────────────────────────
  db.run(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      nome        TEXT    NOT NULL,
      email       TEXT    NOT NULL UNIQUE,
      senha       TEXT    NOT NULL,
      perfil      TEXT    NOT NULL DEFAULT 'Atendente',
      ativo       INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS clientes (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      nome        TEXT    NOT NULL,
      telefone    TEXT    NOT NULL,
      endereco    TEXT    NOT NULL DEFAULT '{}',
      observacoes TEXT    NOT NULL DEFAULT '',
      ativo       INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS metais (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      nome         TEXT    NOT NULL,
      descricao    TEXT    NOT NULL DEFAULT '',
      precos       TEXT    NOT NULL DEFAULT '{"P":0,"M":0,"G":0}',
      disponivel   INTEGER NOT NULL DEFAULT 1,
      categoria    TEXT    NOT NULL DEFAULT 'tradicional',
      created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS pedidos (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      numero_pedido   INTEGER,
      cliente_id      INTEGER NOT NULL REFERENCES clientes(id),
      subtotal        REAL    NOT NULL DEFAULT 0,
      taxa_entrega    REAL    NOT NULL DEFAULT 0,
      total           REAL    NOT NULL DEFAULT 0,
      forma_pagamento TEXT    NOT NULL,
      troco           REAL    NOT NULL DEFAULT 0,
      status          TEXT    NOT NULL DEFAULT 'recebido',
      observacoes     TEXT    NOT NULL DEFAULT '',
      mesa            INTEGER,
      origem          TEXT    NOT NULL DEFAULT 'balcao',
      garcom_id       INTEGER REFERENCES usuarios(id),
      created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS itens_pedido (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      pedido_id      INTEGER NOT NULL REFERENCES pedidos(id),
      metal_id       INTEGER NOT NULL REFERENCES metais(id),
      nome_metal     TEXT    NOT NULL,
      tamanho        TEXT    NOT NULL,
      quantidade     INTEGER NOT NULL DEFAULT 1,
      preco_unitario REAL    NOT NULL DEFAULT 0,
      subtotal       REAL    NOT NULL DEFAULT 0
    )
  `);


  // Migrações compatíveis com bancos já existentes.
  function ensureColumn(table, column, definition) {
    const columns = db.exec(`PRAGMA table_info(${table})`)[0]?.values || [];
    if (!columns.some(row => row[1] === column)) {
      db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  }

  ensureColumn('pedidos', 'entrega', 'INTEGER');
  ensureColumn('pedidos', 'entregador_id', 'INTEGER');
  ensureColumn('pedidos', 'prazo', 'TEXT');
  ensureColumn('pedidos', 'data_inicio', 'TEXT');
  ensureColumn('pedidos', 'data_finalizacao', 'TEXT');

  db.run(`
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descricao TEXT NOT NULL DEFAULT '',
      unidade TEXT NOT NULL DEFAULT 'un',
      ativo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS ordens_producao (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      numero TEXT NOT NULL UNIQUE,
      cliente TEXT NOT NULL,
      produto_id INTEGER NOT NULL REFERENCES produtos(id),
      produto_nome TEXT NOT NULL,
      quantidade INTEGER NOT NULL CHECK (quantidade > 0),
      prazo TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Aguardando Produção'
        CHECK (status IN ('Aguardando Produção','Em Produção','Finalizado')),
      observacoes TEXT NOT NULL DEFAULT '',
      criado_por INTEGER REFERENCES usuarios(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      data_inicio TEXT,
      data_finalizacao TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS historico_ordens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ordem_id INTEGER NOT NULL REFERENCES ordens_producao(id),
      status_anterior TEXT,
      status_novo TEXT NOT NULL,
      alterado_por INTEGER REFERENCES usuarios(id),
      observacao TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run('CREATE INDEX IF NOT EXISTS idx_ordens_status ON ordens_producao(status)');
  db.run('CREATE INDEX IF NOT EXISTS idx_ordens_prazo ON ordens_producao(prazo)');
  db.run('CREATE INDEX IF NOT EXISTS idx_historico_ordem ON historico_ordens(ordem_id, created_at)');

  // Salva no disco após criar tabelas e aplicar migrações
  salvar();

  console.log('SQLite (sql.js) conectado:', DB_PATH);
  return db;
})();

// ── Helpers ────────────────────────────────────────────────

// Salva o banco em disco (sql.js é em memória, precisa salvar manualmente)
function salvar() {
  if (!state.db) return;
  const data = state.db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

// Executa um SELECT e retorna array de objetos
function query(sql, params = []) {
  const stmt    = state.db.prepare(sql);
  const results = [];
  stmt.bind(params);
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

// Executa INSERT/UPDATE/DELETE e retorna { lastInsertRowid, changes }
function run(sql, params = []) {
  state.db.run(sql, params);
  const meta = query('SELECT last_insert_rowid() as id, changes() as changes');
  if (!state.inTransaction) salvar();
  return {
    lastInsertRowid: meta[0]?.id,
    changes:         meta[0]?.changes,
  };
}

// Retorna a primeira linha de um SELECT
function get(sql, params = []) {
  const rows = query(sql, params);
  return rows[0] || null;
}


function transaction(callback) {
  if (state.inTransaction) return callback();
  state.db.run('BEGIN');
  state.inTransaction = true;
  try {
    const result = callback();
    state.db.run('COMMIT');
    state.inTransaction = false;
    salvar();
    return result;
  } catch (error) {
    state.db.run('ROLLBACK');
    state.inTransaction = false;
    throw error;
  }
}

module.exports = { ready, query, run, get, salvar, transaction };


