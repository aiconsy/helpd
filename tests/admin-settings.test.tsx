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

const openSettings = () => fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement
const saved = () => JSON.parse(window.localStorage.getItem(STORAGE_KEYS.settings) ?? 'null')

describe('admin settings', () => {
  it('shows the defaults when nothing was saved', () => {
    renderWithIntl(<AdminPage />)
    openSettings()

    expect(field('Default SLA (minutes)').value).toBe('60')
    expect(field('Offline Warning (minutes)').value).toBe('10')
    expect(field('Data Retention (days)').value).toBe('30')
    expect(field('Default Cost per Hour').value).toBe('150')
    expect(field('Default Worker Wage').value).toBe('25')
    expect(field('Overhead Percentage').value).toBe('15')
  })

  it('does not write anything until Save is pressed', () => {
    renderWithIntl(<AdminPage />)
    openSettings()

    fireEvent.change(field('Default SLA (minutes)'), { target: { value: '45' } })

    expect(window.localStorage.getItem(STORAGE_KEYS.settings)).toBeNull()
    expect(field('Default SLA (minutes)').value).toBe('45')
  })

  it('saves the values and shows them again after a reload', () => {
    const first = renderWithIntl(<AdminPage />)
    openSettings()
    fireEvent.change(field('Default SLA (minutes)'), { target: { value: '45' } })
    fireEvent.change(field('Default Cost per Hour'), { target: { value: '180' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Settings' }))

    expect(saved()).toMatchObject({ defaultSlaMinutes: 45, defaultCostPerHour: 180 })
    expect(screen.getByRole('status').textContent).toBe('Settings saved')
    first.unmount()

    // A reload: a fresh screen reads the same localStorage.
    renderWithIntl(<AdminPage />)
    openSettings()
    expect(field('Default SLA (minutes)').value).toBe('45')
    expect(field('Default Cost per Hour').value).toBe('180')
    expect(field('Default Worker Wage').value).toBe('25')
  })

  it('resets to the defaults and stores that too', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ defaultSlaMinutes: 45, defaultCostPerHour: 180 })
    )
    resetStorageCache()

    renderWithIntl(<AdminPage />)
    openSettings()
    expect(field('Default SLA (minutes)').value).toBe('45')

    fireEvent.click(screen.getByRole('button', { name: 'Reset to Defaults' }))

    expect(field('Default SLA (minutes)').value).toBe('60')
    expect(saved()).toMatchObject({ defaultSlaMinutes: 60, defaultCostPerHour: 150 })
    expect(screen.getByRole('status').textContent).toBe('Settings reset to defaults')
  })

  it('keeps a half-damaged saved object instead of throwing it away', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ defaultSlaMinutes: 15, overheadPercentage: 'lots', dataRetentionDays: -3 })
    )
    resetStorageCache()

    renderWithIntl(<AdminPage />)
    openSettings()

    expect(field('Default SLA (minutes)').value).toBe('15')
    // Unusable values fall back one by one.
    expect(field('Overhead Percentage').value).toBe('15')
    expect(field('Data Retention (days)').value).toBe('30')
  })

  it('applies the saved cost and wage to the workplace table', () => {
    const first = renderWithIntl(<AdminPage />)
    openSettings()
    fireEvent.change(field('Default Cost per Hour'), { target: { value: '200' } })
    fireEvent.change(field('Default Worker Wage'), { target: { value: '40' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Settings' }))

    fireEvent.click(screen.getByRole('button', { name: 'Workplaces' }))
    let spinbuttons = within(first.container).getAllByRole('spinbutton')
    expect(spinbuttons[0]).toHaveValue(200)
    expect(spinbuttons[1]).toHaveValue(40)
    first.unmount()

    // The same after a reload.
    const second = renderWithIntl(<AdminPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Workplaces' }))
    spinbuttons = within(second.container).getAllByRole('spinbutton')
    expect(spinbuttons[0]).toHaveValue(200)
    expect(spinbuttons[1]).toHaveValue(40)
  })

  it('uses the saved default SLA for a new issue type', () => {
    window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify({ defaultSlaMinutes: 15 }))
    resetStorageCache()

    renderWithIntl(<AdminPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Issue Management' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add Issue Type' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Network Issue' } })
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Technical' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))

    const row = screen.getByText('Network Issue').closest('tr')
    expect(row).not.toBeNull()
    expect(within(row as HTMLElement).getByText('15 min')).toBeInTheDocument()
  })
})
