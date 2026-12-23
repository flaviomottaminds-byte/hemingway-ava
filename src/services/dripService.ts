import { supabase } from '../lib/supabase'
import type { SupabaseCourse, SupabaseEnrollment } from '../types'

export interface EnrollmentDripMeta {
  enrollmentId?: string
  first_accessed_at: string | null
  drip_bypass: boolean
  drip_rule_acknowledged_at: string | null
  manual_unlocked_weeks: number[]
}

export interface ModuleDripState {
  weekNumber: number
  isUnlocked: boolean
  unlockAt: Date | null
  daysRemaining: number
  unlockedByBypass: boolean
  unlockedManually: boolean
}

const LOCAL_DRIP_KEY = 'hemingway_drip_meta_v1'

function getLocalMap(): Record<string, EnrollmentDripMeta> {
  try {
    const raw = localStorage.getItem(LOCAL_DRIP_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function setLocalEntry(key: string, val: EnrollmentDripMeta) {
  try {
    const map = getLocalMap()
    map[key] = val
    localStorage.setItem(LOCAL_DRIP_KEY, JSON.stringify(map))
  } catch {
    // ignore
  }
}

export function computeModuleUnlockState(params: {
  weekNumber: number
  course?: Partial<SupabaseCourse> | null
  enrollmentMeta?: Partial<EnrollmentDripMeta> | null
  userRole?: 'student' | 'teacher' | 'admin'
  referenceNow?: Date
}): ModuleDripState {
  const week = Math.max(1, params.weekNumber || 1)
  const dripEnabled = params.course?.drip_enabled !== false
  const intervalDays = Math.max(1, Number(params.course?.drip_interval_days) || 7)
  const isStaff = params.userRole === 'admin' || params.userRole === 'teacher'
  const bypass = Boolean(params.enrollmentMeta?.drip_bypass)
  const manualWeeks = Array.isArray(params.enrollmentMeta?.manual_unlocked_weeks)
    ? params.enrollmentMeta!.manual_unlocked_weeks!
    : []
  const unlockedManually = manualWeeks.includes(week)

  const firstAccessStr = params.enrollmentMeta?.first_accessed_at
  const baseDate = firstAccessStr ? new Date(firstAccessStr) : null
  const unlockAt =
    baseDate && !Number.isNaN(baseDate.getTime())
      ? new Date(baseDate.getTime() + (week - 1) * intervalDays * 86400000)
      : null

  const now = params.referenceNow || new Date()
  let daysRemaining = 0
  if (unlockAt && unlockAt.getTime() > now.getTime()) {
    daysRemaining = Math.ceil((unlockAt.getTime() - now.getTime()) / 86400000)
  }

  if (isStaff || !dripEnabled || bypass || unlockedManually || week <= 1) {
    return {
      weekNumber: week,
      isUnlocked: true,
      unlockAt,
      daysRemaining: 0,
      unlockedByBypass: bypass,
      unlockedManually,
    }
  }

  if (!unlockAt) {
    // Sem first_accessed_at ainda: Semana 1 liberada, >= 2 bloqueadas
    return {
      weekNumber: week,
      isUnlocked: false,
      unlockAt: new Date(now.getTime() + (week - 1) * intervalDays * 86400000),
      daysRemaining: (week - 1) * intervalDays,
      unlockedByBypass: false,
      unlockedManually: false,
    }
  }

  return {
    weekNumber: week,
    isUnlocked: now.getTime() >= unlockAt.getTime(),
    unlockAt,
    daysRemaining,
    unlockedByBypass: false,
    unlockedManually: false,
  }
}

export const dripService = {
  async fetchEnrollmentDripMeta(
    studentId: string,
    courseId: string,
  ): Promise<EnrollmentDripMeta | null> {
    const localKey = `${studentId}:${courseId}`
    try {
      const { data, error } = await supabase
        .from('enrollments')
        .select('id, first_accessed_at, drip_bypass, drip_rule_acknowledged_at, manual_unlocked_weeks')
        .eq('student_id', studentId)
        .eq('course_id', courseId)
        .maybeSingle()

      if (!error && data) {
        const meta: EnrollmentDripMeta = {
          enrollmentId: String(data.id),
          first_accessed_at: data.first_accessed_at ? String(data.first_accessed_at) : null,
          drip_bypass: Boolean(data.drip_bypass),
          drip_rule_acknowledged_at: data.drip_rule_acknowledged_at
            ? String(data.drip_rule_acknowledged_at)
            : null,
          manual_unlocked_weeks: Array.isArray(data.manual_unlocked_weeks)
            ? data.manual_unlocked_weeks.map(Number)
            : [],
        }
        setLocalEntry(localKey, meta)
        return meta
      }
    } catch {
      // fallback local
    }

    return getLocalMap()[localKey] || null
  },

  async registerCourseFirstAccess(
    courseId: string,
    studentId: string,
    userRole: 'student' | 'teacher' | 'admin',
  ): Promise<EnrollmentDripMeta | null> {
    // Regra crítica: Admin/Professor nunca gravam first_accessed_at em matrículas
    if (userRole === 'admin' || userRole === 'teacher') {
      return null
    }

    const localKey = `${studentId}:${courseId}`
    try {
      const { data, error } = await supabase.rpc('register_course_first_access', {
        p_course_id: courseId,
      })

      if (!error && data && data.ok && !data.staff_preview) {
        const meta: EnrollmentDripMeta = {
          enrollmentId: data.enrollment_id ? String(data.enrollment_id) : undefined,
          first_accessed_at: data.first_accessed_at ? String(data.first_accessed_at) : null,
          drip_bypass: Boolean(data.drip_bypass),
          drip_rule_acknowledged_at: data.drip_rule_acknowledged_at
            ? String(data.drip_rule_acknowledged_at)
            : null,
          manual_unlocked_weeks: Array.isArray(data.manual_unlocked_weeks)
            ? data.manual_unlocked_weeks.map(Number)
            : [],
        }
        setLocalEntry(localKey, meta)
        return meta
      }
    } catch {
      // fallback local
    }

    const existing = getLocalMap()[localKey]
    if (existing?.first_accessed_at) return existing

    const created: EnrollmentDripMeta = {
      first_accessed_at: new Date().toISOString(),
      drip_bypass: existing?.drip_bypass || false,
      drip_rule_acknowledged_at: existing?.drip_rule_acknowledged_at || null,
      manual_unlocked_weeks: existing?.manual_unlocked_weeks || [],
    }
    setLocalEntry(localKey, created)
    return created
  },

  async acknowledgeDripRule(courseId: string, studentId: string): Promise<string> {
    const localKey = `${studentId}:${courseId}`
    const nowIso = new Date().toISOString()

    try {
      const { data, error } = await supabase.rpc('acknowledge_course_drip_rule', {
        p_course_id: courseId,
      })
      if (!error && data) {
        const existing = getLocalMap()[localKey] || {
          first_accessed_at: nowIso,
          drip_bypass: false,
          drip_rule_acknowledged_at: null,
          manual_unlocked_weeks: [],
        }
        setLocalEntry(localKey, {
          ...existing,
          drip_rule_acknowledged_at: String(data),
        })
        return String(data)
      }
    } catch {
      // fallback local
    }

    const existing = getLocalMap()[localKey] || {
      first_accessed_at: nowIso,
      drip_bypass: false,
      drip_rule_acknowledged_at: null,
      manual_unlocked_weeks: [],
    }
    setLocalEntry(localKey, {
      ...existing,
      drip_rule_acknowledged_at: existing.drip_rule_acknowledged_at || nowIso,
    })
    return existing.drip_rule_acknowledged_at || nowIso
  },

  async checkLessonUnlockedServer(lessonId: string): Promise<{
    unlocked: boolean
    unlockAt?: string | null
    weekNumber?: number
  }> {
    try {
      const { data, error } = await supabase.rpc('get_lesson_secure_content', {
        p_lesson_id: lessonId,
      })
      if (!error && data && typeof data === 'object') {
        return {
          unlocked: Boolean(data.unlocked),
          unlockAt: data.unlock_at ? String(data.unlock_at) : null,
          weekNumber: data.week_number ? Number(data.week_number) : undefined,
        }
      }
    } catch {
      // fallback
    }
    return { unlocked: true }
  },

  async setDripBypass(
    enrollment: SupabaseEnrollment,
    bypass: boolean,
    actorName: string,
  ): Promise<void> {
    const auditEntry = {
      action: bypass ? 'ENABLE_DRIP_BYPASS' : 'DISABLE_DRIP_BYPASS',
      actor: actorName,
      at: new Date().toISOString(),
    }
    try {
      const { data: curr } = await supabase
        .from('enrollments')
        .select('drip_audit_log')
        .eq('id', enrollment.id)
        .maybeSingle()
      const prevLog = Array.isArray(curr?.drip_audit_log) ? curr.drip_audit_log : []
      await supabase
        .from('enrollments')
        .update({
          drip_bypass: bypass,
          drip_audit_log: [auditEntry, ...prevLog].slice(0, 50),
        })
        .eq('id', enrollment.id)
    } catch (e) {
      console.warn('Erro ao atualizar drip_bypass:', e)
    }
  },

  async toggleManualWeekUnlock(
    enrollment: SupabaseEnrollment,
    weekNumber: number,
    actorName: string,
  ): Promise<number[]> {
    const current = Array.isArray(enrollment.manual_unlocked_weeks)
      ? enrollment.manual_unlocked_weeks
      : []
    const exists = current.includes(weekNumber)
    const nextWeeks = exists
      ? current.filter((w) => w !== weekNumber)
      : [...current, weekNumber].sort((a, b) => a - b)

    const auditEntry = {
      action: exists ? `LOCK_WEEK_${weekNumber}` : `UNLOCK_WEEK_${weekNumber}`,
      actor: actorName,
      at: new Date().toISOString(),
    }

    try {
      const { data: curr } = await supabase
        .from('enrollments')
        .select('drip_audit_log')
        .eq('id', enrollment.id)
        .maybeSingle()
      const prevLog = Array.isArray(curr?.drip_audit_log) ? curr.drip_audit_log : []
      await supabase
        .from('enrollments')
        .update({
          manual_unlocked_weeks: nextWeeks,
          drip_audit_log: [auditEntry, ...prevLog].slice(0, 50),
        })
        .eq('id', enrollment.id)
    } catch (e) {
      console.warn('Erro ao atualizar manual_unlocked_weeks:', e)
    }

    return nextWeeks
  },

  async resetFirstAccessedAt(
    enrollment: SupabaseEnrollment,
    actorName: string,
  ): Promise<void> {
    const auditEntry = {
      action: 'RESET_FIRST_ACCESSED_AT',
      previous: enrollment.first_accessed_at || null,
      actor: actorName,
      at: new Date().toISOString(),
    }
    try {
      const { data: curr } = await supabase
        .from('enrollments')
        .select('drip_audit_log')
        .eq('id', enrollment.id)
        .maybeSingle()
      const prevLog = Array.isArray(curr?.drip_audit_log) ? curr.drip_audit_log : []
      await supabase
        .from('enrollments')
        .update({
          first_accessed_at: null,
          drip_rule_acknowledged_at: null,
          drip_audit_log: [auditEntry, ...prevLog].slice(0, 50),
        })
        .eq('id', enrollment.id)
    } catch (e) {
      console.warn('Erro ao resetar first_accessed_at:', e)
    }
  },
}
