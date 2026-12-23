import { supabase } from '../lib/supabase'
import { courseService } from './courseService'
import { curriculumService } from './curriculumService'
import { lessonService } from './lessonService'

interface SeedLessonSpec {
  seq: number
  title: string
  content: string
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
            content:
              'Módulo 1 (Semana 1) • Carga horária: 3h • Quantidade obrigatória de slides: 10. Diferenças jurídicas e fiscais entre Independent Contractor (1099) e empregado (W-2) e riscos de misclassification. ' +
              LEGAL_DISCLAIMER,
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
            if (existingLesson?.id) {
              await lessonService.updateLesson(String(existingLesson.id), {
                course_id: courseId,
                discipline_id: discId,
                title: les.title,
                sequence_order: les.seq,
                duration_minutes: 180,
                slides_count: 10,
                content_text: les.content,
              })
            } else {
              await lessonService.createLesson({
                course_id: courseId,
                discipline_id: discId,
                title: les.title,
                sequence_order: les.seq,
                duration_minutes: 180,
                slides_count: 10,
                content_text: les.content,
                video_url: '',
                materials: [],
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
