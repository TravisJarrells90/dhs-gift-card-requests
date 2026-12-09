# DHS Gift Card Requests

A standalone grayscale Material-style web app for DHS staff gift card requests, approvals, acknowledgments, fulfillment tracking, and reporting.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/dhs-gift-card run dev` — run the DHS Gift Card Requests web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

- Working request creation, review, acknowledgment, proxy handoff, fulfillment tracking, reporting, and CSV export flows.
- Browser-local persistence keeps demo changes across reloads.
- The staff/proxy view switch is intentionally labeled as a demo control.
- There is no production authentication, shared database, e-signature provider, or Tango integration yet.

## User preferences

- Keep the prototype aligned with Material design conventions.
- Use an intentionally grayscale visual system without accent colors.

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
