-- ============================================================================
-- HEMINGWAY SCHOOL — Grade Curricular, Parâmetros de Aprovação e Histórico Escolar
-- ============================================================================

-- 1. Parâmetros configuráveis no curso (passing_grade e total_hours)
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS passing_grade NUMERIC(5,2) NOT NULL DEFAULT 70.00;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS total_hours INTEGER;

-- 1.1 Campos opcionais para Dossiê Complementar em PDF na tabela lessons
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_pdf_url TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_pdf_name TEXT;

UPDATE public.courses
SET total_hours = COALESCE(total_hours, workload_hours, 60)
WHERE total_hours IS NULL;

-- 2. Tabela de Históricos Escolares Emitidos (snapshot imutável)
CREATE TABLE IF NOT EXISTS public.academic_transcripts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_code TEXT NOT NULL UNIQUE,
  student_id UUID NOT NULL,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  enrollment_id UUID NULL,
  transcript_status TEXT NOT NULL CHECK (transcript_status IN ('cursando', 'concluido')),
  language TEXT NOT NULL DEFAULT 'pt' CHECK (language IN ('pt', 'en', 'es')),
  total_hours INTEGER NOT NULL DEFAULT 0,
  completed_hours INTEGER NOT NULL DEFAULT 0,
  progress_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  average_grade NUMERIC(5,2) NULL,
  snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_academic_transcripts_student_course
  ON public.academic_transcripts (student_id, course_id, issued_at DESC);

CREATE INDEX IF NOT EXISTS idx_academic_transcripts_verification_code
  ON public.academic_transcripts (verification_code);

-- 3. Políticas RLS (Segurança)
ALTER TABLE public.academic_transcripts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students can view own transcripts" ON public.academic_transcripts;
CREATE POLICY "Students can view own transcripts"
  ON public.academic_transcripts
  FOR SELECT
  USING (
    auth.uid() = student_id
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('admin', 'teacher', 'coordinator')
    )
  );

DROP POLICY IF EXISTS "Students can insert own transcripts" ON public.academic_transcripts;
CREATE POLICY "Students can insert own transcripts"
  ON public.academic_transcripts
  FOR INSERT
  WITH CHECK (
    auth.uid() = student_id
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('admin', 'teacher', 'coordinator')
    )
  );

-- 4. RPC pública segura para validação de autenticidade (/validar-historico/:code)
-- Nunca expõe e-mail, telefone ou endereço do aluno.
CREATE OR REPLACE FUNCTION public.verify_academic_transcript(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.academic_transcripts%ROWTYPE;
  v_student_name TEXT;
  v_course_title TEXT;
BEGIN
  SELECT * INTO v_row
  FROM public.academic_transcripts
  WHERE upper(verification_code) = upper(trim(p_code))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'valid', false,
      'verification_code', p_code
    );
  END IF;

  v_student_name := COALESCE(v_row.snapshot_json->>'student_name', 'Aluno Hemingway School');
  v_course_title := COALESCE(v_row.snapshot_json->>'course_title', 'Curso Hemingway School');

  RETURN jsonb_build_object(
    'valid', true,
    'verification_code', v_row.verification_code,
    'student_name', v_student_name,
    'course_title', v_course_title,
    'transcript_status', v_row.transcript_status,
    'language', v_row.language,
    'completed_hours', v_row.completed_hours,
    'total_hours', v_row.total_hours,
    'progress_percent', v_row.progress_percent,
    'average_grade', v_row.average_grade,
    'issued_at', v_row.issued_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_academic_transcript(TEXT) TO anon, authenticated;
