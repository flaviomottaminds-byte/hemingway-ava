-- ============================================================================
-- HEMINGWAY SCHOOL — Seed Idempotente: Aula 1.1 (Empreendedorismo Autônomos EUA)
-- ============================================================================
-- Popula todo o conteúdo pronto da Aula 1.1:
-- - youtube_url = NULL e video_status = 'em_producao' (sem quebrar a UI)
-- - slides_count = 10 (regra estrita CHECK slides_count = 10)
-- - 10 títulos de slides estruturados
-- - Roteiro da videoaula em 5 Atos (5 min) + Dossiê Oficial (IRS, DOL, ABC Test)
-- - Links oficiais (irs.gov, dol.gov, sba.gov) em useful_links
-- - Slot pronto para PDF: caderno_tecnico_aula_1_1_hemingway_school.pdf
-- - Quiz avaliativo com 5 questões padrão ENADE e gabarito comentado
-- ============================================================================

-- 1. Garantir colunas opcionais de status de vídeo e metadados de slides
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS video_status TEXT DEFAULT 'publicado';
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slides_metadata JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slides_count INTEGER NOT NULL DEFAULT 10;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'lessons_slides_count_exact_10'
  ) THEN
    ALTER TABLE public.lessons
      ADD CONSTRAINT lessons_slides_count_exact_10 CHECK (slides_count = 10);
  END IF;
END $$;

-- 2. Garantir Curso, Módulo 1 e Aula 1.1 + Conteúdo Completo + Quiz
DO $$
DECLARE
  v_course_id UUID;
  v_discipline_id UUID;
  v_lesson_id UUID;
  v_quiz_id TEXT := 'quiz-autonomos-eua-aula-1-1';
  v_content TEXT;
  v_slides_json JSONB;
  v_links_json JSONB;
  v_questions_json JSONB;
BEGIN
  -- Localiza ou cria o curso Empreendedorismo para Autônomos nos EUA
  SELECT id INTO v_course_id
  FROM public.courses
  WHERE lower(title) LIKE '%empreendedorismo para autônomos nos eua%'
     OR lower(title) LIKE '%empreendedorismo para autonomos nos eua%'
  LIMIT 1;

  IF v_course_id IS NULL THEN
    INSERT INTO public.courses (title, description, total_hours, language, status)
    VALUES (
      'Empreendedorismo para Autônomos nos EUA (Compliance, Fiscal e Operação)',
      'Formação prática sobre enquadramento legal (1099 vs W-2, Sole Proprietor, LLC), tributação federal no IRS, impostos trimestrais, deduções, licenças, Sales Tax, contratos, seguros (COI) e OSHA nos Estados Unidos. Revisão recomendada com CPA ou advogado licenciado no estado/município de atuação.',
      60,
      'pt',
      'published'
    )
    RETURNING id INTO v_course_id;
  END IF;

  -- Localiza ou cria a disciplina/módulo 1
  SELECT d.id INTO v_discipline_id
  FROM public.disciplines d
  JOIN public.course_disciplines cd ON cd.discipline_id = d.id
  WHERE cd.course_id = v_course_id
    AND (cd.sequence_order = 1 OR lower(d.title) LIKE '%enquadramento legal%')
  LIMIT 1;

  IF v_discipline_id IS NULL THEN
    INSERT INTO public.disciplines (title, description)
    VALUES (
      'Enquadramento Legal: Sole Proprietor, LLC e Independent Contractor',
      'Semana 1 (6h) — Eixo: Núcleo Legal | Compliance para autônomos nos EUA. Revisão recomendada com CPA ou advogado licenciado no estado/município de atuação.'
    )
    RETURNING id INTO v_discipline_id;

    INSERT INTO public.course_disciplines (course_id, discipline_id, sequence_order)
    VALUES (v_course_id, v_discipline_id, 1)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Metadados dos 10 slides (regra estrita = 10)
  v_slides_json := '[
    {"slide": 1, "title": "Capa: Autônomo (1099) vs. Empregado (W-2) nos EUA"},
    {"slide": 2, "title": "Objetivo da Aula e Por Que Isso Importa"},
    {"slide": 3, "title": "Quem é o Employee (W-2)?"},
    {"slide": 4, "title": "Quem é o Independent Contractor (1099)?"},
    {"slide": 5, "title": "Os 3 Pilares do IRS Common Law Test"},
    {"slide": 6, "title": "O Que é Misclassification (Classificação Indevida)?"},
    {"slide": 7, "title": "Impacto Direto no Bolso: W-2 vs. 1099"},
    {"slide": 8, "title": "Fluxo Documental do Autônomo: W-9 e 1099-NEC"},
    {"slide": 9, "title": "Estudo de Caso: O Falso Autônomo na Prática"},
    {"slide": 10, "title": "Síntese e Próximos Passos no AVA"}
  ]'::jsonb;

  -- Links Oficiais
  v_links_json := '[
    {
      "title": "IRS — Independent Contractor vs. Employee (Common Law Test & Form SS-8)",
      "url": "https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee"
    },
    {
      "title": "IRS — Self-Employed Individuals Tax Center",
      "url": "https://www.irs.gov/businesses/small-businesses-self-employed/self-employed-individuals-tax-center"
    },
    {
      "title": "IRS — Form W-9 e Form 1099-NEC",
      "url": "https://www.irs.gov/forms-pubs/about-form-w-9"
    },
    {
      "title": "U.S. Department of Labor (DOL) — Misclassification of Employees (FLSA Fact Sheet #13)",
      "url": "https://www.dol.gov/agencies/whd/flsa/misclassification"
    },
    {
      "title": "U.S. Small Business Administration (SBA) — Guia para Pequenos Negócios",
      "url": "https://www.sba.gov"
    }
  ]'::jsonb;

  -- Conteúdo unificado (10 Slides + Roteiro 5 Atos + Dossiê Oficial IRS/DOL/ABC Test)
  v_content := E'## 📑 Estrutura dos 10 Slides Oficiais da Aula 1.1\n'
    || E'1. Capa: Autônomo (1099) vs. Empregado (W-2) nos EUA\n'
    || E'2. Objetivo da Aula e Por Que Isso Importa\n'
    || E'3. Quem é o Employee (W-2)?\n'
    || E'4. Quem é o Independent Contractor (1099)?\n'
    || E'5. Os 3 Pilares do IRS Common Law Test\n'
    || E'6. O Que é Misclassification (Classificação Indevida)?\n'
    || E'7. Impacto Direto no Bolso: W-2 vs. 1099\n'
    || E'8. Fluxo Documental do Autônomo: W-9 e 1099-NEC\n'
    || E'9. Estudo de Caso: O Falso Autônomo na Prática\n'
    || E'10. Síntese e Próximos Passos no AVA\n\n'
    || E'---\n\n'
    || E'## 🎬 Roteiro da Videoaula (Transcrição / Referência em 5 Atos — 5 min)\n'
    || E'- **Ato 1 (0:00–0:45) | Slides 1–2:** Gancho sobre "te pago no 1099" e objetivo da aula (diferenciar W-2 e 1099, critérios do IRS e evitar misclassification).\n'
    || E'- **Ato 2 (0:45–1:50) | Slides 3–4:** Employee (W-2, subordinação e payroll) vs. Independent Contractor (1099, autonomia e foco em entregável).\n'
    || E'- **Ato 3 (1:50–3:05) | Slides 5–6:** IRS Common Law Test (Behavioral Control, Financial Control e Type of Relationship) e riscos de misclassification.\n'
    || E'- **Ato 4 (3:05–4:30) | Slides 7–9:** Self-Employment Tax (15,3%) vs. FICA, fluxo W-9 e 1099-NEC e estudo de caso de falso autônomo.\n'
    || E'- **Ato 5 (4:30–5:00) | Slide 10:** Fechamento e chamada para leitura do Caderno Técnico em PDF, Dossiê Oficial e Quiz.\n\n'
    || E'---\n\n'
    || E'## 📚 Dossiê Complementar — Fontes Oficiais IRS, DOL e ABC Test Estadual (4 páginas)\n'
    || E'- **IRS (Publication 15-A):** Classificação definida pelo grau de controle e independência (**Behavioral Control**, **Financial Control**, **Type of Relationship**). Em caso de dúvida formal, qualquer das partes pode protocolar o **Form SS-8**.\n'
    || E'- **U.S. Department of Labor (WHD Fact Sheet #13 — FLSA):** Aplica o *Economic Reality Test* (oportunidade de lucro/prejuízo, investimentos, permanência, grau de controle, papel integrante no negócio e habilidade/iniciativa empresarial) para fins de salário mínimo e overtime.\n'
    || E'- **Leis Estaduais (ABC Test):** Jurisdições como Califórnia, Massachusetts e New Jersey geralmente presumem vínculo empregatício, salvo comprovação cumulativa dos requisitos **A** (livre de controle), **B** (fora do curso usual dos negócios do contratante) e **C** (atividade independente estabelecida).\n'
    || E'- **Links oficiais de consulta:** `irs.gov` (Self-Employed Tax Center, Form 1099-NEC, Form W-9, Form SS-8), `dol.gov/agencies/whd/flsa/misclassification` e `sba.gov`.\n\n'
    || E'> **Nota legal obrigatória:** Conteúdo educacional; regras e limites fiscais podem variar por ano-fiscal e jurisdição estadual/municipal. Revisão recomendada com CPA ou advogado licenciado no estado/município de atuação.';

  -- Localiza ou insere/atualiza Aula 1.1
  SELECT id INTO v_lesson_id
  FROM public.lessons
  WHERE discipline_id = v_discipline_id
    AND (sequence_order = 1 OR lower(title) LIKE '%autônomo (1099) vs. empregado (w-2)%')
  LIMIT 1;

  IF v_lesson_id IS NULL THEN
    INSERT INTO public.lessons (
      course_id,
      discipline_id,
      title,
      content,
      youtube_url,
      video_status,
      sequence_order,
      duration_minutes,
      slides_count,
      slides_metadata,
      useful_links,
      pdf_name
    )
    VALUES (
      v_course_id,
      v_discipline_id,
      'Autônomo (1099) vs. Empregado (W-2): Riscos de Misclassification',
      v_content,
      NULL,
      'em_producao',
      1,
      180,
      10,
      v_slides_json,
      v_links_json,
      'caderno_tecnico_aula_1_1_hemingway_school.pdf'
    )
    RETURNING id INTO v_lesson_id;
  ELSE
    UPDATE public.lessons
    SET
      course_id = v_course_id,
      title = 'Autônomo (1099) vs. Empregado (W-2): Riscos de Misclassification',
      content = v_content,
      youtube_url = NULL,
      video_status = 'em_producao',
      sequence_order = 1,
      duration_minutes = 180,
      slides_count = 10,
      slides_metadata = v_slides_json,
      useful_links = v_links_json,
      pdf_name = COALESCE(NULLIF(pdf_name, ''), 'caderno_tecnico_aula_1_1_hemingway_school.pdf')
    WHERE id = v_lesson_id;
  END IF;

  -- 5 Questões Padrão ENADE com Gabarito Comentado
  v_questions_json := '[
    {
      "id": "q-autonomos-1-1-1",
      "sequence_order": 1,
      "statement": "Texto-base: Marcos, recém-chegado à Flórida, aceitou prestar serviços de limpeza residencial para uma empresa local sob o regime 1099 (Independent Contractor). Embora o contrato escrito o classifique como autônomo, a empresa determina a rota exata de cada dia, exige cumprimento de horário fixo das 8h às 17h, fornece todos os produtos químicos e proíbe Marcos de atender clientes particulares nos finais de semana.\n\nEnunciado: À luz dos critérios do IRS Common Law Test, a relação descrita caracteriza principalmente:",
      "points": 2,
      "feedback": "Para o IRS, a realidade operacional prevalece sobre o rótulo do contrato. Exigir horário fixo, rota obrigatória, fornecer insumos e impor exclusividade demonstram controle comportamental e financeiro típicos de vínculo empregatício (W-2), configurando misclassification. As alternativas A e E erram ao priorizar o papel ou um único detalhe isolado; a C erra ao sugerir isenção fiscal; e a D confunde prestação de serviço com sociedade.",
      "options": [
        {"id": "a", "letter": "A", "text": "Um contrato regular de Independent Contractor, pois a assinatura do termo escrito prevalece sobre a rotina operacional.", "is_correct": false},
        {"id": "b", "letter": "B", "text": "Uma situação típica de misclassification, evidenciada pelo forte controle comportamental e financeiro exercido pela contratante.", "is_correct": true},
        {"id": "c", "letter": "C", "text": "Um vínculo isento de tributação federal, visto que serviços de limpeza não se enquadram nas regras do IRS.", "is_correct": false},
        {"id": "d", "letter": "D", "text": "Uma parceria societária automática (General Partnership), obrigando Marcos a emitir W-2 para a empresa.", "is_correct": false},
        {"id": "e", "letter": "E", "text": "Uma relação legalmente válida de 1099, desde que Marcos utilize veículo próprio no deslocamento.", "is_correct": false}
      ]
    },
    {
      "id": "q-autonomos-1-1-2",
      "sequence_order": 2,
      "statement": "Texto-base: Analise as duas afirmações a seguir sobre o impacto financeiro da transição de empregado (W-2) para autônomo (1099) nos Estados Unidos:\nI. Um profissional que passa a atuar como 1099 cobrando exatamente o mesmo valor por hora que recebia como W-2 tende a ter redução significativa em sua renda líquida real.\nPORQUE\nII. No regime 1099, o autônomo assume integralmente o Self-Employment Tax (parcelas de empregador e empregado de Social Security e Medicare), além de arcar com despesas operacionais e ausência de benefícios automáticos.\n\nEnunciado: A respeito dessas asserções, assinale a opção correta:",
      "points": 2,
      "feedback": "Ambas as afirmações são verdadeiras e possuem relação direta de causa e consequência. No W-2, o empregador cobre metade do FICA (7,65%) e absorve custos operacionais; no 1099, o prestador assume 15,3% de Self-Employment Tax sobre o lucro líquido ajustado e seus próprios custos, exigindo precificação superior.",
      "options": [
        {"id": "a", "letter": "A", "text": "As asserções I e II são proposições verdadeiras, e a II é uma justificativa correta da I.", "is_correct": true},
        {"id": "b", "letter": "B", "text": "As asserções I e II são proposições verdadeiras, mas a II não é uma justificativa correta da I.", "is_correct": false},
        {"id": "c", "letter": "C", "text": "A asserção I é uma proposição verdadeira, e a II é uma proposição falsa.", "is_correct": false},
        {"id": "d", "letter": "D", "text": "A asserção I é uma proposição falsa, e a II é uma proposição verdadeira.", "is_correct": false},
        {"id": "e", "letter": "E", "text": "As asserções I e II são proposições falsas.", "is_correct": false}
      ]
    },
    {
      "id": "q-autonomos-1-1-3",
      "sequence_order": 3,
      "statement": "Texto-base: Carla atua como consultora de eventos autônoma no Texas e fechou um contrato de US$ 2.500 com um hotel para coordenar uma conferência corporativa. Antes de liberar o primeiro pagamento, o departamento financeiro do hotel solicitou o preenchimento de um formulário fiscal padrão.\n\nEnunciado: Qual formulário Carla deve entregar ao hotel antes do pagamento e qual documento o hotel deverá emitir para ela no início do ano fiscal seguinte?",
      "points": 2,
      "feedback": "O prestador autônomo nos EUA fornece seus dados fiscais (nome/razão social e SSN ou EIN) ao contratante por meio do Form W-9. Ao final do ano, tendo atingido o limite de reporte por serviços não empregatícios (referência clássica de US$ 600), o contratante reporta o total pago ao IRS e ao prestador via Form 1099-NEC. As demais opções misturam formulários de empregados (W-2, W-4, I-9) ou declarações pessoais do contribuinte (1040-ES, Schedule C, Schedule SE).",
      "options": [
        {"id": "a", "letter": "A", "text": "Entregar o Form W-2 e receber o Form 1040-ES.", "is_correct": false},
        {"id": "b", "letter": "B", "text": "Entregar o Form I-9 e receber o Schedule C.", "is_correct": false},
        {"id": "c", "letter": "C", "text": "Entregar o Form W-9 e receber o Form 1099-NEC.", "is_correct": true},
        {"id": "d", "letter": "D", "text": "Entregar o Form 1099-K e receber o Form W-4.", "is_correct": false},
        {"id": "e", "letter": "E", "text": "Entregar o Schedule SE e receber o Form W-9.", "is_correct": false}
      ]
    },
    {
      "id": "q-autonomos-1-1-4",
      "sequence_order": 4,
      "statement": "Texto-base: Durante uma negociação com um cliente comercial, um eletricista autônomo se recusa a preencher o Form W-9, alegando que prefere declarar seus ganhos apenas no final do ano sem informar seu EIN ou SSN ao contratante.\n\nEnunciado: Diante da recusa em fornecer um Form W-9 válido, qual é a consequência fiscal prevista pelas normas do IRS para o pagamento desse serviço?",
      "points": 2,
      "feedback": "Quando um prestador 1099 não fornece um TIN (SSN ou EIN) válido via Form W-9, o pagador pode ser obrigado pelo IRS a reter uma alíquota fixa na fonte chamada Backup Withholding (referência federal de 24%) e repassá-la diretamente ao fisco. As demais alternativas trazem consequências inexistentes na legislação americana.",
      "options": [
        {"id": "a", "letter": "A", "text": "O cliente fica legalmente proibido de pagar pelo serviço, devendo cancelar o contrato imediatamente.", "is_correct": false},
        {"id": "b", "letter": "B", "text": "O prestador fica automaticamente isento de pagar imposto de renda federal sobre aquele recebimento.", "is_correct": false},
        {"id": "c", "letter": "C", "text": "O cliente pode ser obrigado a aplicar retenção compulsória na fonte (Backup Withholding) sobre os valores pagos.", "is_correct": true},
        {"id": "d", "letter": "D", "text": "O serviço passa a ser tributado como salário W-2 com direito automático a férias remuneradas.", "is_correct": false},
        {"id": "e", "letter": "E", "text": "Não há nenhuma consequência prática, pois o Form W-9 é opcional para valores abaixo de US$ 10.000.", "is_correct": false}
      ]
    },
    {
      "id": "q-autonomos-1-1-5",
      "sequence_order": 5,
      "statement": "Texto-base: Um profissional de hospitalidade deseja estruturar sua atuação como Independent Contractor real nos Estados Unidos, sem correr o risco de ser enquadrado como falso autônomo em uma eventual auditoria.\n\nEnunciado: Qual conjunto de práticas fortalece de maneira mais consistente o enquadramento legítimo como Independent Contractor (1099)?",
      "points": 2,
      "feedback": "Contrato baseado em escopo/entregáveis, autonomia operacional, investimento em ferramentas próprias e atuação para múltiplos clientes alinham-se diretamente aos três pilares do IRS para caracterizar um negócio independente real. As alternativas A, C e E descrevem características típicas de vínculo W-2, enquanto a D promove informalidade e risco fiscal.",
      "options": [
        {"id": "a", "letter": "A", "text": "Trabalhar exclusivamente para um único contratante, cumprir ponto eletrônico diário e utilizar apenas equipamentos fornecidos pela empresa.", "is_correct": false},
        {"id": "b", "letter": "B", "text": "Firmar contrato por escopo de entrega (Scope of Work), manter autonomia sobre método e agenda, utilizar ferramentas próprias e ofertar serviços a múltiplos clientes.", "is_correct": true},
        {"id": "c", "letter": "C", "text": "Receber salário fixo mensal independente de entrega, participar de planos de benefícios internos da empresa e seguir manual disciplinar de funcionários.", "is_correct": false},
        {"id": "d", "letter": "D", "text": "Evitar emitir faturas (invoices), receber somente em dinheiro vivo e não formalizar nenhum contrato escrito.", "is_correct": false},
        {"id": "e", "letter": "E", "text": "Solicitar ao cliente que desconte impostos federais diretamente no contracheque semanal (paystub).", "is_correct": false}
      ]
    }
  ]'::jsonb;

  -- Upsert na tabela quizzes caso exista
  IF to_regclass('public.quizzes') IS NOT NULL THEN
    INSERT INTO public.quizzes (
      id,
      course_id,
      discipline_id,
      lesson_id,
      scope_type,
      title,
      description,
      max_score,
      passing_score,
      max_attempts,
      time_limit_minutes,
      questions
    )
    VALUES (
      v_quiz_id,
      v_course_id,
      v_discipline_id,
      v_lesson_id,
      'lesson_specific',
      'Quiz — Aula 1.1: Autônomo (1099) vs. Empregado (W-2)',
      'Avaliação padrão ENADE com 5 questões e gabarito comentado sobre IRS Common Law Test, Misclassification, W-9/1099-NEC e Self-Employment Tax.',
      5,
      4,
      3,
      30,
      v_questions_json
    )
    ON CONFLICT (id) DO UPDATE SET
      course_id = EXCLUDED.course_id,
      discipline_id = EXCLUDED.discipline_id,
      lesson_id = EXCLUDED.lesson_id,
      title = EXCLUDED.title,
      description = EXCLUDED.description,
      questions = EXCLUDED.questions;
  END IF;

  RAISE NOTICE 'Seed Aula 1.1 concluído! course_id=%, discipline_id=%, lesson_id=%', v_course_id, v_discipline_id, v_lesson_id;
END $$;
