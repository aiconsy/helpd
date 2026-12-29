# HelpD

HelpD is a multilingual factory logistics support **prototype** for workers, first-line support (FLS), and administrators. It is built with Next.js 15, React 19, TypeScript, Tailwind CSS, and next-intl. English, German, Spanish, and Italian message catalogs are included.

## Current status

The worker interface is a local demonstration. The FLS interface currently uses mock data, and the admin Reset/Save settings controls do not persist settings. There is no authentication, shared backend, or production data synchronization; browser-local data is not shared between users or devices. Do not use this prototype for operational incident handling. The PWA service worker provides caching, not a complete or guaranteed offline application.

## Run locally

Requires Node.js 20 or newer and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`; the middleware selects the default English locale. Direct routes include `/en/worker`, `/en/fls`, and `/en/admin`; locale prefixes `/de`, `/es`, and `/it` are also supported.

```sh
npm run lint
npx tsc --noEmit
npm run build
npm start
```

No environment variables are required for the current local prototype. `npm start` serves the most recent production build.

## Project layout

- `app/[locale]/`: localized home, worker, FLS, and admin screens
- `messages/`: English, German, Spanish, and Italian translations
- `i18n/`, `middleware.ts`: locale configuration and routing
- `public/`: PWA manifest, icons, and generated service-worker assets
- `.github/workflows/deploy.yml`: CI checks and optional guarded Vercel CLI deployment

## Deployment

The supported deployment target is a Node.js host that supports Next.js (for example, Vercel). Run `npm run build` before deploying. The repository does not configure a static export, PHP backend, Docker image, or Netlify adapter; the existing deployment guide is limited to this supported setup. The CI workflow runs install, lint, TypeScript checking, and build. Its Vercel CLI step only runs on `main` when all required secrets are configured; no deployment is performed by local checks.

## License

See [LICENSE](LICENSE).
