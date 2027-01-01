import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { renderWithIntl } from './render-with-intl'

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }))

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
  useRouter: () => ({ push: pushMock }),
  usePathname: () => '/en/worker'
}))

describe('language switcher', () => {
  it('navigates exactly once when a language is chosen', () => {
    // The option buttons used to handle Enter/Space themselves *and* fire their
    // click handler, so a keyboard choice navigated twice.
    pushMock.mockClear()
    renderWithIntl(<LanguageSwitcher currentLocale="en" />)

    fireEvent.click(screen.getByRole('button', { name: /Current language/ }))
    fireEvent.click(screen.getByRole('option', { name: /Deutsch/ }))

    expect(pushMock).toHaveBeenCalledTimes(1)
    expect(pushMock).toHaveBeenCalledWith('/de/worker')
  })

  it('exposes the list state and closes on Escape', () => {
    pushMock.mockClear()
    renderWithIntl(<LanguageSwitcher currentLocale="en" />)

    const trigger = screen.getByRole('button', { name: /Current language/ })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
    expect(pushMock).not.toHaveBeenCalled()
  })
})
