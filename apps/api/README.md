# Nubi API

API HTTP do marketplace, construída com NestJS, Prisma e PostgreSQL. Ela
centraliza as regras de negócio, autenticação/autorização, persistência de
dados e comunicação com serviços externos.

## Estrutura

O código fica em `src/`, organizado por domínio:

| Diretório               | Responsabilidade                                                                |
| ----------------------- | ------------------------------------------------------------------------------- |
| `asaas/`                | Criação de cobranças PIX e processamento autenticado dos webhooks de pagamento  |
| `carousel/`             | Consulta e manutenção do carrossel                                              |
| `clerk/`                | Validação de sessões Clerk, identidade local e autorização por papel            |
| `config/`               | Leitura e validação das variáveis de ambiente                                   |
| `favorites/`            | Favoritos por usuário                                                           |
| `orders/`               | Criação e gestão de pedidos, cálculo de totais e reserva/restauração de estoque |
| `products/`             | Catálogo, estoque, pesquisa, mídias e URLs temporárias                          |
| `shipping/`             | Cotações e autorização/callback/status do Melhor Envio                          |
| `storage/`, `supabase/` | Upload, remoção e acesso a objetos no Supabase Storage                          |
| `users/`                | Cadastro de usuário e listagem administrativa                                   |
| `prisma/`               | Conexão com o banco e acesso ao Prisma                                          |

Cada domínio normalmente separa controller (rotas HTTP), service (regras e
integrações) e DTOs (validação dos dados de entrada). `prisma/schema.prisma`
define as entidades e relações; as migrations versionadas ficam em
`prisma/migrations/`. O cliente Prisma gerado não deve ser editado manualmente.

O fluxo geral é:

```text
HTTP → Controller → Guard/DTO → Service → Prisma ou integração externa
```

## Recursos e rotas

Todas as rotas abaixo usam o prefixo `/api`, exceto o callback OAuth do Melhor
Envio, que é `/shipping/melhor-envio/callback`.

| Recurso                   | Rotas principais                                                                                                                                                       | Acesso / finalidade                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Catálogo                  | `GET /api/products/actives`, `GET /api/products/:id`                                                                                                                   | Público; catálogo ativo e disponível                                               |
| Inventário                | `GET /api/products/all`                                                                                                                                                | Requer sessão Clerk e papel `ADMIN`; inclui catálogo inativo/sem estoque           |
| Administração de produtos | `POST /api/products`, `PATCH /api/products/:id`, `POST /api/products/:id/images`, `PATCH /api/products/:id/images/reorder`, `DELETE /api/products/:id/images/:mediaId` | Requer sessão Clerk e papel `ADMIN`                                                |
| Pedidos                   | `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id`, `DELETE /api/orders/:id`                                                        | Sessão Clerk; cada pessoa acessa os próprios pedidos                               |
| Favoritos                 | `GET /api/favorites`, `GET /api/favorites/:productId`, `POST /api/favorites/:productId`, `DELETE /api/favorites/:productId`                                            | Sessão Clerk; dados isolados por usuário                                           |
| Usuários                  | `POST /api/users`, `GET /api/users/me`, `GET /api/users`                                                                                                               | Cadastro público; `/me` retorna ID e papel da sessão; listagem exige papel `ADMIN` |
| Pagamentos                | `POST /api/asaas/payment`, `GET /api/asaas/payment/:orderId`, `POST /api/asaas/webhook`                                                                                | Clerk para operações do cliente; token compartilhado para webhook                  |
| Frete                     | `POST /api/shipping/quote`                                                                                                                                             | Público; calcula cotação usando dados do produto carregados pela API               |
| Melhor Envio              | `POST /api/shipping/melhor-envio/authorize`, `GET /shipping/melhor-envio/callback`, `GET /api/shipping/melhor-envio/status`                                            | Autorização exige `ADMIN`; callback vem do provedor                                |
| Carrossel                 | `GET /api/carousel`, `POST /api/carousel`, `PUT /api/carousel`, `DELETE /api/carousel/:id`                                                                             | Consulta pública; alterações exigem `ADMIN`                                        |

Pedidos são calculados no servidor com os preços atuais do catálogo. O estoque
é reservado em transação; somente pedidos pendentes podem ser editados ou
cancelados. Pagamentos são criados pelo total registrado no pedido, e o webhook
confere token, vínculo com pedido e valor antes de atualizar o status.

### Mídia e armazenamento

O Supabase Storage guarda mídias do catálogo e do carrossel. As rotas de upload
aceitam arquivos validados por tipo/conteúdo e limites de tamanho; para mídias
de produto, imagens podem ter até 8 MB, vídeos até 50 MB e há limite de seis
mídias por produto. URLs temporárias assinadas são usadas para acesso aos
arquivos. A chave de serviço Supabase é exclusivamente do servidor.

### Autenticação e papéis

O guard Clerk valida tokens e associa a sessão a um usuário ativo da base. As
rotas de cliente associam pedidos e favoritos ao usuário autenticado. Operações
administrativas usam o campo `role=ADMIN` no usuário da base da API; os
metadados do usuário no Clerk não concedem permissão administrativa. O modo
`DEV_AUTH_BYPASS` só pode ser usado fora de produção e não substitui
autenticação no deploy.

### Promover o primeiro administrador

Não existe uma rota pública para atribuir papéis. Para bootstrap inicial,
cadastre primeiro a conta pela aplicação e confirme a identidade no Clerk.
Depois, acesse o PostgreSQL por um canal administrativo protegido e promova
somente o registro cujo `authUserId` corresponde ao ID Clerk confirmado:

```sql
BEGIN;

UPDATE "User"
SET role = 'ADMIN'
WHERE "authProvider" = 'clerk'
  AND "authUserId" = '<CLERK_USER_ID_CONFIRMADO>'
  AND active = true
  AND role = 'USER'
RETURNING id, username, role;

-- Confirme que exatamente um registro esperado foi retornado.
-- COMMIT somente após a conferência; caso contrário, ROLLBACK.
```

Faça isso com acesso ao banco restrito e não inclua o ID real em código
versionado, logs ou documentação. A promoção de administradores adicionais
deve seguir o mesmo procedimento auditável; não altere o papel baseado apenas
em um e-mail recebido sem confirmar a conta Clerk vinculada.

## Configuração

Use `apps/api/.env.example` como referência e crie `apps/api/.env` para
desenvolvimento. A configuração da API é validada na inicialização; as
variáveis obrigatórias precisam estar definidas.

| Variável                                                    | Finalidade                                                                     |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `DATABASE_URL`                                              | Conexão PostgreSQL                                                             |
| `NODE_ENV`, `PORT`                                          | Ambiente e porta HTTP                                                          |
| `WEB_ORIGIN`                                                | Origem do front permitida pelo CORS e destino pós OAuth                        |
| `CLERK_SECRET_KEY`                                          | Verificação de tokens Clerk                                                    |
| `CLERK_AUTHORIZED_PARTIES`                                  | Origens Clerk autorizadas; opcional, usa `WEB_ORIGIN` como padrão              |
| `ASAAS_API_KEY`                                             | Credencial da API Asaas                                                        |
| `ASAAS_WEBHOOK_TOKEN`                                       | Segredo que deve corresponder ao token do webhook Asaas (`asaas-access-token`) |
| `ASAAS_BASE_URL`                                            | URL da API Asaas; opcional, padrão sandbox                                     |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`                 | Acesso server-side ao Storage                                                  |
| `SUPABASE_PRODUCT_MEDIA_BUCKET`, `SUPABASE_CAROUSEL_BUCKET` | Buckets para mídias                                                            |
| `MELHOR_ENVIO_ENVIRONMENT`                                  | `sandbox` ou `production`                                                      |
| `MELHOR_ENVIO_CLIENT_ID`, `MELHOR_ENVIO_CLIENT_SECRET`      | Credenciais OAuth do Melhor Envio                                              |
| `MELHOR_ENVIO_REDIRECT_URI`                                 | Callback registrado no provedor                                                |
| `MELHOR_ENVIO_FROM_POSTAL_CODE`                             | CEP de origem com oito dígitos                                                 |
| `MELHOR_ENVIO_USER_AGENT`                                   | Identificação da aplicação e contato                                           |
| `MELHOR_ENVIO_TOKEN_ENCRYPTION_KEY`                         | Chave para proteger tokens OAuth armazenados                                   |
| `DEV_AUTH_BYPASS`                                           | Bypass local de autenticação; nunca habilitar em produção                      |

Mantenha todas as credenciais no ambiente do servidor (por exemplo, Render).
Não as coloque no front-end nem em arquivos versionados. O banco do Melhor
Envio contém tokens de integração sensíveis; configure a chave de criptografia
em segredo e mantenha backup seguro. Gere uma chave base64 de 32 bytes para
`MELHOR_ENVIO_TOKEN_ENCRYPTION_KEY` com:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

## Desenvolvimento local

Na raiz do monorepo, instale dependências e configure os arquivos de ambiente
da API e do front. Para criar/aplicar migrations durante o desenvolvimento:

```bash
pnpm install
pnpm --filter api exec prisma migrate dev
pnpm --filter api start:dev
```

A API atende em `http://localhost:3001`; o prefixo da maioria das rotas é
`/api`. A documentação Swagger fica em `http://localhost:3001/api/docs` apenas
fora de produção. Para iniciar o front, em outro terminal, execute
`pnpm --filter web dev`.

## Build, tipos e testes

```bash
pnpm --filter api build
pnpm --filter api check-types
pnpm --filter api test
pnpm --filter api test:e2e
pnpm --filter api lint
```

O build gera o cliente Prisma antes de compilar a aplicação. Em produção,
aplique migrations já versionadas com `prisma migrate deploy` antes ou durante
o processo de release, conforme a estratégia do ambiente.

## Deploy

No Render, defina as variáveis de ambiente de produção, em especial
`DATABASE_URL`, segredos Clerk/Asaas/Supabase/Melhor Envio e `WEB_ORIGIN` com a
origem HTTPS da Vercel. Configure o webhook da Asaas com o mesmo segredo de
`ASAAS_WEBHOOK_TOKEN`. Não use credenciais sandbox para cobranças reais.

Confirme também que usuários administrativos autorizados têm `role=ADMIN` no
banco. A configuração de deploy e os valores reais dos ambientes não são
armazenados neste repositório.

Para a visão geral do monorepo, veja o [README da raiz](../../README.md); para
as páginas e a configuração do front-end, veja o
[README web](../web/README.md).
