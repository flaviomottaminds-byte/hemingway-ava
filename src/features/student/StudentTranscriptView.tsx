import React, { useEffect, useState } from 'react'
import {
  Award,
  CheckCircle2,
  Download,
  FileCheck2,
  Globe,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
  History,
  AlertCircle,
} from 'lucide-react'
import type { SupabaseCourse, UserProfile } from '../../types'
import { INSTITUTION_CONFIG } from '../../config/institutionConfig'
import { studentEnrollmentService } from '../../services/studentEnrollmentService'
import { courseService } from '../../services/courseService'
import {
  academicTranscriptService,
  type AcademicTranscriptRecord,
  type CourseCurriculumOverview,
  type TranscriptStatus,
} from '../../services/academicTranscriptService'
import { generateTranscriptPdf } from '../../utils/academicPdfGenerator'
import {
  TRANSCRIPT_I18N,
  formatTranscriptText,
  type TranscriptLanguage,
} from '../../i18n/transcriptI18n'
import {
  formatTranscriptDateTime,
  formatTranscriptNumber,
  formatTranscriptPercent,
} from '../../utils/transcriptFormatters'

interface StudentTranscriptViewProps {
  user: UserProfile
  initialCourseId?: string
}

export const StudentTranscriptView: React.FC<StudentTranscriptViewProps> = ({
  user,
  initialCourseId,
}) => {
  const [coursesList, setCoursesList] = useState<SupabaseCourse[]>([])
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId || '')
  const [enrollmentMeta, setEnrollmentMeta] = useState<{
    id?: string
    status: 'active' | 'completed' | 'blocked'
    enrolled_at?: string
  }>({ status: 'active' })

  const [mode, setMode] = useState<TranscriptStatus>('cursando')
  const [simulateCompleted, setSimulateCompleted] = useState(false)
  const [pdfLang, setPdfLang] = useState<TranscriptLanguage>('pt')
  const [includeLessonDetails, setIncludeLessonDetails] = useState(false)
  const T = TRANSCRIPT_I18N[pdfLang]

  const [overview, setOverview] = useState<CourseCurriculumOverview | null>(null)
  const [issuedHistory, setIssuedHistory] = useState<AcademicTranscriptRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [lastIssuedCode, setLastIssuedCode] = useState<string | null>(null)

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      try {
        const [enrollments, logs] = await Promise.all([
          studentEnrollmentService.getStudentEnrollments(user.id),
          academicTranscriptService.getStudentTranscripts(user.id),
        ])
        setIssuedHistory(logs)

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
          if (enr) {
            setEnrollmentMeta({
              id: enr.enrollment.id,
              status: enr.enrollment.status,
              enrolled_at: enr.enrollment.enrolled_at,
            })
          }
        }
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [user.id, user.role, selectedCourseId])

  useEffect(() => {
    if (!selectedCourseId) return
    const loadOverview = async () => {
      setLoading(true)
      try {
        const data = await academicTranscriptService.buildCourseOverview({
          courseId: selectedCourseId,
          studentId: user.id,
          language: pdfLang,
          enrollmentStatus: enrollmentMeta.status,
          simulateCompleted,
        })
        setOverview(data)
        if (data && data.overallStatus === 'concluido') {
          setMode('concluido')
        } else if (!simulateCompleted) {
          setMode('cursando')
        }
      } finally {
        setLoading(false)
      }
    }
    loadOverview()
  }, [selectedCourseId, user.id, enrollmentMeta.status, simulateCompleted, pdfLang])

  const canIssueCompleted = Boolean(overview && overview.overallStatus === 'concluido')

  const handleDownloadPdf = async () => {
    if (!overview) return
    setIsGenerating(true)
    try {
      const record = await academicTranscriptService.emitTranscript({
        overview,
        studentId: user.id,
        studentName: user.name,
        studentEmail: user.email,
        enrollmentId: enrollmentMeta.id,
        enrolledAt: enrollmentMeta.enrolled_at,
        transcriptStatus: mode,
        language: pdfLang,
        includeLessonDetails,
        simulated: simulateCompleted,
      })
      await generateTranscriptPdf(record)
      setLastIssuedCode(record.verification_code)
      if (!simulateCompleted) {
        setIssuedHistory((prev) => [record, ...prev])
      }
    } finally {
      setIsGenerating(false)
    }
  }

  if (loading && !overview) {
    return (
      <div className="py-16 text-center">
        <div className="w-10 h-10 border-4 border-[#C59E5D]/30 border-t-[#C59E5D] rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-slate-500">Preparando Histórico Escolar...</p>
      </div>
    )
  }

  if (!overview) {
    return (
      <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center">
        <Award className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <p className="text-sm font-bold text-slate-800">
          Matricule-se em um curso para emitir seu Histórico Escolar.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Controles de Emissão */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF8F2] text-[#8E6D35] border border-[#C59E5D]/40 text-xs font-bold mb-2">
              <FileCheck2 className="w-3.5 h-3.5 text-[#C59E5D]" />
              <span>Histórico Escolar Oficial (Academic Transcript)</span>
            </div>
            <h1 className="text-xl font-extrabold text-[#0F1B2F]">
              Emissão de Histórico Escolar em PDF
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Gere seu histórico oficial vetorial com código de verificação e QR Code nos modos Cursando ou Concluído.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {coursesList.length > 1 && (
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50"
              >
                {coursesList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{T.ui.btnPrint}</span>
            </button>

            <button
              type="button"
              disabled={isGenerating}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F1B2F] hover:bg-[#1C2E4A] text-[#FAF8F2] text-xs font-bold shadow-md cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4 text-[#C59E5D]" />
              <span>{isGenerating ? '...' : T.ui.btnDownloadPdf}</span>
            </button>
          </div>
        </div>

        {/* Seletor de Tipo, Idioma e Detalhamento */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
          {/* Tipo */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block">Tipo de Emissão</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSimulateCompleted(false)
                  setMode('cursando')
                }}
                className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                  mode === 'cursando' && !simulateCompleted
                    ? 'bg-amber-50 border-amber-400 text-amber-900'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <div>{T.ui.modePartial}</div>
                <div className="text-[10px] font-normal opacity-80">{T.header.docSubtitlePartial}</div>
              </button>

              <button
                type="button"
                disabled={!canIssueCompleted}
                onClick={() => setMode('concluido')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all ${
                  mode === 'concluido'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900 cursor-pointer'
                    : canIssueCompleted
                      ? 'bg-slate-50 border-slate-200 text-slate-700 cursor-pointer'
                      : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>{T.ui.modeComplete}</span>
                  {!canIssueCompleted && <Lock className="w-3.5 h-3.5" />}
                </div>
                <div className="text-[10px] font-normal opacity-80">
                  {canIssueCompleted ? T.curriculum.status.approved : '100%'}
                </div>
              </button>
            </div>
            {!canIssueCompleted && (
              <p className="text-[11px] text-amber-700 flex items-start gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  {formatTranscriptText(T.ui.lockedCompleteMsg, {
                    remainingModules: Math.max(0, overview.totalModules - overview.completedModules),
                    remainingLessons: Math.max(0, overview.totalLessons - overview.completedLessons),
                  })}
                </span>
              </p>
            )}
          </div>

          {/* Idioma do PDF */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#C59E5D]" />
              <span>{T.ui.selectLanguage}</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'pt', label: 'Português (PT)' },
                  { id: 'en', label: 'English (EN)' },
                  { id: 'es', label: 'Español (ES)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPdfLang(opt.id)}
                  className={`py-2 px-2 rounded-xl border text-[11px] font-bold cursor-pointer ${
                    pdfLang === opt.id
                      ? 'bg-[#0F1B2F] text-[#FAF8F2] border-[#0F1B2F]'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Opções Extras */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-700 block">Opções do Documento</label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeLessonDetails}
                onChange={(e) => setIncludeLessonDetails(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>{T.ui.includeLessonsToggle}</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-indigo-700 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={simulateCompleted}
                onChange={(e) => setSimulateCompleted(e.target.checked)}
                className="rounded border-indigo-300"
              />
              <Sparkles className="w-3.5 h-3.5" />
              <span>Simular estado Concluído (Preview sem gravar no banco)</span>
            </label>
          </div>
        </div>

        {lastIssuedCode && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between">
            <span className="font-semibold">
              Histórico gerado com sucesso! Código de verificação:{' '}
              <strong className="font-mono">{lastIssuedCode}</strong>
            </span>
            <a
              href={`/validar-historico/${lastIssuedCode}`}
              target="_blank"
              rel="noreferrer"
              className="font-bold underline"
            >
              Testar validação pública
            </a>
          </div>
        )}
      </div>

      {/* Pré-visualização em Tela do Documento */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-[#0F1B2F] text-[#FAF8F2] p-6 border-b-4 border-[#C59E5D]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-wide uppercase">
                {INSTITUTION_CONFIG.schoolName}
              </h2>
              <p className="text-xs text-[#EADBBE]/80">
                {INSTITUTION_CONFIG.website} • {INSTITUTION_CONFIG.address}
              </p>
            </div>
            <span
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold ${
                mode === 'concluido'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-amber-500 text-slate-950'
              }`}
            >
              {mode === 'concluido' ? T.header.badgeCompleted : T.header.badgeInProgress}
            </span>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Identificação */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 block">Aluno</span>
              <strong className="text-slate-900">{user.name}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">E-mail / ID</span>
              <strong className="text-slate-900">
                {user.email} • {user.id.slice(0, 10).toUpperCase()}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">Curso</span>
              <strong className="text-slate-900">{overview.course.title}</strong>
            </div>
          </div>

          {/* Tabela de Disciplinas */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0F1B2F] text-[#FAF8F2]">
                  <th className="py-2.5 px-3 rounded-tl-xl">{T.curriculum.colOrder}</th>
                  <th className="py-2.5 px-3">{T.curriculum.colModule}</th>
                  <th className="py-2.5 px-3">{T.curriculum.colAxis}</th>
                  <th className="py-2.5 px-3 text-center">{T.curriculum.colHours}</th>
                  <th className="py-2.5 px-3 text-center">{T.curriculum.colGrade}</th>
                  <th className="py-2.5 px-3 text-center rounded-tr-xl">{T.curriculum.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview.modules.map((mod) => (
                  <React.Fragment key={mod.id}>
                    <tr className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3 font-bold text-slate-700">{mod.code}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{mod.title}</td>
                      <td className="py-2.5 px-3 text-slate-600">{mod.axis}</td>
                      <td className="py-2.5 px-3 text-center font-semibold">
                        {formatTranscriptNumber(mod.declaredHours, pdfLang, 0)}
                        {T.curriculum.hoursSuffix}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold">
                        {formatTranscriptPercent(mod.averageGradePercent, pdfLang, 1)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                            mod.status === 'concluida'
                              ? 'bg-emerald-50 text-emerald-700'
                              : mod.status === 'em_andamento'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {mod.status === 'concluida'
                            ? T.curriculum.status.completed
                            : mod.status === 'em_andamento'
                              ? T.curriculum.status.inProgress
                              : T.curriculum.status.notStarted}
                        </span>
                      </td>
                    </tr>
                    {includeLessonDetails &&
                      mod.lessons.map((les) => (
                        <tr key={les.id} className="bg-slate-50/40 text-[11px] text-slate-600">
                          <td className="py-1.5 px-3 pl-5 font-mono">{les.code}</td>
                          <td className="py-1.5 px-3 pl-6">• {les.title}</td>
                          <td className="py-1.5 px-3">—</td>
                          <td className="py-1.5 px-3 text-center">{les.hours}h</td>
                          <td className="py-1.5 px-3 text-center">
                            {les.bestGradePercent !== null ? `${les.bestGradePercent}%` : '—'}
                          </td>
                          <td className="py-1.5 px-3 text-center">
                            {les.completed ? 'Concluída' : 'A cursar'}
                          </td>
                        </tr>
                      ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Quadro de Síntese */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 p-4 rounded-2xl bg-[#FAF8F2] border border-[#C59E5D]/40 text-xs">
            <div>
              <span className="text-slate-500 block">CH Total</span>
              <strong className="text-slate-900">{overview.declaredTotalHours}h</strong>
            </div>
            <div>
              <span className="text-slate-500 block">CH Integralizada</span>
              <strong className="text-emerald-700">{overview.completedHours}h</strong>
            </div>
            <div>
              <span className="text-slate-500 block">CH Restante</span>
              <strong className="text-slate-900">{overview.remainingHours}h</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Média Geral</span>
              <strong className="text-slate-900">
                {overview.averageGradePercent !== null ? `${overview.averageGradePercent}%` : '—'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">Conclusão</span>
              <strong className="text-slate-900">{overview.progressPercent}%</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Nota Mínima</span>
              <strong className="text-slate-900">{overview.passingGradePercent}%</strong>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Histórico vocacional emitido pela Hemingway School. Para fins de aproveitamento acadêmico externo ou licenciamento estadual/profissional, verifique as exigências do órgão ou instituição receptora.
          </p>
        </div>
      </div>

      {/* Log: Meus Históricos Emitidos */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-[#C59E5D]" />
          <h3 className="text-sm font-extrabold text-slate-900">{T.ui.historyTitle}</h3>
        </div>

        {issuedHistory.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhum histórico emitido ainda. Clique em "Baixar PDF Oficial" acima para gerar o primeiro registro verificável.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {issuedHistory.map((item) => (
              <div
                key={item.verification_code}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span className="font-mono font-bold text-slate-900">
                    {item.verification_code}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md font-bold text-[10px] uppercase ${
                      item.transcript_status === 'concluido'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {item.transcript_status}
                  </span>
                  <span className="text-slate-500">
                    {formatTranscriptDateTime(item.issued_at, item.language)} • {item.language.toUpperCase()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void generateTranscriptPdf(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{T.ui.btnRedownload}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
