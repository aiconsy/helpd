import type { ReactElement } from 'react'
import { NextIntlClientProvider } from 'next-intl'
import { render } from '@testing-library/react'
import en from '../messages/en.json'

/** Render a screen the way the [locale] layout does, in English. */
export function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      {ui}
    </NextIntlClientProvider>
  )
}
