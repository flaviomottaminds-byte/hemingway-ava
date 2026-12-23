-- ============================================================================
-- HEMINGWAY SCHOOL • MIGRATION & SEED IDEMPOTENTE
-- Curso: Gestão de Hospitalidade (Hospitality Management) — 60h
-- Estrutura: 1 Curso | 10 Módulos (Disciplinas) | 20 Aulas (10 slides cada)
-- ============================================================================

-- 1. REGRA INEGOCIÁVEL DE SLIDES (slides_count = 10) NA TABELA lessons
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
BEGIN
  -- 2.1 Localiza curso existente de Hospitalidade ou cria um novo
  SELECT id INTO v_course_id
  FROM public.courses
  WHERE lower(title) LIKE '%hospitalidade%'
     OR lower(title) LIKE '%hospitality management%'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_course_id IS NULL THEN
    INSERT INTO public.courses (title, description, total_hours, language, status)
    VALUES (
      'Gestão de Hospitalidade (Hospitality Management)',
      'Formação prática completa para atuar e crescer no setor de hospitalidade nos Estados Unidos (Restaurantes FOH/BOH, Hotelaria, Segurança Alimentar ServSafe/OSHA, Inglês de Turno, Leis Trabalhistas e Liderança). Carga horária: 60 horas (10 módulos / 20 aulas).',
      60,
      'pt',
      'published'
    )
    RETURNING id INTO v_course_id;
  ELSE
    UPDATE public.courses
    SET
      title = 'Gestão de Hospitalidade (Hospitality Management)',
      description = 'Formação prática completa para atuar e crescer no setor de hospitalidade nos Estados Unidos (Restaurantes FOH/BOH, Hotelaria, Segurança Alimentar ServSafe/OSHA, Inglês de Turno, Leis Trabalhistas e Liderança). Carga horária: 60 horas (10 módulos / 20 aulas).',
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
      (1,  'Semana 1 (6h) — A Engrenagem da Hospitalidade nos EUA',
           'Eixo: Núcleo Comum | Carga Horária: 6h | Compreensão estrutural da operação americana de restaurantes e hotéis (FOH vs. BOH) e padrões AHLEI/NRAEF.'),
      (2,  'Semana 2 (6h) — Segurança Alimentar e Sanitária (Base ServSafe & OSHA)',
           'Eixo: Técnico | Carga Horária: 6h | Protocolos de higiene, prevenção à contaminação cruzada, Zona de Perigo, alergênicos e normas OSHA.'),
      (3,  'Semana 3 (6h) — Operações de Salão e Atendimento (FOH — Gastronomia)',
           'Eixo: Técnico | Carga Horária: 6h | Fluxo de atendimento do salão (Host, Busser, Food Runner, Server, Bartender), POS, Upselling e gestão de Tips.'),
      (4,  'Semana 4 (6h) — Bastidores da Cozinha (BOH — Gastronomia)',
           'Eixo: Técnico | Carga Horária: 6h | Operação de cozinha profissional (Dish Pit, Prep Cook, Line Cook, The Pass), Mise en Place e controle de desperdício.'),
      (5,  'Semana 5 (6h) — Hotelaria: Recepção e Experiência do Hóspede (FOH)',
           'Eixo: Técnico | Carga Horária: 6h | Rotinas de Front Desk, Check-in/Check-out, Bellhop, sistemas PMS, Service Recovery e atendimento VIP.'),
      (6,  'Semana 6 (6h) — Hotelaria: Governança e Operação de Andares (BOH)',
           'Eixo: Técnico | Carga Horária: 6h | Padrões de Room Attendant e Houseperson, status VD -> VR, lavanderia, enxoval e manutenção preventiva.'),
      (7,  'Semana 7 (6h) — Comunicação de Turno e Inglês Funcional Aplicado',
           'Eixo: Técnico | Carga Horária: 6h | Jargões de sobrevivência sob pressão, comunicação interdepartamental e simulações práticas (Role-Play).'),
      (8,  'Semana 8 (6h) — Leis Trabalhistas, Remuneração e Direitos nos EUA',
           'Eixo: Núcleo Comum | Carga Horária: 6h | Hourly Wage, Overtime, Tips/Tip-out, Payroll, formulários W-2 / I-9 e postura corporativa bicultural.'),
      (9,  'Semana 9 (6h) — Progressão de Carreira e Liderança de Turno',
           'Eixo: Núcleo Comum | Carga Horária: 6h | Plano de Cross-Training (30–45 dias), transição para Shift Leader, escalas e indicadores operacionais.'),
      (10, 'Semana 10 (6h) — Empregabilidade nos EUA e Portfólio Prático',
           'Eixo: Núcleo Comum | Carga Horária: 6h | Resume americano, LinkedIn, entrevistas em inglês, portfólio profissional e ética em certificações.')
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
        (1, 1, 'Aula 1.1 (3h): FOH vs. BOH: Restaurantes e Hotelaria (Referência)',
               'Módulo 1 (Semana 1) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Compreensão completa da engrenagem FOH (Front of House) e BOH (Back of House) em restaurantes e hotéis nos EUA.'),
        (1, 2, 'Aula 1.2 (3h): Cultura de Serviço Americana, Padrões AHLEI/NRAEF e Ética Profissional',
               'Módulo 1 (Semana 1) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Padrões internacionais de hospitalidade AHLEI e NRAEF, pontualidade, apresentação e ética profissional.'),
        (2, 1, 'Aula 2.1 (3h): Higiene, Contaminação Cruzada e Controle de Temperatura (Zona de Perigo)',
               'Módulo 2 (Semana 2) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Princípios ServSafe: higienização, prevenção à contaminação cruzada e controle térmico (Temperature Danger Zone).'),
        (2, 2, 'Aula 2.2 (3h): Segurança no Trabalho (OSHA), Prevenção de Acidentes e Alergias Alimentares',
               'Módulo 2 (Semana 2) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Normas OSHA para ambientes gastronômicos/hoteleiros, EPIs, prevenção de quedas/queimaduras e protocolo dos 9 alérgenos.'),
        (3, 1, 'Aula 3.1 (3h): Jornada do Cliente: Host, Busser, Food Runner e Table Turnover',
               'Módulo 3 (Semana 3) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Papéis operacionais de entrada e suporte no salão, acolhimento, giro de mesa (table turnover) e entrega de pratos.'),
        (3, 2, 'Aula 3.2 (3h): Excelência como Server e Bartender: Upselling, POS e Gestão de Tips',
               'Módulo 3 (Semana 3) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Técnicas de venda consultiva (upselling), operação de sistemas POS e regras de gorjetas e tip-out.'),
        (4, 1, 'Aula 4.1 (3h): Dish Pit e Prep Cook: Mise en Place, Etiquetagem e Padrão de Cortes',
               'Módulo 4 (Semana 4) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Organização do Dish Pit, preparação antecipada (Mise en Place), etiquetas FIFO/validade e padronização de insumos.'),
        (4, 2, 'Aula 4.2 (3h): Line Cook e The Pass: Ritmo sob Pressão (Rush) e Controle de Desperdício',
               'Módulo 4 (Semana 4) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Estações de cocção (Grill, Sauté, Fry, Pantry), expedição em The Pass e redução de desperdício durante o Rush.'),
        (5, 1, 'Aula 5.1 (3h): Front Desk, Check-in/Check-out, Bellhop e Sistemas PMS',
               'Módulo 5 (Semana 5) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Fluxo de recepção hoteleira, procedimentos de Check-in/Check-out, bagageiro (Bellhop) e operação de PMS.'),
        (5, 2, 'Aula 5.2 (3h): Gestão de Reclamações, Service Recovery e Atendimento a Hóspedes VIP',
               'Módulo 5 (Semana 5) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Técnicas de recuperação de serviço (Service Recovery), escuta ativa, solução imediata e hospitalidade VIP.'),
        (6, 1, 'Aula 6.1 (3h): Room Attendant e Houseperson: Inspeção, Padrão de 12–16 Quartos e Status VD -> VR',
               'Módulo 6 (Semana 6) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Rotina de governança hoteleira, produtividade de 12 a 16 quartos/turno, protocolo DND e transição VD -> VR.'),
        (6, 2, 'Aula 6.2 (3h): Lavanderia, Controle de Enxoval, Produtos Químicos e Manutenção Preventiva',
               'Módulo 6 (Semana 6) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Logística de enxoval, diluição segura de químicos (SDS/OSHA), lavanderia e reporte de manutenção preventiva.'),
        (7, 1, 'Aula 7.1 (3h): Jargões de Sobrevivência sob Pressão e Comunicação Interdepartamental',
               'Módulo 7 (Semana 7) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Comandos essenciais de turno (Behind!, Corner!, 86, On the fly, In the weeds) e alinhamento FOH-BOH.'),
        (7, 2, 'Aula 7.2 (3h): Simulações Práticas (Role-Play): Atendimento, Telefone, E-mails e Relatórios de Turno',
               'Módulo 7 (Semana 7) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Prática guiada de diálogos reais de atendimento, telefone, registros por e-mail e handover de turno.'),
        (8, 1, 'Aula 8.1 (3h): Hourly Wage, Overtime, Tips/Tip-out, Payroll e Formulários (W-2 / I-9)',
               'Módulo 8 (Semana 8) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Estrutura de remuneração por hora nos EUA, horas extras (Overtime), folha de pagamento e documentação W-2 e I-9.'),
        (8, 2, 'Aula 8.2 (3h): Direitos no Ambiente de Trabalho, Respeito Bicultural e Postura Corporativa',
               'Módulo 8 (Semana 8) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Direitos trabalhistas fundamentais (FLSA), prevenção a assédio/discriminação e comunicação respeitosa.'),
        (9, 1, 'Aula 9.1 (3h): Plano de Cross-Training (30–45 dias) e Transição de Entry-Level para Shift Leader',
               'Módulo 9 (Semana 9) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Estratégia prática de treinamento cruzado em 30–45 dias para conquistar promoções internas e liderança de turno.'),
        (9, 2, 'Aula 9.2 (3h): Gestão de Escalas, Abertura/Fechamento de Turno e Indicadores Operacionais',
               'Módulo 9 (Semana 9) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Checklists de abertura e fechamento, montagem de escalas e acompanhamento de KPIs operacionais.'),
        (10, 1, 'Aula 10.1 (3h): Resume Americano, LinkedIn e Preparação para Entrevistas em Inglês',
               'Módulo 10 (Semana 10) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Estruturação de currículo no padrão dos EUA (Resume), otimização de LinkedIn e simulação de entrevistas.'),
        (10, 2, 'Aula 10.2 (3h): Entrega do Portfólio Profissional Prático e Orientação Ética sobre Certificações',
               'Módulo 10 (Semana 10) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Consolidação do portfólio profissional e orientações sobre certificações oficiais (ServSafe, TIPS, AHLEI).')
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
WHERE c.title = 'Gestão de Hospitalidade (Hospitality Management)'
GROUP BY c.id, c.title, c.total_hours;
