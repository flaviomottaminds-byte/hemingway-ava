import type { TranscriptLanguage } from './transcriptI18n'

export interface DripDictionary {
  dripRuleTitle: string
  dripRuleDescription: string
  welcomeModalSubtitle: string
  weekScheduleSummary: string
  unlocksOn: string
  daysRemaining: string
  oneDayRemaining: string
  unlockedToday: string
  lockedLessonMessage: string
  acknowledgeButton: string
  nextUnlockLabel: string
  allWeeksUnlocked: string
  firstAccessLabel: string
  notAccessedYet: string
  adminBypassBadge: string
  adminPreviewNotice: string
  weekLabel: string
  backToCurriculum: string
  availableBadge: string
  lockedBadge: string
  transcriptDripNote: string
}

export const DRIP_I18N: Record<TranscriptLanguage, DripDictionary> = {
  pt: {
    dripRuleTitle: 'Cronograma de Liberação Semanal',
    dripRuleDescription:
      'Para garantir assimilação sólida do conteúdo, uma nova semana de aulas é liberada a cada {days} dias a partir do seu primeiro acesso ({firstAccess}).',
    welcomeModalSubtitle:
      'Seu acesso foi registrado hoje! Confira abaixo como as semanas do curso serão liberadas progressivamente:',
    weekScheduleSummary: 'Semana {week} — Liberação em {date}',
    unlocksOn: 'Disponível em {date}',
    daysRemaining: 'Faltam {days} dias',
    oneDayRemaining: 'Falta 1 dia',
    unlockedToday: 'Liberada hoje',
    lockedLessonMessage:
      'Esta aula pertence à Semana {week} e ainda está bloqueada pelo cronograma semanal do curso. Ela será liberada automaticamente em {date}.',
    acknowledgeButton: 'Entendi e iniciar Semana 1',
    nextUnlockLabel: 'Próxima liberação: Semana {week} em {date}',
    allWeeksUnlocked: 'Todas as semanas deste curso já estão liberadas para você.',
    firstAccessLabel: '1º Acesso em',
    notAccessedYet: 'Primeiro acesso será registrado hoje',
    adminBypassBadge: 'Acesso Antecipado (Bypass Admin)',
    adminPreviewNotice: 'Preview Admin — aluno verá esta semana bloqueada até {date}',
    weekLabel: 'Semana {week}',
    backToCurriculum: 'Voltar para a Grade Curricular',
    availableBadge: 'Disponível',
    lockedBadge: 'Bloqueada',
    transcriptDripNote:
      'Nota de cronograma: Este curso adota liberação semanal progressiva a cada {days} dias a partir do primeiro acesso do aluno.',
  },
  en: {
    dripRuleTitle: 'Weekly Release Schedule',
    dripRuleDescription:
      'To ensure solid mastery of the material, a new module week is unlocked every {days} days starting from your first course access ({firstAccess}).',
    welcomeModalSubtitle:
      'Your first access was recorded today! Review how your course weeks will unlock progressively:',
    weekScheduleSummary: 'Week {week} — Unlocks on {date}',
    unlocksOn: 'Available on {date}',
    daysRemaining: '{days} days remaining',
    oneDayRemaining: '1 day remaining',
    unlockedToday: 'Unlocked today',
    lockedLessonMessage:
      'This lesson belongs to Week {week} and is currently locked under the weekly release schedule. It will unlock automatically on {date}.',
    acknowledgeButton: 'I understand — Start Week 1',
    nextUnlockLabel: 'Next unlock: Week {week} on {date}',
    allWeeksUnlocked: 'All weeks in this course are now unlocked for you.',
    firstAccessLabel: 'First Access',
    notAccessedYet: 'First access will be recorded today',
    adminBypassBadge: 'Early Access (Admin Bypass)',
    adminPreviewNotice: 'Admin Preview — students will see this week locked until {date}',
    weekLabel: 'Week {week}',
    backToCurriculum: 'Back to Curriculum',
    availableBadge: 'Available',
    lockedBadge: 'Locked',
    transcriptDripNote:
      'Schedule note: This course follows a progressive weekly release every {days} days anchored on the student’s first access.',
  },
  es: {
    dripRuleTitle: 'Cronograma de Liberación Semanal',
    dripRuleDescription:
      'Para garantizar una asimilación sólida, se libera una nueva semana de clases cada {days} días a partir de tu primer acceso ({firstAccess}).',
    welcomeModalSubtitle:
      '¡Tu primer acceso quedó registrado hoy! Revisa cómo se desbloquearán progresivamente las semanas del curso:',
    weekScheduleSummary: 'Semana {week} — Se libera el {date}',
    unlocksOn: 'Disponible el {date}',
    daysRemaining: 'Faltan {days} días',
    oneDayRemaining: 'Falta 1 día',
    unlockedToday: 'Liberada hoy',
    lockedLessonMessage:
      'Esta lección pertenece a la Semana {week} y está bloqueada según el cronograma semanal. Se desbloqueará automáticamente el {date}.',
    acknowledgeButton: 'Entendido — Iniciar Semana 1',
    nextUnlockLabel: 'Próxima liberación: Semana {week} el {date}',
    allWeeksUnlocked: 'Todas las semanas de este curso ya están disponibles para ti.',
    firstAccessLabel: '1.º Acceso',
    notAccessedYet: 'El primer acceso se registrará hoy',
    adminBypassBadge: 'Acceso Anticipado (Bypass Admin)',
    adminPreviewNotice: 'Vista previa Admin — el estudiante verá esta semana bloqueada hasta {date}',
    weekLabel: 'Semana {week}',
    backToCurriculum: 'Volver al Plan de Estudios',
    availableBadge: 'Disponible',
    lockedBadge: 'Bloqueada',
    transcriptDripNote:
      'Nota de cronograma: Este curso sigue un calendario de liberación semanal cada {days} días desde el primer acceso del estudiante.',
  },
}

export function formatDripText(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`,
  )
}
