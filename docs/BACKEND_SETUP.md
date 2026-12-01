# FactoryTrack — Backend

## Requisitos
- Node.js 18 ou superior
- npm

## Preparação
1. Copie `.env.example` para `.env`.
2. Defina um `JWT_SECRET` aleatório e longo (mínimo recomendado: 32 caracteres).
3. Para criar o primeiro administrador, defina `ADMIN_EMAIL` e `ADMIN_PASSWORD` fortes.
4. Execute `npm install`.
5. Execute `npm run seed` uma única vez (o seed é idempotente e não apaga dados).
6. Execute `npm start`.

O banco SQLite é criado automaticamente em `metalDados.db`; migrações adicionam as tabelas do FactoryTrack sem remover as tabelas antigas.

## Rotas principais
Todas as rotas abaixo exigem `Authorization: Bearer <token>`, exceto login e cadastro legado.

- `POST /api/auth/login` — autenticação, recebe `{ "email", "senha" }`.
- `GET /api/auth/me` — valida sessão e retorna o usuário atual.
- `GET /api/produtos` — catálogo ativo.
- `POST /api/produtos` — cadastra produto (Administrador).
- `PUT /api/produtos/:id` — altera produto (Administrador).
- `DELETE /api/produtos/:id` — inativa produto (Administrador).
- `GET /api/ordens-producao` — lista ordens; aceita `?status=` e `?busca=`.
- `POST /api/ordens-producao` — cria ordem com cliente, produtoId, quantidade e prazo.
- `GET /api/ordens-producao/:id` — detalhe.
- `PATCH /api/ordens-producao/:id/status` — atualiza para Aguardando Produção, Em Produção ou Finalizado.
- `GET /api/ordens-producao/:id/historico` — trilha de alterações.
- `GET /api/health` — saúde do serviço.

As rotas legadas de clientes, metais, pedidos e usuários foram mantidas para compatibilidade com o Frontend atual.

## Exemplo de criação de ordem
```json
{
  "cliente": "Metalúrgica Exemplo",
  "produtoId": 1,
  "quantidade": 25,
  "prazo": "2026-12-20",
  "observacoes": "Lote prioritário"
}
```

## Segurança e dados
- Nunca publique o arquivo `.env`.
- Senhas são armazenadas com bcrypt.
- O seed não limpa tabelas nem redefine senhas.
- Produtos são inativados, preservando o vínculo com ordens antigas.
- Ordens e histórico são gravados em transação SQLite.
