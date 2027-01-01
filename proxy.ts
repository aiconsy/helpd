import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

// Next.js 16 renamed the `middleware` convention to `proxy`. The logic is
// unchanged: next-intl negotiates the locale from the path prefix.
export default createMiddleware(routing)

export const config = {
  // Match only internationalized pathnames
  matcher: ['/', '/(de|en|es|it)/:path*']
}
