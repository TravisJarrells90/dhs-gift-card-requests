# DHS Gift Card Requests

Front-end prototype for the DHS concrete goods & gift card request workflow, covering:

- **Provider workspace:** Client-first lookup, concrete-good catalog (Gift Cards and essential goods), $25–$500 gift card requests, CYF Program Office selection with office-to-ROD org hierarchy, and request tracking.
- **Admin workspace:** Approval review queue ($200+ routed to office ROD or Clinical Manager), acknowledgment monitoring, dedicated Tango fulfillment queue, and spending/audit reporting with CSV export.
- **Proxy workspace:** Dedicated Proxy dashboard for assigned handoffs supporting digital co-signatures and wet-signature photo/PDF uploads.

## Running locally

```bash
pnpm install
PORT=3000 BASE_PATH=/ pnpm --filter @workspace/dhs-gift-card run dev
```

## Typecheck & production build

```bash
pnpm --filter @workspace/dhs-gift-card run typecheck
PORT=4173 BASE_PATH=/ pnpm --filter @workspace/dhs-gift-card run build
```

## Sharing a hosted build

The app is a static front end, so the production build can be hosted anywhere.

- **Netlify:** `netlify.toml` holds the build command and publish folder (`artifacts/dhs-gift-card/dist/public`).
- **Relative paths:** build with `BASE_PATH=./` when the app will be served from a sub-path or an embedded viewer.

Each visitor's requests and audit entries are kept in their own browser's local storage; nothing is shared between users yet.
