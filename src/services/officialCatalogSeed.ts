import { supabase } from '../lib/supabase'
import { courseService } from './courseService'
import { curriculumService } from './curriculumService'
import { lessonService } from './lessonService'
import { assessmentService } from './assessmentService'
import officialCatalogTrilingual from '../data/officialCatalogTrilingual.json'
import type { AssessmentQuestion, UsefulLink } from '../types'

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

const LEGAL_DISCLAIMER =
  'Aviso Legal: Revisão recomendada com CPA ou advogado licenciado no estado/município de atuação.'

const AULA_1_1_AUTONOMOS_CONTENT = `## 📑 Estrutura dos 10 Slides Oficiais da Aula 1.1
1. Capa: Autônomo (1099) vs. Empregado (W-2) nos EUA
2. Objetivo da Aula e Por Que Isso Importa
3. Quem é o Employee (W-2)?
4. Quem é o Independent Contractor (1099)?
5. Os 3 Pilares do IRS Common Law Test
6. O Que é Misclassification (Classificação Indevida)?
7. Impacto Direto no Bolso: W-2 vs. 1099
8. Fluxo Documental do Autônomo: W-9 e 1099-NEC
9. Estudo de Caso: O Falso Autônomo na Prática
10. Síntese e Próximos Passos no AVA

---

## 🎬 Roteiro da Videoaula (Transcrição / Referência em 5 Atos — 5 min)
- **Ato 1 (0:00–0:45) | Slides 1–2:** Gancho sobre "te pago no 1099" e objetivo da aula (diferenciar W-2 e 1099, critérios do IRS e evitar misclassification).
- **Ato 2 (0:45–1:50) | Slides 3–4:** Employee (W-2, subordinação e payroll) vs. Independent Contractor (1099, autonomia e foco em entregável).
- **Ato 3 (1:50–3:05) | Slides 5–6:** IRS Common Law Test (Behavioral Control, Financial Control e Type of Relationship) e riscos de misclassification.
- **Ato 4 (3:05–4:30) | Slides 7–9:** Self-Employment Tax (15,3%) vs. FICA, fluxo W-9 e 1099-NEC e estudo de caso de falso autônomo.
- **Ato 5 (4:30–5:00) | Slide 10:** Fechamento e chamada para leitura do Caderno Técnico em PDF, Dossiê Oficial e Quiz.

---

## 📚 Dossiê Complementar — Fontes Oficiais IRS, DOL e ABC Test Estadual (4 páginas)
- **IRS (Publication 15-A):** Classificação definida pelo grau de controle e independência (**Behavioral Control**, **Financial Control**, **Type of Relationship**). Em caso de dúvida formal, qualquer das partes pode protocolar o **Form SS-8**.
- **U.S. Department of Labor (WHD Fact Sheet #13 — FLSA):** Aplica o *Economic Reality Test* (oportunidade de lucro/prejuízo, investimentos, permanência, grau de controle, papel integrante no negócio e habilidade/iniciativa empresarial) para fins de salário mínimo e overtime.
- **Leis Estaduais (ABC Test):** Jurisdições como Califórnia, Massachusetts e New Jersey geralmente presumem vínculo empregatício, salvo comprovação cumulativa dos requisitos **A** (livre de controle), **B** (fora do curso usual dos negócios do contratante) e **C** (atividade independente estabelecida).
- **Links oficiais de consulta:** irs.gov (Self-Employed Tax Center, Form 1099-NEC, Form W-9, Form SS-8), dol.gov/agencies/whd/flsa/misclassification e sba.gov.

> **Nota legal obrigatória:** Conteúdo educacional; regras e limites fiscais podem variar por ano-fiscal e jurisdição estadual/municipal. ${LEGAL_DISCLAIMER}`

const AULA_1_1_AUTONOMOS_LINKS: UsefulLink[] = [
  {
    title: 'IRS — Independent Contractor vs. Employee (Common Law Test & Form SS-8)',
    url: 'https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee',
  },
  {
    title: 'IRS — Self-Employed Individuals Tax Center',
    url: 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employed-individuals-tax-center',
  },
  {
    title: 'IRS — Form W-9 e Form 1099-NEC',
    url: 'https://www.irs.gov/forms-pubs/about-form-w-9',
  },
  {
    title: 'U.S. Department of Labor (DOL) — Misclassification (FLSA Fact Sheet #13)',
    url: 'https://www.dol.gov/agencies/whd/flsa/misclassification',
  },
  {
    title: 'U.S. Small Business Administration (SBA) — Guia para Pequenos Negócios',
    url: 'https://www.sba.gov',
  },
]

const AULA_1_1_AUTONOMOS_QUIZ: AssessmentQuestion[] = [
  {
    id: 'q-autonomos-1-1-1',
    sequence_order: 1,
    statement:
      'Texto-base: Marcos, recém-chegado à Flórida, aceitou prestar serviços de limpeza residencial para uma empresa local sob o regime 1099 (Independent Contractor). Embora o contrato escrito o classifique como autônomo, a empresa determina a rota exata de cada dia, exige cumprimento de horário fixo das 8h às 17h, fornece todos os produtos químicos e proíbe Marcos de atender clientes particulares nos finais de semana.\n\nEnunciado: À luz dos critérios do IRS Common Law Test, a relação descrita caracteriza principalmente:',
    points: 2,
    feedback:
      'Para o IRS, a realidade operacional prevalece sobre o rótulo do contrato. Exigir horário fixo, rota obrigatória, fornecer insumos e impor exclusividade demonstram controle comportamental e financeiro típicos de vínculo empregatício (W-2), configurando misclassification. As alternativas A e E erram ao priorizar o papel ou um único detalhe isolado; a C erra ao sugerir isenção fiscal; e a D confunde prestação de serviço com sociedade.',
    options: [
      { id: 'a', option_letter: 'A', text: 'Um contrato regular de Independent Contractor, pois a assinatura do termo escrito prevalece sobre a rotina operacional.', is_correct: false },
      { id: 'b', option_letter: 'B', text: 'Uma situação típica de misclassification, evidenciada pelo forte controle comportamental e financeiro exercido pela contratante.', is_correct: true },
      { id: 'c', option_letter: 'C', text: 'Um vínculo isento de tributação federal, visto que serviços de limpeza não se enquadram nas regras do IRS.', is_correct: false },
      { id: 'd', option_letter: 'D', text: 'Uma parceria societária automática (General Partnership), obrigando Marcos a emitir W-2 para a empresa.', is_correct: false },
      { id: 'e', option_letter: 'E', text: 'Uma relação legalmente válida de 1099, desde que Marcos utilize veículo próprio no deslocamento.', is_correct: false },
    ],
  },
  {
    id: 'q-autonomos-1-1-2',
    sequence_order: 2,
    statement:
      'Texto-base: Analise as duas afirmações a seguir sobre o impacto financeiro da transição de empregado (W-2) para autônomo (1099) nos Estados Unidos:\nI. Um profissional que passa a atuar como 1099 cobrando exatamente o mesmo valor por hora que recebia como W-2 tende a ter redução significativa em sua renda líquida real.\nPORQUE\nII. No regime 1099, o autônomo assume integralmente o Self-Employment Tax (parcelas de empregador e empregado de Social Security e Medicare), além de arcar com despesas operacionais e ausência de benefícios automáticos.\n\nEnunciado: A respeito dessas asserções, assinale a opção correta:',
    points: 2,
    feedback:
      'Ambas as afirmações são verdadeiras e possuem relação direta de causa e consequência. No W-2, o empregador cobre metade do FICA (7,65%) e absorve custos operacionais; no 1099, o prestador assume 15,3% de Self-Employment Tax sobre o lucro líquido ajustado e seus próprios custos, exigindo precificação superior.',
    options: [
      { id: 'a', option_letter: 'A', text: 'As asserções I e II são proposições verdadeiras, e a II é uma justificativa correta da I.', is_correct: true },
      { id: 'b', option_letter: 'B', text: 'As asserções I e II são proposições verdadeiras, mas a II não é uma justificativa correta da I.', is_correct: false },
      { id: 'c', option_letter: 'C', text: 'A asserção I é uma proposição verdadeira, e a II é uma proposição falsa.', is_correct: false },
      { id: 'd', option_letter: 'D', text: 'A asserção I é uma proposição falsa, e a II é uma proposição verdadeira.', is_correct: false },
      { id: 'e', option_letter: 'E', text: 'As asserções I e II são proposições falsas.', is_correct: false },
    ],
  },
  {
    id: 'q-autonomos-1-1-3',
    sequence_order: 3,
    statement:
      'Texto-base: Carla atua como consultora de eventos autônoma no Texas e fechou um contrato de US$ 2.500 com um hotel para coordenar uma conferência corporativa. Antes de liberar o primeiro pagamento, o departamento financeiro do hotel solicitou o preenchimento de um formulário fiscal padrão.\n\nEnunciado: Qual formulário Carla deve entregar ao hotel antes do pagamento e qual documento o hotel deverá emitir para ela no início do ano fiscal seguinte?',
    points: 2,
    feedback:
      'O prestador autônomo nos EUA fornece seus dados fiscais (nome/razão social e SSN ou EIN) ao contratante por meio do Form W-9. Ao final do ano, tendo atingido o limite de reporte por serviços não empregatícios (referência clássica de US$ 600), o contratante reporta o total pago ao IRS e ao prestador via Form 1099-NEC. As demais opções misturam formulários de empregados (W-2, W-4, I-9) ou declarações pessoais do contribuinte (1040-ES, Schedule C, Schedule SE).',
    options: [
      { id: 'a', option_letter: 'A', text: 'Entregar o Form W-2 e receber o Form 1040-ES.', is_correct: false },
      { id: 'b', option_letter: 'B', text: 'Entregar o Form I-9 e receber o Schedule C.', is_correct: false },
      { id: 'c', option_letter: 'C', text: 'Entregar o Form W-9 e receber o Form 1099-NEC.', is_correct: true },
      { id: 'd', option_letter: 'D', text: 'Entregar o Form 1099-K e receber o Form W-4.', is_correct: false },
      { id: 'e', option_letter: 'E', text: 'Entregar o Schedule SE e receber o Form W-9.', is_correct: false },
    ],
  },
  {
    id: 'q-autonomos-1-1-4',
    sequence_order: 4,
    statement:
      'Texto-base: Durante uma negociação com um cliente comercial, um eletricista autônomo se recusa a preencher o Form W-9, alegando que prefere declarar seus ganhos apenas no final do ano sem informar seu EIN ou SSN ao contratante.\n\nEnunciado: Diante da recusa em fornecer um Form W-9 válido, qual é a consequência fiscal prevista pelas normas do IRS para o pagamento desse serviço?',
    points: 2,
    feedback:
      'Quando um prestador 1099 não fornece um TIN (SSN ou EIN) válido via Form W-9, o pagador pode ser obrigado pelo IRS a reter uma alíquota fixa na fonte chamada Backup Withholding (referência federal de 24%) e repassá-la diretamente ao fisco. As demais alternativas trazem consequências inexistentes na legislação americana.',
    options: [
      { id: 'a', option_letter: 'A', text: 'O cliente fica legalmente proibido de pagar pelo serviço, devendo cancelar o contrato imediatamente.', is_correct: false },
      { id: 'b', option_letter: 'B', text: 'O prestador fica automaticamente isento de pagar imposto de renda federal sobre aquele recebimento.', is_correct: false },
      { id: 'c', option_letter: 'C', text: 'O cliente pode ser obrigado a aplicar retenção compulsória na fonte (Backup Withholding) sobre os valores pagos.', is_correct: true },
      { id: 'd', option_letter: 'D', text: 'O serviço passa a ser tributado como salário W-2 com direito automático a férias remuneradas.', is_correct: false },
      { id: 'e', option_letter: 'E', text: 'Não há nenhuma consequência prática, pois o Form W-9 é opcional para valores abaixo de US$ 10.000.', is_correct: false },
    ],
  },
  {
    id: 'q-autonomos-1-1-5',
    sequence_order: 5,
    statement:
      'Texto-base: Um profissional de hospitalidade deseja estruturar sua atuação como Independent Contractor real nos Estados Unidos, sem correr o risco de ser enquadrado como falso autônomo em uma eventual auditoria.\n\nEnunciado: Qual conjunto de práticas fortalece de maneira mais consistente o enquadramento legítimo como Independent Contractor (1099)?',
    points: 2,
    feedback:
      'Contrato baseado em escopo/entregáveis, autonomia operacional, investimento em ferramentas próprias e atuação para múltiplos clientes alinham-se diretamente aos três pilares do IRS para caracterizar um negócio independente real. As alternativas A, C e E descrevem características típicas de vínculo W-2, enquanto a D promove informalidade e risco fiscal.',
    options: [
      { id: 'a', option_letter: 'A', text: 'Trabalhar exclusivamente para um único contratante, cumprir ponto eletrônico diário e utilizar apenas equipamentos fornecidos pela empresa.', is_correct: false },
      { id: 'b', option_letter: 'B', text: 'Firmar contrato por escopo de entrega (Scope of Work), manter autonomia sobre método e agenda, utilizar ferramentas próprias e ofertar serviços a múltiplos clientes.', is_correct: true },
      { id: 'c', option_letter: 'C', text: 'Receber salário fixo mensal independente de entrega, participar de planos de benefícios internos da empresa e seguir manual disciplinar de funcionários.', is_correct: false },
      { id: 'd', option_letter: 'D', text: 'Evitar emitir faturas (invoices), receber somente em dinheiro vivo e não formalizar nenhum contrato escrito.', is_correct: false },
      { id: 'e', option_letter: 'E', text: 'Solicitar ao cliente que desconte impostos federais diretamente no contracheque semanal (paystub).', is_correct: false },
    ],
  },
]

export interface OfficialSeedResult {
  coursesCreated: number
  coursesUpdated: number
  modulesSynced: number
  lessonsSynced: number
  errors: string[]
}

export const officialCatalogSeed = {
  async runOfficialCoursesSeed(): Promise<OfficialSeedResult> {
    let coursesCreated = 0
    let coursesUpdated = 0
    let modulesSynced = 0
    let lessonsSynced = 0
    const errors: string[] = []

    const { data: remoteCourses } = await supabase.from('courses').select('*')
    const { data: remoteDisciplines } = await supabase.from('disciplines').select('*')
    const { data: remoteLessons } = await supabase.from('lessons').select('*')

    for (const spec of officialCatalogTrilingual.courses) {
      const specPtTitle = spec.title.pt
      const specDisclaimerPt =
        (spec as { legal_disclaimer?: { pt?: string; en?: string; es?: string } }).legal_disclaimer?.pt || ''
      const specDisclaimerEn =
        (spec as { legal_disclaimer?: { pt?: string; en?: string; es?: string } }).legal_disclaimer?.en || ''
      const specDisclaimerEs =
        (spec as { legal_disclaimer?: { pt?: string; en?: string; es?: string } }).legal_disclaimer?.es || ''

      const matchKeywords =
        spec.slug === 'gestao-hospitalidade'
          ? ['hospitalidade', 'hospitality']
          : ['empreendedorismo para autonomos', 'autonomos nos eua', 'independent contractors']

      const matchedCourse = (remoteCourses || []).find((c: Record<string, unknown>) => {
        if (c.slug && String(c.slug) === spec.slug) return true
        const t = normalizeText(String(c.title || ''))
        return matchKeywords.some((kw) => t.includes(normalizeText(kw)))
      })

      let courseId: string | null = null
      const courseDescription = specDisclaimerPt
        ? `${specPtTitle} — ${spec.total_hours}h (${spec.modules_count} módulos / ${spec.lessons_count} aulas). ${specDisclaimerPt}`
        : `${specPtTitle} — ${spec.total_hours}h (${spec.modules_count} módulos / ${spec.lessons_count} aulas).`

      if (matchedCourse?.id) {
        courseId = String(matchedCourse.id)
        await courseService.updateCourse(courseId, {
          title: specPtTitle,
          description: courseDescription,
          workload_hours: spec.total_hours,
          default_language: 'pt',
          status: 'published',
          drip_enabled: spec.drip_enabled,
          drip_interval_days: spec.drip_interval_days,
          drip_mode: spec.drip_mode as 'weekly_module' | 'per_lesson',
        })
        coursesUpdated++
      } else {
        const created = await courseService.createCourse({
          title: specPtTitle,
          description: courseDescription,
          workload_hours: spec.total_hours,
          default_language: 'pt',
          status: 'published',
          drip_enabled: spec.drip_enabled,
          drip_interval_days: spec.drip_interval_days,
          drip_mode: spec.drip_mode as 'weekly_module' | 'per_lesson',
        })
        if (created.isLive) {
          courseId = created.course.id
          coursesCreated++
        } else {
          errors.push(`Curso "${specPtTitle}": ${created.error || 'Erro ao criar'}`)
          continue
        }
      }

      try {
        await supabase
          .from('courses')
          .update({
            slug: spec.slug,
            title_pt: spec.title.pt,
            title_en: spec.title.en,
            title_es: spec.title.es,
            total_hours: spec.total_hours,
            legal_disclaimer_pt: specDisclaimerPt || null,
            legal_disclaimer_en: specDisclaimerEn || null,
            legal_disclaimer_es: specDisclaimerEs || null,
          })
          .eq('id', courseId)
      } catch {
        // colunas opcionais
      }

      const orderedDisciplineIds: string[] = []

      for (const mod of spec.modules) {
        const modFullTitlePt = `Semana ${mod.week} (${mod.hours}h) — ${mod.title.pt}`
        const modDescription = `Eixo: ${mod.axis.pt} | Carga Horária: ${mod.hours}h${
          specDisclaimerPt ? ` | ${specDisclaimerPt}` : ''
        }`

        let discId: string | null = null
        const matchedDisc = (remoteDisciplines || []).find((d: Record<string, unknown>) => {
          const dTitleNorm = normalizeText(String(d.title || ''))
          return (
            dTitleNorm === normalizeText(modFullTitlePt) ||
            dTitleNorm.includes(normalizeText(mod.title.pt))
          )
        })

        if (matchedDisc?.id) {
          discId = String(matchedDisc.id)
          await curriculumService.updateDiscipline(discId, {
            name: modFullTitlePt,
            description: modDescription,
          })
        } else {
          const createdDisc = await curriculumService.createDiscipline({
            name: modFullTitlePt,
            description: modDescription,
          })
          if (createdDisc.isLive) {
            discId = createdDisc.discipline.id
          } else {
            errors.push(`Módulo "${mod.title.pt}": ${createdDisc.error || 'Erro ao criar'}`)
            continue
          }
        }

        try {
          await supabase
            .from('disciplines')
            .update({
              title_pt: mod.title.pt,
              title_en: mod.title.en,
              title_es: mod.title.es,
              axis: mod.axis.pt,
              axis_pt: mod.axis.pt,
              axis_en: mod.axis.en,
              axis_es: mod.axis.es,
              week_number: mod.week,
              drip_unlock_day_offset: mod.drip_unlock_day_offset,
              hours: mod.hours,
            })
            .eq('id', discId)
        } catch {
          // colunas opcionais
        }

        orderedDisciplineIds.push(discId)
        modulesSynced++

        for (const les of mod.lessons) {
          const lesFullTitlePt = `Aula ${les.code} (${les.hours}h): ${les.title.pt}`
          const isAula11Autonomos =
            spec.slug === 'empreendedorismo-autonomos-eua' && les.code === '1.1'
          const defaultContent = isAula11Autonomos
            ? AULA_1_1_AUTONOMOS_CONTENT
            : `Módulo ${mod.week} (Semana ${mod.week}) • Carga horária: ${les.hours}h • Quantidade obrigatória de slides: 10. ${les.title.pt}.${
                specDisclaimerPt ? ` ${specDisclaimerPt}` : ''
              }`

          const existingLesson = (remoteLessons || []).find(
            (l: Record<string, unknown>) =>
              String(l.discipline_id || '') === discId &&
              (Number(l.sequence_order) === les.order_index || String(l.code || '') === les.code),
          )

          try {
            let savedLessonId: string | null = null
            if (existingLesson?.id) {
              savedLessonId = String(existingLesson.id)
              const existingContent = String(existingLesson.content || existingLesson.content_text || '')
              await lessonService.updateLesson(savedLessonId, {
                course_id: courseId,
                discipline_id: discId,
                title: lesFullTitlePt,
                sequence_order: les.order_index,
                duration_minutes: les.hours * 60,
                slides_count: 10,
                content_text:
                  existingContent.trim().length > 150 && !isAula11Autonomos
                    ? existingContent
                    : defaultContent,
                ...(isAula11Autonomos &&
                (!Array.isArray(existingLesson.useful_links) ||
                  existingLesson.useful_links.length === 0)
                  ? { useful_links: AULA_1_1_AUTONOMOS_LINKS }
                  : {}),
                ...(isAula11Autonomos && !existingLesson.pdf_name
                  ? { pdf_name: 'caderno_tecnico_aula_1_1_hemingway_school.pdf' }
                  : {}),
              })
            } else {
              const createdLesson = await lessonService.createLesson({
                course_id: courseId,
                discipline_id: discId,
                title: lesFullTitlePt,
                sequence_order: les.order_index,
                duration_minutes: les.hours * 60,
                slides_count: 10,
                content_text: defaultContent,
                video_url: '',
                materials: [],
                ...(isAula11Autonomos
                  ? {
                      useful_links: AULA_1_1_AUTONOMOS_LINKS,
                      pdf_name: 'caderno_tecnico_aula_1_1_hemingway_school.pdf',
                    }
                  : {}),
              })
              savedLessonId = createdLesson.id
            }

            try {
              await supabase
                .from('lessons')
                .update({
                  code: les.code,
                  title_pt: les.title.pt,
                  title_en: les.title.en,
                  title_es: les.title.es,
                  hours: les.hours,
                  slides_count: 10,
                })
                .eq('id', savedLessonId)
            } catch {
              // colunas opcionais
            }

            if (isAula11Autonomos && savedLessonId) {
              const existingCount = await assessmentService.countQuestionsByLessonId(savedLessonId)
              if (existingCount === 0) {
                await assessmentService.saveLessonQuizQuestions({
                  lesson_id: savedLessonId,
                  course_id: courseId,
                  discipline_id: discId,
                  lesson_title: lesFullTitlePt,
                  questions: AULA_1_1_AUTONOMOS_QUIZ,
                })
              }
            }
            lessonsSynced++
          } catch (err) {
            errors.push(
              `Aula "${lesFullTitlePt}": ${err instanceof Error ? err.message : 'Erro ao salvar'}`,
            )
          }
        }
      }

      if (orderedDisciplineIds.length > 0) {
        await curriculumService.saveCourseCurriculum(courseId, orderedDisciplineIds)
      }
    }

    return {
      coursesCreated,
      coursesUpdated,
      modulesSynced,
      lessonsSynced,
      errors,
    }
  },
}
