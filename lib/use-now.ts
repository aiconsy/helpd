'use client'

import { useSyncExternalStore } from 'react'

// The clock is an external store. Reading `Date.now()` during render is impure
// (React 19's lint rules reject it, and the server render would disagree with
// the client one), and an effect that calls setState every second causes a
// cascading render on mount. `useSyncExternalStore` covers both: one render per
// tick, and a server snapshot that is stable before hydration.
const subscribe = (onStoreChange: () => void) => {
  const id = setInterval(onStoreChange, 1000)
  return () => clearInterval(id)
}

function getSnapshot() {
  return Math.floor(Date.now() / 1000) * 1000
}

function getServerSnapshot() {
  return 0
}

/** Current time in milliseconds, refreshed once per second. */
export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
