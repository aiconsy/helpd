# HelpD implementation notes

What the prototype actually does, and how. For how to run it, see [README.md](README.md).

## Screens

| Screen | Path | Data |
| --- | --- | --- |
| Role picker | `/{locale}` | static |
| Worker | `/{locale}/worker` | `localStorage` (`helpd-workplace`, `helpd-issue-history`) |
| FLS | `/{locale}/fls` | mock issues in component state; escalations written to `helpd-escalated-issues`; a picked photo stays in component state |
| Admin | `/{locale}/admin` | mock analytics; reads `helpd-escalated-issues` |

## Live timers

`lib/use-now.ts` exposes `useNow()`, which returns the current time in milliseconds and re-renders once per second. It is built on `useSyncExternalStore`, so the value comes from an external store rather than an effect that calls `setState`, and the server snapshot is a constant that cannot disagree with the first client render.

## Persistence

`lib/storage.ts` wraps `localStorage` as an external store:

- `useStoredJson(key, parse, fallback)` subscribes a component to a stored value.
- `writeStoredJson(key, value)` writes and notifies subscribers.
- `parseIssueHistory` / `parseEscalatedIssues` validate each entry, so one damaged record cannot hide the whole history.

Worker state is derived, not duplicated: the active issue is the entry in the history whose status is `active`, so the timer and the history cannot drift apart. Nothing is written to `localStorage` on mount.

## Photos on the FLS screen

The photo button opens the device's file picker (`<input type="file" accept="image/*" capture="environment">`, so a phone offers the camera). The chosen file becomes an object URL that is shown in the page and revoked when it is replaced, removed or the screen unmounts. It is never written to `localStorage` and never sent anywhere; there is no upload endpoint in this prototype.

## Escalation flow

FLS escalates an active issue → the issue is appended to `helpd-escalated-issues` with `escalatedBy`, `escalatedAt`, and the worker's notes → the admin screen reads the same key and lists it under "Escalated Issues" with the live duration.

This only works within one browser. There is no server, no account, and no synchronisation between devices.

## Internationalisation

- `i18n/routing.ts` defines the four locales once; `proxy.ts` and `i18n/request.ts` read it.
- `messages/<locale>.json` holds 150 keys per language, identical key sets.
- `app/[locale]/layout.tsx` renders `<html lang={locale}>`, so screen readers get the right language.
- `npm test` fails if a key is missing, empty, or an invalid ICU message.

## Accessibility

- Dialogs are `role="dialog"` with `aria-modal`, labelled headings, Tab containment, Escape to close, and focus returned to the trigger (`lib/use-dialog.ts`).
- The language menu is a listbox with arrow/Home/End/Escape keys and exactly one navigation per choice.
- Icon-only buttons have accessible names; decorative icons and emoji are `aria-hidden`.
- Pinch-zoom is not blocked (the old `maximumScale: 1` / `userScalable: false` viewport settings were removed).

## Not implemented

Authentication, a real backend, real-time sync between users, push notifications, and analytics beyond mock numbers.
