# HelpD in one page

HelpD is a **prototype** of a multilingual factory support app: workers report problems with live timers, FLS (first-line support) manages and escalates them, and administrators see escalated issues.

## What works

- Issue timers that tick once per second without a page refresh
- Four languages (English, German, Spanish, Italian) with one-click switching, including `<html lang>` for screen readers
- Worker history and the current station survive a reload (`localStorage`)
- Escalation from FLS to the admin screen within the same browser
- A photo picked on an FLS issue: previewed from a local object URL, never uploaded and never stored
- Installable PWA with a service worker generated at build time

## What it is not

- **Not production ready.** No login, no backend, no data shared between users or devices: every browser has its own copy of the data.
- **Not offline-first.** The service worker caches the build and serves navigations network-first; going offline is not tested or guaranteed.
- The FLS and admin screens use mock data. The admin settings (default SLA, warning and retention times, cost defaults) are saved in this browser and come back after a reload.

## Try it

```sh
npm ci
npm run dev
# http://localhost:3000
```

No login. Pick a role on the start screen. `npm run check` runs lint, type check, tests, and a production build.

## Stack

Next.js 16, React 19, TypeScript 6, Tailwind CSS 4, next-intl, Serwist.
