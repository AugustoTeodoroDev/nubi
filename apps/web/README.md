# Nubi web

Next.js application for the Nubi product catalog and product administration.

## Development

From the monorepo root, install dependencies and start the web app:

```bash
pnpm install
pnpm --filter web dev
```

The app expects the API at `http://localhost:3001` by default. Configure
`API_URL` for server-rendered catalog and administration requests, and
`NEXT_PUBLIC_API_URL` for browser-side product creation and media uploads.
Configure the Clerk publishable and secret keys from
[`apps/web/.env.example`](./.env.example). Administrative API requests require
a signed-in Clerk session by default; the API grants catalog administration
only to users with `publicMetadata.role="ADMIN"`. Configure
`CLERK_SECRET_KEY` in the API too. In local development, the API permits
unauthenticated catalog administration from loopback requests only.
justo to upon
