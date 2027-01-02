// The admin settings screen. They are stored in this browser only — the
// prototype has no backend — and the screen reads them back through the
// localStorage store, so a reload shows what was saved.

export interface Settings {
  defaultSlaMinutes: number
  offlineWarningMinutes: number
  dataRetentionDays: number
  defaultCostPerHour: number
  defaultWorkerWage: number
  overheadPercentage: number
}

export const DEFAULT_SETTINGS: Settings = {
  defaultSlaMinutes: 60,
  offlineWarningMinutes: 10,
  dataRetentionDays: 30,
  defaultCostPerHour: 150,
  defaultWorkerWage: 25,
  overheadPercentage: 15
}

export const SETTING_FIELDS = Object.keys(DEFAULT_SETTINGS) as Array<keyof Settings>

function isUsableNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

/**
 * Reads saved settings. Every value is checked on its own, so a file written by
 * an older build (or a hand-edited one) keeps the fields it can and defaults
 * the rest instead of losing everything.
 */
export function parseSettings(raw: string): Settings {
  const parsed: unknown = JSON.parse(raw)
  if (typeof parsed !== 'object' || parsed === null) return DEFAULT_SETTINGS

  const record = parsed as Record<string, unknown>
  const settings: Settings = { ...DEFAULT_SETTINGS }
  for (const field of SETTING_FIELDS) {
    if (isUsableNumber(record[field])) settings[field] = record[field]
  }
  return settings
}

/** Turns what is typed in a number input into a value to save. */
export function toSettingValue(raw: string, fallback: number): number {
  if (raw.trim() === '') return fallback
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 ? value : fallback
}
