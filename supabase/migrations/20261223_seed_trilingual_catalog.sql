-- ============================================================================
-- HEMINGWAY SCHOOL — Catálogo Trilíngue Oficial (PT / EN / ES) + Fallback PT
-- 2 Cursos | 20 Módulos | 40 Aulas | Trava slides_count = 10 | Drip Semanal
-- ============================================================================

-- 1. Colunas trilíngues em public.courses (preservando colunas legadas)
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS title_pt TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS title_en TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS title_es TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS legal_disclaimer_pt TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS legal_disclaimer_en TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS legal_disclaimer_es TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS default_language TEXT NOT NULL DEFAULT 'pt';
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS total_hours INTEGER NOT NULL DEFAULT 60;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS drip_enabled BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS drip_interval_days INTEGER NOT NULL DEFAULT 7;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS drip_mode TEXT NOT NULL DEFAULT 'weekly_module';

-- 2. Colunas trilíngues em public.disciplines (módulos)
ALTER TABLE public.disciplines ADD COLUMN IF NOT EXISTS week_number INTEGER;
ALTER TABLE public.disciplines ADD COLUMN IF NOT EXISTS drip_unlock_day_offset INTEGER DEFAULT 0;
ALTER TABLE public.disciplines ADD COLUMN IF NOT EXISTS title_pt TEXT;
ALTER TABLE public.disciplines ADD COLUMN IF NOT EXISTS title_en TEXT;
ALTER TABLE public.disciplines ADD COLUMN IF NOT EXISTS title_es TEXT;
ALTER TABLE public.disciplines ADD COLUMN IF NOT EXISTS axis TEXT;
ALTER TABLE public.disciplines ADD COLUMN IF NOT EXISTS axis_pt TEXT;
ALTER TABLE public.disciplines ADD COLUMN IF NOT EXISTS axis_en TEXT;
ALTER TABLE public.disciplines ADD COLUMN IF NOT EXISTS axis_es TEXT;
ALTER TABLE public.disciplines ADD COLUMN IF NOT EXISTS hours INTEGER DEFAULT 6;

-- 3. Colunas trilíngues em public.lessons (preservando ativos PT existentes)
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS code TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS title_pt TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS title_en TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS title_es TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS hours INTEGER DEFAULT 3;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slides_count INTEGER NOT NULL DEFAULT 10;

ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS pdf_url_pt TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS pdf_name_pt TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS pdf_url_en TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS pdf_name_en TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS pdf_url_es TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS pdf_name_es TEXT;

ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_pdf_url_pt TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_pdf_name_pt TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_pdf_url_en TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_pdf_name_en TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_pdf_url_es TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_pdf_name_es TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_text_pt TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_text_en TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS dossier_text_es TEXT;

ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slides_url_pt TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slides_url_en TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slides_url_es TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slides_metadata_pt JSONB;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slides_metadata_en JSONB;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slides_metadata_es JSONB;

ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS youtube_url_pt TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS youtube_url_en TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS youtube_url_es TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS video_status TEXT DEFAULT 'em_producao';
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS video_status_pt TEXT DEFAULT 'em_producao';
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS video_status_en TEXT DEFAULT 'em_producao';
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS video_status_es TEXT DEFAULT 'em_producao';
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS video_script_pt TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS video_script_en TEXT;
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS video_script_es TEXT;

-- Backfill seguro dos ativos PT a partir das colunas legadas (sem sobrescrever se _pt já existir)
UPDATE public.lessons
SET
  pdf_url_pt = COALESCE(pdf_url_pt, pdf_url),
  pdf_name_pt = COALESCE(pdf_name_pt, pdf_name),
  slides_url_pt = COALESCE(slides_url_pt, slides_url),
  slides_metadata_pt = COALESCE(slides_metadata_pt, slides_metadata),
  youtube_url_pt = COALESCE(youtube_url_pt, youtube_url),
  video_status_pt = COALESCE(video_status_pt, video_status, 'em_producao'),
  dossier_text_pt = COALESCE(dossier_text_pt, content)
WHERE pdf_url_pt IS NULL
   OR pdf_name_pt IS NULL
   OR slides_url_pt IS NULL
   OR youtube_url_pt IS NULL
   OR dossier_text_pt IS NULL;

-- 4. Suporte trilíngue retrocompatível em public.quizzes (Opção B: translations JSONB)
DO $$
BEGIN
  IF to_regclass('public.quizzes') IS NOT NULL THEN
    ALTER TABLE public.quizzes ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;
  END IF;
END $$;

-- 5. Reconciliação e Seed Idempotente dos 2 Cursos, 20 Módulos e 40 Aulas
DO $$
DECLARE
  v_catalog JSONB := $CATALOG_JSON$
{
  "courses": [
    {
      "slug": "gestao-hospitalidade",
      "total_hours": 60,
      "title": {
        "pt": "Gestão de Hospitalidade (Hospitality Management)",
        "en": "Hospitality Management",
        "es": "Gestión de Hospitalidad (Hospitality Management)"
      },
      "legal_disclaimer": { "pt": null, "en": null, "es": null },
      "modules": [
        { "order_index": 1, "week": 1, "hours": 6, "offset": 0, "axis": { "pt": "Núcleo Comum", "en": "Core Track", "es": "Núcleo Común" }, "title": { "pt": "A Engrenagem da Hospitalidade nos EUA", "en": "How U.S. Hospitality Works", "es": "El Engranaje de la Hospitalidad en EE. UU." }, "lessons": [
          { "code": "1.1", "order_index": 1, "hours": 3, "title": { "pt": "FOH vs. BOH: Restaurantes e Hotelaria (Referência)", "en": "FOH vs. BOH: Restaurants and Hotels (Reference)", "es": "FOH vs. BOH: Restaurantes y Hotelería (Referencia)" } },
          { "code": "1.2", "order_index": 2, "hours": 3, "title": { "pt": "Cultura de Serviço Americana, Padrões AHLEI/NRAEF e Ética Profissional", "en": "U.S. Service Culture, AHLEI/NRAEF Standards, and Professional Ethics", "es": "Cultura de Servicio Estadounidense, Estándares AHLEI/NRAEF y Ética Profesional" } }
        ]},
        { "order_index": 2, "week": 2, "hours": 6, "offset": 7, "axis": { "pt": "Técnico", "en": "Technical Track", "es": "Eje Técnico" }, "title": { "pt": "Segurança Alimentar e Sanitária (Base ServSafe & OSHA)", "en": "Food Safety and Sanitation (ServSafe & OSHA Basis)", "es": "Seguridad Alimentaria y Sanitaria (Base ServSafe y OSHA)" }, "lessons": [
          { "code": "2.1", "order_index": 1, "hours": 3, "title": { "pt": "Higiene, Contaminação Cruzada e Controle de Temperatura (Zona de Perigo)", "en": "Hygiene, Cross-Contamination, and Temperature Control (Danger Zone)", "es": "Higiene, Contaminación Cruzada y Control de Temperatura (Zona de Peligro)" } },
          { "code": "2.2", "order_index": 2, "hours": 3, "title": { "pt": "Segurança no Trabalho (OSHA), Prevenção de Acidentes e Alergias Alimentares", "en": "Workplace Safety (OSHA), Accident Prevention, and Food Allergies", "es": "Seguridad Laboral (OSHA), Prevención de Accidentes y Alergias Alimentarias" } }
        ]},
        { "order_index": 3, "week": 3, "hours": 6, "offset": 14, "axis": { "pt": "Técnico", "en": "Technical Track", "es": "Eje Técnico" }, "title": { "pt": "Operações de Salão e Atendimento (FOH — Gastronomia)", "en": "Dining Room and Guest Service Operations (FOH — Restaurants)", "es": "Operaciones de Salón y Atención al Cliente (FOH — Gastronomía)" }, "lessons": [
          { "code": "3.1", "order_index": 1, "hours": 3, "title": { "pt": "Jornada do Cliente: Host, Busser, Food Runner e Table Turnover", "en": "Guest Journey: Host, Busser, Food Runner, and Table Turnover", "es": "Recorrido del Cliente: Host, Busser, Food Runner y Table Turnover" } },
          { "code": "3.2", "order_index": 2, "hours": 3, "title": { "pt": "Excelência como Server e Bartender: Upselling, POS e Gestão de Tips", "en": "Excellence as a Server and Bartender: Upselling, POS, and Tip Management", "es": "Excelencia como Server y Bartender: Upselling, POS y Gestión de Tips" } }
        ]},
        { "order_index": 4, "week": 4, "hours": 6, "offset": 21, "axis": { "pt": "Técnico", "en": "Technical Track", "es": "Eje Técnico" }, "title": { "pt": "Bastidores da Cozinha (BOH — Gastronomia)", "en": "Back of House Kitchen Operations (BOH — Restaurants)", "es": "Operaciones Internas de Cocina (BOH — Gastronomía)" }, "lessons": [
          { "code": "4.1", "order_index": 1, "hours": 3, "title": { "pt": "Dish Pit e Prep Cook: Mise en Place, Etiquetagem e Padrão de Cortes", "en": "Dish Pit and Prep Cook: Mise en Place, Labeling, and Standard Cuts", "es": "Dish Pit y Prep Cook: Mise en Place, Etiquetado y Cortes Estándar" } },
          { "code": "4.2", "order_index": 2, "hours": 3, "title": { "pt": "Line Cook e The Pass: Ritmo sob Pressão (Rush) e Controle de Desperdício", "en": "Line Cook and The Pass: Pacing Under Pressure (Rush) and Waste Control", "es": "Line Cook y The Pass: Ritmo bajo Presión (Rush) y Control de Desperdicios" } }
        ]},
        { "order_index": 5, "week": 5, "hours": 6, "offset": 28, "axis": { "pt": "Técnico", "en": "Technical Track", "es": "Eje Técnico" }, "title": { "pt": "Hotelaria: Recepção e Experiência do Hóspede (FOH)", "en": "Hotels: Front Office and Guest Experience (FOH)", "es": "Hotelería: Recepción y Experiencia del Huésped (FOH)" }, "lessons": [
          { "code": "5.1", "order_index": 1, "hours": 3, "title": { "pt": "Front Desk, Check-in/Check-out, Bellhop e Sistemas PMS", "en": "Front Desk, Check-in/Check-out, Bellhop, and PMS Systems", "es": "Front Desk, Check-in/Check-out, Bellhop y Sistemas PMS" } },
          { "code": "5.2", "order_index": 2, "hours": 3, "title": { "pt": "Gestão de Reclamações, Service Recovery e Atendimento a Hóspedes VIP", "en": "Complaint Handling, Service Recovery, and VIP Guest Service", "es": "Gestión de Reclamos, Service Recovery y Atención a Huéspedes VIP" } }
        ]},
        { "order_index": 6, "week": 6, "hours": 6, "offset": 35, "axis": { "pt": "Técnico", "en": "Technical Track", "es": "Eje Técnico" }, "title": { "pt": "Hotelaria: Governança e Operação de Andares (BOH)", "en": "Hotels: Housekeeping and Floor Operations (BOH)", "es": "Hotelería: Ama de Llaves y Operación de Pisos (BOH)" }, "lessons": [
          { "code": "6.1", "order_index": 1, "hours": 3, "title": { "pt": "Room Attendant e Houseperson: Inspeção, Padrão de 12–16 Quartos e Status VD → VR", "en": "Room Attendant and Houseperson: Inspection, 12–16 Room Standard, and VD → VR Status", "es": "Room Attendant y Houseperson: Inspección, Estándar de 12–16 Habitaciones y Estado VD → VR" } },
          { "code": "6.2", "order_index": 2, "hours": 3, "title": { "pt": "Lavanderia, Controle de Enxoval, Produtos Químicos e Manutenção Preventiva", "en": "Laundry, Linen Control, Cleaning Chemicals, and Preventive Maintenance", "es": "Lavandería, Control de Blancos, Productos Químicos y Mantenimiento Preventivo" } }
        ]},
        { "order_index": 7, "week": 7, "hours": 6, "offset": 42, "axis": { "pt": "Técnico", "en": "Technical Track", "es": "Eje Técnico" }, "title": { "pt": "Comunicação de Turno e Inglês Funcional Aplicado", "en": "Shift Communication and Applied Workplace English", "es": "Comunicación de Turno e Inglés Funcional Aplicado" }, "lessons": [
          { "code": "7.1", "order_index": 1, "hours": 3, "title": { "pt": "Jargões de Sobrevivência sob Pressão e Comunicação Interdepartamental", "en": "High-Pressure Survival Jargon and Cross-Department Communication", "es": "Jerga de Supervivencia bajo Presión y Comunicación Interdepartamental" } },
          { "code": "7.2", "order_index": 2, "hours": 3, "title": { "pt": "Simulações Práticas (Role-Play): Atendimento, Telefone, E-mails e Relatórios de Turno", "en": "Practical Role-Plays: Guest Service, Phone Calls, Emails, and Shift Logs", "es": "Simulaciones Prácticas (Role-Play): Atención, Teléfono, Correos e Informes de Turno" } }
        ]},
        { "order_index": 8, "week": 8, "hours": 6, "offset": 49, "axis": { "pt": "Núcleo Comum", "en": "Core Track", "es": "Núcleo Común" }, "title": { "pt": "Leis Trabalhistas, Remuneração e Direitos nos EUA", "en": "U.S. Labor Laws, Compensation, and Workplace Rights", "es": "Leyes Laborales, Remuneración y Derechos en EE. UU." }, "lessons": [
          { "code": "8.1", "order_index": 1, "hours": 3, "title": { "pt": "Hourly Wage, Overtime, Tips/Tip-out, Payroll e Formulários (W-2 / I-9)", "en": "Hourly Wage, Overtime, Tips/Tip-Out, Payroll, and Forms (W-2 / I-9)", "es": "Hourly Wage, Overtime, Tips/Tip-out, Nómina y Formularios (W-2 / I-9)" } },
          { "code": "8.2", "order_index": 2, "hours": 3, "title": { "pt": "Direitos no Ambiente de Trabalho, Respeito Bicultural e Postura Corporativa", "en": "Workplace Rights, Cross-Cultural Respect, and Corporate Conduct", "es": "Derechos en el Lugar de Trabajo, Respeto Bicultural y Conducta Corporativa" } }
        ]},
        { "order_index": 9, "week": 9, "hours": 6, "offset": 56, "axis": { "pt": "Núcleo Comum", "en": "Core Track", "es": "Núcleo Común" }, "title": { "pt": "Progressão de Carreira e Liderança de Turno", "en": "Career Progression and Shift Leadership", "es": "Progresión de Carrera y Liderazgo de Turno" }, "lessons": [
          { "code": "9.1", "order_index": 1, "hours": 3, "title": { "pt": "Plano de Cross-Training (30–45 dias) e Transição de Entry-Level para Shift Leader", "en": "Cross-Training Plan (30–45 Days) and Entry-Level to Shift Leader Transition", "es": "Plan de Cross-Training (30–45 días) y Transición de Entry-Level a Shift Leader" } },
          { "code": "9.2", "order_index": 2, "hours": 3, "title": { "pt": "Gestão de Escalas, Abertura/Fechamento de Turno e Indicadores Operacionais", "en": "Scheduling, Opening/Closing Procedures, and Operational KPIs", "es": "Gestión de Horarios, Apertura/Cierre de Turno e Indicadores Operativos" } }
        ]},
        { "order_index": 10, "week": 10, "hours": 6, "offset": 63, "axis": { "pt": "Núcleo Comum", "en": "Core Track", "es": "Núcleo Común" }, "title": { "pt": "Empregabilidade nos EUA e Portfólio Prático", "en": "U.S. Employability and Practical Portfolio", "es": "Empleabilidad en EE. UU. y Portafolio Práctico" }, "lessons": [
          { "code": "10.1", "order_index": 1, "hours": 3, "title": { "pt": "Resume Americano, LinkedIn e Preparação para Entrevistas em Inglês", "en": "U.S.-Style Resume, LinkedIn, and English Interview Preparation", "es": "Currículum Estadounidense (Resume), LinkedIn y Preparación de Entrevistas en Inglés" } },
          { "code": "10.2", "order_index": 2, "hours": 3, "title": { "pt": "Entrega do Portfólio Profissional Prático e Orientação Ética sobre Certificações", "en": "Practical Professional Portfolio Submission and Ethical Certification Guidance", "es": "Entrega del Portafolio Profesional Práctico y Orientación Ética sobre Certificaciones" } }
        ]}
      ]
    },
    {
      "slug": "empreendedorismo-autonomos-eua",
      "total_hours": 60,
      "title": {
        "pt": "Empreendedorismo para Autônomos nos EUA (Compliance, Fiscal e Operação)",
        "en": "Entrepreneurship for U.S. Independent Contractors (Compliance, Tax, and Operations)",
        "es": "Emprendimiento para Trabajadores Independientes en EE. UU. (Cumplimiento, Fiscal y Operación)"
      },
      "legal_disclaimer": {
        "pt": "Revisão recomendada com CPA ou advogado licenciado no estado/município de atuação.",
        "en": "Review with a licensed CPA or attorney in your operating state/municipality is recommended.",
        "es": "Se recomienda validación con un CPA o abogado con licencia en el estado/municipio de operación."
      },
      "modules": [
        { "order_index": 1, "week": 1, "hours": 6, "offset": 0, "axis": { "pt": "Núcleo Legal", "en": "Legal Core", "es": "Núcleo Legal" }, "title": { "pt": "Enquadramento Legal: Sole Proprietor, LLC e Independent Contractor", "en": "Legal Structure: Sole Proprietor, LLC, and Independent Contractor", "es": "Estructura Legal: Sole Proprietor, LLC y Contratista Independiente" }, "lessons": [
          { "code": "1.1", "order_index": 1, "hours": 3, "title": { "pt": "Autônomo (1099) vs. Empregado (W-2): Riscos de Misclassification", "en": "Independent Contractor (1099) vs. Employee (W-2): Misclassification Risks", "es": "Contratista Independiente (1099) vs. Empleado (W-2): Riesgos de Clasificación Errónea" } },
          { "code": "1.2", "order_index": 2, "hours": 3, "title": { "pt": "Sole Proprietorship, Single-Member LLC, EIN e Registered Agent", "en": "Sole Proprietorship, Single-Member LLC, EIN, and Registered Agent", "es": "Sole Proprietorship, Single-Member LLC, EIN y Agente Registrado" } }
        ]},
        { "order_index": 2, "week": 2, "hours": 6, "offset": 7, "axis": { "pt": "Fiscal / IRS", "en": "Tax / IRS", "es": "Fiscal / IRS" }, "title": { "pt": "Tributação Federal do Autônomo (IRS na Prática)", "en": "Federal Self-Employment Taxation (IRS in Practice)", "es": "Tributación Federal del Trabajador Independiente (IRS en la Práctica)" }, "lessons": [
          { "code": "2.1", "order_index": 1, "hours": 3, "title": { "pt": "Form 1040, Schedule C e Receitas Reportadas em 1099-NEC / 1099-K", "en": "Form 1040, Schedule C, and Income Reported on 1099-NEC / 1099-K", "es": "Formulario 1040, Schedule C e Ingresos Reportados en 1099-NEC / 1099-K" } },
          { "code": "2.2", "order_index": 2, "hours": 3, "title": { "pt": "Self-Employment Tax (Schedule SE), Social Security, Medicare e QBID", "en": "Self-Employment Tax (Schedule SE), Social Security, Medicare, and QBID", "es": "Impuesto por Cuenta Propia (Schedule SE), Social Security, Medicare y QBID" } }
        ]},
        { "order_index": 3, "week": 3, "hours": 6, "offset": 14, "axis": { "pt": "Fiscal / IRS", "en": "Tax / IRS", "es": "Fiscal / IRS" }, "title": { "pt": "Fluxo de Caixa Fiscal e Impostos Trimestrais", "en": "Tax Cash Flow and Quarterly Estimated Taxes", "es": "Flujo de Caja Fiscal e Impuestos Trimestrales" }, "lessons": [
          { "code": "3.1", "order_index": 1, "hours": 3, "title": { "pt": "Quarterly Estimated Taxes (Form 1040-ES), Prazos e Safe Harbor", "en": "Quarterly Estimated Taxes (Form 1040-ES), Deadlines, and Safe Harbor", "es": "Impuestos Estimados Trimestrales (Form 1040-ES), Plazos y Safe Harbor" } },
          { "code": "3.2", "order_index": 2, "hours": 3, "title": { "pt": "Separação Patrimonial (Conta Business), Retenção e Prevenção de Multas", "en": "Commingling Prevention (Business Account), Reserves, and Penalty Avoidance", "es": "Separación Patrimonial (Cuenta Comercial), Reservas y Prevención de Multas" } }
        ]},
        { "order_index": 4, "week": 4, "hours": 6, "offset": 21, "axis": { "pt": "Contábil", "en": "Accounting", "es": "Contabilidad" }, "title": { "pt": "Deduções Legais, Contabilidade e Auditoria", "en": "Business Deductions, Bookkeeping, and Audit Readiness", "es": "Deducciones Legales, Contabilidad y Preparación para Auditoría" }, "lessons": [
          { "code": "4.1", "order_index": 1, "hours": 3, "title": { "pt": "Despesas Dedutíveis (Home Office, Veículo, Equipamentos, Meals)", "en": "Deductible Expenses (Home Office, Vehicle, Equipment, Meals)", "es": "Gastos Deducibles (Home Office, Vehículo, Equipos, Meals)" } },
          { "code": "4.2", "order_index": 2, "hours": 3, "title": { "pt": "Livro-Caixa, Recibos, 1099 de Subcontratados e Preparação para Audit", "en": "Cash Book, Receipts, Subcontractor 1099s, and Audit Preparation", "es": "Libro de Caja, Recibos, Formularios 1099 de Subcontratistas y Preparación para Auditoría" } }
        ]},
        { "order_index": 5, "week": 5, "hours": 6, "offset": 28, "axis": { "pt": "Regulatório", "en": "Regulatory", "es": "Regulatorio" }, "title": { "pt": "Licenças, Zoning e Conformidade Estadual/Municipal", "en": "Licenses, Zoning, and State/Local Compliance", "es": "Licencias, Zonificación y Cumplimiento Estatal/Municipal" }, "lessons": [
          { "code": "5.1", "order_index": 1, "hours": 3, "title": { "pt": "Business License, DBA (Fictitious Name) e Local Business Tax Receipt", "en": "Business License, DBA (Fictitious Name), and Local Business Tax Receipt", "es": "Licencia Comercial, DBA (Nombre Ficticio) y Local Business Tax Receipt" } },
          { "code": "5.2", "order_index": 2, "hours": 3, "title": { "pt": "Regras Estaduais, Annual Reports e Mudanças de Endereço/Atividade", "en": "State Rules, Annual Reports, and Address/Activity Changes", "es": "Reglas Estatales, Informes Anuales y Cambios de Dirección/Actividad" } }
        ]},
        { "order_index": 6, "week": 6, "hours": 6, "offset": 35, "axis": { "pt": "Fiscal Estadual", "en": "State Tax", "es": "Fiscal Estatal" }, "title": { "pt": "Sales Tax, Use Tax e Obrigações por Setor", "en": "Sales Tax, Use Tax, and Industry-Specific Obligations", "es": "Sales Tax, Use Tax y Obligaciones por Sector" }, "lessons": [
          { "code": "6.1", "order_index": 1, "hours": 3, "title": { "pt": "Quando Cobrar Sales Tax vs. Serviço Isento e Nexus Estadual", "en": "When to Charge Sales Tax vs. Exempt Services and State Nexus", "es": "Cuándo Cobrar Sales Tax vs. Servicios Exentos y Nexus Estatal" } },
          { "code": "6.2", "order_index": 2, "hours": 3, "title": { "pt": "Use Tax, Certificados de Isenção e Vigilância Sanitária/Técnica Aplicada", "en": "Use Tax, Resale/Exemption Certificates, and Health/Technical Inspections", "es": "Use Tax, Certificados de Exención y Regulaciones Sanitarias/Técnicas Aplicadas" } }
        ]},
        { "order_index": 7, "week": 7, "hours": 6, "offset": 42, "axis": { "pt": "Jurídico Operacional", "en": "Operational Legal", "es": "Jurídico Operativo" }, "title": { "pt": "Contratos, Cobrança e Proteção contra Inadimplência", "en": "Contracts, Billing, and Non-Payment Protection", "es": "Contratos, Cobranza y Protección contra Impagos" }, "lessons": [
          { "code": "7.1", "order_index": 1, "hours": 3, "title": { "pt": "Scope of Work, MSA, Change Orders, W-9 e Termos de Pagamento", "en": "Scope of Work, MSA, Change Orders, W-9, and Payment Terms", "es": "Alcance del Trabajo (SOW), MSA, Órdenes de Cambio, W-9 y Términos de Pago" } },
          { "code": "7.2", "order_index": 2, "hours": 3, "title": { "pt": "Invoices, Deposits, Late Fees, Lien Rights e Resolução de Disputas", "en": "Invoices, Deposits, Late Fees, Lien Rights, and Dispute Resolution", "es": "Facturas, Depósitos, Recargos por Mora, Derechos de Gravamen (Lien) y Resolución de Disputas" } }
        ]},
        { "order_index": 8, "week": 8, "hours": 6, "offset": 49, "axis": { "pt": "Risco e Seguros", "en": "Risk and Insurance", "es": "Riesgo y Seguros" }, "title": { "pt": "Seguros Empresariais e Gestão de Riscos (COI)", "en": "Business Insurance and Risk Management (COI)", "es": "Seguros Empresariales y Gestión de Riesgos (COI)" }, "lessons": [
          { "code": "8.1", "order_index": 1, "hours": 3, "title": { "pt": "General Liability Insurance, Workers' Comp (Isenções/Regras) e Bonding", "en": "General Liability Insurance, Workers' Comp (Exemptions/Rules), and Bonding", "es": "Seguro de Responsabilidad Civil General, Workers' Comp (Exenciones/Reglas) y Bonding" } },
          { "code": "8.2", "order_index": 2, "hours": 3, "title": { "pt": "Emissão de Certificate of Insurance (COI), Additional Insured e Sinistros", "en": "Issuing a Certificate of Insurance (COI), Additional Insured, and Claims", "es": "Emisión de Certificado de Seguro (COI), Asegurado Adicional y Siniestros" } }
        ]},
        { "order_index": 9, "week": 9, "hours": 6, "offset": 56, "axis": { "pt": "Trabalhista / SST", "en": "Labor / Safety", "es": "Laboral / Seguridad" }, "title": { "pt": "Contratação de Ajudantes, Subcontractors e OSHA", "en": "Hiring Helpers, Subcontractors, and OSHA Safety", "es": "Contratación de Ayudantes, Subcontratistas y OSHA" }, "lessons": [
          { "code": "9.1", "order_index": 1, "hours": 3, "title": { "pt": "1099 Subcontractor vs. W-2 Employee: Critérios de Controle e Risco", "en": "1099 Subcontractor vs. W-2 Employee: Control Criteria and Risk", "es": "Subcontratista 1099 vs. Empleado W-2: Criterios de Control y Riesgo" } },
          { "code": "9.2", "order_index": 2, "hours": 3, "title": { "pt": "OSHA para Autônomos, EPIs, SDS de Químicos e Prevenção de Acidentes", "en": "OSHA for Independent Contractors, PPE, Chemical SDS, and Accident Prevention", "es": "OSHA para Trabajadores Independientes, EPP, Hojas SDS de Químicos y Prevención de Accidentes" } }
        ]},
        { "order_index": 10, "week": 10, "hours": 6, "offset": 63, "axis": { "pt": "Governança", "en": "Governance", "es": "Gobernanza" }, "title": { "pt": "Governança, Atualizações Normativas e Plano de 90 Dias", "en": "Governance, Regulatory Updates, and 90-Day Plan", "es": "Gobernanza, Actualizaciones Normativas y Plan de 90 Días" }, "lessons": [
          { "code": "10.1", "order_index": 1, "hours": 3, "title": { "pt": "Registro Corporativo, FinCEN / BOI (Regras Vigentes e Alertas de Fraude)", "en": "Entity Filings, FinCEN / BOI (Current Rules and Scam Alerts)", "es": "Registro Corporativo, FinCEN / BOI (Reglas Vigentes y Alertas de Fraude)" } },
          { "code": "10.2", "order_index": 2, "hours": 3, "title": { "pt": "Rotina Mensal de Compliance, Contador/CPA e Checklist de 90 Dias", "en": "Monthly Compliance Routine, Working with a CPA, and 90-Day Checklist", "es": "Rutina Mensual de Cumplimiento, Contador/CPA y Checklist de 90 Días" } }
        ]}
      ]
    }
  ]
}
  $CATALOG_JSON$::jsonb;

  v_c JSONB;
  v_m JSONB;
  v_l JSONB;
  v_course_id UUID;
  v_disc_id UUID;
  v_lesson_id UUID;
  v_slug TEXT;
  v_match_kw TEXT;
BEGIN
  FOR v_c IN SELECT * FROM jsonb_array_elements(v_catalog->'courses')
  LOOP
    v_slug := v_c->>'slug';
    v_match_kw := CASE WHEN v_slug = 'gestao-hospitalidade' THEN '%hospitalidade%' ELSE '%aut%' END;

    -- Reconcilia por slug OU título normalizado (preservando ID existente)
    SELECT id INTO v_course_id
    FROM public.courses
    WHERE slug = v_slug
       OR lower(title) LIKE v_match_kw
    ORDER BY (slug = v_slug) DESC, created_at ASC
    LIMIT 1;

    IF v_course_id IS NULL THEN
      INSERT INTO public.courses (
        slug, title, title_pt, title_en, title_es,
        description, total_hours, default_language, status,
        drip_enabled, drip_interval_days, drip_mode,
        legal_disclaimer_pt, legal_disclaimer_en, legal_disclaimer_es
      ) VALUES (
        v_slug,
        v_c->'title'->>'pt', v_c->'title'->>'pt', v_c->'title'->>'en', v_c->'title'->>'es',
        COALESCE(v_c->'legal_disclaimer'->>'pt', v_c->'title'->>'pt'),
        (v_c->>'total_hours')::int, 'pt', 'published',
        true, 7, 'weekly_module',
        v_c->'legal_disclaimer'->>'pt', v_c->'legal_disclaimer'->>'en', v_c->'legal_disclaimer'->>'es'
      )
      RETURNING id INTO v_course_id;
    ELSE
      UPDATE public.courses
      SET
        slug = v_slug,
        title = v_c->'title'->>'pt',
        title_pt = v_c->'title'->>'pt',
        title_en = v_c->'title'->>'en',
        title_es = v_c->'title'->>'es',
        total_hours = COALESCE(total_hours, (v_c->>'total_hours')::int),
        legal_disclaimer_pt = COALESCE(v_c->'legal_disclaimer'->>'pt', legal_disclaimer_pt),
        legal_disclaimer_en = COALESCE(v_c->'legal_disclaimer'->>'en', legal_disclaimer_en),
        legal_disclaimer_es = COALESCE(v_c->'legal_disclaimer'->>'es', legal_disclaimer_es)
      WHERE id = v_course_id;
    END IF;

    -- Módulos / Disciplinas
    FOR v_m IN SELECT * FROM jsonb_array_elements(v_c->'modules')
    LOOP
      SELECT d.id INTO v_disc_id
      FROM public.disciplines d
      JOIN public.course_disciplines cd ON cd.discipline_id = d.id
      WHERE cd.course_id = v_course_id
        AND (cd.sequence_order = (v_m->>'order_index')::int OR d.week_number = (v_m->>'week')::int)
      LIMIT 1;

      IF v_disc_id IS NULL THEN
        INSERT INTO public.disciplines (
          title, title_pt, title_en, title_es,
          axis, axis_pt, axis_en, axis_es,
          week_number, drip_unlock_day_offset, hours, description
        ) VALUES (
          format('Semana %s (%sh) — %s', v_m->>'week', v_m->>'hours', v_m->'title'->>'pt'),
          v_m->'title'->>'pt', v_m->'title'->>'en', v_m->'title'->>'es',
          v_m->'axis'->>'pt', v_m->'axis'->>'pt', v_m->'axis'->>'en', v_m->'axis'->>'es',
          (v_m->>'week')::int, (v_m->>'offset')::int, (v_m->>'hours')::int,
          format('Eixo: %s | Semana %s (%sh)', v_m->'axis'->>'pt', v_m->>'week', v_m->>'hours')
        )
        RETURNING id INTO v_disc_id;

        INSERT INTO public.course_disciplines (course_id, discipline_id, sequence_order)
        VALUES (v_course_id, v_disc_id, (v_m->>'order_index')::int)
        ON CONFLICT DO NOTHING;
      ELSE
        UPDATE public.disciplines
        SET
          title_pt = v_m->'title'->>'pt',
          title_en = v_m->'title'->>'en',
          title_es = v_m->'title'->>'es',
          axis = v_m->'axis'->>'pt',
          axis_pt = v_m->'axis'->>'pt',
          axis_en = v_m->'axis'->>'en',
          axis_es = v_m->'axis'->>'es',
          week_number = (v_m->>'week')::int,
          drip_unlock_day_offset = (v_m->>'offset')::int,
          hours = (v_m->>'hours')::int
        WHERE id = v_disc_id;
      END IF;

      -- Aulas (Anti-Wipe: nunca sobrescreve PDF, Slides, Vídeo ou Roteiro já preenchidos)
      FOR v_l IN SELECT * FROM jsonb_array_elements(v_m->'lessons')
      LOOP
        SELECT id INTO v_lesson_id
        FROM public.lessons
        WHERE discipline_id = v_disc_id
          AND (sequence_order = (v_l->>'order_index')::int OR code = v_l->>'code')
        LIMIT 1;

        IF v_lesson_id IS NULL THEN
          INSERT INTO public.lessons (
            course_id, discipline_id, code,
            title, title_pt, title_en, title_es,
            sequence_order, duration_minutes, hours, slides_count,
            video_status, video_status_pt
          ) VALUES (
            v_course_id, v_disc_id, v_l->>'code',
            format('Aula %s (%sh): %s', v_l->>'code', v_l->>'hours', v_l->'title'->>'pt'),
            v_l->'title'->>'pt', v_l->'title'->>'en', v_l->'title'->>'es',
            (v_l->>'order_index')::int, ((v_l->>'hours')::int * 60), (v_l->>'hours')::int, 10,
            'em_producao', 'em_producao'
          );
        ELSE
          UPDATE public.lessons
          SET
            course_id = v_course_id,
            code = v_l->>'code',
            title_pt = v_l->'title'->>'pt',
            title_en = v_l->'title'->>'en',
            title_es = v_l->'title'->>'es',
            hours = (v_l->>'hours')::int,
            slides_count = 10
          WHERE id = v_lesson_id;
        END IF;
      END LOOP;
    END LOOP;
  END LOOP;
END $$;
