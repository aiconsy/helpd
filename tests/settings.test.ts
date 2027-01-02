import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, parseSettings, toSettingValue } from '@/lib/settings'

describe('saved settings', () => {
  it('returns the defaults for anything that is not a settings object', () => {
    expect(parseSettings('null')).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings('[]')).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings('"text"')).toEqual(DEFAULT_SETTINGS)
  })

  it('keeps every usable value and defaults only the broken one', () => {
    const settings = parseSettings(
      JSON.stringify({
        defaultSlaMinutes: 15,
        offlineWarningMinutes: 'soon',
        dataRetentionDays: null,
        defaultCostPerHour: -5,
        defaultWorkerWage: 40,
        overheadPercentage: 12.5
      })
    )

    expect(settings).toEqual({
      ...DEFAULT_SETTINGS,
      defaultSlaMinutes: 15,
      defaultWorkerWage: 40,
      overheadPercentage: 12.5
    })
  })

  it('keeps zero, which is a real setting', () => {
    expect(parseSettings(JSON.stringify({ overheadPercentage: 0 })).overheadPercentage).toBe(0)
  })
})

describe('values typed into the form', () => {
  it('reads a number', () => {
    expect(toSettingValue('45', 60)).toBe(45)
    expect(toSettingValue('12.5', 0)).toBe(12.5)
  })

  it('falls back when the box is empty or holds something that is not a number', () => {
    expect(toSettingValue('', 60)).toBe(60)
    expect(toSettingValue('   ', 60)).toBe(60)
    expect(toSettingValue('abc', 60)).toBe(60)
    expect(toSettingValue('-3', 60)).toBe(60)
  })
})
