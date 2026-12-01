require('dotenv').config();
const { ready, get, run } = require('./src/database/sqlite');
const bcrypt = require('bcryptjs');

async function seed() {
  await ready;
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 10) {
    throw new Error('Configure ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 10 caracteres) no .env antes de executar npm run seed.');
  }
  const existente = get('SELECT id FROM usuarios WHERE email = ?', [email]);
  if (existente) {
    console.log('Administrador já existe. Nenhum dado foi alterado.');
    return;
  }
  const hash = await bcrypt.hash(password, 12);
  run('INSERT INTO usuarios (nome, email, senha, perfil) VALUES (?, ?, ?, ?)',
    [process.env.ADMIN_NAME || 'Administrador MetalTech', email, hash, 'Administrador']);
  console.log('Administrador inicial criado:', email);
  console.log('Seed concluído. Nenhuma tabela foi limpa ou reiniciada.');
}

seed().catch(error => {
  console.error('Falha ao executar seed:', error.message);
  process.exitCode = 1;
});
