-- ============================================================================
-- HEMINGWAY SCHOOL • MIGRATION & SEED IDEMPOTENTE
-- Curso: Empreendedorismo para Autônomos nos EUA (Compliance, Fiscal e Operação)
-- Carga Horária: 60h | 10 Módulos (Disciplinas) | 20 Aulas (slides_count = 10)
-- ============================================================================

-- 1. GARANTE COLUNAS E REGRA INEGOCIÁVEL DE SLIDES (slides_count = 10)
ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS course_id TEXT,
  ADD COLUMN IF NOT EXISTS duration_minutes INTEGER DEFAULT 180,
  ADD COLUMN IF NOT EXISTS slides_count INTEGER NOT NULL DEFAULT 10;

UPDATE public.lessons
SET slides_count = 10
WHERE slides_count IS DISTINCT FROM 10;

ALTER TABLE public.lessons
  DROP CONSTRAINT IF EXISTS lessons_slides_count_check;

ALTER TABLE public.lessons
  ADD CONSTRAINT lessons_slides_count_check CHECK (slides_count = 10);

NOTIFY pgrst, 'reload schema';

-- 2. SEED IDEMPOTENTE DO CURSO, 10 MÓDULOS E 20 AULAS
DO $$
DECLARE
  v_course_id uuid;
  v_disc_id uuid;
  v_mod record;
  v_lesson record;
  v_disclaimer constant text := 'Aviso Legal: Revisão recomendada com CPA ou advogado licenciado no estado/município de atuação.';
BEGIN
  -- 2.1 Localiza curso existente ou cria um novo
  SELECT id INTO v_course_id
  FROM public.courses
  WHERE lower(title) LIKE '%empreendedorismo para autônomos%'
     OR lower(title) LIKE '%empreendedorismo para autonomos%'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_course_id IS NULL THEN
    INSERT INTO public.courses (title, description, total_hours, language, status)
    VALUES (
      'Empreendedorismo para Autônomos nos EUA (Compliance, Fiscal e Operação)',
      'Formação prática de 60 horas (10 módulos / 20 aulas) para autônomos e prestadores de serviço nos Estados Unidos: enquadramento legal (1099/LLC), IRS, impostos trimestrais, deduções, licenças, Sales Tax, contratos, seguros (COI), subcontratação/OSHA e governança. ' || v_disclaimer,
      60,
      'pt',
      'published'
    )
    RETURNING id INTO v_course_id;
  ELSE
    UPDATE public.courses
    SET
      title = 'Empreendedorismo para Autônomos nos EUA (Compliance, Fiscal e Operação)',
      description = 'Formação prática de 60 horas (10 módulos / 20 aulas) para autônomos e prestadores de serviço nos Estados Unidos: enquadramento legal (1099/LLC), IRS, impostos trimestrais, deduções, licenças, Sales Tax, contratos, seguros (COI), subcontratação/OSHA e governança. ' || v_disclaimer,
      total_hours = 60,
      language = 'pt',
      status = 'published'
    WHERE id = v_course_id;
  END IF;

  -- Limpa vínculos antigos desse curso em course_disciplines para garantir ordem exata 1..10
  DELETE FROM public.course_disciplines WHERE course_id = v_course_id;

  -- 2.2 Upsert dos 10 Módulos (Disciplinas) e suas respectivas 20 Aulas
  FOR v_mod IN
    SELECT * FROM (VALUES
      (1,  'Semana 1 (6h) — Enquadramento Legal: Sole Proprietor, LLC e Independent Contractor',
           'Eixo: Núcleo Legal | Carga Horária: 6h | ' || v_disclaimer),
      (2,  'Semana 2 (6h) — Tributação Federal do Autônomo (IRS na Prática)',
           'Eixo: Fiscal / IRS | Carga Horária: 6h | ' || v_disclaimer),
      (3,  'Semana 3 (6h) — Fluxo de Caixa Fiscal e Impostos Trimestrais',
           'Eixo: Fiscal / IRS | Carga Horária: 6h | ' || v_disclaimer),
      (4,  'Semana 4 (6h) — Deduções Legais, Contabilidade e Auditoria',
           'Eixo: Contábil | Carga Horária: 6h | ' || v_disclaimer),
      (5,  'Semana 5 (6h) — Licenças, Zoning e Conformidade Estadual/Municipal',
           'Eixo: Regulatório | Carga Horária: 6h | ' || v_disclaimer),
      (6,  'Semana 6 (6h) — Sales Tax, Use Tax e Obrigações por Setor',
           'Eixo: Fiscal Estadual | Carga Horária: 6h | ' || v_disclaimer),
      (7,  'Semana 7 (6h) — Contratos, Cobrança e Proteção contra Inadimplência',
           'Eixo: Jurídico Operacional | Carga Horária: 6h | ' || v_disclaimer),
      (8,  'Semana 8 (6h) — Seguros Empresariais e Gestão de Riscos (COI)',
           'Eixo: Risco e Seguros | Carga Horária: 6h | ' || v_disclaimer),
      (9,  'Semana 9 (6h) — Contratação de Ajudantes, Subcontractors e OSHA',
           'Eixo: Trabalhista / SST | Carga Horária: 6h | ' || v_disclaimer),
      (10, 'Semana 10 (6h) — Governança, Atualizações Normativas e Plano de 90 Dias',
           'Eixo: Governança | Carga Horária: 6h | ' || v_disclaimer)
    ) AS m(seq, mod_title, mod_desc)
  LOOP
    SELECT id INTO v_disc_id
    FROM public.disciplines
    WHERE lower(trim(title)) = lower(trim(v_mod.mod_title))
    ORDER BY created_at ASC
    LIMIT 1;

    IF v_disc_id IS NULL THEN
      INSERT INTO public.disciplines (title, description)
      VALUES (v_mod.mod_title, v_mod.mod_desc)
      RETURNING id INTO v_disc_id;
    ELSE
      UPDATE public.disciplines
      SET description = v_mod.mod_desc
      WHERE id = v_disc_id;
    END IF;

    INSERT INTO public.course_disciplines (course_id, discipline_id, sequence_order)
    VALUES (v_course_id, v_disc_id, v_mod.seq);

    -- Insere ou atualiza as 2 aulas do módulo corrente (sempre slides_count = 10 e duration_minutes = 180)
    FOR v_lesson IN
      SELECT * FROM (VALUES
        (1, 1, 'Aula 1.1 (3h): Autônomo (1099) vs. Empregado (W-2): Riscos de Misclassification',
               'Módulo 1 (Semana 1) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Diferenças jurídicas e fiscais entre Independent Contractor (1099) e empregado (W-2) e riscos de misclassification. ' || v_disclaimer),
        (1, 2, 'Aula 1.2 (3h): Sole Proprietorship, Single-Member LLC, EIN e Registered Agent',
               'Módulo 1 (Semana 1) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Estruturação inicial de negócio nos EUA, obtenção de EIN no IRS e papel do Registered Agent. ' || v_disclaimer),
        (2, 1, 'Aula 2.1 (3h): Form 1040, Schedule C e Receitas Reportadas em 1099-NEC / 1099-K',
               'Módulo 2 (Semana 2) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Declaração anual federal do autônomo, apuração de lucro no Schedule C e conciliação de formulários 1099-NEC e 1099-K. ' || v_disclaimer),
        (2, 2, 'Aula 2.2 (3h): Self-Employment Tax (Schedule SE), Social Security, Medicare e QBID',
               'Módulo 2 (Semana 2) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Cálculo do Self-Employment Tax (15,3%), contribuições previdenciárias e dedução Qualified Business Income (QBID). ' || v_disclaimer),
        (3, 1, 'Aula 3.1 (3h): Quarterly Estimated Taxes (Form 1040-ES), Prazos e Safe Harbor',
               'Módulo 3 (Semana 3) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Calendário de pagamentos trimestrais ao IRS (Form 1040-ES) e regras de proteção Safe Harbor. ' || v_disclaimer),
        (3, 2, 'Aula 3.2 (3h): Separação Patrimonial (Conta Business), Retenção e Prevenção de Multas',
               'Módulo 3 (Semana 3) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Boas práticas de conta bancária empresarial, reserva fiscal por recebimento e prevenção de penalidades. ' || v_disclaimer),
        (4, 1, 'Aula 4.1 (3h): Despesas Dedutíveis (Home Office, Veículo, Equipamentos, Meals)',
               'Módulo 4 (Semana 4) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Critérios de dedutibilidade (ordinary and necessary), milhagem padrão vs. despesas reais, home office e refeições de negócios. ' || v_disclaimer),
        (4, 2, 'Aula 4.2 (3h): Livro-Caixa, Recibos, 1099 de Subcontratados e Preparação para Audit',
               'Módulo 4 (Semana 4) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Organização documental contínua, emissão de 1099-NEC para subcontratados e prontidão para auditorias do IRS. ' || v_disclaimer),
        (5, 1, 'Aula 5.1 (3h): Business License, DBA (Fictitious Name) e Local Business Tax Receipt',
               'Módulo 5 (Semana 5) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Licenciamento municipal e de condado, registro de nome fantasia (DBA) e regras de zoneamento (Zoning). ' || v_disclaimer),
        (5, 2, 'Aula 5.2 (3h): Regras Estaduais, Annual Reports e Mudanças de Endereço/Atividade',
               'Módulo 5 (Semana 5) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Manutenção de Good Standing estadual, entrega de Annual Reports e atualização cadastral de endereço e CNAE/NAICS. ' || v_disclaimer),
        (6, 1, 'Aula 6.1 (3h): Quando Cobrar Sales Tax vs. Serviço Isento e Nexus Estadual',
               'Módulo 6 (Semana 6) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Diferenciação entre serviços tributáveis e isentos, nexus físico e econômico e alíquotas estaduais/locais. ' || v_disclaimer),
        (6, 2, 'Aula 6.2 (3h): Use Tax, Certificados de Isenção e Vigilância Sanitária/Técnica Aplicada',
               'Módulo 6 (Semana 6) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Apuração de Use Tax, uso correto de Resale/Exemption Certificates e exigências sanitárias/técnicas setoriais. ' || v_disclaimer),
        (7, 1, 'Aula 7.1 (3h): Scope of Work, MSA, Change Orders, W-9 e Termos de Pagamento',
               'Módulo 7 (Semana 7) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Cláusulas essenciais de prestação de serviço nos EUA, aditivos de escopo (Change Orders) e entrega de formulário W-9. ' || v_disclaimer),
        (7, 2, 'Aula 7.2 (3h): Invoices, Deposits, Late Fees, Lien Rights e Resolução de Disputas',
               'Módulo 7 (Semana 7) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Faturamento profissional, sinal contratual, juros por atraso, direitos de retenção (Lien Rights) e Small Claims Court. ' || v_disclaimer),
        (8, 1, 'Aula 8.1 (3h): General Liability Insurance, Workers'' Comp (Isenções/Regras) e Bonding',
               'Módulo 8 (Semana 8) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Coberturas de responsabilidade civil, regras estaduais de Workers'' Compensation e fiança (Surety Bond). ' || v_disclaimer),
        (8, 2, 'Aula 8.2 (3h): Emissão de Certificate of Insurance (COI), Additional Insured e Sinistros',
               'Módulo 8 (Semana 8) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Como emitir e validar COI para clientes corporativos, cláusula de Additional Insured e gestão de sinistros. ' || v_disclaimer),
        (9, 1, 'Aula 9.1 (3h): 1099 Subcontractor vs. W-2 Employee: Critérios de Controle e Risco',
               'Módulo 9 (Semana 9) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Testes comportamental, financeiro e contratual ao contratar ajudantes sem gerar passivo trabalhista. ' || v_disclaimer),
        (9, 2, 'Aula 9.2 (3h): OSHA para Autônomos, EPIs, SDS de Químicos e Prevenção de Acidentes',
               'Módulo 9 (Semana 9) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Normas práticas da OSHA, uso obrigatório de EPIs, fichas de segurança química (SDS) e prevenção de acidentes. ' || v_disclaimer),
        (10, 1, 'Aula 10.1 (3h): Registro Corporativo, FinCEN / BOI (Regras Vigentes e Alertas de Fraude)',
               'Módulo 10 (Semana 10) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Obrigações societárias vigentes, status regulatório de BOI/FinCEN e identificação de golpes contra empresas. ' || v_disclaimer),
        (10, 2, 'Aula 10.2 (3h): Rotina Mensal de Compliance, Contador/CPA e Checklist de 90 Dias',
               'Módulo 10 (Semana 10) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Plano de ação de 90 dias, rotina mensal de conformidade fiscal e alinhamento eficiente com CPA/advogado. ' || v_disclaimer)
      ) AS l(mod_seq, lesson_seq, lesson_title, lesson_content)
      WHERE l.mod_seq = v_mod.seq
    LOOP
      IF EXISTS (
        SELECT 1 FROM public.lessons
        WHERE discipline_id = v_disc_id
          AND sequence_order = v_lesson.lesson_seq
      ) THEN
        UPDATE public.lessons
        SET
          course_id = v_course_id::text,
          title = v_lesson.lesson_title,
          content = v_lesson.lesson_content,
          duration_minutes = 180,
          slides_count = 10
        WHERE discipline_id = v_disc_id
          AND sequence_order = v_lesson.lesson_seq;
      ELSE
        INSERT INTO public.lessons (
          course_id,
          discipline_id,
          title,
          content,
          sequence_order,
          duration_minutes,
          slides_count
        )
        VALUES (
          v_course_id::text,
          v_disc_id,
          v_lesson.lesson_title,
          v_lesson.lesson_content,
          v_lesson.lesson_seq,
          180,
          10
        );
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- 3. CONFIRMAÇÃO FINAL DO SEED (1 Curso | 10 Módulos | 20 Aulas | slides_count = 10)
SELECT
  c.title AS curso,
  c.total_hours AS carga_horaria_curso,
  count(DISTINCT cd.discipline_id) AS total_modulos,
  count(l.id) AS total_aulas,
  bool_and(l.slides_count = 10) AS todas_aulas_com_10_slides
FROM public.courses c
LEFT JOIN public.course_disciplines cd ON cd.course_id = c.id
LEFT JOIN public.lessons l ON l.discipline_id = cd.discipline_id
WHERE c.title = 'Empreendedorismo para Autônomos nos EUA (Compliance, Fiscal e Operação)'
GROUP BY c.id, c.title, c.total_hours;
