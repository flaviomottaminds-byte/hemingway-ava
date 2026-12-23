import { supabase } from '../lib/supabase'
import { INSTITUTION_CONFIG } from '../config/institutionConfig'
import { courseService } from './courseService'
import { curriculumService } from './curriculumService'
import { lessonService } from './lessonService'
import { assessmentService } from './assessmentService'
import {
  computeModuleUnlockState,
  type EnrollmentDripMeta,
  type ModuleDripState,
} from './dripService'
import { resolveLocalizedText, type AppLang } from '../utils/localizationResolver'
import officialCatalogTrilingual from '../data/officialCatalogTrilingual.json'
import type { CourseLanguage, SupabaseCourse, SupabaseDiscipline, SupabaseLesson } from '../types'

export type ModuleProgressStatus = 'nao_iniciada' | 'em_andamento' | 'concluida'
export type TranscriptStatus = 'cursando' | 'concluido'
export type DeliverableState = 'ready' | 'em_producao' | 'pending'

export interface LessonCurriculumItem {
  id: string
  code: string
  sequenceOrder: number
  title: string
  hours: number
  slidesCount: number
  slidesValid: boolean
  videoState: DeliverableState
  pdfState: DeliverableState
  dossierState: DeliverableState
  quizState: DeliverableState
  slidesState: DeliverableState
  readinessCount: number
  completed: boolean
  bestGradePercent: number | null
  bestGradeScale10: number | null
  attemptsCount: number
  rawLesson: SupabaseLesson
}

export interface ModuleCurriculumItem {
  id: string
  orderIndex: number
  code: string
  title: string
  axis: string
  declaredHours: number
  summedLessonsHours: number
  lessonsCount: number
  averageGradePercent: number | null
  averageGradeScale10: number | null
  status: ModuleProgressStatus
  published: boolean
  dripState: ModuleDripState
  lessons: LessonCurriculumItem[]
  rawDiscipline: SupabaseDiscipline
}

export interface CourseCurriculumOverview {
  course: SupabaseCourse
  courseTitle: string
  legalDisclaimer?: string | null
  dripMeta?: EnrollmentDripMeta | null
  passingGradePercent: number
  passingGradeScale10: number
  declaredTotalHours: number
  summedModulesHours: number
  completedHours: number
  remainingHours: number
  progressPercent: number
  averageGradePercent: number | null
  averageGradeScale10: number | null
  overallStatus: TranscriptStatus
  totalModules: number
  completedModules: number
  totalLessons: number
  completedLessons: number
  valid10SlidesCount: number
  productionReadinessPercent: number
  missingForCompletion: string[]
  axes: string[]
  modules: ModuleCurriculumItem[]
}

export interface AcademicTranscriptRecord {
  id: string
  verification_code: string
  student_id: string
  course_id: string
  enrollment_id?: string | null
  transcript_status: TranscriptStatus
  language: CourseLanguage
  total_hours: number
  completed_hours: number
  progress_percent: number
  average_grade: number | null
  snapshot_json: {
    student_name: string
    student_email?: string
    student_internal_id: string
    course_title: string
    enrolled_at?: string
    passing_grade_percent: number
    include_lesson_details: boolean
    simulated?: boolean
    modules: Array<{
      code: string
      title: string
      axis: string
      hours: number
      average_grade_percent: number | null
      status: ModuleProgressStatus
      lessons?: Array<{
        code: string
        title: string
        hours: number
        grade_percent: number | null
        completed: boolean
      }>
    }>
  }
  issued_at: string
}

const LOCAL_TRANSCRIPTS_KEY = 'hemingway_academic_transcripts_v1'

function extractAxisFromDescription(description?: string): string {
  if (!description) return 'Núcleo Geral'
  const match = description.match(/Eixo:\s*([^|\n•]+)/i)
  if (match && match[1]) {
    return match[1].trim()
  }
  return 'Núcleo Geral'
}

function extractDeclaredHoursFromTitle(title: string, fallbackHours: number): number {
  const match = title.match(/\((\d+)\s*h\)/i)
  if (match && match[1]) {
    const parsed = Number(match[1])
    if (!Number.isNaN(parsed) && parsed > 0) return parsed
  }
  return fallbackHours
}

function cleanTitleText(title: string): string {
  return title.replace(/^Semana\s+\d+\s*\(\d+h\)\s*[—-]\s*/i, '').trim()
}

function cleanLessonTitle(title: string): string {
  return title.replace(/^Aula\s+\d+\.\d+\s*\(\d+h\)\s*:\s*/i, '').trim()
}

function generateVerificationCode(): string {
  const year = new Date().getFullYear()
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let rand = ''
  for (let i = 0; i < 6; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)]
  }
  return `HS-TR-${year}-${rand}`
}

export const academicTranscriptService = {
  async buildCourseOverview(params: {
    courseId: string
    studentId?: string
    userRole?: 'student' | 'teacher' | 'admin'
    language?: AppLang
    enrollmentMeta?: EnrollmentDripMeta | null
    enrollmentStatus?: 'active' | 'completed' | 'blocked'
    simulateCompleted?: boolean
  }): Promise<CourseCurriculumOverview | null> {
    const reqLang: AppLang = params.language || 'pt'
    const courses = await courseService.getCourses()
    const course = courses.find((c) => c.id === params.courseId) || courses[0]
    if (!course) return null

    const [courseDisciplines, allLessons, allAssessments] = await Promise.all([
      curriculumService.getCourseDisciplines(course.id),
      lessonService.getLessons({ course_id: course.id }),
      assessmentService.getAssessments(),
    ])

    // Attempts do aluno (Supabase quiz_attempts + fallback localStorage)
    const attemptsByLessonId = new Map<string, number[]>()
    if (params.studentId && !params.simulateCompleted) {
      try {
        const { data: dbAttempts } = await supabase
          .from('quiz_attempts')
          .select('lesson_id, score, max_score')
          .eq('student_id', params.studentId)

        if (Array.isArray(dbAttempts)) {
          for (const row of dbAttempts) {
            if (!row.lesson_id) continue
            const maxS = Number(row.max_score) || 10
            const pct = Math.min(100, Math.round((Number(row.score || 0) / maxS) * 100))
            const list = attemptsByLessonId.get(String(row.lesson_id)) || []
            list.push(pct)
            attemptsByLessonId.set(String(row.lesson_id), list)
          }
        }
      } catch {
        // fallback local abaixo
      }

      try {
        const rawLocal = localStorage.getItem('ava_supabase_quiz_attempts')
        if (rawLocal) {
          const parsed = JSON.parse(rawLocal) as Array<{
            lesson_id?: string
            student_id?: string
            score?: number
            max_score?: number
          }>
          for (const item of parsed) {
            if (!item.lesson_id) continue
            if (item.student_id && item.student_id !== params.studentId) continue
            const maxS = Number(item.max_score) || 10
            const pct = Math.min(100, Math.round((Number(item.score || 0) / maxS) * 100))
            const list = attemptsByLessonId.get(String(item.lesson_id)) || []
            list.push(pct)
            attemptsByLessonId.set(String(item.lesson_id), list)
          }
        }
      } catch {
        // ignore
      }
    }

    const quizByLessonId = new Map<string, boolean>()
    for (const asm of allAssessments) {
      if (asm.lesson_id && Array.isArray(asm.questions) && asm.questions.length > 0) {
        quizByLessonId.set(String(asm.lesson_id), true)
      }
    }

    const passingGradePercent =
      Number((course as unknown as { passing_grade?: number }).passing_grade) ||
      INSTITUTION_CONFIG.defaultPassingGradePercent
    const passingGradeScale10 = Math.round((passingGradePercent / 10) * 10) / 10

    const isForceCompleted =
      Boolean(params.simulateCompleted) || params.enrollmentStatus === 'completed'

    let totalLessons = 0
    let completedLessons = 0
    let valid10SlidesCount = 0
    let readinessScoreSum = 0
    let totalDeliverableSlots = 0
    let completedHours = 0
    let summedModulesHours = 0

    const rawCourse = course as unknown as Record<string, unknown>
    const catalogCourse = officialCatalogTrilingual.courses.find(
      (c) =>
        (rawCourse.slug && String(rawCourse.slug) === c.slug) ||
        course.title.toLowerCase().includes(c.slug === 'gestao-hospitalidade' ? 'hospitalidade' : 'autônomos'),
    )
    const courseTitle = resolveLocalizedText(
      {
        pt: (rawCourse.title_pt as string) || catalogCourse?.title.pt || course.title,
        en: (rawCourse.title_en as string) || catalogCourse?.title.en,
        es: (rawCourse.title_es as string) || catalogCourse?.title.es,
      },
      reqLang,
      course.title,
    ).value

    const catalogDisclaimer = (
      catalogCourse as { legal_disclaimer?: { pt?: string; en?: string; es?: string } } | undefined
    )?.legal_disclaimer
    const legalDisclaimer = resolveLocalizedText(
      {
        pt: (rawCourse.legal_disclaimer_pt as string) || catalogDisclaimer?.pt,
        en: (rawCourse.legal_disclaimer_en as string) || catalogDisclaimer?.en,
        es: (rawCourse.legal_disclaimer_es as string) || catalogDisclaimer?.es,
      },
      reqLang,
      '',
    ).value || null

    const modules: ModuleCurriculumItem[] = courseDisciplines.map((disc, mIdx) => {
      const orderIndex = (disc as { sequence_order?: number }).sequence_order ?? mIdx + 1
      const moduleCode = `M${String(orderIndex).padStart(2, '0')}`
      const rawDisc = disc as unknown as Record<string, unknown>
      const catalogMod = catalogCourse?.modules.find((m) => m.order_index === orderIndex)
      const fallbackAxis = extractAxisFromDescription(disc.description)
      const axis = resolveLocalizedText(
        {
          pt: (rawDisc.axis_pt as string) || catalogMod?.axis.pt || fallbackAxis,
          en: (rawDisc.axis_en as string) || catalogMod?.axis.en,
          es: (rawDisc.axis_es as string) || catalogMod?.axis.es,
        },
        reqLang,
        fallbackAxis,
      ).value

      const discLessons = allLessons
        .filter((l) => l.discipline_id === disc.id)
        .sort((a, b) => (a.sequence_order || 0) - (b.sequence_order || 0))

      const lessonItems: LessonCurriculumItem[] = discLessons.map((les, lIdx) => {
        const seq = les.sequence_order || lIdx + 1
        const code = `${orderIndex}.${seq}`
        const hours = Math.round(((les.duration_minutes || 180) / 60) * 10) / 10
        const slidesCount = Number(les.slides_count ?? 10)
        const slidesValid = slidesCount === INSTITUTION_CONFIG.requiredSlidesPerLesson

        const hasSlidesUrl = Boolean(
          les.slides_url || les.slides_url_pt || les.slides_url_en || les.slides_url_es,
        )
        const hasSlideTitlesInContent = Boolean(
          les.content_text && les.content_text.includes('Estrutura dos 10 Slides'),
        )
        const slidesState: DeliverableState = hasSlidesUrl
          ? 'ready'
          : hasSlideTitlesInContent
            ? 'em_producao'
            : 'pending'

        const rawVideoStatus = (les as unknown as { video_status?: string }).video_status
        const videoState: DeliverableState = les.video_url?.trim()
          ? 'ready'
          : rawVideoStatus === 'em_producao' ||
              (les.content_text && les.content_text.includes('Roteiro da Videoaula'))
            ? 'em_producao'
            : 'pending'

        const pdfState: DeliverableState = les.pdf_url?.trim()
          ? 'ready'
          : les.pdf_name?.trim()
            ? 'em_producao'
            : 'pending'

        const rawDossierUrl = (les as unknown as { dossier_pdf_url?: string }).dossier_pdf_url
        const rawDossierName = (les as unknown as { dossier_pdf_name?: string }).dossier_pdf_name
        const dossierState: DeliverableState =
          (rawDossierUrl && rawDossierUrl.trim()) ||
          (les.content_text && les.content_text.trim().length > 120) ||
          (Array.isArray(les.useful_links) && les.useful_links.length > 0)
            ? 'ready'
            : rawDossierName?.trim()
              ? 'em_producao'
              : 'pending'

        const hasQuiz =
          quizByLessonId.has(les.id) || Boolean(les.exam_drive_url && les.exam_drive_url.trim())
        const quizState: DeliverableState = hasQuiz ? 'ready' : 'pending'

        const states = [slidesState, videoState, pdfState, dossierState, quizState]
        const readinessCount = states.filter((s) => s === 'ready').length
        readinessScoreSum += readinessCount
        totalDeliverableSlots += 5

        totalLessons++
        if (slidesValid) valid10SlidesCount++

        const attempts = attemptsByLessonId.get(les.id) || []
        const bestGradePercent = isForceCompleted
          ? 92
          : attempts.length > 0
            ? Math.max(...attempts)
            : null
        const bestGradeScale10 =
          bestGradePercent !== null ? Math.round((bestGradePercent / 10) * 10) / 10 : null

        const completed = isForceCompleted
          ? true
          : attempts.length > 0 && (bestGradePercent ?? 0) >= passingGradePercent

        if (completed) {
          completedLessons++
          completedHours += hours
        }

        const rawLes = les as unknown as Record<string, unknown>
        const catalogLes = catalogMod?.lessons.find((l) => l.order_index === seq || l.code === String(rawLes.code || ''))
        const localizedLessonTitle = resolveLocalizedText(
          {
            pt: (rawLes.title_pt as string) || catalogLes?.title.pt || cleanLessonTitle(les.title),
            en: (rawLes.title_en as string) || catalogLes?.title.en,
            es: (rawLes.title_es as string) || catalogLes?.title.es,
          },
          reqLang,
          cleanLessonTitle(les.title),
        ).value

        return {
          id: les.id,
          code,
          sequenceOrder: seq,
          title: localizedLessonTitle,
          hours,
          slidesCount,
          slidesValid,
          videoState,
          pdfState,
          dossierState,
          quizState,
          slidesState,
          readinessCount,
          completed,
          bestGradePercent,
          bestGradeScale10,
          attemptsCount: isForceCompleted ? 1 : attempts.length,
          rawLesson: les,
        }
      })

      const summedLessonsHours = lessonItems.reduce((acc, l) => acc + l.hours, 0)
      const declaredHours = extractDeclaredHoursFromTitle(
        disc.name,
        summedLessonsHours > 0 ? summedLessonsHours : 6,
      )
      summedModulesHours += summedLessonsHours > 0 ? summedLessonsHours : declaredHours

      const evaluatedLessons = lessonItems.filter((l) => l.bestGradePercent !== null)
      const averageGradePercent =
        evaluatedLessons.length > 0
          ? Math.round(
              (evaluatedLessons.reduce((acc, l) => acc + (l.bestGradePercent || 0), 0) /
                evaluatedLessons.length) *
                10,
            ) / 10
          : null
      const averageGradeScale10 =
        averageGradePercent !== null ? Math.round((averageGradePercent / 10) * 10) / 10 : null

      const anyStarted = lessonItems.some((l) => l.completed || l.attemptsCount > 0)
      const allLessonsCompleted =
        lessonItems.length > 0 && lessonItems.every((l) => l.completed)
      const passesGrade =
        averageGradePercent === null || averageGradePercent >= passingGradePercent

      let status: ModuleProgressStatus = 'nao_iniciada'
      if (allLessonsCompleted && passesGrade) {
        status = 'concluida'
      } else if (anyStarted) {
        status = 'em_andamento'
      }

      const dripState = computeModuleUnlockState({
        weekNumber: orderIndex,
        course,
        enrollmentMeta: params.enrollmentMeta,
        userRole: params.userRole,
      })

      const localizedModuleTitle = resolveLocalizedText(
        {
          pt: (rawDisc.title_pt as string) || catalogMod?.title.pt || cleanTitleText(disc.name),
          en: (rawDisc.title_en as string) || catalogMod?.title.en,
          es: (rawDisc.title_es as string) || catalogMod?.title.es,
        },
        reqLang,
        cleanTitleText(disc.name),
      ).value

      return {
        id: disc.id,
        orderIndex,
        code: moduleCode,
        title: localizedModuleTitle,
        axis,
        declaredHours,
        summedLessonsHours,
        lessonsCount: lessonItems.length,
        averageGradePercent,
        averageGradeScale10,
        status,
        published: lessonItems.length > 0,
        dripState,
        lessons: lessonItems,
        rawDiscipline: disc,
      }
    })

    const declaredTotalHours = course.workload_hours || 60
    const completedModules = modules.filter((m) => m.status === 'concluida').length
    const progressPercent =
      totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

    const evaluatedModules = modules.filter((m) => m.averageGradePercent !== null)
    const averageGradePercent =
      evaluatedModules.length > 0
        ? Math.round(
            (evaluatedModules.reduce((acc, m) => acc + (m.averageGradePercent || 0), 0) /
              evaluatedModules.length) *
              10,
          ) / 10
        : null
    const averageGradeScale10 =
      averageGradePercent !== null ? Math.round((averageGradePercent / 10) * 10) / 10 : null

    const overallStatus: TranscriptStatus =
      modules.length > 0 && completedModules === modules.length ? 'concluido' : 'cursando'

    const missingForCompletion: string[] = []
    const pendingModulesCount = modules.length - completedModules
    if (pendingModulesCount > 0) {
      missingForCompletion.push(
        `${pendingModulesCount} módulo(s) / ${Math.max(0, totalLessons - completedLessons)} aula(s) ainda não concluída(s)`,
      )
    }
    const failingModules = modules.filter(
      (m) => m.averageGradePercent !== null && m.averageGradePercent < passingGradePercent,
    )
    if (failingModules.length > 0) {
      missingForCompletion.push(
        `Atingir nota mínima (${passingGradePercent}%) em: ${failingModules.map((m) => m.code).join(', ')}`,
      )
    }

    const axes = Array.from(new Set(modules.map((m) => m.axis)))
    const productionReadinessPercent =
      totalDeliverableSlots > 0
        ? Math.round((readinessScoreSum / totalDeliverableSlots) * 100)
        : 0

    return {
      course,
      courseTitle,
      legalDisclaimer,
      dripMeta: params.enrollmentMeta || null,
      passingGradePercent,
      passingGradeScale10,
      declaredTotalHours,
      summedModulesHours,
      completedHours: Math.round(completedHours * 10) / 10,
      remainingHours: Math.max(0, Math.round((declaredTotalHours - completedHours) * 10) / 10),
      progressPercent,
      averageGradePercent,
      averageGradeScale10,
      overallStatus,
      totalModules: modules.length,
      completedModules,
      totalLessons,
      completedLessons,
      valid10SlidesCount,
      productionReadinessPercent,
      missingForCompletion,
      axes,
      modules,
    }
  },

  async emitTranscript(params: {
    overview: CourseCurriculumOverview
    studentId: string
    studentName: string
    studentEmail?: string
    enrollmentId?: string | null
    enrolledAt?: string
    transcriptStatus: TranscriptStatus
    language: CourseLanguage
    includeLessonDetails: boolean
    simulated?: boolean
  }): Promise<AcademicTranscriptRecord> {
    const verificationCode = generateVerificationCode()
    const issuedAt = new Date().toISOString()

    const snapshot: AcademicTranscriptRecord['snapshot_json'] = {
      student_name: params.studentName,
      student_email: params.studentEmail,
      student_internal_id: params.studentId.slice(0, 12).toUpperCase(),
      course_title: params.overview.courseTitle || params.overview.course.title,
      enrolled_at: params.enrolledAt,
      passing_grade_percent: params.overview.passingGradePercent,
      include_lesson_details: params.includeLessonDetails,
      simulated: Boolean(params.simulated),
      modules: params.overview.modules.map((m) => ({
        code: m.code,
        title: m.title,
        axis: m.axis,
        hours: m.declaredHours,
        average_grade_percent: m.averageGradePercent,
        status: m.status,
        lessons: params.includeLessonDetails
          ? m.lessons.map((l) => ({
              code: l.code,
              title: l.title,
              hours: l.hours,
              grade_percent: l.bestGradePercent,
              completed: l.completed,
            }))
          : undefined,
      })),
    }

    const record: AcademicTranscriptRecord = {
      id: `tr-${Date.now().toString(36)}`,
      verification_code: verificationCode,
      student_id: params.studentId,
      course_id: params.overview.course.id,
      enrollment_id: params.enrollmentId || null,
      transcript_status: params.transcriptStatus,
      language: params.language,
      total_hours: params.overview.declaredTotalHours,
      completed_hours: Math.round(params.overview.completedHours),
      progress_percent: params.overview.progressPercent,
      average_grade: params.overview.averageGradePercent,
      snapshot_json: snapshot,
      issued_at: issuedAt,
    }

    // Não suja o banco real se for apenas uma simulação de preview
    if (!params.simulated) {
      try {
        const { data, error } = await supabase
          .from('academic_transcripts')
          .insert([
            {
              verification_code: record.verification_code,
              student_id: record.student_id,
              course_id: record.course_id,
              enrollment_id: record.enrollment_id,
              transcript_status: record.transcript_status,
              language: record.language,
              total_hours: record.total_hours,
              completed_hours: record.completed_hours,
              progress_percent: record.progress_percent,
              average_grade: record.average_grade,
              snapshot_json: record.snapshot_json,
              issued_at: record.issued_at,
            },
          ])
          .select()
          .single()

        if (!error && data?.id) {
          record.id = String(data.id)
        }
      } catch {
        // fallback local abaixo
      }

      try {
        const raw = localStorage.getItem(LOCAL_TRANSCRIPTS_KEY)
        const existing: AcademicTranscriptRecord[] = raw ? JSON.parse(raw) : []
        localStorage.setItem(LOCAL_TRANSCRIPTS_KEY, JSON.stringify([record, ...existing].slice(0, 50)))
      } catch {
        // ignore
      }
    }

    return record
  },

  async getStudentTranscripts(studentId: string): Promise<AcademicTranscriptRecord[]> {
    const merged = new Map<string, AcademicTranscriptRecord>()

    try {
      const { data, error } = await supabase
        .from('academic_transcripts')
        .select('*')
        .eq('student_id', studentId)
        .order('issued_at', { ascending: false })

      if (!error && Array.isArray(data)) {
        for (const row of data) {
          merged.set(String(row.verification_code), row as AcademicTranscriptRecord)
        }
      }
    } catch {
      // fallback local
    }

    try {
      const raw = localStorage.getItem(LOCAL_TRANSCRIPTS_KEY)
      if (raw) {
        const list = JSON.parse(raw) as AcademicTranscriptRecord[]
        for (const item of list) {
          if (item.student_id === studentId && !merged.has(item.verification_code)) {
            merged.set(item.verification_code, item)
          }
        }
      }
    } catch {
      // ignore
    }

    return Array.from(merged.values()).sort(
      (a, b) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime(),
    )
  },

  async verifyByCode(code: string): Promise<{
    valid: boolean
    verification_code: string
    student_name?: string
    course_title?: string
    transcript_status?: TranscriptStatus
    completed_hours?: number
    total_hours?: number
    progress_percent?: number
    average_grade?: number | null
    issued_at?: string
  }> {
    const cleanCode = code.trim().toUpperCase()
    try {
      const { data, error } = await supabase.rpc('verify_academic_transcript', {
        p_code: cleanCode,
      })
      if (!error && data && typeof data === 'object') {
        return data as {
          valid: boolean
          verification_code: string
          student_name?: string
          course_title?: string
          transcript_status?: TranscriptStatus
          completed_hours?: number
          total_hours?: number
          progress_percent?: number
          average_grade?: number | null
          issued_at?: string
        }
      }
    } catch {
      // fallback local
    }

    try {
      const raw = localStorage.getItem(LOCAL_TRANSCRIPTS_KEY)
      if (raw) {
        const list = JSON.parse(raw) as AcademicTranscriptRecord[]
        const found = list.find((t) => t.verification_code.toUpperCase() === cleanCode)
        if (found) {
          return {
            valid: true,
            verification_code: found.verification_code,
            student_name: found.snapshot_json.student_name,
            course_title: found.snapshot_json.course_title,
            transcript_status: found.transcript_status,
            completed_hours: found.completed_hours,
            total_hours: found.total_hours,
            progress_percent: found.progress_percent,
            average_grade: found.average_grade,
            issued_at: found.issued_at,
          }
        }
      }
    } catch {
      // ignore
    }

    return { valid: false, verification_code: cleanCode }
  },
}
