# HelpD

HelpD is a multilingual factory logistics support **prototype** for workers, first-line support (FLS), and administrators. It is built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, and next-intl. English, German, Spanish, and Italian message catalogues are included.

## Current status

The worker interface is a local demonstration: issues are kept in the browser's `localStorage`, and nothing is shared between users or devices. The FLS interface uses mock data; on an issue, a photo can be picked from the device and is only previewed in the page, never stored or uploaded. The admin settings screen saves its values in the same `localStorage` and reads them back after a reload. There is no authentication, no backend, and no production data synchronisation. Do not use this prototype for operational incident handling.

The PWA service worker (Serwist) precaches the build's assets and uses network-first for navigations, so a reload may work offline, but offline use is not guaranteed or tested.

## Run locally

Requires Node.js 24 or newer (`.nvmrc` pins the current LTS, 26) and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`; the proxy (Next.js 16's renamed middleware) redirects to the default English locale. Routes are `/en/worker`, `/en/fls`, and `/en/admin`; the locale prefixes `/de`, `/es`, and `/it` also work.

No environment variables are required for the current prototype.

## Checks

```sh
npm run lint       # ESLint 10 (flat config, next/core-web-vitals)
npm run typecheck  # tsc --noEmit
npm test           # Vitest + Testing Library (jsdom)
npm run build      # production build, generates public/sw.js
npm run check      # all of the above, in that order
```

`npm start` serves the most recent production build.

The build runs with `--webpack` because the Serwist service-worker plugin is a webpack plugin; Next.js 16 would otherwise build with Turbopack and skip it.

## Project layout

- `app/[locale]/`: localized home, worker, FLS, and admin screens
- `app/sw.ts`: service worker source (compiled to `public/sw.js` at build time)
- `components/`: language switcher
- `lib/`: shared types, `localStorage` store, clock and dialog hooks
- `messages/`: English, German, Spanish, and Italian translations
- `i18n/`, `proxy.ts`: locale configuration and routing
- `public/`: PWA manifest, icons, and the generated service worker
- `.github/workflows/`: `ci.yml` (checks) and `deploy.yml` (main-only Vercel deploy)

## Deployment

The supported target is a Node.js host that can run the Next.js server (for example Vercel). Run `npm run build` before deploying; the service worker and its precache manifest are generated during that build, so they are not committed.

See [DEPLOYMENT.md](DEPLOYMENT.md) for details and for why a static export is not supported.

## Licence

See [LICENSE](LICENSE).
