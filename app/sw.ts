import { defaultCache } from '@serwist/next/worker'
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist'
import { Serwist } from 'serwist'

// `self.__SW_MANIFEST` is replaced at build time with the list of this build's
// assets (see `injectionPoint` in @serwist/next).
declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined
  }
}

declare const self: ServiceWorkerGlobalScope

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  // Serwist's default cache: network-first for navigations and API calls,
  // stale-while-revalidate for static assets. Same intent as the previous
  // next-pwa Workbox routes, without caching cross-origin responses forever.
  runtimeCaching: defaultCache
})

serwist.addEventListeners()
