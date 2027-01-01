import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import AdminPage from '@/app/[locale]/admin/page'
import { STORAGE_KEYS } from '@/lib/types'
import { resetStorageCache } from '@/lib/storage'
import { renderWithIntl } from './render-with-intl'

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/en/admin'
}))

vi.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  )
}))

const escalated = {
  id: 'esc-1',
  type: 'Safety Issue',
  startTime: '2027-01-01T08:00:00.000Z',
  workplace: 8,
  status: 'escalated',
  escalatedBy: 'FLS User',
  escalatedAt: '2027-01-01T08:20:00.000Z',
  notes: 'Spill on floor',
  flsNotes: 'Area closed'
}

describe('admin screen', () => {
  it('renders the same demo workplace values on every render', () => {
    // Math.random() used to run during render, so the server HTML and the
    // hydrated client disagreed on every input value on the Workplaces tab.
    window.localStorage.clear()
    resetStorageCache()

    const first = renderWithIntl(<AdminPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Workplaces' }))
    const firstValues = within(first.container)
      .getAllByRole('spinbutton')
      .map((input) => (input as HTMLInputElement).value)
    first.unmount()

    const second = renderWithIntl(<AdminPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Workplaces' }))
    const secondValues = within(second.container)
      .getAllByRole('spinbutton')
      .map((input) => (input as HTMLInputElement).value)

    expect(firstValues).toHaveLength(40)
    expect(secondValues).toEqual(firstValues)
  })

  it('lists escalated issues that FLS stored, with the translated count', () => {
    window.localStorage.setItem(STORAGE_KEYS.escalatedIssues, JSON.stringify([escalated]))
    resetStorageCache()

    renderWithIntl(<AdminPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Escalated Issues' }))

    expect(screen.getByText('1 issue escalated')).toBeInTheDocument()
    expect(screen.getByText('Safety Issue')).toBeInTheDocument()
    expect(screen.getByText('Station 8')).toBeInTheDocument()
    expect(screen.getByText('Area closed')).toBeInTheDocument()
  })

  it('keeps the empty state when nothing was escalated', () => {
    window.localStorage.clear()
    resetStorageCache()

    renderWithIntl(<AdminPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Escalated Issues' }))

    expect(screen.getByText('No Escalated Issues')).toBeInTheDocument()
    expect(screen.getByText('0 issues escalated')).toBeInTheDocument()
  })

  it('names the icon-only edit and delete buttons', () => {
    window.localStorage.clear()
    resetStorageCache()

    renderWithIntl(<AdminPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Issue Management' }))

    expect(screen.getAllByRole('button', { name: /^Edit / }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /^Delete / }).length).toBeGreaterThan(0)
  })

  it('opens an accessible dialog for adding an issue type', () => {
    window.localStorage.clear()
    resetStorageCache()

    renderWithIntl(<AdminPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Issue Management' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add Issue Type' }))

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByLabelText('Name')).toBeInTheDocument()

    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
