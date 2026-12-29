This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://lvh.me:3000](http://lvh.me:3000). Admin panel: [http://admin.lvh.me:3000](http://admin.lvh.me:3000).

## Database

Copy `.env.example` to `.env`. Use Neon’s pooled URL for `DATABASE_URL` with the restricted app role. Keep `DATABASE_URL_UNPOOLED` with the schema owner in your migration environment only; don’t expose it to the production app. For local migrations, set the direct URL in a private `.env.migrate` file and run `bun --env-file=.env.migrate ./node_modules/drizzle-kit/bin.cjs migrate`. Supabase variables still configure media storage.

Before switching a live deployment, pause writes on the old database, take a final snapshot, and verify the Neon copy. Keep the old database and backup until the new deployment passes smoke tests. If Neon already accepted writes, reconcile them before rolling back.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Cloudflare Workers

Build from a clean checkout without `.env*` secret files: OpenNext bundles their contents. Inject build variables through the process environment (`NEXT_PUBLIC_*`, pooled `DATABASE_URL`, and Storage credentials for prerendering). Use the production hostnames from `wrangler.jsonc`.

Run `bun run build:worker`, then `bun run deploy:worker --secrets-file /secure/path/worker-secrets.json` for the first deploy. Keep database, Better Auth, Google OAuth and Supabase credentials in Worker secrets; never upload `DATABASE_URL_UNPOOLED` to Workers. Subsequent deploys can reuse existing secrets.
