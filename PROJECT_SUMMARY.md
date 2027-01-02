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
2. **FLS** (`/{locale}/fls`): issue list, filters, notes, resolve, escalate, photo picker (preview only)
3. **Admin** (`/{locale}/admin`): overview, issue types, workplaces, escalated issues, settings (saved in the browser)

## Status

Prototype, **not** production ready. There is no authentication, no shared backend, and no data synchronisation between users or devices; the FLS and admin screens show mock data. See [README.md](README.md) for the honest status and [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) for how it works.

## Checks

```sh
npm run check   # lint, type check, tests, production build
```

## Built in this round

- A settings screen that saves its values in the browser and shows them again after a reload; the
  default SLA feeds new issue types and the cost defaults seed the workplace table
- A real photo picker on FLS issues, replacing the placeholder camera alert: the picture is
  previewed from a local object URL and never uploaded or stored

## Ideas for later rounds

- Backend with persisted issues and real authentication
- Real-time updates between worker, FLS, and admin
- "Role-based access control" is not implemented; the role picker is navigation only
