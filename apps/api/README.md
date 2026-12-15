<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Marketplace API

The current data model stores price, SKU, stock and status directly on each
product. Products also store their shipping weight (kg) and dimensions (cm)
for Melhor Envio rate calculations. Online orders are stored with their
product prices and quantities recorded at checkout.

- `GET /api/products` — active products with available stock. Supports `q`,
  `page` (default `1`) and `limit` (default `24`, maximum `48`).
- `GET /api/products/:id` — active product detail, including ordered media.
- `POST /api/products` — creates a product from JSON (admin).
- `PATCH /api/products/:id` — updates product fields (admin).
- `POST /api/products/:id/images` — uploads one image or video as
  `multipart/form-data` (`file` and `position` fields; admin).
- `PATCH /api/products/:id/images/reorder` — reorders product media (admin).
- `DELETE /api/products/:id/images/:mediaId` — deletes product media (admin).
- `GET /api/products/admin` and `GET /api/products/admin/:id` — inventory and
  detail, including inactive products (admin).
- `POST /api/orders` — creates an online order for the authenticated customer
  from `{ "items": [{ "productId": "...", "quantity": 1 }] }`. Prices and
  totals are calculated by the API, and stock is reserved transactionally.
- `GET /api/orders` and `GET /api/orders/:id` — lists or reads only the
  authenticated customer's orders.
- `PATCH /api/orders/:id` — replaces item quantities on a pending order,
  recalculating prices and stock.
- `DELETE /api/orders/:id` — cancels a pending order and restores its stock;
  orders are retained in the order history.

All order endpoints are for online orders and require a valid Clerk session
token. The matching user must already exist in the API database. Only pending
orders can be edited or cancelled; paid and cancelled orders are read-only.

Administrative catalog endpoints require a valid Clerk session token and
`publicMetadata.role="ADMIN"` on the Clerk user. Set the role in the Clerk
Dashboard; do not use `unsafeMetadata` for authorization. Configure
`CLERK_SECRET_KEY` in the API and the Clerk publishable/secret keys in the web
app.

In local development (`NODE_ENV="development"`), catalog administration can
be accessed without Clerk from loopback requests only. This bypass is disabled
in production and does not permit access from other machines.

Products are entries in the shared Nubi catalog; they are not owned by the
admin user who created them. The administrative product list includes inactive
and out-of-stock entries, while the public catalog only exposes active,
available products.

For a local setup, keep the existing database URL in `apps/api/.env` and add:

```env
NODE_ENV="development"
WEB_ORIGIN="http://localhost:3000"
CLERK_SECRET_KEY="sk_test_your-clerk-secret-key"
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-server-only-service-role-key"
SUPABASE_PRODUCT_MEDIA_BUCKET="product-media"
```

For compatibility with existing local environments, the API also accepts
`SUPABASE_KEY` and `SUPABASE_BUCKET`. `SUPABASE_KEY` must be the server-side
service-role/secret key, not the public anon/publishable key; keep it out of the
web app and source control.

Create a bucket in Supabase Storage with the configured bucket name; it can
remain private. The API uploads files using the service-role key and returns
temporary signed URLs for product media, so the service-role key is never
exposed to the web app. Images are limited to 8 MB and videos to 50 MB, with up
to six media files per product; accepted formats are JPEG, PNG, WebP, MP4, MOV,
and WebM. The API checks file signatures and removes uploaded objects if
product persistence fails.

Apply the Prisma migrations before starting the API. The web forms validate
input with Zod before sending it to the API. Set `NEXT_PUBLIC_API_URL` if the
browser should use a different API origin; the API's `WEB_ORIGIN` setting
controls its CORS origin.

### Melhor Envio

Configure `MELHOR_ENVIO_ENVIRONMENT` (`sandbox` or `production`), the app's
client ID and secret, and the exact callback URI registered in the Melhor
Envio developer panel. Set `MELHOR_ENVIO_FROM_POSTAL_CODE`, and a
`MELHOR_ENVIO_USER_AGENT` containing the application name and a support email.
Generate a 32-byte encryption key for stored OAuth credentials with
`node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`
and set it as `MELHOR_ENVIO_TOKEN_ENCRYPTION_KEY`. Keep these values in the API
environment only.

After applying migrations, an administrator can request the authorization URL
with `POST /api/shipping/melhor-envio/authorize` using a Clerk bearer token and
open the returned `url`. The callback URI must point to
`/shipping/melhor-envio/callback` (without the `/api` prefix). In local
development, start authorization from the admin dashboard; the API callback
returns the browser to the dashboard when authorization completes. The
calculator uses the
`shipping-calculate` OAuth scope and renews access tokens automatically.
Register weight and dimensions when creating or editing products; older
products need these values added before they can be quoted.

The public `POST /api/shipping/quote` endpoint accepts
`{ "productId": "...", "postalCode": "01001000", "quantity": 1 }`; the product
price and package data are always loaded from the API database.

Set `DATABASE_URL` in the API environment, then start the services in separate
terminals:

```bash
pnpm --filter api start:dev
pnpm --filter web dev
```

The web app reads the API origin from `API_URL` and defaults to
`http://localhost:3001`. Copy `apps/web/.env.example` to `apps/web/.env.local`
and configure the Clerk keys before using the administrative catalog.

## Project setup

```bash
$ pnpm install
```

## Compile and run the project

```bash
# development
$ pnpm run start

# watch mode
$ pnpm run start:dev

# production mode
$ pnpm run start:prod
```

## Run tests

```bash
# unit tests
$ pnpm run test

# e2e tests
$ pnpm run test:e2e

# test coverage
$ pnpm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ pnpm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
