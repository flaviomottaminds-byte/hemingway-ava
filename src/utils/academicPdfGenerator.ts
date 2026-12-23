import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import QRCode from 'qrcode'
import { INSTITUTION_CONFIG } from '../config/institutionConfig'
import type { CourseLanguage } from '../types'
import type {
  AcademicTranscriptRecord,
  CourseCurriculumOverview,
  ModuleProgressStatus,
} from '../services/academicTranscriptService'

const PDF_LABELS: Record<
  CourseLanguage,
  {
    curriculumTitle: string
    transcriptTitle: string
    statusOngoing: string
    statusCompleted: string
    studentBlock: string
    name: string
    internalId: string
    email: string
    course: string
    enrolledAt: string
    issuedAt: string
    languageLabel: string
    colWeekCode: string
    colModule: string
    colAxis: string
    colHours: string
    colGrade: string
    colStatus: string
    modCompleted: string
    modOngoing: string
    modNotStarted: string
    synthesisTitle: string
    totalHours: string
    completedHours: string
    remainingHours: string
    averageGrade: string
    completionPercent: string
    passingCriteria: string
    lessonBreakdown: string
    verificationLabel: string
    verificationUrlLabel: string
    gradeRuleNote: string
    vocationalNote: string
    syllabusNote: string
  }
> = {
  pt: {
    curriculumTitle: 'GRADE CURRICULAR & EMENTÁRIO OFICIAL',
    transcriptTitle: 'HISTÓRICO ESCOLAR / ACADEMIC TRANSCRIPT',
    statusOngoing: 'SITUAÇÃO: CURSANDO (HISTÓRICO PARCIAL)',
    statusCompleted: 'SITUAÇÃO: CONCLUÍDO (HISTÓRICO COMPLETO)',
    studentBlock: 'IDENTIFICAÇÃO DO ALUNO',
    name: 'Nome Completo',
    internalId: 'Matrícula / ID',
    email: 'E-mail',
    course: 'Curso',
    enrolledAt: 'Data da Matrícula',
    issuedAt: 'Emissão',
    languageLabel: 'Idioma',
    colWeekCode: 'Cód.',
    colModule: 'Disciplina (Módulo)',
    colAxis: 'Eixo',
    colHours: 'CH',
    colGrade: 'Nota',
    colStatus: 'Status',
    modCompleted: 'Concluída',
    modOngoing: 'Em andamento',
    modNotStarted: 'A cursar',
    synthesisTitle: 'SÍNTESE ACADÊMICA',
    totalHours: 'Carga Horária Total',
    completedHours: 'CH Integralizada',
    remainingHours: 'CH Restante',
    averageGrade: 'Média Geral',
    completionPercent: 'Percentual Concluído',
    passingCriteria: 'Nota Mínima Aprovação',
    lessonBreakdown: 'Detalhamento por Aula',
    verificationLabel: 'Código de Verificação',
    verificationUrlLabel: 'Validação Online',
    gradeRuleNote:
      'Regra de cálculo: Nota da aula = maior nota obtida nas tentativas do quiz; Nota do módulo = média aritmética das aulas avaliadas.',
    vocationalNote:
      'Histórico vocacional emitido pela Hemingway School. Para fins de aproveitamento acadêmico externo ou licenciamento estadual/profissional, verifique as exigências do órgão ou instituição receptora.',
    syllabusNote: 'Documento informativo de matriz curricular (sem registros individuais de notas).',
  },
  en: {
    curriculumTitle: 'OFFICIAL CURRICULUM & SYLLABUS',
    transcriptTitle: 'OFFICIAL ACADEMIC TRANSCRIPT',
    statusOngoing: 'STATUS: IN PROGRESS (PARTIAL TRANSCRIPT)',
    statusCompleted: 'STATUS: COMPLETED (FULL TRANSCRIPT)',
    studentBlock: 'STUDENT IDENTIFICATION',
    name: 'Full Name',
    internalId: 'Student ID',
    email: 'Email',
    course: 'Program / Course',
    enrolledAt: 'Enrollment Date',
    issuedAt: 'Issued On',
    languageLabel: 'Language',
    colWeekCode: 'Code',
    colModule: 'Course Module / Subject',
    colAxis: 'Track',
    colHours: 'Hours',
    colGrade: 'Grade',
    colStatus: 'Status',
    modCompleted: 'Completed',
    modOngoing: 'In Progress',
    modNotStarted: 'Pending',
    synthesisTitle: 'ACADEMIC SUMMARY',
    totalHours: 'Total Program Hours',
    completedHours: 'Completed Hours',
    remainingHours: 'Remaining Hours',
    averageGrade: 'Cumulative Average',
    completionPercent: 'Completion Rate',
    passingCriteria: 'Minimum Passing Grade',
    lessonBreakdown: 'Lesson-by-Lesson Breakdown',
    verificationLabel: 'Verification Code',
    verificationUrlLabel: 'Online Verification',
    gradeRuleNote:
      'Grading rule: Lesson grade = highest score across quiz attempts; Module grade = arithmetic mean of evaluated lessons.',
    vocationalNote:
      'Vocational academic transcript issued by Hemingway School. For external academic credit transfer or state/professional licensing, verify the requirements of the receiving institution or board.',
    syllabusNote: 'Official curriculum overview document (excludes individual grade records).',
  },
  es: {
    curriculumTitle: 'PLAN DE ESTUDIOS OFICIAL',
    transcriptTitle: 'EXPEDIENTE ACADÉMICO / HISTORIAL',
    statusOngoing: 'SITUACIÓN: CURSANDO (EXPEDIENTE PARCIAL)',
    statusCompleted: 'SITUACIÓN: CONCLUIDO (EXPEDIENTE COMPLETO)',
    studentBlock: 'IDENTIFICACIÓN DEL ESTUDIANTE',
    name: 'Nombre Completo',
    internalId: 'Matrícula / ID',
    email: 'Correo Electrónico',
    course: 'Curso',
    enrolledAt: 'Fecha de Matrícula',
    issuedAt: 'Fecha de Emisión',
    languageLabel: 'Idioma',
    colWeekCode: 'Cód.',
    colModule: 'Asignatura (Módulo)',
    colAxis: 'Eje',
    colHours: 'Horas',
    colGrade: 'Nota',
    colStatus: 'Estado',
    modCompleted: 'Concluida',
    modOngoing: 'En curso',
    modNotStarted: 'Por cursar',
    synthesisTitle: 'SÍNTESIS ACADÉMICA',
    totalHours: 'Carga Horaria Total',
    completedHours: 'Horas Completadas',
    remainingHours: 'Horas Restantes',
    averageGrade: 'Promedio General',
    completionPercent: 'Porcentaje de Avance',
    passingCriteria: 'Nota Mínima Aprobación',
    lessonBreakdown: 'Detalle por Lección',
    verificationLabel: 'Código de Verificación',
    verificationUrlLabel: 'Validación en Línea',
    gradeRuleNote:
      'Regla de cálculo: Nota de lección = mayor puntaje en intentos del cuestionario; Nota del módulo = promedio aritmético de lecciones evaluadas.',
    vocationalNote:
      'Historial vocacional emitido por Hemingway School. Para fines de convalidación académica externa o licenciamiento estatal/profesional, verifique los requisitos del organismo receptor.',
    syllabusNote: 'Documento informativo del plan de estudios (sin registros de calificaciones).',
  },
}

function formatModuleStatus(status: ModuleProgressStatus, lang: CourseLanguage): string {
  const L = PDF_LABELS[lang]
  if (status === 'concluida') return L.modCompleted
  if (status === 'em_andamento') return L.modOngoing
  return L.modNotStarted
}

function drawHeader(doc: jsPDF, subtitle: string) {
  doc.setFillColor(15, 27, 47) // #0F1B2F
  doc.rect(0, 0, 210, 28, 'F')
  doc.setFillColor(197, 158, 93) // #C59E5D
  doc.rect(0, 28, 210, 1.5, 'F')

  doc.setTextColor(250, 248, 242)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(INSTITUTION_CONFIG.schoolName.toUpperCase(), 14, 13)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(234, 219, 190)
  doc.text(`${INSTITUTION_CONFIG.website}  |  ${INSTITUTION_CONFIG.address}`, 14, 19)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(197, 158, 93)
  doc.text(subtitle, 14, 24.5)
}

export function generateCurriculumPdf(
  overview: CourseCurriculumOverview,
  language: CourseLanguage = 'pt',
) {
  const L = PDF_LABELS[language]
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  drawHeader(doc, L.curriculumTitle)

  doc.setTextColor(15, 27, 47)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text(overview.course.title, 14, 38, { maxWidth: 182 })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(71, 85, 105)
  doc.text(
    `${L.totalHours}: ${overview.declaredTotalHours}h   |   Módulos: ${overview.totalModules}   |   Aulas: ${overview.totalLessons}   |   ${L.passingCriteria}: ${overview.passingGradePercent}%`,
    14,
    47,
  )

  const rows: string[][] = []
  for (const mod of overview.modules) {
    rows.push([mod.code, mod.title, mod.axis, `${mod.declaredHours}h`, `${mod.lessonsCount}`])
    for (const les of mod.lessons) {
      rows.push([`  ${les.code}`, `    • ${les.title}`, '-', `${les.hours}h`, `${les.slidesCount} slides`])
    }
  }

  autoTable(doc, {
    startY: 52,
    head: [[L.colWeekCode, L.colModule, L.colAxis, L.colHours, 'Aulas / Slides']],
    body: rows,
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [15, 27, 47], textColor: [250, 248, 242], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 248, 242] },
    columnStyles: {
      0: { cellWidth: 16 },
      1: { cellWidth: 96 },
      2: { cellWidth: 32 },
      3: { cellWidth: 16, halign: 'center' },
      4: { cellWidth: 22, halign: 'center' },
    },
    didDrawPage: () => {
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text(L.syllabusNote, 14, 288)
    },
  })

  const safeSlug = overview.course.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)
  doc.save(`grade-curricular-${safeSlug}.pdf`)
}

export async function generateTranscriptPdf(record: AcademicTranscriptRecord) {
  const lang = record.language || 'pt'
  const L = PDF_LABELS[lang]
  const snap = record.snapshot_json
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  drawHeader(doc, L.transcriptTitle)

  // Faixa de Situação
  const isCompleted = record.transcript_status === 'concluido'
  doc.setFillColor(isCompleted ? 16 : 245, isCompleted ? 185 : 158, isCompleted ? 129 : 11)
  doc.roundedRect(14, 33, 182, 9, 2, 2, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.text(isCompleted ? L.statusCompleted : L.statusOngoing, 105, 39, { align: 'center' })

  // Bloco de identificação do aluno
  doc.setDrawColor(203, 213, 225)
  doc.setFillColor(248, 250, 252)
  doc.roundedRect(14, 45, 182, 28, 2, 2, 'FD')

  doc.setTextColor(15, 27, 47)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.text(L.studentBlock, 18, 50.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.text(`${L.name}: ${snap.student_name}`, 18, 56)
  doc.text(`${L.internalId}: ${snap.student_internal_id}`, 125, 56)
  doc.text(`${L.email}: ${snap.student_email || '-'}`, 18, 61)
  doc.text(`${L.issuedAt}: ${new Date(record.issued_at).toLocaleString()}`, 125, 61)
  doc.text(`${L.course}: ${snap.course_title}`, 18, 66.5, { maxWidth: 135 })
  doc.text(`${L.languageLabel}: ${lang.toUpperCase()}`, 160, 66.5)

  // Tabela principal de disciplinas
  const bodyRows: string[][] = []
  for (const mod of snap.modules) {
    bodyRows.push([
      mod.code,
      mod.title,
      mod.axis,
      `${mod.hours}h`,
      mod.average_grade_percent !== null ? `${mod.average_grade_percent}%` : '—',
      formatModuleStatus(mod.status, lang),
    ])
    if (snap.include_lesson_details && Array.isArray(mod.lessons)) {
      for (const les of mod.lessons) {
        bodyRows.push([
          `  ${les.code}`,
          `    • ${les.title}`,
          '-',
          `${les.hours}h`,
          les.grade_percent !== null ? `${les.grade_percent}%` : '—',
          les.completed ? L.modCompleted : L.modNotStarted,
        ])
      }
    }
  }

  autoTable(doc, {
    startY: 77,
    head: [[L.colWeekCode, L.colModule, L.colAxis, L.colHours, L.colGrade, L.colStatus]],
    body: bodyRows,
    styles: { fontSize: 7.8, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [15, 27, 47], textColor: [250, 248, 242], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 248, 242] },
    columnStyles: {
      0: { cellWidth: 15 },
      1: { cellWidth: 78 },
      2: { cellWidth: 28 },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 29, halign: 'center' },
    },
  })

  const finalY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 180) + 6
  const needsNewPage = finalY > 235
  if (needsNewPage) doc.addPage()
  const boxY = needsNewPage ? 20 : finalY

  // Quadro de Síntese Acadêmica
  doc.setDrawColor(197, 158, 93)
  doc.setFillColor(250, 248, 242)
  doc.roundedRect(14, boxY, 130, 32, 2, 2, 'FD')

  doc.setTextColor(15, 27, 47)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.text(L.synthesisTitle, 18, boxY + 6)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  const remaining = Math.max(0, record.total_hours - record.completed_hours)
  doc.text(`${L.totalHours}: ${record.total_hours}h`, 18, boxY + 12)
  doc.text(`${L.completedHours}: ${record.completed_hours}h`, 80, boxY + 12)
  doc.text(`${L.remainingHours}: ${remaining}h`, 18, boxY + 18)
  doc.text(`${L.completionPercent}: ${record.progress_percent}%`, 80, boxY + 18)
  doc.text(
    `${L.averageGrade}: ${record.average_grade !== null ? `${record.average_grade}%` : '—'}`,
    18,
    boxY + 24,
  )
  doc.text(`${L.passingCriteria}: ${snap.passing_grade_percent}%`, 80, boxY + 24)

  // QR Code de validação
  const validateUrl = `${window.location.origin}/validar-historico/${record.verification_code}`
  try {
    const qrDataUrl = await QRCode.toDataURL(validateUrl, { width: 140, margin: 1 })
    doc.addImage(qrDataUrl, 'PNG', 156, boxY + 1, 30, 30)
  } catch {
    // ignore qr failure
  }

  // Assinatura e Rodapé
  const sigY = boxY + 42
  doc.setDrawColor(100, 116, 139)
  doc.line(14, sigY, 96, sigY)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(15, 27, 47)
  doc.text(INSTITUTION_CONFIG.signatureName, 14, sigY + 4.5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(71, 85, 105)
  doc.text(INSTITUTION_CONFIG.signatureTitle, 14, sigY + 8.5)

  doc.setFont('helvetica', 'bold')
  doc.text(`${L.verificationLabel}: ${record.verification_code}`, 112, sigY + 4.5)
  doc.setFont('helvetica', 'normal')
  doc.text(`${L.verificationUrlLabel}: /validar-historico/${record.verification_code}`, 112, sigY + 8.5)

  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)
  doc.text(L.gradeRuleNote, 14, sigY + 16, { maxWidth: 182 })
  doc.text(L.vocationalNote, 14, sigY + 22, { maxWidth: 182 })

  doc.save(`historico-${record.transcript_status}-${record.verification_code}.pdf`)
}

export function exportAdminCurriculumCsv(overview: CourseCurriculumOverview) {
  const header = [
    'Modulo_Ordem',
    'Modulo_Codigo',
    'Modulo_Titulo',
    'Eixo',
    'Modulo_CH_Declarada',
    'Aula_Codigo',
    'Aula_Titulo',
    'Aula_CH',
    'Slides_Count',
    'Slides_Valido_10',
    'Video_Status',
    'PDF_Status',
    'Dossie_Status',
    'Quiz_Status',
  ]
  const lines = [header.join(';')]
  for (const mod of overview.modules) {
    for (const les of mod.lessons) {
      lines.push(
        [
          mod.orderIndex,
          mod.code,
          `"${mod.title.replace(/"/g, '""')}"`,
          `"${mod.axis.replace(/"/g, '""')}"`,
          mod.declaredHours,
          les.code,
          `"${les.title.replace(/"/g, '""')}"`,
          les.hours,
          les.slidesCount,
          les.slidesValid ? 'OK_10' : 'ERRO_DIFERENTE_10',
          les.videoState,
          les.pdfState,
          les.dossierState,
          les.quizState,
        ].join(';'),
      )
    }
  }
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `grade-completa-${overview.course.id.slice(0, 8)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
