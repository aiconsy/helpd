'use client'

import { useSyncExternalStore } from 'react'
import type { EscalatedIssue, Issue, IssueStatus } from './types'

// Browser storage is an external store: components read it through
// `useSyncExternalStore` instead of copying it into state inside an effect.
// That removes the mount-order trap where a "save" effect ran before the
// "load" effect had filled state and overwrote the saved value with a default.
const listeners = new Set<() => void>()
const snapshotCache = new Map<string, { raw: string | null; value: unknown }>()

function notify() {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

/** Write JSON to localStorage and re-render every subscriber. */
export function writeStoredJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return
  try {
    const raw = JSON.stringify(value)
    window.localStorage.setItem(key, raw)
    snapshotCache.set(key, { raw, value })
  } catch (error) {
    // A full quota or a private-mode browser must not break the screen.
    console.error(`Could not save "${key}" to localStorage`, error)
    return
  }
  notify()
}

/** Read JSON from localStorage, returning `fallback` when it is absent or invalid. */
export function readStoredJson<T>(
  key: string,
  parse: (raw: string) => T,
  fallback: T
): T {
  if (typeof window === 'undefined') return fallback
  const raw = window.localStorage.getItem(key)
  const cached = snapshotCache.get(key)
  if (cached && cached.raw === raw) return cached.value as T

  let value = fallback
  if (raw !== null) {
    try {
      value = parse(raw)
    } catch (error) {
      console.error(`Could not read "${key}" from localStorage`, error)
      value = fallback
    }
  }
  snapshotCache.set(key, { raw, value })
  return value
}

/** Subscribe a component to a JSON value in localStorage. */
export function useStoredJson<T>(
  key: string,
  parse: (raw: string) => T,
  fallback: T
): T {
  return useSyncExternalStore(
    subscribe,
    () => readStoredJson(key, parse, fallback),
    () => fallback
  )
}

/** Test helper: drop cached snapshots so a fresh localStorage is observed. */
export function resetStorageCache(): void {
  snapshotCache.clear()
}

const ISSUE_STATUSES: IssueStatus[] = ['active', 'resolved', 'escalated']

function asDate(value: unknown): Date | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/**
 * Turn one stored entry into an Issue, or undefined when it is unusable.
 * Saved data can come from an older build, so every field is checked instead of
 * trusting it: a single bad entry used to throw and hide the whole history.
 */
function parseIssue(value: unknown): Issue | undefined {
  if (!isRecord(value)) return undefined
  const startTime = asDate(value.startTime)
  if (typeof value.id !== 'string' || typeof value.type !== 'string' || !startTime) {
    return undefined
  }
  const status = ISSUE_STATUSES.includes(value.status as IssueStatus)
    ? (value.status as IssueStatus)
    : 'resolved'
  const workplace = Number(value.workplace)

  return {
    id: value.id,
    type: value.type,
    startTime,
    endTime: asDate(value.endTime),
    duration: typeof value.duration === 'number' ? value.duration : undefined,
    notes: typeof value.notes === 'string' ? value.notes : undefined,
    workplace: Number.isFinite(workplace) && workplace > 0 ? workplace : 1,
    status
  }
}

export function parseIssueHistory(raw: string): Issue[] {
  const parsed: unknown = JSON.parse(raw)
  if (!Array.isArray(parsed)) return []
  return parsed.map(parseIssue).filter((issue): issue is Issue => issue !== undefined)
}

export function parseEscalatedIssues(raw: string): EscalatedIssue[] {
  const parsed: unknown = JSON.parse(raw)
  if (!Array.isArray(parsed)) return []
  const result: EscalatedIssue[] = []
  for (const entry of parsed) {
    const issue = parseIssue(entry)
    const escalatedAt = isRecord(entry) ? asDate(entry.escalatedAt) : undefined
    if (!issue || !escalatedAt) continue
    result.push({
      ...issue,
      status: 'escalated',
      escalatedAt,
      escalatedBy:
        isRecord(entry) && typeof entry.escalatedBy === 'string'
          ? entry.escalatedBy
          : 'FLS',
      flsNotes:
        isRecord(entry) && typeof entry.flsNotes === 'string'
          ? entry.flsNotes
          : undefined
    })
  }
  return result
}

export function parseWorkplace(raw: string): number {
  const value = Number.parseInt(raw, 10)
  return Number.isFinite(value) && value > 0 ? value : 1
}
