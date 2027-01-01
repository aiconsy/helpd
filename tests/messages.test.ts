import { describe, expect, it } from 'vitest'
import IntlMessageFormat from 'intl-messageformat'

import en from '../messages/en.json'
import de from '../messages/de.json'
import es from '../messages/es.json'
import itMessages from '../messages/it.json'

const locales = { en, de, es, it: itMessages } as const
const localeNames = Object.keys(locales) as Array<keyof typeof locales>

type Messages = { [key: string]: string | Messages }

function flatten(messages: Messages, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [key, value] of Object.entries(messages)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') {
      result[path] = value
    } else {
      Object.assign(result, flatten(value, path))
    }
  }
  return result
}

const flattened = Object.fromEntries(
  localeNames.map((locale) => [locale, flatten(locales[locale] as Messages)])
) as Record<keyof typeof locales, Record<string, string>>

// Values used when a message has placeholders. Only the keys that exist.
const sampleArgs = {
  station: 7,
  issue: 'Machine Fault',
  status: 'Active',
  type: 'Machine Fault',
  language: 'Deutsch',
  count: 2
}

describe('translation catalogues', () => {
  it('has the same keys in all four languages', () => {
    const reference = Object.keys(flattened.en).sort()
    for (const locale of localeNames) {
      expect(Object.keys(flattened[locale]).sort(), `${locale} keys`).toEqual(reference)
    }
  })

  it('has no empty strings', () => {
    for (const locale of localeNames) {
      const empties = Object.entries(flattened[locale])
        .filter(([, value]) => value.trim() === '')
        .map(([key]) => key)
      expect(empties, `${locale} empty values`).toEqual([])
    }
  })

  it('parses every message as ICU and formats without throwing', () => {
    for (const locale of localeNames) {
      for (const [key, pattern] of Object.entries(flattened[locale])) {
        const format = new IntlMessageFormat(pattern, locale)
        expect(() => format.format(sampleArgs), `${locale}:${key}`).not.toThrow()
      }
    }
  })

  it('pluralises the escalated count for singular and plural', () => {
    const one = new IntlMessageFormat(flattened.en['admin.escalatedCount'], 'en')
    const other = new IntlMessageFormat(flattened.en['admin.escalatedCount'], 'en')
    expect(one.format({ count: 1 })).toBe('1 issue escalated')
    expect(other.format({ count: 3 })).toBe('3 issues escalated')
  })

  it('translates the escalated-issue screen instead of falling back to English', () => {
    // These strings used to be hard-coded in the admin page; the keys are new,
    // so assert they are actually translated rather than copied.
    for (const locale of ['de', 'es', 'it'] as const) {
      expect(flattened[locale]['admin.escalatedIssues']).not.toBe(
        flattened.en['admin.escalatedIssues']
      )
      expect(flattened[locale]['a11y.closeDialog']).not.toBe(
        flattened.en['a11y.closeDialog']
      )
    }
  })
})
