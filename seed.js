require('dotenv').config();

const { ready, get, run } = require('./src/database/sqlite');
const bcrypt = require('bcryptjs');

async function seed() {
  await ready;
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 10) {
    console.error('Defina ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 10 caracteres) no .env antes de executar npm run seed.');
    process.exitCode = 1;
    return;
  }

  const existente = get('SELECT id FROM usuarios WHERE email = ?', [email]);
  if (!existente) {
    const hash = await bcrypt.hash(password, 12);
    run('INSERT INTO usuarios (nome, email, senha, perfil) VALUES (?, ?, ?, ?)',
      [process.env.ADMIN_NAME || 'Administrador FactoryTrack', email, hash, 'Administrador']);
    console.log('Administrador inicial criado:', email);
  } else {
    console.log('Administrador já existe; nenhum dado foi alterado.');
  }

  const produto = get('SELECT id FROM produtos WHERE nome = ?', ['Peça metálica padrão']);
  if (!produto) {
    run('INSERT INTO produtos (nome, descricao, unidade) VALUES (?, ?, ?)',
      ['Peça metálica padrão', 'Produto inicial de demonstração; edite ou remova pelo cadastro administrativo.', 'un']);
    console.log('Produto inicial de demonstração criado.');
  }

  console.log('Seed concluído sem apagar dados existentes.');
}

seed().catch(error => {
  console.error('Falha ao preparar dados iniciais:', error);
  process.exitCode = 1;
});
