# Nubi

Marketplace monorepo with a Next.js web app and a NestJS API.

## Requirements

- Node.js 24 or later
- pnpm 11
- PostgreSQL for the API

## Setup

```bash
pnpm install
```

Configure `apps/api/.env` using `apps/api/.env.example` as a reference. Apply
the current Prisma migration to the configured database:

```bash
pnpm --filter api exec prisma migrate dev
```

Administrative product reads and writes require a Clerk session and a Clerk
user with `publicMetadata.role="ADMIN"`. Configure a Supabase Storage bucket
and its server-only service-role key to enable product media uploads. See
[the API README](./apps/api/README.md) for details.

Start the applications in separate terminals:

```bash
pnpm --filter api start:dev
pnpm --filter web dev
```

The web app defaults to the API at `http://localhost:3001`. Configure
`API_URL` for server-side requests and `NEXT_PUBLIC_API_URL` for browser-side
product creation and media uploads.
Copy `apps/web/.env.example` to `apps/web/.env.local` and configure the Clerk
keys for the web app. Assign `publicMetadata.role="ADMIN"` to authorized
administrators in the Clerk Dashboard.

## Current scope

The API and web app support the product catalog, Clerk-authorized product
administration, and Supabase-backed product media. Sales and user management
are not implemented yet.
