import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import WorkerPage from '@/app/[locale]/worker/page'
import { STORAGE_KEYS } from '@/lib/types'
import { parseIssueHistory, resetStorageCache } from '@/lib/storage'
import { renderWithIntl } from './render-with-intl'

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/en/worker'
}))

vi.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  )
}))

const savedActiveIssue = {
  id: 'saved-1',
  type: 'Machine Fault',
  startTime: new Date('2027-01-01T08:00:00.000Z').toISOString(),
  workplace: 5,
  status: 'active'
}

let consoleError: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  window.localStorage.clear()
  resetStorageCache()
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  expect(consoleError, 'no console.error during the test').not.toHaveBeenCalled()
  consoleError.mockRestore()
})

describe('worker screen', () => {
  it('shows the history that was saved by an earlier visit', () => {
    window.localStorage.setItem(STORAGE_KEYS.issueHistory, JSON.stringify([savedActiveIssue]))
    window.localStorage.setItem(STORAGE_KEYS.workplace, '5')
    resetStorageCache()

    renderWithIntl(<WorkerPage />)

    // The active issue card is restored, so the timer and stop button exist.
    expect(screen.getByText('Active Issue')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stop current timer' })).toBeInTheDocument()
    expect(screen.getByText('Station 5')).toBeInTheDocument()
  })

  it('does not write to localStorage just because the screen mounted', () => {
    // This is the bug that was fixed: "save" effects used to run on mount,
    // before the saved state had been read, and wrote defaults over it.
    window.localStorage.setItem(STORAGE_KEYS.issueHistory, JSON.stringify([savedActiveIssue]))
    window.localStorage.setItem(STORAGE_KEYS.workplace, '9')
    resetStorageCache()

    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    renderWithIntl(<WorkerPage />)

    expect(setItem).not.toHaveBeenCalled()
    expect(window.localStorage.getItem(STORAGE_KEYS.workplace)).toBe('9')
    setItem.mockRestore()
  })

  it('starts a timer, disables the other buttons and persists the issue', () => {
    window.localStorage.setItem(STORAGE_KEYS.workplace, '12')
    resetStorageCache()

    renderWithIntl(<WorkerPage />)

    fireEvent.click(screen.getByRole('button', { name: 'Report No Materials issue' }))

    const stored = parseIssueHistory(window.localStorage.getItem(STORAGE_KEYS.issueHistory) ?? '[]')
    expect(stored).toHaveLength(1)
    expect(stored[0]).toMatchObject({ type: 'No Materials', workplace: 12, status: 'active' })
    expect(screen.getByRole('button', { name: 'Stop current timer' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Report Machine Fault issue' })).toBeDisabled()
  })

  it('opens the notes dialog, closes it with Escape and saves the note', () => {
    window.localStorage.setItem(STORAGE_KEYS.issueHistory, JSON.stringify([savedActiveIssue]))
    resetStorageCache()

    renderWithIntl(<WorkerPage />)

    fireEvent.click(screen.getByRole('button', { name: 'Add notes to current issue' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')

    fireEvent.change(screen.getByLabelText('Issue description'), {
      target: { value: 'Waiting for the forklift' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save Notes' }))

    const stored = parseIssueHistory(window.localStorage.getItem(STORAGE_KEYS.issueHistory) ?? '[]')
    expect(stored[0].notes).toBe('Waiting for the forklift')

    fireEvent.click(screen.getByRole('button', { name: 'Add notes to current issue' }))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
