export type AppLang = 'pt' | 'en' | 'es'

export interface ResolvedValue<T> {
  value: T
  resolvedLang: AppLang
  isFallback: boolean
}

/**
 * Resolve textos localizados (títulos, eixos, disclaimers) com fallback: lang -> pt -> en -> es.
 */
export function resolveLocalizedText(
  map: Partial<Record<AppLang, string | null | undefined>>,
  requestedLang: AppLang,
  legacyFallback = '',
): ResolvedValue<string> {
  const order: AppLang[] =
    requestedLang === 'pt' ? ['pt', 'en', 'es'] : [requestedLang, 'pt', 'en', 'es']

  for (const lang of order) {
    const raw = map[lang]?.trim()
    if (raw) {
      return {
        value: raw,
        resolvedLang: lang,
        isFallback: lang !== requestedLang,
      }
    }
  }

  return {
    value: legacyFallback,
    resolvedLang: 'pt',
    isFallback: requestedLang !== 'pt',
  }
}

/**
 * Resolve assets internos (PDF, slides, dossiê, vídeo) sempre caindo para 'pt' quando ausentes em EN/ES.
 */
export function resolveLocalizedAsset<T>(
  map: Partial<Record<AppLang, T | null | undefined>>,
  requestedLang: AppLang,
): ResolvedValue<T | null> {
  const hasValue = (v: T | null | undefined): v is T => {
    if (v === null || v === undefined) return false
    if (typeof v === 'string') return v.trim().length > 0
    if (Array.isArray(v)) return v.length > 0
    return true
  }

  if (hasValue(map[requestedLang])) {
    return { value: map[requestedLang] as T, resolvedLang: requestedLang, isFallback: false }
  }

  if (requestedLang !== 'pt' && hasValue(map.pt)) {
    return { value: map.pt as T, resolvedLang: 'pt', isFallback: true }
  }

  return { value: null, resolvedLang: requestedLang, isFallback: false }
}

export function getFallbackNoticeText(requestedLang: AppLang): string | null {
  if (requestedLang === 'en') {
    return 'Available in Portuguese (English version in production)'
  }
  if (requestedLang === 'es') {
    return 'Disponible en portugués (versión en español en producción)'
  }
  return null
}

export function getPendingVideoCardText(requestedLang: AppLang): { title: string; body: string } {
  if (requestedLang === 'en') {
    return {
      title: 'Video lesson in final production',
      body: 'Video lesson in final production — slides, PDF study guide, official dossier, and quiz are already available below.',
    }
  }
  if (requestedLang === 'es') {
    return {
      title: 'Videoclase en fase final de producción',
      body: 'Videoclase en fase final de producción — diapositivas, guía en PDF, dossier oficial y cuestionario ya están disponibles abajo.',
    }
  }
  return {
    title: 'Videoaula em fase final de produção',
    body: 'Videoaula em fase final de produção — slides, apostila em PDF, dossiê oficial e quiz já estão disponíveis abaixo.',
  }
}
