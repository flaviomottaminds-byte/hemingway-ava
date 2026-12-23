-- ============================================================================
-- HEMINGWAY SCHOOL — Liberação Semanal Progressiva (Drip Content)
-- Ancorada no 1º Acesso Real do Aluno (first_accessed_at) + Anti-Bypass
-- ============================================================================

-- 1. Configuração por curso (public.courses)
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS drip_enabled BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS drip_interval_days INTEGER NOT NULL DEFAULT 7;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS drip_mode TEXT NOT NULL DEFAULT 'weekly_module';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'courses_drip_interval_days_check'
  ) THEN
    ALTER TABLE public.courses
      ADD CONSTRAINT courses_drip_interval_days_check CHECK (drip_interval_days >= 1);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'courses_drip_mode_check'
  ) THEN
    ALTER TABLE public.courses
      ADD CONSTRAINT courses_drip_mode_check CHECK (drip_mode IN ('weekly_module', 'per_lesson'));
  END IF;
END $$;

-- 2. Marco imutável de primeiro acesso e controles na matrícula (public.enrollments)
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS first_accessed_at TIMESTAMPTZ NULL;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS drip_bypass BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS drip_rule_acknowledged_at TIMESTAMPTZ NULL;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS manual_unlocked_weeks INTEGER[] NOT NULL DEFAULT '{}'::integer[];
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS drip_audit_log JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 3. Backfill seguro para matrículas antigas já ativas antes desta migration:
-- Apenas matrículas que já possuem conclusão ou tentativas registradas recebem backfill
-- (para não travar quem já está estudando). Alunos sem atividade continuam NULL até o 1º acesso real.
DO $$
BEGIN
  IF to_regclass('public.quiz_attempts') IS NOT NULL THEN
    UPDATE public.enrollments e
    SET first_accessed_at = COALESCE(
      (
        SELECT MIN(qa.created_at)
        FROM public.quiz_attempts qa
        WHERE qa.student_id = e.student_id
          AND (qa.course_id = e.course_id OR qa.course_id IS NULL)
      ),
      e.enrolled_at,
      now()
    )
    WHERE e.first_accessed_at IS NULL
      AND (
        e.status = 'completed'
        OR EXISTS (
          SELECT 1 FROM public.quiz_attempts qa2
          WHERE qa2.student_id = e.student_id
            AND (qa2.course_id = e.course_id OR qa2.course_id IS NULL)
        )
      );
  ELSE
    UPDATE public.enrollments e
    SET first_accessed_at = COALESCE(e.enrolled_at, now())
    WHERE e.first_accessed_at IS NULL
      AND e.status = 'completed';
  END IF;
END $$;

-- 4. Proteção contra alteração indevida pelo próprio aluno via UPDATE direto
CREATE OR REPLACE FUNCTION public.guard_enrollment_drip_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id = auth.uid() LIMIT 1;

  -- Admin, teacher e coordinator podem gerenciar livremente
  IF v_role IN ('admin', 'teacher', 'coordinator') THEN
    RETURN NEW;
  END IF;

  -- Alunos não podem alterar manualmente first_accessed_at (apenas RPC atômica), drip_bypass ou manual_unlocked_weeks
  IF NEW.first_accessed_at IS DISTINCT FROM OLD.first_accessed_at
     AND OLD.first_accessed_at IS NOT NULL THEN
    RAISE EXCEPTION 'DRIP_SECURITY: first_accessed_at é imutável pelo aluno';
  END IF;

  IF NEW.drip_bypass IS DISTINCT FROM OLD.drip_bypass
     OR NEW.manual_unlocked_weeks IS DISTINCT FROM OLD.manual_unlocked_weeks THEN
    RAISE EXCEPTION 'DRIP_SECURITY: apenas Admin/Professor pode alterar bypass ou semanas liberadas';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_enrollment_drip_columns ON public.enrollments;
CREATE TRIGGER trg_guard_enrollment_drip_columns
  BEFORE UPDATE ON public.enrollments
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_enrollment_drip_columns();

-- 5. Funções SQL de cálculo no servidor (comparação estrita com now())
CREATE OR REPLACE FUNCTION public.get_module_unlock_at(
  p_enrollment_id UUID,
  p_week_number INTEGER
)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_first_access TIMESTAMPTZ;
  v_interval INTEGER;
BEGIN
  SELECT e.first_accessed_at, COALESCE(c.drip_interval_days, 7)
  INTO v_first_access, v_interval
  FROM public.enrollments e
  JOIN public.courses c ON c.id = e.course_id
  WHERE e.id = p_enrollment_id
  LIMIT 1;

  IF v_first_access IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN v_first_access + make_interval(days => (GREATEST(1, p_week_number) - 1) * GREATEST(1, v_interval));
END;
$$;

CREATE OR REPLACE FUNCTION public.is_lesson_unlocked(
  p_user_id UUID,
  p_lesson_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_course_id UUID;
  v_discipline_id UUID;
  v_week_number INTEGER := 1;
  v_drip_enabled BOOLEAN := true;
  v_drip_interval INTEGER := 7;
  v_enrollment RECORD;
  v_unlock_at TIMESTAMPTZ;
BEGIN
  IF p_user_id IS NULL OR p_lesson_id IS NULL THEN
    RETURN false;
  END IF;

  -- Admin e Professor têm acesso irrestrito sem gravar first_accessed_at
  SELECT role INTO v_role FROM public.profiles WHERE id = p_user_id LIMIT 1;
  IF v_role IN ('admin', 'teacher', 'coordinator') THEN
    RETURN true;
  END IF;

  -- Localiza curso, disciplina e semana (sequence_order do módulo)
  SELECT l.course_id, l.discipline_id
  INTO v_course_id, v_discipline_id
  FROM public.lessons l
  WHERE l.id = p_lesson_id
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RETURN false;
  END IF;

  SELECT COALESCE(c.drip_enabled, true), COALESCE(c.drip_interval_days, 7)
  INTO v_drip_enabled, v_drip_interval
  FROM public.courses c
  WHERE c.id = v_course_id
  LIMIT 1;

  IF NOT v_drip_enabled THEN
    RETURN true;
  END IF;

  SELECT COALESCE(cd.sequence_order, 1)
  INTO v_week_number
  FROM public.course_disciplines cd
  WHERE cd.course_id = v_course_id
    AND cd.discipline_id = v_discipline_id
  LIMIT 1;

  v_week_number := COALESCE(v_week_number, 1);

  -- Busca matrícula do aluno
  SELECT *
  INTO v_enrollment
  FROM public.enrollments e
  WHERE e.student_id = p_user_id
    AND e.course_id = v_course_id
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF COALESCE(v_enrollment.drip_bypass, false) THEN
    RETURN true;
  END IF;

  IF v_week_number = ANY(COALESCE(v_enrollment.manual_unlocked_weeks, '{}'::integer[])) THEN
    RETURN true;
  END IF;

  IF v_week_number <= 1 THEN
    RETURN true;
  END IF;

  IF v_enrollment.first_accessed_at IS NULL THEN
    RETURN false;
  END IF;

  v_unlock_at := v_enrollment.first_accessed_at + make_interval(days => (v_week_number - 1) * v_drip_interval);
  RETURN now() >= v_unlock_at;
END;
$$;

-- 6. RPC atômica de 1º acesso (apenas para alunos matriculados; nunca sobrescreve valor existente)
CREATE OR REPLACE FUNCTION public.register_course_first_access(p_course_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role TEXT;
  v_row public.enrollments%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_AUTHENTICATED');
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_uid LIMIT 1;
  IF v_role IN ('admin', 'teacher', 'coordinator') THEN
    RETURN jsonb_build_object('ok', true, 'staff_preview', true);
  END IF;

  UPDATE public.enrollments
  SET first_accessed_at = COALESCE(first_accessed_at, now())
  WHERE student_id = v_uid
    AND course_id = p_course_id
    AND first_accessed_at IS NULL;

  SELECT * INTO v_row
  FROM public.enrollments
  WHERE student_id = v_uid
    AND course_id = p_course_id
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'NOT_ENROLLED');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'enrollment_id', v_row.id,
    'first_accessed_at', v_row.first_accessed_at,
    'drip_rule_acknowledged_at', v_row.drip_rule_acknowledged_at,
    'drip_bypass', v_row.drip_bypass,
    'manual_unlocked_weeks', v_row.manual_unlocked_weeks
  );
END;
$$;

-- 7. RPC para confirmar ciência da regra semanal
CREATE OR REPLACE FUNCTION public.acknowledge_course_drip_rule(p_course_id UUID)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_ack TIMESTAMPTZ;
BEGIN
  UPDATE public.enrollments
  SET drip_rule_acknowledged_at = COALESCE(drip_rule_acknowledged_at, now())
  WHERE student_id = v_uid
    AND course_id = p_course_id
  RETURNING drip_rule_acknowledged_at INTO v_ack;

  RETURN v_ack;
END;
$$;

-- 8. RPC segura para leitura de conteúdo restrito da aula (Anti-Bypass)
CREATE OR REPLACE FUNCTION public.get_lesson_secure_content(p_lesson_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_unlocked BOOLEAN;
  v_lesson public.lessons%ROWTYPE;
  v_week_number INTEGER := 1;
  v_enrollment_id UUID;
  v_unlock_at TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_lesson FROM public.lessons WHERE id = p_lesson_id LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('unlocked', false, 'error', 'LESSON_NOT_FOUND');
  END IF;

  v_unlocked := public.is_lesson_unlocked(v_uid, p_lesson_id);

  IF NOT v_unlocked THEN
    SELECT COALESCE(cd.sequence_order, 1)
    INTO v_week_number
    FROM public.course_disciplines cd
    WHERE cd.course_id = v_lesson.course_id
      AND cd.discipline_id = v_lesson.discipline_id
    LIMIT 1;

    SELECT id INTO v_enrollment_id
    FROM public.enrollments
    WHERE student_id = v_uid AND course_id = v_lesson.course_id
    LIMIT 1;

    IF v_enrollment_id IS NOT NULL THEN
      v_unlock_at := public.get_module_unlock_at(v_enrollment_id, COALESCE(v_week_number, 1));
    END IF;

    RETURN jsonb_build_object(
      'unlocked', false,
      'error', 'LESSON_LOCKED',
      'week_number', COALESCE(v_week_number, 1),
      'unlock_at', v_unlock_at
    );
  END IF;

  RETURN jsonb_build_object(
    'unlocked', true,
    'lesson', to_jsonb(v_lesson)
  );
END;
$$;

-- 9. Bloqueio RLS em quizzes e quiz_attempts para aulas ainda bloqueadas
DO $$
BEGIN
  IF to_regclass('public.quizzes') IS NOT NULL THEN
    ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Drip guard on quizzes select" ON public.quizzes;
    CREATE POLICY "Drip guard on quizzes select"
      ON public.quizzes
      FOR SELECT
      USING (
        lesson_id IS NULL
        OR public.is_lesson_unlocked(auth.uid(), lesson_id)
      );
  END IF;

  IF to_regclass('public.quiz_attempts') IS NOT NULL THEN
    ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Drip guard on quiz_attempts insert" ON public.quiz_attempts;
    CREATE POLICY "Drip guard on quiz_attempts insert"
      ON public.quiz_attempts
      FOR INSERT
      WITH CHECK (
        student_id = auth.uid()
        AND (lesson_id IS NULL OR public.is_lesson_unlocked(auth.uid(), lesson_id))
      );
  END IF;
END $$;

GRANT EXECUTE ON FUNCTION public.get_module_unlock_at(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_lesson_unlocked(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.register_course_first_access(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.acknowledge_course_drip_rule(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_lesson_secure_content(UUID) TO authenticated;
