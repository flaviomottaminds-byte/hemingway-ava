import { supabase } from '../lib/supabase'
import { courseService } from './courseService'
import { curriculumService } from './curriculumService'
import { lessonService } from './lessonService'
import type {
  SupabaseCourse,
  SupabaseDiscipline,
  SupabaseLesson,
} from '../types'

interface LocalCourseDisciplineLink {
  course_id: string
  discipline_id: string
}

const STORAGE_KEY_COURSES = 'ava_supabase_courses'
const STORAGE_KEY_DISCIPLINES = 'ava_supabase_disciplines'
const STORAGE_KEY_LINKS = 'ava_supabase_course_disciplines'
const STORAGE_KEY_LESSONS = 'ava_supabase_lessons'

export interface CatalogSyncSummary {
  localCoursesCount: number
  localDisciplinesCount: number
  localLessonsCount: number
  coursesSynced: number
  disciplinesSynced: number
  lessonsSynced: number
  errors: string[]
}

const readJson = <T,>(key: string): T[] => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T[]) : []
  } catch {
    return []
  }
}

export const catalogSyncService = {
  hasLocalUnsyncedCatalog(): boolean {
    const courses = readJson<SupabaseCourse>(STORAGE_KEY_COURSES)
    const disciplines = readJson<SupabaseDiscipline>(STORAGE_KEY_DISCIPLINES)
    const lessons = readJson<SupabaseLesson>(STORAGE_KEY_LESSONS)
    return courses.length > 0 || disciplines.length > 0 || lessons.length > 0
  },

  async syncLocalToSupabase(): Promise<CatalogSyncSummary> {
    const errors: string[] = []
    let coursesSynced = 0
    let disciplinesSynced = 0
    let lessonsSynced = 0

    const localCourses = readJson<SupabaseCourse>(STORAGE_KEY_COURSES)
    const localDisciplines = readJson<SupabaseDiscipline>(STORAGE_KEY_DISCIPLINES)
    const localLinks = readJson<LocalCourseDisciplineLink>(STORAGE_KEY_LINKS)
    const localLessons = readJson<SupabaseLesson>(STORAGE_KEY_LESSONS)

    // 1. Consulta cursos já existentes no Supabase para evitar duplicação
    const { data: remoteCourses } = await supabase.from('courses').select('id, title')
    const remoteCourseByTitle = new Map<string, string>(
      (remoteCourses || []).map((c: Record<string, unknown>) => [
        String(c.title || '').trim().toLowerCase(),
        String(c.id),
      ]),
    )
    const courseIdMap = new Map<string, string>()

    // Deduplica cursos locais por título para não enviar cópias geradas por tentativas anteriores
    const uniqueLocalCourses: SupabaseCourse[] = []
    const seenLocalTitles = new Set<string>()
    for (const c of localCourses) {
      const key = c.title.trim().toLowerCase()
      if (!seenLocalTitles.has(key)) {
        seenLocalTitles.add(key)
        uniqueLocalCourses.push(c)
      }
    }

    for (const c of uniqueLocalCourses) {
      const existingId = remoteCourseByTitle.get(c.title.trim().toLowerCase())
      if (existingId) {
        courseIdMap.set(c.id, existingId)
        continue
      }

      const res = await courseService.createCourse({
        title: c.title,
        description: c.description || 'Curso cadastrado na Hemingway School',
        workload_hours: c.workload_hours || 40,
        default_language: c.default_language || 'pt',
        status: c.status || 'draft',
        cover_image_url: c.cover_image_url,
      })

      if (res.isLive) {
        courseIdMap.set(c.id, res.course.id)
        remoteCourseByTitle.set(c.title.trim().toLowerCase(), res.course.id)
        coursesSynced++
      } else if (res.error) {
        errors.push(`Curso "${c.title}": ${res.error}`)
      }
    }

    // 2. Consulta disciplinas já existentes no Supabase
    const { data: remoteDisciplines } = await supabase.from('disciplines').select('id, title')
    const remoteDiscByTitle = new Map<string, string>(
      (remoteDisciplines || []).map((d: Record<string, unknown>) => [
        String(d.title || '').trim().toLowerCase(),
        String(d.id),
      ]),
    )
    const disciplineIdMap = new Map<string, string>()

    for (const d of localDisciplines) {
      const existingId = remoteDiscByTitle.get(d.name.trim().toLowerCase())
      if (existingId) {
        disciplineIdMap.set(d.id, existingId)
        continue
      }

      const res = await curriculumService.createDiscipline({
        name: d.name,
        description: d.description || 'Disciplina cadastrada na Hemingway School',
        code: d.code,
        estimated_hours: d.estimated_hours || 12,
      })

      if (res.isLive) {
        disciplineIdMap.set(d.id, res.discipline.id)
        remoteDiscByTitle.set(d.name.trim().toLowerCase(), res.discipline.id)
        disciplinesSynced++
      } else if (res.error) {
        errors.push(`Disciplina "${d.name}": ${res.error}`)
      }
    }

    // 3. Sincroniza vínculos curso <-> disciplina
    const linksByCourse = new Map<string, string[]>()
    for (const link of localLinks) {
      const mappedCourseId = courseIdMap.get(link.course_id) || link.course_id
      const mappedDiscId = disciplineIdMap.get(link.discipline_id) || link.discipline_id
      if (!mappedCourseId || !mappedDiscId) continue
      if (!linksByCourse.has(mappedCourseId)) linksByCourse.set(mappedCourseId, [])
      linksByCourse.get(mappedCourseId)!.push(mappedDiscId)
    }

    for (const [mappedCourseId, orderedIds] of linksByCourse.entries()) {
      await curriculumService.saveCourseCurriculum(mappedCourseId, orderedIds)
    }

    // 4. Sincroniza aulas que ainda não estão no Supabase
    const { data: remoteLessons } = await supabase.from('lessons').select('id, title, course_id')
    const remoteLessonKeys = new Set<string>(
      (remoteLessons || []).map(
        (l: Record<string, unknown>) =>
          `${String(l.course_id || '')}::${String(l.title || '').trim().toLowerCase()}`,
      ),
    )

    for (const l of localLessons) {
      const mappedCourseId = courseIdMap.get(l.course_id) || l.course_id
      const mappedDiscId = disciplineIdMap.get(l.discipline_id) || l.discipline_id
      const key = `${mappedCourseId}::${l.title.trim().toLowerCase()}`
      if (remoteLessonKeys.has(key)) continue

      try {
        await lessonService.createLesson({
          course_id: mappedCourseId,
          discipline_id: mappedDiscId,
          title: l.title,
          sequence_order: l.sequence_order || 1,
          duration_minutes: l.duration_minutes || 20,
          content_text: l.content_text || '',
          video_url: l.video_url || '',
          pdf_url: l.pdf_url,
          pdf_name: l.pdf_name,
          slides_url: l.slides_url,
          slides_url_pt: l.slides_url_pt,
          slides_url_en: l.slides_url_en,
          slides_url_es: l.slides_url_es,
          exam_drive_url: l.exam_drive_url,
          useful_links: l.useful_links,
          materials: l.materials,
        })
        remoteLessonKeys.add(key)
        lessonsSynced++
      } catch (err) {
        errors.push(
          `Aula "${l.title}": ${err instanceof Error ? err.message : 'Erro ao enviar'}`,
        )
      }
    }

    if (errors.length === 0) {
      try {
        // Remove cópias locais antigas para que o app passe a ler apenas os registros oficiais do Supabase
        localStorage.removeItem(STORAGE_KEY_COURSES)
        localStorage.removeItem(STORAGE_KEY_DISCIPLINES)
        localStorage.removeItem(STORAGE_KEY_LINKS)
        localStorage.removeItem(STORAGE_KEY_LESSONS)
      } catch {
        // ignore
      }
    }

    return {
      localCoursesCount: uniqueLocalCourses.length,
      localDisciplinesCount: localDisciplines.length,
      localLessonsCount: localLessons.length,
      coursesSynced,
      disciplinesSynced,
      lessonsSynced,
      errors,
    }
  },
}
