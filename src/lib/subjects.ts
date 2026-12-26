/** Fixed list of class subject codes, in display order. */
export const SUBJECTS = [
  'ETC15',
  'PLC14',
  'CYE12',
  'MAE11',
  'ESC131',
  'ESC132',
  'ESC133',
  'ESC134',
  'ESC135',
  'HSCC16',
  'HSCC18',
  'AEC17',
] as const

export type SubjectCode = (typeof SUBJECTS)[number]

export function isKnownSubject(value: string): value is SubjectCode {
  return (SUBJECTS as readonly string[]).includes(value)
}

// Longest codes first so e.g. ESC131 is tried before any shorter prefix.
const MATCHERS = [...SUBJECTS]
  .sort((a, b) => b.length - a.length)
  .map((code) => ({ code, re: new RegExp('\\b' + code + '\\b', 'i') }))

/**
 * Re-classify a free-text subject to its code when it contains one of the
 * known codes as a whole word (case-insensitive), e.g. "ETC15 - Intro to AI" -> "ETC15".
 * Otherwise returns the trimmed original.
 */
export function normalizeSubject(raw: string): string {
  const value = (raw ?? '').trim()
  for (const { code, re } of MATCHERS) {
    if (re.test(value)) return code
  }
  return value
}
