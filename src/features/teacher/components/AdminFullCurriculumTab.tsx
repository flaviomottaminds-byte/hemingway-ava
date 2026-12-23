import React, { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  RefreshCw,
} from 'lucide-react'
import type { SupabaseDiscipline, SupabaseLesson } from '../../../types'
import {
  academicTranscriptService,
  type CourseCurriculumOverview,
  type DeliverableState,
} from '../../../services/academicTranscriptService'
import { curriculumService } from '../../../services/curriculumService'
import {
  exportAdminCurriculumCsv,
  generateCurriculumPdf,
} from '../../../utils/academicPdfGenerator'
import { LessonEditModal } from './LessonEditModal'

interface AdminFullCurriculumTabProps {
  courseId: string
  onEditDiscipline?: (disc: SupabaseDiscipline) => void
  onAddDiscipline?: () => void
  onRefreshParent?: () => void
}

type ProductionFilter =
  | 'all'
  | 'missing_video'
  | 'missing_slides'
  | 'missing_pdf'
  | 'missing_dossier'
  | 'missing_quiz'
  | 'ready_100'

function deliverableChipClass(state: DeliverableState): string {
  if (state === 'ready') return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (state === 'em_producao') return 'bg-amber-50 text-amber-800 border-amber-300'
  return 'bg-slate-100 text-slate-500 border-slate-200'
}

export const AdminFullCurriculumTab: React.FC<AdminFullCurriculumTabProps> = ({
  courseId,
  onEditDiscipline,
  onAddDiscipline,
  onRefreshParent,
}) => {
  const [overview, setOverview] = useState<CourseCurriculumOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [prodFilter, setProdFilter] = useState<ProductionFilter>('all')

  // Modal de edição/criação inline de aula
  const [editingLesson, setEditingLesson] = useState<SupabaseLesson | null>(null)
  const [creatingForDisciplineId, setCreatingForDisciplineId] = useState<string | null>(null)
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false)

  const loadData = async () => {
    if (!courseId) return
    setLoading(true)
    try {
      const data = await academicTranscriptService.buildCourseOverview({ courseId })
      setOverview(data)
      if (data) {
        const initExp: Record<string, boolean> = {}
        data.modules.forEach((m, i) => {
          initExp[m.id] = i === 0
        })
        setExpanded(initExp)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [courseId])

  const handleExpandAll = (val: boolean) => {
    if (!overview) return
    const next: Record<string, boolean> = {}
    overview.modules.forEach((m) => {
      next[m.id] = val
    })
    setExpanded(next)
  }

  const handleMoveModule = async (index: number, direction: -1 | 1) => {
    if (!overview) return
    const target = index + direction
    if (target < 0 || target >= overview.modules.length) return
    const orderedIds = overview.modules.map((m) => m.id)
    const [moved] = orderedIds.splice(index, 1)
    orderedIds.splice(target, 0, moved)
    await curriculumService.saveCourseCurriculum(courseId, orderedIds)
    await loadData()
    onRefreshParent?.()
  }

  const filteredModules = useMemo(() => {
    if (!overview) return []
    if (prodFilter === 'all') return overview.modules
    return overview.modules
      .map((m) => ({
        ...m,
        lessons: m.lessons.filter((l) => {
          if (prodFilter === 'missing_video') return l.videoState !== 'ready'
          if (prodFilter === 'missing_slides') return l.slidesState !== 'ready' || !l.slidesValid
          if (prodFilter === 'missing_pdf') return l.pdfState !== 'ready'
          if (prodFilter === 'missing_dossier') return l.dossierState !== 'ready'
          if (prodFilter === 'missing_quiz') return l.quizState !== 'ready'
          if (prodFilter === 'ready_100') return l.readinessCount === 5
          return true
        }),
      }))
      .filter((m) => m.lessons.length > 0)
  }, [overview, prodFilter])

  if (loading && !overview) {
    return (
      <div className="py-12 text-center">
        <div className="w-8 h-8 border-4 border-[#C59E5D]/30 border-t-[#C59E5D] rounded-full animate-spin mx-auto mb-2" />
        <p className="text-xs text-slate-500">Auditando grade curricular completa...</p>
      </div>
    )
  }

  if (!overview) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
        Selecione um curso acima para visualizar a Grade Curricular Completa.
      </div>
    )
  }

  const hoursMismatch = Math.abs(overview.declaredTotalHours - overview.summedModulesHours) > 0.1
  const allSlidesValid = overview.valid10SlidesCount === overview.totalLessons

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Painel de Conferência em Tempo Real */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">Módulos / Aulas</p>
          <p className="text-lg font-extrabold text-slate-900 mt-0.5">
            {overview.totalModules} mód. • {overview.totalLessons} aulas
          </p>
        </div>

        <div
          className={`p-4 rounded-2xl border shadow-xs ${
            hoursMismatch
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <p className="text-[11px] font-semibold opacity-80">CH Declarada vs. Somada</p>
          <p className="text-lg font-extrabold mt-0.5">
            {overview.declaredTotalHours}h vs {overview.summedModulesHours}h
          </p>
          {hoursMismatch && (
            <p className="text-[10px] font-bold text-amber-800 mt-0.5 inline-flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Divergência de carga horária
            </p>
          )}
        </div>

        <div
          className={`p-4 rounded-2xl border shadow-xs ${
            !allSlidesValid
              ? 'bg-red-50 border-red-300 text-red-900'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <p className="text-[11px] font-semibold opacity-80">Auditoria 10 Slides</p>
          <p className="text-lg font-extrabold mt-0.5">
            {overview.valid10SlidesCount}/{overview.totalLessons} OK
          </p>
          {!allSlidesValid && (
            <p className="text-[10px] font-bold text-red-700 mt-0.5">
              Há aula(s) fora do padrão 10 slides!
            </p>
          )}
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">Prontidão de Produção</p>
          <p className="text-lg font-extrabold text-[#0F1B2F] mt-0.5">
            {overview.productionReadinessPercent}%
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-center gap-1.5">
          <button
            type="button"
            onClick={() => generateCurriculumPdf(overview, 'pt')}
            className="w-full py-1.5 px-2.5 rounded-lg bg-[#0F1B2F] text-[#FAF8F2] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#C59E5D]" />
            <span>Exportar PDF</span>
          </button>
          <button
            type="button"
            onClick={() => exportAdminCurriculumCsv(overview)}
            className="w-full py-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Barra de Filtros e Ações */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'missing_video', label: 'Falta vídeo' },
              { id: 'missing_slides', label: 'Falta slides' },
              { id: 'missing_pdf', label: 'Falta PDF' },
              { id: 'missing_dossier', label: 'Falta dossiê' },
              { id: 'missing_quiz', label: 'Falta quiz' },
              { id: 'ready_100', label: '100% pronta' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setProdFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                prodFilter === f.id
                  ? 'bg-[#0F1B2F] text-[#FAF8F2]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExpandAll(true)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Expandir tudo
          </button>
          <button
            type="button"
            onClick={() => handleExpandAll(false)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Recolher tudo
          </button>
          {onAddDiscipline && (
            <button
              type="button"
              onClick={onAddDiscipline}
              className="px-3 py-1.5 rounded-xl bg-[#C59E5D] text-[#0F1B2F] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar Disciplina</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadData}
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            title="Atualizar"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Árvore Hierárquica Completa */}
      <div className="space-y-3">
        {filteredModules.map((mod, mIdx) => {
          const isOpen = Boolean(expanded[mod.id])
          const chDiff = Math.abs(mod.declaredHours - mod.summedLessonsHours) > 0.1

          return (
            <div
              key={mod.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
            >
              <div className="px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => setExpanded((p) => ({ ...p, [mod.id]: !p[mod.id] }))}
                  className="flex items-start gap-2.5 text-left cursor-pointer flex-1"
                >
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 mt-1 text-[#0F1B2F]" />
                  ) : (
                    <ChevronRight className="w-4 h-4 mt-1 text-slate-400" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#0F1B2F] text-[#FAF8F2] text-[10px] font-bold">
                        Semana {mod.orderIndex} • {mod.code}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#FAF8F2] text-[#8E6D35] border border-[#C59E5D]/40 text-[10px] font-semibold">
                        {mod.axis}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          mod.published
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {mod.published ? 'Publicado' : 'Rascunho'}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 mt-1">{mod.title}</h4>
                  </div>
                </button>

                <div className="flex flex-wrap items-center gap-2 pl-6 lg:pl-0">
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                      chDiff ? 'bg-amber-100 text-amber-900' : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    CH: {mod.declaredHours}h (Aulas: {mod.summedLessonsHours}h)
                  </span>

                  <button
                    type="button"
                    onClick={() => handleMoveModule(mIdx, -1)}
                    disabled={mIdx === 0}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 cursor-pointer"
                    title="Subir módulo"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveModule(mIdx, 1)}
                    disabled={mIdx === filteredModules.length - 1}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 cursor-pointer"
                    title="Descer módulo"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  {onEditDiscipline && (
                    <button
                      type="button"
                      onClick={() => onEditDiscipline(mod.rawDiscipline)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Editar Módulo</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setEditingLesson(null)
                      setCreatingForDisciplineId(mod.id)
                      setIsLessonModalOpen(true)
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0F1B2F] text-[#FAF8F2] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-[#C59E5D]" />
                    <span>Nova Aula</span>
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="divide-y divide-slate-100">
                  {mod.lessons.map((les) => (
                    <div
                      key={les.id}
                      className="px-5 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 hover:bg-slate-50/60"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold text-[#0F1B2F] bg-slate-100 px-2 py-0.5 rounded">
                            {les.code}
                          </span>
                          <span className="text-xs font-bold text-slate-800">{les.title}</span>
                          <span className="text-[11px] text-slate-500">({les.hours}h)</span>
                          {!les.slidesValid && (
                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-extrabold">
                              ERRO: {les.slidesCount} slides (exigido 10)
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                              les.slidesValid
                                ? deliverableChipClass(les.slidesState === 'pending' ? 'em_producao' : les.slidesState)
                                : 'bg-red-50 text-red-700 border-red-300'
                            }`}
                          >
                            10 Slides
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${deliverableChipClass(les.videoState)}`}
                          >
                            Vídeo ({les.videoState === 'ready' ? 'OK' : les.videoState === 'em_producao' ? 'Em produção' : 'Pendente'})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${deliverableChipClass(les.pdfState)}`}
                          >
                            PDF ({les.pdfState === 'ready' ? 'OK' : les.pdfState === 'em_producao' ? 'Slot' : 'Pendente'})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${deliverableChipClass(les.dossierState)}`}
                          >
                            Dossiê ({les.dossierState === 'ready' ? 'OK' : 'Pendente'})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${deliverableChipClass(les.quizState)}`}
                          >
                            Quiz ({les.quizState === 'ready' ? 'OK' : 'Pendente'})
                          </span>
                          {les.readinessCount === 5 && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setCreatingForDisciplineId(mod.id)
                          setEditingLesson(les.rawLesson)
                          setIsLessonModalOpen(true)
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Editar Aula</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {isLessonModalOpen && (
        <LessonEditModal
          isOpen={isLessonModalOpen}
          onClose={() => {
            setIsLessonModalOpen(false)
            setEditingLesson(null)
          }}
          lesson={
            editingLesson ||
            ({
              id: '',
              course_id: courseId,
              discipline_id: creatingForDisciplineId || '',
              title: '',
              sequence_order: 1,
              duration_minutes: 180,
              slides_count: 10,
              content_text: '',
              video_url: '',
              materials: [],
              created_at: new Date().toISOString(),
            } as SupabaseLesson)
          }
          onSaved={() => {
            setIsLessonModalOpen(false)
            setEditingLesson(null)
            loadData()
          }}
        />
      )}
    </div>
  )
}
