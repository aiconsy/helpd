import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { useStoredJson, parseIssueHistory, parseWorkplace, readStoredJson, resetStorageCache, writeStoredJson } from '@/lib/storage'
import { STORAGE_KEYS, type Issue } from '@/lib/types'

const savedIssue = {
  id: 'saved-1',
  type: 'Machine Fault',
  startTime: '2027-01-01T08:00:00.000Z',
  workplace: 5,
  status: 'active'
}

beforeEach(() => {
  window.localStorage.clear()
  resetStorageCache()
})

describe('parseIssueHistory', () => {
  it('restores dates and keeps valid entries', () => {
    const issues = parseIssueHistory(JSON.stringify([savedIssue]))
    expect(issues).toHaveLength(1)
    expect(issues[0].startTime).toBeInstanceOf(Date)
    expect(issues[0].startTime.toISOString()).toBe(savedIssue.startTime)
    expect(issues[0].status).toBe('active')
  })

  it('drops corrupt entries instead of throwing the whole history away', () => {
    const issues = parseIssueHistory(
      JSON.stringify([{ id: 'bad' }, savedIssue, { id: '2', type: 'x', startTime: 'not-a-date' }])
    )
    expect(issues.map((issue) => issue.id)).toEqual(['saved-1'])
  })

  it('returns an empty list for a non-array payload', () => {
    expect(parseIssueHistory(JSON.stringify({ nope: true }))).toEqual([])
  })
})

describe('parseWorkplace', () => {
  it('accepts a positive station number', () => {
    expect(parseWorkplace('42')).toBe(42)
  })

  it('falls back to station 1 for junk', () => {
    expect(parseWorkplace('0')).toBe(1)
    expect(parseWorkplace('abc')).toBe(1)
    expect(parseWorkplace('-3')).toBe(1)
  })
})

describe('stored JSON', () => {
  it('round-trips a history without losing dates', () => {
    const issues: Issue[] = parseIssueHistory(JSON.stringify([savedIssue]))
    writeStoredJson(STORAGE_KEYS.issueHistory, issues)

    const raw = window.localStorage.getItem(STORAGE_KEYS.issueHistory)
    expect(raw).not.toBeNull()
    const restored = readStoredJson(STORAGE_KEYS.issueHistory, parseIssueHistory, [])
    expect(restored).toHaveLength(1)
    expect(restored[0].startTime.toISOString()).toBe(savedIssue.startTime)
  })

  it('falls back instead of throwing when the stored value is corrupt', () => {
    window.localStorage.setItem(STORAGE_KEYS.issueHistory, '{not json')
    resetStorageCache()
    expect(readStoredJson(STORAGE_KEYS.issueHistory, parseIssueHistory, [])).toEqual([])
  })

  it('re-renders subscribers after a write', () => {
    function Counter() {
      const issues = useStoredJson<Issue[]>(STORAGE_KEYS.issueHistory, parseIssueHistory, [])
      return <p>count:{issues.length}</p>
    }

    render(<Counter />)
    expect(screen.getByText('count:0')).toBeInTheDocument()

    act(() => {
      writeStoredJson(STORAGE_KEYS.issueHistory, [savedIssue])
    })
    expect(screen.getByText('count:1')).toBeInTheDocument()
  })
})
