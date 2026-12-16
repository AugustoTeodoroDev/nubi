# Nubi Web

Aplicação de interface do marketplace. Usa o App Router do Next.js e consome
a API NestJS para catálogo, conta, pedidos e recursos administrativos.

## O que existe no front-end

As páginas ficam em `src/app`:

| Rota                                                             | Finalidade                                     |
| ---------------------------------------------------------------- | ---------------------------------------------- |
| `/`                                                              | Página inicial                                 |
| `/products`                                                      | Catálogo, pesquisa e paginação                 |
| `/products/[id]`                                                 | Detalhes do produto e ações de cliente         |
| `/profile`                                                       | Área de perfil                                 |
| `/profile/favorites`                                             | Favoritos da conta autenticada                 |
| `/profile/orders` e `/profile/orders/[id]`                       | Lista e detalhes dos pedidos                   |
| `/admin`                                                         | Visão geral do painel                          |
| `/admin/products`, `/admin/products/new`, `/admin/products/[id]` | Consulta, criação, edição e mídias de produtos |
| `/admin/configs/carousel`                                        | Configuração do carrossel                      |
| `/admin/integrations/shipping/melhor-envio`                      | Integração de frete                            |

As páginas `/admin/sells`, `/admin/users` e parte das páginas de integrações
e configurações ainda estão em desenvolvimento ou exibem conteúdo provisório.
O layout administrativo verifica a sessão e consulta o papel do usuário à API;
quem não tiver `role=ADMIN` no banco é redirecionado para a página inicial.
Uma página existir no front não significa que o fluxo administrativo esteja
completo.

### Organização do código

- `src/app/`: rotas, layouts e componentes específicos das páginas.
- `src/components/`: componentes reutilizáveis de interface.
- `src/lib/api/`: clientes e funções de acesso à API.
- `src/lib/types/`: tipos usados nas respostas e dados de domínio.
- `src/lib/product-form-schema.ts`: validação de dados de formulário de produto.
- `public/`: arquivos estáticos.

## Requisitos

- Node.js 24 ou superior
- pnpm 11
- API Nubi disponível
- Chaves do Clerk para os fluxos de autenticação

## Configuração local

Copie `apps/web/.env.example` para `apps/web/.env.local` e configure:

| Variável                            | Uso                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| `API_URL`                           | Origem da API usada em requisições server-side; padrão `http://localhost:3001` |
| `NEXT_PUBLIC_API_URL`               | Origem da API usada pelo navegador; padrão `http://localhost:3001`             |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Chave publicável do Clerk para o front                                         |
| `CLERK_SECRET_KEY`                  | Chave secreta do Clerk, usada apenas no servidor Next.js                       |

Não coloque segredos da API — como `ASAAS_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
ou credenciais Melhor Envio — nas variáveis do front. Variáveis com prefixo
`NEXT_PUBLIC_` são incorporadas ao bundle e podem ser vistas no navegador.

Inicie o front a partir da raiz do monorepo:

```bash
pnpm install
pnpm --filter web dev
```

O site estará disponível em `http://localhost:3000`. Os comandos de produção
são:

```bash
pnpm --filter web build
pnpm --filter web start
```

Outros comandos:

```bash
pnpm --filter web lint
pnpm --filter web check-types
```

## Integração com a API

O front acessa a API NestJS, normalmente em `http://localhost:3001`, com prefixo
`/api` nos endpoints. Requisições de servidor usam `API_URL`; código executado
no navegador usa `NEXT_PUBLIC_API_URL`. Configure ambas para a origem pública
correta da API no deploy se ambos os tipos de requisição forem utilizados.

O servidor Next encaminha o token da sessão Clerk em chamadas autenticadas
feitas pelas funções administrativas. A API valida o token e aplica as regras
de autorização. O papel de administrador é o campo `role=ADMIN` do usuário no
banco da API — não basta atribuir metadados no Clerk.

## Deploy

O front é publicado na Vercel. Configure as variáveis de ambiente de produção
no projeto Vercel e use URLs HTTPS para a API e para o site. Configure a origem
do site também em `WEB_ORIGIN` na API para que as chamadas do navegador sejam
aceitas pelo CORS.

Veja o [README da raiz](../../README.md) para a visão do monorepo e o
[README da API](../api/README.md) para configuração do servidor, banco e
integrações.
