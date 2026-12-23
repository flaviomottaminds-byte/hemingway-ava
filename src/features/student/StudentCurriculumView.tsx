import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Filter,
  Layers,
  Play,
  Presentation,
  Award,
  AlertTriangle,
  Sparkles,
  FileQuestion,
  Lock,
  Calendar,
} from 'lucide-react'
import type { SupabaseCourse, CourseLanguage, UserProfile } from '../../types'
import { studentEnrollmentService } from '../../services/studentEnrollmentService'
import { courseService } from '../../services/courseService'
import {
  academicTranscriptService,
  type CourseCurriculumOverview,
  type DeliverableState,
  type ModuleProgressStatus,
} from '../../services/academicTranscriptService'
import { generateCurriculumPdf } from '../../utils/academicPdfGenerator'
import { TRANSCRIPT_I18N, type TranscriptLanguage } from '../../i18n/transcriptI18n'
import { DRIP_I18N, formatDripText } from '../../i18n/dripI18n'
import {
  formatTranscriptDate,
  formatTranscriptNumber,
  formatTranscriptPercent,
} from '../../utils/transcriptFormatters'
import { dripService, type EnrollmentDripMeta } from '../../services/dripService'
import { DripWelcomeModal } from '../../components/modals/DripWelcomeModal'

interface StudentCurriculumViewProps {
  user: UserProfile
  onOpenLesson?: (lessonId?: string) => void
  onOpenTranscript?: () => void
  initialCourseId?: string
}

const LABELS: Record<
  CourseLanguage,
  {
    title: string
    subtitle: string
    downloadPdf: string
    goTranscript: string
    totalHours: string
    modules: string
    lessons: string
    passingGrade: string
    progress: string
    completedVsRemaining: string
    partialAverage: string
    filterStatus: string
    filterAxis: string
    all: string
    completed: string
    ongoing: string
    pending: string
    allAxes: string
    accessLesson: string
    comingSoon: string
    inProduction: string
    ready: string
    notReady: string
    slidesAlert: string
    noEnrollments: string
  }
> = {
  pt: {
    title: 'Minha Grade Curricular',
    subtitle: 'Ementário completo, carga horária, entregáveis e evolução por módulo.',
    downloadPdf: 'Baixar Grade Curricular (PDF)',
    goTranscript: 'Ir para Histórico Escolar',
    totalHours: 'Carga Horária Total',
    modules: 'Módulos / Disciplinas',
    lessons: 'Total de Aulas',
    passingGrade: 'Critério de Aprovação',
    progress: 'Progresso Geral',
    completedVsRemaining: 'CH Cumprida vs. Restante',
    partialAverage: 'Média Parcial Atual',
    filterStatus: 'Status',
    filterAxis: 'Eixo Temático',
    all: 'Todas',
    completed: 'Concluídas',
    ongoing: 'Em andamento',
    pending: 'A cursar',
    allAxes: 'Todos os eixos',
    accessLesson: 'Acessar aula',
    comingSoon: 'Em breve',
    inProduction: 'Em produção',
    ready: 'Disponível',
    notReady: 'Pendente',
    slidesAlert: 'Atenção: aula fora do padrão de 10 slides',
    noEnrollments: 'Você ainda não está matriculado em nenhum curso ativo.',
  },
  en: {
    title: 'My Curriculum',
    subtitle: 'Full syllabus, credit hours, deliverables, and module-by-module progress.',
    downloadPdf: 'Download Curriculum (PDF)',
    goTranscript: 'Go to Academic Transcript',
    totalHours: 'Total Hours',
    modules: 'Modules / Subjects',
    lessons: 'Total Lessons',
    passingGrade: 'Passing Criteria',
    progress: 'Overall Progress',
    completedVsRemaining: 'Completed vs. Remaining',
    partialAverage: 'Current Partial Average',
    filterStatus: 'Status',
    filterAxis: 'Track / Axis',
    all: 'All',
    completed: 'Completed',
    ongoing: 'In Progress',
    pending: 'Upcoming',
    allAxes: 'All tracks',
    accessLesson: 'Open Lesson',
    comingSoon: 'Coming Soon',
    inProduction: 'In Production',
    ready: 'Ready',
    notReady: 'Pending',
    slidesAlert: 'Warning: lesson does not match 10-slide standard',
    noEnrollments: 'You are not enrolled in any active course yet.',
  },
  es: {
    title: 'Mi Plan de Estudios',
    subtitle: 'Programa completo, carga horaria, entregables y avance por módulo.',
    downloadPdf: 'Descargar Plan de Estudios (PDF)',
    goTranscript: 'Ir a Historial Académico',
    totalHours: 'Carga Horaria Total',
    modules: 'Módulos / Asignaturas',
    lessons: 'Total de Lecciones',
    passingGrade: 'Criterio de Aprobación',
    progress: 'Progreso General',
    completedVsRemaining: 'Horas Completadas vs. Restantes',
    partialAverage: 'Promedio Parcial Actual',
    filterStatus: 'Estado',
    filterAxis: 'Eje Temático',
    all: 'Todas',
    completed: 'Concluidas',
    ongoing: 'En curso',
    pending: 'Por cursar',
    allAxes: 'Todos los ejes',
    accessLesson: 'Acceder a lección',
    comingSoon: 'Próximamente',
    inProduction: 'En producción',
    ready: 'Disponible',
    notReady: 'Pendiente',
    slidesAlert: 'Atención: lección fuera del estándar de 10 diapositivas',
    noEnrollments: 'Aún no estás matriculado en ningún curso activo.',
  },
}

function deliverableBadgeClass(state: DeliverableState): string {
  if (state === 'ready') return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (state === 'em_producao') return 'bg-amber-50 text-amber-800 border-amber-300'
  return 'bg-slate-100 text-slate-500 border-slate-200'
}

export const StudentCurriculumView: React.FC<StudentCurriculumViewProps> = ({
  user,
  onOpenLesson,
  onOpenTranscript,
  initialCourseId,
}) => {
  const { i18n } = useTranslation()
  const lang: TranscriptLanguage = i18n.language?.startsWith('en')
    ? 'en'
    : i18n.language?.startsWith('es')
      ? 'es'
      : 'pt'
  const L = LABELS[lang]
  const T = TRANSCRIPT_I18N[lang]

  const [coursesList, setCoursesList] = useState<SupabaseCourse[]>([])
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId || '')
  const [enrollmentStatus, setEnrollmentStatus] = useState<'active' | 'completed' | 'blocked'>('active')
  const [overview, setOverview] = useState<CourseCurriculumOverview | null>(null)
  const [loading, setLoading] = useState(true)

  const [statusFilter, setStatusFilter] = useState<'all' | ModuleProgressStatus>('all')
  const [axisFilter, setAxisFilter] = useState<string>('all')
  const [expandedModuleIds, setExpandedModuleIds] = useState<Record<string, boolean>>({})
  const [dripMeta, setDripMeta] = useState<EnrollmentDripMeta | null>(null)
  const [showDripWelcome, setShowDripWelcome] = useState(false)
  const D = DRIP_I18N[lang]

  useEffect(() => {
    const loadCourses = async () => {
      setLoading(true)
      try {
        const enrollments = await studentEnrollmentService.getStudentEnrollments(user.id)
        let list: SupabaseCourse[] = enrollments.map((e) => e.course)
        if (list.length === 0 && (user.role === 'admin' || user.role === 'teacher')) {
          list = await courseService.getCourses()
        }
        setCoursesList(list)
        if (!selectedCourseId && list.length > 0) {
          const preferred =
            list.find((c) => c.title.toLowerCase().includes('autônomos')) || list[0]
          setSelectedCourseId(preferred.id)
          const enr = enrollments.find((e) => e.course.id === preferred.id)
          if (enr) setEnrollmentStatus(enr.enrollment.status)
        }
      } finally {
        setLoading(false)
      }
    }
    loadCourses()
  }, [user.id, user.role, selectedCourseId])

  useEffect(() => {
    if (!selectedCourseId) return
    const loadOverview = async () => {
      setLoading(true)
      try {
        let currentDripMeta: EnrollmentDripMeta | null = null
        if (user.role === 'student') {
          currentDripMeta = await dripService.registerCourseFirstAccess(
            selectedCourseId,
            user.id,
            user.role,
          )
        } else {
          currentDripMeta = await dripService.fetchEnrollmentDripMeta(user.id, selectedCourseId)
        }
        setDripMeta(currentDripMeta)

        const data = await academicTranscriptService.buildCourseOverview({
          courseId: selectedCourseId,
          studentId: user.id,
          userRole: user.role,
          language: lang,
          enrollmentMeta: currentDripMeta,
          enrollmentStatus,
        })
        setOverview(data)
        if (data?.modules?.[0]) {
          setExpandedModuleIds({ [data.modules[0].id]: true })
        }
        if (
          user.role === 'student' &&
          data?.course?.drip_enabled !== false &&
          currentDripMeta?.first_accessed_at &&
          !currentDripMeta?.drip_rule_acknowledged_at
        ) {
          setShowDripWelcome(true)
        }
      } finally {
        setLoading(false)
      }
    }
    loadOverview()
  }, [selectedCourseId, user.id, user.role, enrollmentStatus, lang])

  const filteredModules = useMemo(() => {
    if (!overview) return []
    return overview.modules.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false
      if (axisFilter !== 'all' && m.axis !== axisFilter) return false
      return true
    })
  }, [overview, statusFilter, axisFilter])

  const toggleModule = (id: string) => {
    setExpandedModuleIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  if (loading && !overview) {
    return (
      <div className="py-16 text-center">
        <div className="w-10 h-10 border-4 border-[#C59E5D]/30 border-t-[#C59E5D] rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-slate-500">Carregando grade curricular...</p>
      </div>
    )
  }

  if (!overview && coursesList.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center">
        <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <p className="text-sm font-bold text-slate-800">{L.noEnrollments}</p>
      </div>
    )
  }

  if (!overview) return null

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Cabeçalho e Seletor de Curso */}
      <div className="bg-gradient-to-r from-[#0F1B2F] via-[#1C2E4A] to-[#0A1220] rounded-3xl p-6 sm:p-7 text-white border border-[#C59E5D]/30 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C59E5D]/20 text-[#EADBBE] text-[11px] font-bold mb-2 border border-[#C59E5D]/40">
              <Layers className="w-3.5 h-3.5 text-[#C59E5D]" />
              <span>{T.ui.tabCurriculum}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#FAF8F2]">
              {overview.courseTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#EADBBE]/80 mt-1">
              {T.curriculum.subtitle}
              {overview.legalDisclaimer ? ` • ${overview.legalDisclaimer}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {coursesList.length > 1 && (
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white/10 text-white text-xs font-semibold border border-white/20 outline-none"
              >
                {coursesList.map((c) => (
                  <option key={c.id} value={c.id} className="text-slate-900">
                    {c.title}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => void generateCurriculumPdf(overview, lang)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C59E5D] hover:bg-[#B38C4B] text-[#0F1B2F] text-xs font-bold shadow-md cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{T.ui.btnDownloadCurriculum}</span>
            </button>
            {onOpenTranscript && (
              <button
                type="button"
                onClick={onOpenTranscript}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 cursor-pointer transition-colors"
              >
                <Award className="w-4 h-4 text-[#C59E5D]" />
                <span>{T.ui.tabTranscript}</span>
              </button>
            )}
          </div>
        </div>

        {/* Painel Resumo */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5">
            <p className="text-[11px] text-[#EADBBE]/70 font-medium">{T.summary.totalHours}</p>
            <p className="text-lg font-extrabold text-white mt-0.5">
              {formatTranscriptNumber(overview.declaredTotalHours, lang, 0)}
              {T.curriculum.hoursSuffix}
            </p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5">
            <p className="text-[11px] text-[#EADBBE]/70 font-medium">{T.summary.modulesCompleted}</p>
            <p className="text-lg font-extrabold text-white mt-0.5">
              {overview.completedModules}/{overview.totalModules}
            </p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5">
            <p className="text-[11px] text-[#EADBBE]/70 font-medium">{T.summary.lessonsCompleted}</p>
            <p className="text-lg font-extrabold text-white mt-0.5">
              {overview.completedLessons}/{overview.totalLessons}
            </p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5">
            <p className="text-[11px] text-[#EADBBE]/70 font-medium">{T.summary.passingGrade}</p>
            <p className="text-lg font-extrabold text-[#C59E5D] mt-0.5">
              {formatTranscriptPercent(overview.passingGradePercent, lang, 0)}
            </p>
          </div>
        </div>

        {/* Barra de Progresso */}
        <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="md:col-span-2">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-[#EADBBE]">
                {L.progress}: {overview.progressPercent}%
              </span>
              <span className="text-[#EADBBE]/80">
                {L.completedVsRemaining}: {overview.completedHours}h / {overview.remainingHours}h
              </span>
            </div>
            <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C59E5D] rounded-full transition-all duration-300"
                style={{ width: `${overview.progressPercent}%` }}
              />
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs text-[#EADBBE]/80">{L.partialAverage}</span>
            <span className="text-sm font-extrabold text-white">
              {formatTranscriptPercent(overview.averageGradePercent, lang, 1)}
            </span>
          </div>
        </div>
      </div>

      {/* Banner Fixo da Regra de Liberação Semanal */}
      {overview.course.drip_enabled !== false && (
        <div className="bg-[#FAF8F2] rounded-2xl border border-[#C59E5D]/40 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-[#0F1B2F] text-[#C59E5D] shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs font-extrabold text-[#0F1B2F]">{D.dripRuleTitle}</h3>
                {dripMeta?.drip_bypass && (
                  <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                    {D.adminBypassBadge}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {formatDripText(D.dripRuleDescription, {
                  days: overview.course.drip_interval_days || 7,
                  firstAccess: dripMeta?.first_accessed_at
                    ? formatTranscriptDate(dripMeta.first_accessed_at, lang, 'long')
                    : D.notAccessedYet,
                })}
              </p>
            </div>
          </div>

          {(() => {
            const nextLocked = overview.modules.find((m) => !m.dripState.isUnlocked)
            if (!nextLocked || !nextLocked.dripState.unlockAt) {
              return (
                <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold shrink-0">
                  {D.allWeeksUnlocked}
                </span>
              )
            }
            return (
              <div className="px-3 py-1.5 rounded-xl bg-white border border-[#C59E5D]/40 text-[11px] font-bold text-[#0F1B2F] shrink-0">
                {formatDripText(D.nextUnlockLabel, {
                  week: nextLocked.orderIndex,
                  date: formatTranscriptDate(nextLocked.dripState.unlockAt, lang, 'medium'),
                })}{' '}
                •{' '}
                <span className="text-amber-700">
                  {nextLocked.dripState.daysRemaining === 1
                    ? D.oneDayRemaining
                    : formatDripText(D.daysRemaining, {
                        days: nextLocked.dripState.daysRemaining,
                      })}
                </span>
              </div>
            )
          })()}
        </div>
      )}

      {/* Filtros Rápidos */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 mr-1">
            <Filter className="w-3.5 h-3.5 text-[#C59E5D]" />
            {L.filterStatus}:
          </span>
          {(
            [
              { id: 'all', label: T.ui.filterAll },
              { id: 'concluida', label: T.curriculum.status.completed },
              { id: 'em_andamento', label: T.curriculum.status.inProgress },
              { id: 'nao_iniciada', label: T.curriculum.status.notStarted },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-[#0F1B2F] text-[#FAF8F2]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600">{L.filterAxis}:</span>
          <select
            value={axisFilter}
            onChange={(e) => setAxisFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50 outline-none"
          >
            <option value="all">{L.allAxes}</option>
            {overview.axes.map((ax) => (
              <option key={ax} value={ax}>
                {ax}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Acordeão de Disciplinas e Aulas */}
      <div className="space-y-3">
        {filteredModules.map((mod) => {
          const isOpen = Boolean(expandedModuleIds[mod.id])
          const isLocked = !mod.dripState.isUnlocked
          const badgeStyle = isLocked
            ? 'bg-slate-100 text-slate-600 border-slate-300'
            : mod.status === 'concluida'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : mod.status === 'em_andamento'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
          const badgeLabel = isLocked
            ? mod.dripState.unlockAt
              ? formatDripText(D.unlocksOn, {
                  date: formatTranscriptDate(mod.dripState.unlockAt, lang, 'medium'),
                })
              : D.lockedBadge
            : mod.status === 'concluida'
              ? T.curriculum.status.completed
              : mod.status === 'em_andamento'
                ? T.curriculum.status.inProgress
                : T.curriculum.status.notStarted

          return (
            <div
              key={mod.id}
              className={`bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden transition-opacity ${
                isLocked ? 'opacity-75' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => toggleModule(mod.id)}
                className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 text-slate-400">
                    {isOpen ? (
                      <ChevronDown className="w-5 h-5 text-[#0F1B2F]" />
                    ) : (
                      <ChevronRight className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#0F1B2F] text-[#FAF8F2] text-[11px] font-bold">
                        Semana {mod.orderIndex} • {mod.code}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FAF8F2] text-[#8E6D35] border border-[#C59E5D]/40 text-[11px] font-semibold">
                        {mod.axis}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-1.5">
                      {mod.title}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0 pl-8 sm:pl-0">
                  <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {mod.declaredHours}h • {mod.lessonsCount} aulas
                  </span>
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                    Nota: {mod.averageGradePercent !== null ? `${mod.averageGradePercent}%` : '—'}
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${badgeStyle}`}>
                    {badgeLabel}
                  </span>
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-slate-100 divide-y divide-slate-100 bg-slate-50/40">
                  {mod.lessons.map((les) => {
                    const hasAnyContent =
                      les.dossierState === 'ready' ||
                      les.slidesState !== 'pending' ||
                      les.videoState !== 'pending' ||
                      les.pdfState !== 'pending' ||
                      les.quizState === 'ready'

                    return (
                      <div
                        key={les.id}
                        className="px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-extrabold text-[#0F1B2F] bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                              Aula {les.code}
                            </span>
                            <span className="text-xs font-bold text-slate-800">{les.title}</span>
                            <span className="text-[11px] text-slate-500">({les.hours}h)</span>
                            {les.completed && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {les.bestGradePercent !== null ? `${les.bestGradePercent}%` : 'OK'}
                              </span>
                            )}
                          </div>

                          {!les.slidesValid && (
                            <p className="text-[11px] font-bold text-red-600 inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {L.slidesAlert} ({les.slidesCount})
                            </p>
                          )}

                          {/* Selos de Entregáveis */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                                les.slidesValid
                                  ? deliverableBadgeClass(les.slidesState === 'pending' ? 'em_producao' : les.slidesState)
                                  : 'bg-red-50 text-red-700 border-red-200'
                              }`}
                            >
                              <Presentation className="w-3 h-3" />
                              {les.slidesCount} Slides
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${deliverableBadgeClass(les.videoState)}`}
                            >
                              <Play className="w-3 h-3" />
                              {T.curriculum.deliverables.video}
                              {les.videoState === 'em_producao' ? ` (${T.curriculum.deliverables.inProduction})` : ''}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${deliverableBadgeClass(les.pdfState)}`}
                            >
                              <FileText className="w-3 h-3" />
                              {T.curriculum.deliverables.pdf}
                              {les.pdfState === 'em_producao' ? ' (Slot)' : ''}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${deliverableBadgeClass(les.dossierState)}`}
                            >
                              <Sparkles className="w-3 h-3" />
                              {T.curriculum.deliverables.dossier}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${deliverableBadgeClass(les.quizState)}`}
                            >
                              <FileQuestion className="w-3 h-3" />
                              {T.curriculum.deliverables.quiz}
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {isLocked ? (
                            <button
                              type="button"
                              disabled
                              className="px-3.5 py-2 rounded-xl bg-slate-200 text-slate-500 text-xs font-bold inline-flex items-center gap-1.5 cursor-not-allowed"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>
                                {mod.dripState.unlockAt
                                  ? formatDripText(D.unlocksOn, {
                                      date: formatTranscriptDate(
                                        mod.dripState.unlockAt,
                                        lang,
                                        'medium',
                                      ),
                                    })
                                  : D.lockedBadge}
                              </span>
                            </button>
                          ) : hasAnyContent ? (
                            <button
                              type="button"
                              onClick={() => onOpenLesson && onOpenLesson(les.id)}
                              className="px-3.5 py-2 rounded-xl bg-[#0F1B2F] hover:bg-[#1C2E4A] text-[#FAF8F2] text-xs font-bold cursor-pointer transition-colors"
                            >
                              {L.accessLesson}
                            </button>
                          ) : (
                            <span className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-semibold inline-block">
                              {L.comingSoon}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {dripMeta?.first_accessed_at && (
        <DripWelcomeModal
          isOpen={showDripWelcome}
          language={lang}
          courseTitle={overview.course.title}
          firstAccessedAt={dripMeta.first_accessed_at}
          intervalDays={overview.course.drip_interval_days || 7}
          totalWeeks={overview.totalModules || 10}
          onAcknowledge={async () => {
            const ack = await dripService.acknowledgeDripRule(overview.course.id, user.id)
            setDripMeta((prev) =>
              prev ? { ...prev, drip_rule_acknowledged_at: ack } : prev,
            )
            setShowDripWelcome(false)
          }}
        />
      )}
    </div>
  )
}
