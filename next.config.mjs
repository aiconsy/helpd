import withSerwistInit from '@serwist/next'
import createNextIntlPlugin from 'next-intl/plugin'

const withSerwist = withSerwistInit({
  // Serwist (maintained Workbox fork) replaces the abandoned `next-pwa`.
  swSrc: 'app/sw.ts',
  swDest: 'public/sw.js',
  register: true,
  // No service worker in development, same as before: a stale precache while
  // iterating is a debugging trap.
  disable: process.env.NODE_ENV === 'development'
})

// next-intl v4: request config lives in `i18n/request.ts` (was `i18n.ts`).
const withNextIntl = createNextIntlPlugin('./i18n/request.ts')

export default withNextIntl(withSerwist({}))
