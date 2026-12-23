import { supabase } from '../lib/supabase'
import { courseService } from './courseService'
import { curriculumService } from './curriculumService'
import { lessonService } from './lessonService'
import { assessmentService } from './assessmentService'
import type { AssessmentQuestion, UsefulLink } from '../types'

interface SeedLessonSpec {
  seq: number
  title: string
  content: string
  useful_links?: UsefulLink[]
  pdf_name?: string
  quizQuestions?: AssessmentQuestion[]
}

interface SeedModuleSpec {
  seq: number
  title: string
  description: string
  lessons: SeedLessonSpec[]
}

interface SeedCourseSpec {
  matchKeywords: string[]
  title: string
  description: string
  workload_hours: number
  modules: SeedModuleSpec[]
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

const OFFICIAL_COURSES_SEED: SeedCourseSpec[] = [
  {
    matchKeywords: ['hospitalidade', 'hospitality'],
    title: 'Gestão de Hospitalidade (Hospitality Management)',
    description:
      'Formação prática completa para atuar e crescer no setor de hospitalidade nos Estados Unidos (Restaurantes FOH/BOH, Hotelaria, Segurança Alimentar ServSafe/OSHA, Inglês de Turno, Leis Trabalhistas e Liderança). Carga horária: 60 horas (10 módulos / 20 aulas).',
    workload_hours: 60,
    modules: [
      {
        seq: 1,
        title: 'Semana 1 (6h) — A Engrenagem da Hospitalidade nos EUA',
        description:
          'Eixo: Núcleo Comum | Carga Horária: 6h | Compreensão estrutural da operação americana de restaurantes e hotéis (FOH vs. BOH) e padrões AHLEI/NRAEF.',
        lessons: [
          {
            seq: 1,
            title: 'Aula 1.1 (3h): FOH vs. BOH: Restaurantes e Hotelaria (Referência)',
            content:
              'Módulo 1 (Semana 1) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Compreensão completa da engrenagem FOH (Front of House) e BOH (Back of House) em restaurantes e hotéis nos EUA.',
          },
          {
            seq: 2,
            title:
              'Aula 1.2 (3h): Cultura de Serviço Americana, Padrões AHLEI/NRAEF e Ética Profissional',
            content:
              'Módulo 1 (Semana 1) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Padrões internacionais de hospitalidade AHLEI e NRAEF, pontualidade, apresentação e ética profissional.',
          },
        ],
      },
      {
        seq: 2,
        title: 'Semana 2 (6h) — Segurança Alimentar e Sanitária (Base ServSafe & OSHA)',
        description:
          'Eixo: Técnico | Carga Horária: 6h | Protocolos de higiene, prevenção à contaminação cruzada, Zona de Perigo, alergênicos e normas OSHA.',
        lessons: [
          {
            seq: 1,
            title:
              'Aula 2.1 (3h): Higiene, Contaminação Cruzada e Controle de Temperatura (Zona de Perigo)',
            content:
              'Módulo 2 (Semana 2) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Princípios ServSafe: higienização, prevenção à contaminação cruzada e controle térmico (Temperature Danger Zone).',
          },
          {
            seq: 2,
            title:
              'Aula 2.2 (3h): Segurança no Trabalho (OSHA), Prevenção de Acidentes e Alergias Alimentares',
            content:
              'Módulo 2 (Semana 2) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Normas OSHA para ambientes gastronômicos/hoteleiros, EPIs, prevenção de quedas/queimaduras e protocolo dos 9 alérgenos.',
          },
        ],
      },
      {
        seq: 3,
        title: 'Semana 3 (6h) — Operações de Salão e Atendimento (FOH — Gastronomia)',
        description:
          'Eixo: Técnico | Carga Horária: 6h | Fluxo de atendimento do salão (Host, Busser, Food Runner, Server, Bartender), POS, Upselling e gestão de Tips.',
        lessons: [
          {
            seq: 1,
            title: 'Aula 3.1 (3h): Jornada do Cliente: Host, Busser, Food Runner e Table Turnover',
            content:
              'Módulo 3 (Semana 3) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Papéis operacionais de entrada e suporte no salão, acolhimento, giro de mesa (table turnover) e entrega de pratos.',
          },
          {
            seq: 2,
            title: 'Aula 3.2 (3h): Excelência como Server e Bartender: Upselling, POS e Gestão de Tips',
            content:
              'Módulo 3 (Semana 3) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Técnicas de venda consultiva (upselling), operação de sistemas POS e regras de gorjetas e tip-out.',
          },
        ],
      },
      {
        seq: 4,
        title: 'Semana 4 (6h) — Bastidores da Cozinha (BOH — Gastronomia)',
        description:
          'Eixo: Técnico | Carga Horária: 6h | Operação de cozinha profissional (Dish Pit, Prep Cook, Line Cook, The Pass), Mise en Place e controle de desperdício.',
        lessons: [
          {
            seq: 1,
            title:
              'Aula 4.1 (3h): Dish Pit e Prep Cook: Mise en Place, Etiquetagem e Padrão de Cortes',
            content:
              'Módulo 4 (Semana 4) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Organização do Dish Pit, preparação antecipada (Mise en Place), etiquetas FIFO/validade e padronização de insumos.',
          },
          {
            seq: 2,
            title:
              'Aula 4.2 (3h): Line Cook e The Pass: Ritmo sob Pressão (Rush) e Controle de Desperdício',
            content:
              'Módulo 4 (Semana 4) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Estações de cocção (Grill, Sauté, Fry, Pantry), expedição em The Pass e redução de desperdício durante o Rush.',
          },
        ],
      },
      {
        seq: 5,
        title: 'Semana 5 (6h) — Hotelaria: Recepção e Experiência do Hóspede (FOH)',
        description:
          'Eixo: Técnico | Carga Horária: 6h | Rotinas de Front Desk, Check-in/Check-out, Bellhop, sistemas PMS, Service Recovery e atendimento VIP.',
        lessons: [
          {
            seq: 1,
            title: 'Aula 5.1 (3h): Front Desk, Check-in/Check-out, Bellhop e Sistemas PMS',
            content:
              'Módulo 5 (Semana 5) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Fluxo de recepção hoteleira, procedimentos de Check-in/Check-out, bagageiro (Bellhop) e operação de PMS.',
          },
          {
            seq: 2,
            title:
              'Aula 5.2 (3h): Gestão de Reclamações, Service Recovery e Atendimento a Hóspedes VIP',
            content:
              'Módulo 5 (Semana 5) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Técnicas de recuperação de serviço (Service Recovery), escuta ativa, solução imediata e hospitalidade VIP.',
          },
        ],
      },
      {
        seq: 6,
        title: 'Semana 6 (6h) — Hotelaria: Governança e Operação de Andares (BOH)',
        description:
          'Eixo: Técnico | Carga Horária: 6h | Padrões de Room Attendant e Houseperson, status VD -> VR, lavanderia, enxoval e manutenção preventiva.',
        lessons: [
          {
            seq: 1,
            title:
              'Aula 6.1 (3h): Room Attendant e Houseperson: Inspeção, Padrão de 12–16 Quartos e Status VD -> VR',
            content:
              'Módulo 6 (Semana 6) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Rotina de governança hoteleira, produtividade de 12 a 16 quartos/turno, protocolo DND e transição VD -> VR.',
          },
          {
            seq: 2,
            title:
              'Aula 6.2 (3h): Lavanderia, Controle de Enxoval, Produtos Químicos e Manutenção Preventiva',
            content:
              'Módulo 6 (Semana 6) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Logística de enxoval, diluição segura de químicos (SDS/OSHA), lavanderia e reporte de manutenção preventiva.',
          },
        ],
      },
      {
        seq: 7,
        title: 'Semana 7 (6h) — Comunicação de Turno e Inglês Funcional Aplicado',
        description:
          'Eixo: Técnico | Carga Horária: 6h | Jargões de sobrevivência sob pressão, comunicação interdepartamental e simulações práticas (Role-Play).',
        lessons: [
          {
            seq: 1,
            title:
              'Aula 7.1 (3h): Jargões de Sobrevivência sob Pressão e Comunicação Interdepartamental',
            content:
              'Módulo 7 (Semana 7) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Comandos essenciais de turno (Behind!, Corner!, 86, On the fly, In the weeds) e alinhamento FOH-BOH.',
          },
          {
            seq: 2,
            title:
              'Aula 7.2 (3h): Simulações Práticas (Role-Play): Atendimento, Telefone, E-mails e Relatórios de Turno',
            content:
              'Módulo 7 (Semana 7) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Prática guiada de diálogos reais de atendimento, telefone, registros por e-mail e handover de turno.',
          },
        ],
      },
      {
        seq: 8,
        title: 'Semana 8 (6h) — Leis Trabalhistas, Remuneração e Direitos nos EUA',
        description:
          'Eixo: Núcleo Comum | Carga Horária: 6h | Hourly Wage, Overtime, Tips/Tip-out, Payroll, formulários W-2 / I-9 e postura corporativa bicultural.',
        lessons: [
          {
            seq: 1,
            title: 'Aula 8.1 (3h): Hourly Wage, Overtime, Tips/Tip-out, Payroll e Formulários (W-2 / I-9)',
            content:
              'Módulo 8 (Semana 8) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Estrutura de remuneração por hora nos EUA, horas extras (Overtime), folha de pagamento e documentação W-2 e I-9.',
          },
          {
            seq: 2,
            title:
              'Aula 8.2 (3h): Direitos no Ambiente de Trabalho, Respeito Bicultural e Postura Corporativa',
            content:
              'Módulo 8 (Semana 8) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Direitos trabalhistas fundamentais (FLSA), prevenção a assédio/discriminação e comunicação respeitosa.',
          },
        ],
      },
      {
        seq: 9,
        title: 'Semana 9 (6h) — Progressão de Carreira e Liderança de Turno',
        description:
          'Eixo: Núcleo Comum | Carga Horária: 6h | Plano de Cross-Training (30–45 dias), transição para Shift Leader, escalas e indicadores operacionais.',
        lessons: [
          {
            seq: 1,
            title:
              'Aula 9.1 (3h): Plano de Cross-Training (30–45 dias) e Transição de Entry-Level para Shift Leader',
            content:
              'Módulo 9 (Semana 9) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Estratégia prática de treinamento cruzado em 30–45 dias para conquistar promoções internas e liderança de turno.',
          },
          {
            seq: 2,
            title:
              'Aula 9.2 (3h): Gestão de Escalas, Abertura/Fechamento de Turno e Indicadores Operacionais',
            content:
              'Módulo 9 (Semana 9) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Checklists de abertura e fechamento, montagem de escalas e acompanhamento de KPIs operacionais.',
          },
        ],
      },
      {
        seq: 10,
        title: 'Semana 10 (6h) — Empregabilidade nos EUA e Portfólio Prático',
        description:
          'Eixo: Núcleo Comum | Carga Horária: 6h | Resume americano, LinkedIn, entrevistas em inglês, portfólio profissional e ética em certificações.',
        lessons: [
          {
            seq: 1,
            title: 'Aula 10.1 (3h): Resume Americano, LinkedIn e Preparação para Entrevistas em Inglês',
            content:
              'Módulo 10 (Semana 10) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Estruturação de currículo no padrão dos EUA (Resume), otimização de LinkedIn e simulação de entrevistas.',
          },
          {
            seq: 2,
            title:
              'Aula 10.2 (3h): Entrega do Portfólio Profissional Prático e Orientação Ética sobre Certificações',
            content:
              'Módulo 10 (Semana 10) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Consolidação do portfólio profissional e orientações sobre certificações oficiais (ServSafe, TIPS, AHLEI).',
          },
        ],
      },
    ],
  },
  {
    matchKeywords: ['empreendedorismo para autônomos', 'empreendedorismo para autonomos'],
    title: 'Empreendedorismo para Autônomos nos EUA (Compliance, Fiscal e Operação)',
    description:
      'Formação prática de 60 horas (10 módulos / 20 aulas) para autônomos e prestadores de serviço nos Estados Unidos: enquadramento legal (1099/LLC), IRS, impostos trimestrais, deduções, licenças, Sales Tax, contratos, seguros (COI), subcontratação/OSHA e governança. ' +
      LEGAL_DISCLAIMER,
    workload_hours: 60,
    modules: [
      {
        seq: 1,
        title: 'Semana 1 (6h) — Enquadramento Legal: Sole Proprietor, LLC e Independent Contractor',
        description: 'Eixo: Núcleo Legal | Carga Horária: 6h | ' + LEGAL_DISCLAIMER,
        lessons: [
          {
            seq: 1,
            title: 'Aula 1.1 (3h): Autônomo (1099) vs. Empregado (W-2): Riscos de Misclassification',
            content: AULA_1_1_AUTONOMOS_CONTENT,
            useful_links: AULA_1_1_AUTONOMOS_LINKS,
            pdf_name: 'caderno_tecnico_aula_1_1_hemingway_school.pdf',
            quizQuestions: AULA_1_1_AUTONOMOS_QUIZ,
          },
          {
            seq: 2,
            title: 'Aula 1.2 (3h): Sole Proprietorship, Single-Member LLC, EIN e Registered Agent',
            content:
              'Módulo 1 (Semana 1) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Estruturação inicial de negócio nos EUA, obtenção de EIN no IRS e papel do Registered Agent. ' +
              LEGAL_DISCLAIMER,
          },
        ],
      },
      {
        seq: 2,
        title: 'Semana 2 (6h) — Tributação Federal do Autônomo (IRS na Prática)',
        description: 'Eixo: Fiscal / IRS | Carga Horária: 6h | ' + LEGAL_DISCLAIMER,
        lessons: [
          {
            seq: 1,
            title: 'Aula 2.1 (3h): Form 1040, Schedule C e Receitas Reportadas em 1099-NEC / 1099-K',
            content:
              'Módulo 2 (Semana 2) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Declaração anual federal do autônomo, apuração de lucro no Schedule C e conciliação de formulários 1099-NEC e 1099-K. ' +
              LEGAL_DISCLAIMER,
          },
          {
            seq: 2,
            title: 'Aula 2.2 (3h): Self-Employment Tax (Schedule SE), Social Security, Medicare e QBID',
            content:
              'Módulo 2 (Semana 2) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Cálculo do Self-Employment Tax (15,3%), contribuições previdenciárias e dedução Qualified Business Income (QBID). ' +
              LEGAL_DISCLAIMER,
          },
        ],
      },
      {
        seq: 3,
        title: 'Semana 3 (6h) — Fluxo de Caixa Fiscal e Impostos Trimestrais',
        description: 'Eixo: Fiscal / IRS | Carga Horária: 6h | ' + LEGAL_DISCLAIMER,
        lessons: [
          {
            seq: 1,
            title: 'Aula 3.1 (3h): Quarterly Estimated Taxes (Form 1040-ES), Prazos e Safe Harbor',
            content:
              'Módulo 3 (Semana 3) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Calendário de pagamentos trimestrais ao IRS (Form 1040-ES) e regras de proteção Safe Harbor. ' +
              LEGAL_DISCLAIMER,
          },
          {
            seq: 2,
            title: 'Aula 3.2 (3h): Separação Patrimonial (Conta Business), Retenção e Prevenção de Multas',
            content:
              'Módulo 3 (Semana 3) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Boas práticas de conta bancária empresarial, reserva fiscal por recebimento e prevenção de penalidades. ' +
              LEGAL_DISCLAIMER,
          },
        ],
      },
      {
        seq: 4,
        title: 'Semana 4 (6h) — Deduções Legais, Contabilidade e Auditoria',
        description: 'Eixo: Contábil | Carga Horária: 6h | ' + LEGAL_DISCLAIMER,
        lessons: [
          {
            seq: 1,
            title: 'Aula 4.1 (3h): Despesas Dedutíveis (Home Office, Veículo, Equipamentos, Meals)',
            content:
              'Módulo 4 (Semana 4) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Critérios de dedutibilidade (ordinary and necessary), milhagem padrão vs. despesas reais, home office e refeições de negócios. ' +
              LEGAL_DISCLAIMER,
          },
          {
            seq: 2,
            title: 'Aula 4.2 (3h): Livro-Caixa, Recibos, 1099 de Subcontratados e Preparação para Audit',
            content:
              'Módulo 4 (Semana 4) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Organização documental contínua, emissão de 1099-NEC para subcontratados e prontidão para auditorias do IRS. ' +
              LEGAL_DISCLAIMER,
          },
        ],
      },
      {
        seq: 5,
        title: 'Semana 5 (6h) — Licenças, Zoning e Conformidade Estadual/Municipal',
        description: 'Eixo: Regulatório | Carga Horária: 6h | ' + LEGAL_DISCLAIMER,
        lessons: [
          {
            seq: 1,
            title: 'Aula 5.1 (3h): Business License, DBA (Fictitious Name) e Local Business Tax Receipt',
            content:
              'Módulo 5 (Semana 5) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Licenciamento municipal e de condado, registro de nome fantasia (DBA) e regras de zoneamento (Zoning). ' +
              LEGAL_DISCLAIMER,
          },
          {
            seq: 2,
            title: 'Aula 5.2 (3h): Regras Estaduais, Annual Reports e Mudanças de Endereço/Atividade',
            content:
              'Módulo 5 (Semana 5) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Manutenção de Good Standing estadual, entrega de Annual Reports e atualização cadastral de endereço e CNAE/NAICS. ' +
              LEGAL_DISCLAIMER,
          },
        ],
      },
      {
        seq: 6,
        title: 'Semana 6 (6h) — Sales Tax, Use Tax e Obrigações por Setor',
        description: 'Eixo: Fiscal Estadual | Carga Horária: 6h | ' + LEGAL_DISCLAIMER,
        lessons: [
          {
            seq: 1,
            title: 'Aula 6.1 (3h): Quando Cobrar Sales Tax vs. Serviço Isento e Nexus Estadual',
            content:
              'Módulo 6 (Semana 6) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Diferenciação entre serviços tributáveis e isentos, nexus físico e econômico e alíquotas estaduais/locais. ' +
              LEGAL_DISCLAIMER,
          },
          {
            seq: 2,
            title:
              'Aula 6.2 (3h): Use Tax, Certificados de Isenção e Vigilância Sanitária/Técnica Aplicada',
            content:
              'Módulo 6 (Semana 6) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Apuração de Use Tax, uso correto de Resale/Exemption Certificates e exigências sanitárias/técnicas setoriais. ' +
              LEGAL_DISCLAIMER,
          },
        ],
      },
      {
        seq: 7,
        title: 'Semana 7 (6h) — Contratos, Cobrança e Proteção contra Inadimplência',
        description: 'Eixo: Jurídico Operacional | Carga Horária: 6h | ' + LEGAL_DISCLAIMER,
        lessons: [
          {
            seq: 1,
            title: 'Aula 7.1 (3h): Scope of Work, MSA, Change Orders, W-9 e Termos de Pagamento',
            content:
              'Módulo 7 (Semana 7) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Cláusulas essenciais de prestação de serviço nos EUA, aditivos de escopo (Change Orders) e entrega de formulário W-9. ' +
              LEGAL_DISCLAIMER,
          },
          {
            seq: 2,
            title: 'Aula 7.2 (3h): Invoices, Deposits, Late Fees, Lien Rights e Resolução de Disputas',
            content:
              'Módulo 7 (Semana 7) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Faturamento profissional, sinal contratual, juros por atraso, direitos de retenção (Lien Rights) e Small Claims Court. ' +
              LEGAL_DISCLAIMER,
          },
        ],
      },
      {
        seq: 8,
        title: 'Semana 8 (6h) — Seguros Empresariais e Gestão de Riscos (COI)',
        description: 'Eixo: Risco e Seguros | Carga Horária: 6h | ' + LEGAL_DISCLAIMER,
        lessons: [
          {
            seq: 1,
            title:
              "Aula 8.1 (3h): General Liability Insurance, Workers' Comp (Isenções/Regras) e Bonding",
            content:
              "Módulo 8 (Semana 8) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Coberturas de responsabilidade civil, regras estaduais de Workers' Compensation e fiança (Surety Bond). " +
              LEGAL_DISCLAIMER,
          },
          {
            seq: 2,
            title: 'Aula 8.2 (3h): Emissão de Certificate of Insurance (COI), Additional Insured e Sinistros',
            content:
              'Módulo 8 (Semana 8) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Como emitir e validar COI para clientes corporativos, cláusula de Additional Insured e gestão de sinistros. ' +
              LEGAL_DISCLAIMER,
          },
        ],
      },
      {
        seq: 9,
        title: 'Semana 9 (6h) — Contratação de Ajudantes, Subcontractors e OSHA',
        description: 'Eixo: Trabalhista / SST | Carga Horária: 6h | ' + LEGAL_DISCLAIMER,
        lessons: [
          {
            seq: 1,
            title: 'Aula 9.1 (3h): 1099 Subcontractor vs. W-2 Employee: Critérios de Controle e Risco',
            content:
              'Módulo 9 (Semana 9) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Testes comportamental, financeiro e contratual ao contratar ajudantes sem gerar passivo trabalhista. ' +
              LEGAL_DISCLAIMER,
          },
          {
            seq: 2,
            title: 'Aula 9.2 (3h): OSHA para Autônomos, EPIs, SDS de Químicos e Prevenção de Acidentes',
            content:
              'Módulo 9 (Semana 9) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Normas práticas da OSHA, uso obrigatório de EPIs, fichas de segurança química (SDS) e prevenção de acidentes. ' +
              LEGAL_DISCLAIMER,
          },
        ],
      },
      {
        seq: 10,
        title: 'Semana 10 (6h) — Governança, Atualizações Normativas e Plano de 90 Dias',
        description: 'Eixo: Governança | Carga Horária: 6h | ' + LEGAL_DISCLAIMER,
        lessons: [
          {
            seq: 1,
            title:
              'Aula 10.1 (3h): Registro Corporativo, FinCEN / BOI (Regras Vigentes e Alertas de Fraude)',
            content:
              'Módulo 10 (Semana 10) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Obrigações societárias vigentes, status regulatório de BOI/FinCEN e identificação de golpes contra empresas. ' +
              LEGAL_DISCLAIMER,
          },
          {
            seq: 2,
            title: 'Aula 10.2 (3h): Rotina Mensal de Compliance, Contador/CPA e Checklist de 90 Dias',
            content:
              'Módulo 10 (Semana 10) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Plano de ação de 90 dias, rotina mensal de conformidade fiscal e alinhamento eficiente com CPA/advogado. ' +
              LEGAL_DISCLAIMER,
          },
        ],
      },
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

    const { data: remoteCourses } = await supabase.from('courses').select('id, title')
    const { data: remoteDisciplines } = await supabase.from('disciplines').select('id, title')
    const { data: remoteLessons } = await supabase
      .from('lessons')
      .select('id, title, discipline_id, sequence_order')

    for (const spec of OFFICIAL_COURSES_SEED) {
      let courseId: string | null = null

      const matchedCourse = (remoteCourses || []).find((c: Record<string, unknown>) => {
        const t = String(c.title || '').toLowerCase()
        return spec.matchKeywords.some((kw) => t.includes(kw))
      })

      if (matchedCourse?.id) {
        courseId = String(matchedCourse.id)
        await courseService.updateCourse(courseId, {
          title: spec.title,
          description: spec.description,
          workload_hours: spec.workload_hours,
          default_language: 'pt',
          status: 'published',
        })
        coursesUpdated++
      } else {
        const created = await courseService.createCourse({
          title: spec.title,
          description: spec.description,
          workload_hours: spec.workload_hours,
          default_language: 'pt',
          status: 'published',
        })
        if (created.isLive) {
          courseId = created.course.id
          coursesCreated++
        } else {
          errors.push(`Curso "${spec.title}": ${created.error || 'Erro ao criar'}`)
          continue
        }
      }

      const orderedDisciplineIds: string[] = []

      for (const mod of spec.modules) {
        let discId: string | null = null
        const matchedDisc = (remoteDisciplines || []).find(
          (d: Record<string, unknown>) =>
            String(d.title || '').trim().toLowerCase() === mod.title.trim().toLowerCase(),
        )

        if (matchedDisc?.id) {
          discId = String(matchedDisc.id)
          await curriculumService.updateDiscipline(discId, {
            name: mod.title,
            description: mod.description,
          })
        } else {
          const createdDisc = await curriculumService.createDiscipline({
            name: mod.title,
            description: mod.description,
          })
          if (createdDisc.isLive) {
            discId = createdDisc.discipline.id
          } else {
            errors.push(`Módulo "${mod.title}": ${createdDisc.error || 'Erro ao criar'}`)
            continue
          }
        }

        orderedDisciplineIds.push(discId)
        modulesSynced++

        for (const les of mod.lessons) {
          const existingLesson = (remoteLessons || []).find(
            (l: Record<string, unknown>) =>
              String(l.discipline_id || '') === discId &&
              Number(l.sequence_order) === les.seq,
          )

          try {
            let savedLessonId: string | null = null
            if (existingLesson?.id) {
              savedLessonId = String(existingLesson.id)
              await lessonService.updateLesson(savedLessonId, {
                course_id: courseId,
                discipline_id: discId,
                title: les.title,
                sequence_order: les.seq,
                duration_minutes: 180,
                slides_count: 10,
                content_text: les.content,
                ...(les.useful_links ? { useful_links: les.useful_links } : {}),
                ...(les.pdf_name ? { pdf_name: les.pdf_name } : {}),
              })
            } else {
              const createdLesson = await lessonService.createLesson({
                course_id: courseId,
                discipline_id: discId,
                title: les.title,
                sequence_order: les.seq,
                duration_minutes: 180,
                slides_count: 10,
                content_text: les.content,
                video_url: '',
                materials: [],
                ...(les.useful_links ? { useful_links: les.useful_links } : {}),
                ...(les.pdf_name ? { pdf_name: les.pdf_name } : {}),
              })
              savedLessonId = createdLesson.id
            }

            if (savedLessonId && les.quizQuestions && les.quizQuestions.length > 0) {
              await assessmentService.saveLessonQuizQuestions({
                lesson_id: savedLessonId,
                course_id: courseId,
                discipline_id: discId,
                lesson_title: les.title,
                questions: les.quizQuestions,
              })
            }
            lessonsSynced++
          } catch (err) {
            errors.push(
              `Aula "${les.title}": ${err instanceof Error ? err.message : 'Erro ao salvar'}`,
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
