# HelpD project summary

## What it is

A multilingual prototype of a factory logistics support app with three roles: workers report issues with live timers, FLS (first-line support) monitors and escalates them, and administrators see escalated issues plus configuration screens.

## Stack

- Next.js 16 (App Router, `proxy.ts` for locale routing)
- React 19, TypeScript 6
- Tailwind CSS 4
- next-intl, English / German / Spanish / Italian
- Serwist service worker (PWA, generated at build time)
- No backend: state lives in the browser's `localStorage`

## Screens

1. **Worker** (`/{locale}/worker`): report an issue, live timer, notes, station picker
2. **FLS** (`/{locale}/fls`): issue list, filters, notes, resolve, escalate
3. **Admin** (`/{locale}/admin`): overview, issue types, workplaces, escalated issues, settings (not persisted)

## Status

Prototype, **not** production ready. There is no authentication, no shared backend, and no data synchronisation between users or devices; the FLS and admin screens show mock data. See [README.md](README.md) for the honest status and [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) for how it works.

## Checks

```sh
npm run check   # lint, type check, tests, production build
```

## Ideas for later rounds

- Backend with persisted issues and real authentication
- Real-time updates between worker, FLS, and admin
- A settings screen that actually saves its values
- Real photography instead of the placeholder camera alert
- "Role-based access control" is not implemented; the role picker is navigation only
