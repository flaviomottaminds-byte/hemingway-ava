import type { StudentPerformanceRecord } from '../types'
import { supabase } from '../lib/supabase'

const STORAGE_KEY_STUDENTS = 'ava_supabase_students_analytics'

export interface AnalyticsKPIs {
  totalStudents: number
  averageProgress: number
  averageGrade: number
  completionRate: number
  trends: {
    students: string
    progress: string
    grade: string
    completion: string
  }
}

class StudentAnalyticsService {
  private clearLegacyMockCache(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_STUDENTS)
      if (raw) {
        // Remove qualquer resquício da lista fictícia antiga (@exemplo.com / std-01..09)
        localStorage.removeItem(STORAGE_KEY_STUDENTS)
      }
    } catch (e) {
      console.warn('Erro ao limpar cache analítico legado:', e)
    }
  }

  async getStudents(
    courseId?: string,
    disciplineId?: string,
  ): Promise<{
    students: StudentPerformanceRecord[]
    kpis: AnalyticsKPIs
  }> {
    this.clearLegacyMockCache()

    let list: StudentPerformanceRecord[] = []

    try {
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('role', ['aluno', 'student'])

      if (!profilesError && profilesData && profilesData.length > 0) {
        const studentIds = profilesData.map((p: Record<string, unknown>) => String(p.id))

        const { data: enrollmentsData } = await supabase
          .from('enrollments')
          .select('*')
          .in('student_id', studentIds)

        let localEnrollments: Record<string, unknown>[] = []
        try {
          const rawLocal = localStorage.getItem('ava_supabase_enrollments')
          if (rawLocal) localEnrollments = JSON.parse(rawLocal)
        } catch {
          // ignore
        }

        const allEnrollments = [
          ...((enrollmentsData as Record<string, unknown>[]) || []),
          ...localEnrollments,
        ]

        const enrollmentsByStudent = new Map<string, Record<string, unknown>[]>()
        for (const enr of allEnrollments) {
          const sid = String(enr.student_id || '')
          if (!sid) continue
          if (!enrollmentsByStudent.has(sid)) enrollmentsByStudent.set(sid, [])
          const existingList = enrollmentsByStudent.get(sid)!
          const cid = String(enr.course_id || '')
          if (!existingList.some((x) => String(x.course_id || '') === cid)) {
            existingList.push(enr)
          }
        }

        list = profilesData.map((p: Record<string, unknown>) => {
          const sid = String(p.id || '')
          const studentEnrollments = enrollmentsByStudent.get(sid) || []
          const primaryEnrollment =
            courseId && courseId !== 'all'
              ? studentEnrollments.find((e) => String(e.course_id) === courseId)
              : studentEnrollments[0]

          const progress = Number(primaryEnrollment?.progress_percentage ?? 0)
          const completedLessons = Number(primaryEnrollment?.completed_lessons ?? 0)
          const totalLessons = Number(primaryEnrollment?.total_lessons ?? 0)
          const averageGrade = Number(primaryEnrollment?.average_grade ?? 0)
          const quizzesTaken = Number(primaryEnrollment?.quizzes_taken ?? 0)

          return {
            id: sid,
            name: String(p.name || p.full_name || 'Aluno'),
            email: String(p.email || ''),
            avatar_url:
              String(p.avatar_url || '') ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(
                String(p.name || 'Aluno'),
              )}&background=0F1B2F&color=C59E5D`,
            origin_country: String(p.origin_country || ''),
            current_state: String(p.current_state || 'EUA'),
            enrolled_course_id: primaryEnrollment ? String(primaryEnrollment.course_id || '') : '',
            enrolled_discipline_id: primaryEnrollment
              ? String(primaryEnrollment.discipline_id || '')
              : '',
            progress_percentage: progress,
            average_grade: averageGrade,
            last_access: p.updated_at
              ? new Date(String(p.updated_at)).toLocaleDateString('pt-BR')
              : 'Recente',
            completed_lessons: completedLessons,
            total_lessons: totalLessons,
            quizzes_taken: quizzesTaken,
            status: progress === 100 ? 'completed' : 'active',
          }
        })

        // Se filtrar por curso, manter apenas quem possui matrícula no curso selecionado
        if (courseId && courseId !== 'all') {
          list = list.filter((s) => s.enrolled_course_id === courseId)
        }
        if (disciplineId && disciplineId !== 'all') {
          list = list.filter(
            (s) => !s.enrolled_discipline_id || s.enrolled_discipline_id === disciplineId,
          )
        }
      }
    } catch (err) {
      console.warn('Falha ao buscar alunos reais no Supabase:', err)
      list = []
    }

    const totalStudents = list.length
    const averageProgress =
      totalStudents > 0
        ? Math.round(
            list.reduce((acc, s) => acc + s.progress_percentage, 0) / totalStudents,
          )
        : 0
    const averageGrade =
      totalStudents > 0
        ? Number(
            (
              list.reduce((acc, s) => acc + s.average_grade, 0) / totalStudents
            ).toFixed(1),
          )
        : 0
    const completedStudents = list.filter((s) => s.progress_percentage === 100).length
    const completionRate =
      totalStudents > 0
        ? Math.round((completedStudents / totalStudents) * 100)
        : 0

    const kpis: AnalyticsKPIs = {
      totalStudents,
      averageProgress,
      averageGrade,
      completionRate,
      trends: {
        students: totalStudents === 0 ? 'Nenhum aluno matriculado' : 'Base ativa no AVA',
        progress: totalStudents === 0 ? 'Sem dados' : 'Progresso médio da turma',
        grade: totalStudents === 0 ? 'Sem avaliações' : 'Média geral registrada',
        completion: totalStudents === 0 ? 'Sem conclusões' : 'Taxa de conclusão',
      },
    }

    return { students: list, kpis }
  }

  resetAnalyticsDefaults(): void {
    this.clearLegacyMockCache()
  }
}

export const studentAnalyticsService = new StudentAnalyticsService()
