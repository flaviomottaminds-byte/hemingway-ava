import {
  TRANSCRIPT_I18N,
  TRANSCRIPT_LOCALE_MAP,
  type TranscriptLanguage,
} from '../i18n/transcriptI18n'

export function formatTranscriptDate(
  value: string | Date | null | undefined,
  lang: TranscriptLanguage,
  style: 'long' | 'medium' | 'short' = 'long',
): string {
  if (value === null || value === undefined || value === '') return ''

  const locale = TRANSCRIPT_LOCALE_MAP[lang] || 'pt-BR'

  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    const [y, m, d] = value.trim().split('-').map(Number)
    const utcDate = new Date(Date.UTC(y, m - 1, d))
    return new Intl.DateTimeFormat(locale, {
      dateStyle: style,
      timeZone: 'UTC',
    }).format(utcDate)
  }

  const parsed = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''

  return new Intl.DateTimeFormat(locale, {
    dateStyle: style,
  }).format(parsed)
}

export function formatTranscriptDateTime(
  value: string | Date | null | undefined,
  lang: TranscriptLanguage,
): string {
  if (value === null || value === undefined || value === '') return ''
  const parsed = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''

  const locale = TRANSCRIPT_LOCALE_MAP[lang] || 'pt-BR'
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed)
}

export function formatTranscriptNumber(
  value: number | null | undefined,
  lang: TranscriptLanguage,
  decimals = 1,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return TRANSCRIPT_I18N[lang].curriculum.gradeNotAvailable
  }
  const locale = TRANSCRIPT_LOCALE_MAP[lang] || 'pt-BR'
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: Number.isInteger(value) ? 0 : decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatTranscriptPercent(
  value: number | null | undefined,
  lang: TranscriptLanguage,
  decimals = 1,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return TRANSCRIPT_I18N[lang].curriculum.gradeNotAvailable
  }
  return `${formatTranscriptNumber(value, lang, decimals)}%`
}
