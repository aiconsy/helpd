import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import FLSPage from '@/app/[locale]/fls/page'
import { renderWithIntl } from './render-with-intl'

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/en/fls'
}))

vi.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  )
}))

/** Opens the first issue in the list, which is where the photo button lives. */
function openFirstIssue(container: HTMLElement) {
  const row = container.querySelector('[role="button"]') as HTMLElement
  fireEvent.click(row)
  return screen.getByRole('dialog')
}

function picture(name = 'damage.jpg', type = 'image/jpeg') {
  return new File([new Uint8Array([1, 2, 3, 4])], name, { type })
}

// jsdom cannot hand out object URLs, so the test only checks that one is used.
beforeEach(() => {
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview-photo')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
})

describe('the photo on an issue', () => {
  it('offers a real file picker instead of the old placeholder alert', () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {})
    const { container } = renderWithIntl(<FLSPage />)
    const dialog = openFirstIssue(container)

    const button = within(dialog).getByRole('button', { name: 'Take Photo' })
    fireEvent.click(button)

    expect(alertSpy).not.toHaveBeenCalled()
    const input = dialog.querySelector('input[type="file"]') as HTMLInputElement
    expect(input).not.toBeNull()
    expect(input.accept).toBe('image/*')
    // Phones open the camera directly; desktops open their file dialog.
    expect(input.getAttribute('capture')).toBe('environment')
  })

  it('shows the picked picture in a preview and keeps it out of storage', () => {
    const { container } = renderWithIntl(<FLSPage />)
    const dialog = openFirstIssue(container)
    const storageBefore = JSON.stringify({ ...window.localStorage })

    const input = dialog.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [picture()] } })

    const preview = within(dialog).getByRole('img', { name: 'Selected photo' })
    expect(preview.getAttribute('src')).toBe('blob:preview-photo')
    expect(URL.createObjectURL).toHaveBeenCalledWith(expect.any(File))
    expect(within(dialog).getByText('The photo stays in this browser and is not uploaded.')).toBeInTheDocument()
    // Nothing was stored and nothing was sent.
    expect(JSON.stringify({ ...window.localStorage })).toBe(storageBefore)
  })

  it('lets the picture be removed again', () => {
    const { container } = renderWithIntl(<FLSPage />)
    const dialog = openFirstIssue(container)
    fireEvent.change(dialog.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [picture()] }
    })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove photo' }))

    expect(within(dialog).queryByRole('img', { name: 'Selected photo' })).toBeNull()
    expect(within(dialog).getByRole('button', { name: 'Take Photo' })).toBeInTheDocument()
  })

  it('ignores a file that is not a picture', () => {
    const { container } = renderWithIntl(<FLSPage />)
    const dialog = openFirstIssue(container)

    fireEvent.change(dialog.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [picture('notes.txt', 'text/plain')] }
    })

    expect(within(dialog).queryByRole('img', { name: 'Selected photo' })).toBeNull()
  })

  it('forgets the picture when the dialog is closed', () => {
    const { container } = renderWithIntl(<FLSPage />)
    const dialog = openFirstIssue(container)
    fireEvent.change(dialog.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [picture()] }
    })
    expect(within(dialog).getByRole('img', { name: 'Selected photo' })).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close dialog' }))

    const reopened = openFirstIssue(container)
    expect(within(reopened).queryByRole('img', { name: 'Selected photo' })).toBeNull()
  })
})
