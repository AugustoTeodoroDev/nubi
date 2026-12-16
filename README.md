# Nubi

Marketplace monorepo com uma aplicação web em Next.js e uma API em NestJS.
O catálogo e as operações de cliente/admin são separados em dois aplicativos
que compartilham o mesmo workspace pnpm.

## Aplicativos

| Caminho                            | Responsabilidade                                                      | Tecnologias principais     |
| ---------------------------------- | --------------------------------------------------------------------- | -------------------------- |
| [`apps/web`](./apps/web/README.md) | Loja, páginas de conta e painel administrativo                        | Next.js, React, Clerk      |
| [`apps/api`](./apps/api/README.md) | API, autenticação/autorização, regras de negócio, banco e integrações | NestJS, Prisma, PostgreSQL |

O deploy atual usa Vercel para o front-end e Render para a API. Os serviços
comunicam-se por HTTP; configure a URL pública da API nas variáveis do front e
a origem pública do site na API.

## Requisitos

- Node.js 24 ou superior
- pnpm 11
- PostgreSQL
- Credenciais de Clerk para autenticação

Integrações como Supabase Storage, Asaas e Melhor Envio também precisam de
credenciais próprias quando os recursos correspondentes forem usados. Veja
os exemplos de ambiente e os guias de cada aplicação.

## Instalação e execução local

Na raiz do repositório:

```bash
pnpm install
```

Configure os arquivos de ambiente usando os modelos:

- API: `apps/api/.env.example` → `apps/api/.env`
- Web: `apps/web/.env.example` → `apps/web/.env.local`

Preencha valores locais válidos — os modelos contêm apenas marcadores. Aplique
as migrations Prisma no banco configurado:

```bash
pnpm --filter api exec prisma migrate dev
```

Inicie os aplicativos em terminais separados:

```bash
pnpm --filter api start:dev
pnpm --filter web dev
```

Por padrão, a API atende em `http://localhost:3001` e o site em
`http://localhost:3000`. As variáveis de URL para conectar os dois serviços
estão descritas em [`apps/web/README.md`](./apps/web/README.md) e
[`apps/api/README.md`](./apps/api/README.md).

## Segurança e ambientes

- As chaves privadas de Clerk, Asaas, Supabase e Melhor Envio ficam apenas no
  ambiente da API; não as publique no front-end nem no repositório.
- Para autorizar administradores, configure `role=ADMIN` no registro da
  pessoa no banco da API. Metadados do Clerk não concedem papel administrativo.
- A autenticação de cliente usa Clerk. As rotas de conta e pedidos exigem
  sessão; as operações administrativas também verificam o papel exigido.
- Em produção, configure os segredos e origens no painel dos serviços
  (Vercel/Render), não em arquivos versionados.

## Comandos do workspace

```bash
pnpm dev           # inicia os aplicativos com Turborepo
pnpm build         # compila os aplicativos
pnpm lint          # executa os linters configurados
pnpm check-types   # verifica os tipos
```

Cada aplicação tem comandos próprios de build, lint, testes e tipos; consulte
seu README para detalhes.

## Estado do produto

A API implementa catálogo, usuários, pedidos, favoritos, pagamentos Asaas,
cotações/integração Melhor Envio e carrossel. O site já contém páginas de
catálogo, detalhes, perfil, favoritos, pedidos e painel administrativo; algumas
áreas administrativas, como vendas e gestão de usuários, ainda são placeholders
em desenvolvimento. Os READMEs dos aplicativos descrevem esse escopo com mais
detalhes.
