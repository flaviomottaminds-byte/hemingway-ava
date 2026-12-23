import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import QRCode from 'qrcode'
import { INSTITUTION_CONFIG } from '../config/institutionConfig'
import {
  TRANSCRIPT_I18N,
  formatTranscriptText,
  type TranscriptLanguage,
} from '../i18n/transcriptI18n'
import { DRIP_I18N, formatDripText } from '../i18n/dripI18n'
import { registerUnicodeFont } from './pdfUnicodeFonts'
import {
  formatTranscriptDate,
  formatTranscriptDateTime,
  formatTranscriptNumber,
  formatTranscriptPercent,
} from './transcriptFormatters'
import type {
  AcademicTranscriptRecord,
  CourseCurriculumOverview,
  ModuleProgressStatus,
} from '../services/academicTranscriptService'

function formatModuleStatus(status: ModuleProgressStatus, lang: TranscriptLanguage): string {
  const S = TRANSCRIPT_I18N[lang].curriculum.status
  if (status === 'concluida') return S.completed
  if (status === 'em_andamento') return S.inProgress
  return S.notStarted
}

function resolveMultilingualTitle(
  item: { title: string; raw?: Record<string, unknown> },
  lang: TranscriptLanguage,
): string {
  if (!item.raw) return item.title
  const localized = item.raw[`title_${lang}`]
  if (typeof localized === 'string' && localized.trim().length > 0) {
    return localized.trim()
  }
  return item.title
}

function drawHeader(
  doc: jsPDF,
  fontName: string,
  lang: TranscriptLanguage,
  subtitle: string,
) {
  const H = TRANSCRIPT_I18N[lang].header
  doc.setFillColor(15, 27, 47) // #0F1B2F
  doc.rect(0, 0, 210, 28, 'F')
  doc.setFillColor(197, 158, 93) // #C59E5D
  doc.rect(0, 28, 210, 1.5, 'F')

  doc.setTextColor(250, 248, 242)
  doc.setFont(fontName, 'bold')
  doc.setFontSize(16)
  doc.text((INSTITUTION_CONFIG.schoolName || H.brandName).toUpperCase(), 14, 12.5)

  doc.setFont(fontName, 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(234, 219, 190)
  doc.text(`${H.brandTagline}  •  ${H.website}  •  ${INSTITUTION_CONFIG.address}`, 14, 18.5)

  doc.setFont(fontName, 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(197, 158, 93)
  doc.text(subtitle, 14, 24.5)
}

function applyPageCounters(
  doc: jsPDF,
  fontName: string,
  lang: TranscriptLanguage,
  footerNote?: string,
) {
  const totalPages = doc.getNumberOfPages()
  const H = TRANSCRIPT_I18N[lang].header
  const F = TRANSCRIPT_I18N[lang].footer
  const year = new Date().getFullYear()
  const copyrightText = formatTranscriptText(F.copyright, { year })

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)
    doc.setFont(fontName, 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)

    if (footerNote) {
      doc.text(footerNote, 14, 285, { maxWidth: 130 })
    } else {
      doc.text(copyrightText, 14, 287)
    }

    const pageStr = formatTranscriptText(H.pageCounter, {
      page: i,
      total: totalPages,
    })
    doc.text(pageStr, 196, 287, { align: 'right' })
  }
}

export async function generateCurriculumPdf(
  overview: CourseCurriculumOverview,
  language: TranscriptLanguage = 'pt',
) {
  const T = TRANSCRIPT_I18N[language]
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const fontName = await registerUnicodeFont(doc)

  drawHeader(doc, fontName, language, T.curriculum.sectionTitle.toUpperCase())

  doc.setTextColor(15, 27, 47)
  doc.setFont(fontName, 'bold')
  doc.setFontSize(12)
  const courseTitle = resolveMultilingualTitle(
    {
      title: overview.course.title,
      raw: overview.course as unknown as Record<string, unknown>,
    },
    language,
  )
  doc.text(courseTitle, 14, 38, { maxWidth: 182 })

  doc.setFont(fontName, 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(71, 85, 105)
  const metaLine = [
    `${T.summary.totalHours}: ${formatTranscriptNumber(overview.declaredTotalHours, language, 0)}${T.curriculum.hoursSuffix}`,
    `${T.curriculum.colModule}: ${overview.totalModules}`,
    `${T.curriculum.colLessonsCount}: ${overview.totalLessons}`,
    `${T.summary.passingGrade}: ${formatTranscriptPercent(overview.passingGradePercent, language, 0)}`,
  ].join('  •  ')
  doc.text(metaLine, 14, 46.5)

  const rows: string[][] = []
  for (const mod of overview.modules) {
    const modTitle = resolveMultilingualTitle(
      {
        title: mod.title,
        raw: mod.rawDiscipline as unknown as Record<string, unknown>,
      },
      language,
    )
    rows.push([
      mod.code,
      modTitle,
      mod.axis,
      `${formatTranscriptNumber(mod.declaredHours, language, 0)}${T.curriculum.hoursSuffix}`,
      `${mod.lessonsCount}`,
    ])
    for (const les of mod.lessons) {
      const lesTitle = resolveMultilingualTitle(
        {
          title: les.title,
          raw: les.rawLesson as unknown as Record<string, unknown>,
        },
        language,
      )
      rows.push([
        `  ${les.code}`,
        `    • ${lesTitle}`,
        '—',
        `${formatTranscriptNumber(les.hours, language, 1)}${T.curriculum.hoursSuffix}`,
        `${les.slidesCount} slides`,
      ])
    }
  }

  autoTable(doc, {
    startY: 52,
    head: [
      [
        T.curriculum.colOrder,
        T.curriculum.colModule,
        T.curriculum.colAxis,
        T.curriculum.colHours,
        T.curriculum.colLessonsCount,
      ],
    ],
    body: rows,
    styles: {
      font: fontName,
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
    },
    headStyles: {
      font: fontName,
      fillColor: [15, 27, 47],
      textColor: [250, 248, 242],
      fontStyle: 'bold',
    },
    bodyStyles: {
      font: fontName,
    },
    alternateRowStyles: {
      font: fontName,
      fillColor: [250, 248, 242],
    },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 92 },
      2: { cellWidth: 32 },
      3: { cellWidth: 16, halign: 'center' },
      4: { cellWidth: 22, halign: 'center' },
    },
  })

  applyPageCounters(doc, fontName, language, T.evaluation.curriculumNote)

  const safeSlug = courseTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)
  doc.save(`grade-curricular-${language}-${safeSlug}.pdf`)
}

export async function generateTranscriptPdf(record: AcademicTranscriptRecord) {
  // Regra de re-download imutável: usa sempre o idioma salvo no snapshot/registro
  const lang: TranscriptLanguage = record.language || 'pt'
  const T = TRANSCRIPT_I18N[lang]
  const snap = record.snapshot_json
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const fontName = await registerUnicodeFont(doc)

  const isCompleted = record.transcript_status === 'concluido'
  const headerSubtitle = `${T.header.docTitle.toUpperCase()} — ${
    isCompleted ? T.header.docSubtitleComplete : T.header.docSubtitlePartial
  }`
  drawHeader(doc, fontName, lang, headerSubtitle)

  // Faixa de Situação
  doc.setFillColor(isCompleted ? 16 : 245, isCompleted ? 185 : 158, isCompleted ? 129 : 11)
  doc.roundedRect(14, 33, 182, 11, 2, 2, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont(fontName, 'bold')
  doc.setFontSize(9.5)
  doc.text(isCompleted ? T.header.badgeCompleted : T.header.badgeInProgress, 105, 37.8, {
    align: 'center',
  })
  doc.setFont(fontName, 'normal')
  doc.setFontSize(7.2)
  doc.text(
    isCompleted ? T.header.badgeCompletedNote : T.header.badgeInProgressNote,
    105,
    42.2,
    { align: 'center', maxWidth: 176 },
  )

  // Bloco de identificação do aluno
  doc.setDrawColor(203, 213, 225)
  doc.setFillColor(248, 250, 252)
  doc.roundedRect(14, 47, 182, 34, 2, 2, 'FD')

  doc.setTextColor(15, 27, 47)
  doc.setFont(fontName, 'bold')
  doc.setFontSize(8.5)
  doc.text(T.identification.sectionTitle, 18, 52.5)

  doc.setFont(fontName, 'normal')
  doc.setFontSize(8)
  doc.text(`${T.identification.studentName}: ${snap.student_name}`, 18, 58)
  doc.text(`${T.identification.studentId}: ${snap.student_internal_id}`, 120, 58)

  doc.text(`${T.identification.studentEmail}: ${snap.student_email || '—'}`, 18, 63)
  doc.text(
    `${T.header.issuedAtLabel}: ${formatTranscriptDateTime(record.issued_at, lang)}`,
    120,
    63,
  )

  doc.text(`${T.identification.programName}: ${snap.course_title}`, 18, 68, { maxWidth: 100 })
  doc.text(`${T.identification.modality}: ${T.identification.modalityValue}`, 120, 68, {
    maxWidth: 72,
  })

  const enrolledStr = snap.enrolled_at
    ? formatTranscriptDate(snap.enrolled_at, lang, 'long')
    : '—'
  const completedStr = isCompleted
    ? formatTranscriptDate(record.issued_at, lang, 'long')
    : T.identification.completionDatePending
  doc.text(`${T.identification.enrollmentDate}: ${enrolledStr}`, 18, 74)
  doc.text(`${T.identification.completionDate}: ${completedStr}`, 120, 74)
  doc.text(`${T.identification.documentLanguage}: ${T.identification.languageValue}`, 18, 78.8)

  // Tabela principal de disciplinas
  const bodyRows: string[][] = []
  for (const mod of snap.modules) {
    bodyRows.push([
      mod.code,
      mod.title,
      mod.axis,
      `${formatTranscriptNumber(mod.hours, lang, 0)}${T.curriculum.hoursSuffix}`,
      mod.average_grade_percent !== null
        ? formatTranscriptPercent(mod.average_grade_percent, lang, 1)
        : T.curriculum.gradeNotAvailable,
      formatModuleStatus(mod.status, lang),
    ])
    if (snap.include_lesson_details && Array.isArray(mod.lessons)) {
      for (const les of mod.lessons) {
        bodyRows.push([
          `  ${les.code}`,
          `    • ${les.title}`,
          '—',
          `${formatTranscriptNumber(les.hours, lang, 1)}${T.curriculum.hoursSuffix}`,
          les.grade_percent !== null
            ? formatTranscriptPercent(les.grade_percent, lang, 1)
            : T.curriculum.gradeNotAvailable,
          les.completed ? T.curriculum.status.completed : T.curriculum.status.notStarted,
        ])
      }
    }
  }

  autoTable(doc, {
    startY: 85,
    head: [
      [
        T.curriculum.colOrder,
        T.curriculum.colModule,
        T.curriculum.colAxis,
        T.curriculum.colHours,
        T.curriculum.colGrade,
        T.curriculum.colStatus,
      ],
    ],
    body: bodyRows,
    styles: {
      font: fontName,
      fontSize: 7.8,
      cellPadding: 2,
      textColor: [30, 41, 59],
    },
    headStyles: {
      font: fontName,
      fillColor: [15, 27, 47],
      textColor: [250, 248, 242],
      fontStyle: 'bold',
    },
    bodyStyles: {
      font: fontName,
    },
    alternateRowStyles: {
      font: fontName,
      fillColor: [250, 248, 242],
    },
    columnStyles: {
      0: { cellWidth: 18 },
      1: { cellWidth: 74 },
      2: { cellWidth: 28 },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 19, halign: 'center' },
      5: { cellWidth: 29, halign: 'center' },
    },
  })

  const finalY =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 180) + 6
  const needsNewPage = finalY > 215
  if (needsNewPage) doc.addPage()
  const boxY = needsNewPage ? 20 : finalY

  // Quadro de Síntese Acadêmica
  doc.setDrawColor(197, 158, 93)
  doc.setFillColor(250, 248, 242)
  doc.roundedRect(14, boxY, 134, 34, 2, 2, 'FD')

  doc.setTextColor(15, 27, 47)
  doc.setFont(fontName, 'bold')
  doc.setFontSize(8.5)
  doc.text(T.summary.sectionTitle, 18, boxY + 6)

  doc.setFont(fontName, 'normal')
  doc.setFontSize(8)
  const remaining = Math.max(0, record.total_hours - record.completed_hours)
  const avgLabel = isCompleted ? T.summary.averageGradeFinal : T.summary.averageGradePartial

  doc.text(
    `${T.summary.totalHours}: ${formatTranscriptNumber(record.total_hours, lang, 0)}${T.curriculum.hoursSuffix}`,
    18,
    boxY + 12,
  )
  doc.text(
    `${T.summary.completedHours}: ${formatTranscriptNumber(record.completed_hours, lang, 0)}${T.curriculum.hoursSuffix}`,
    82,
    boxY + 12,
  )
  doc.text(
    `${T.summary.remainingHours}: ${formatTranscriptNumber(remaining, lang, 0)}${T.curriculum.hoursSuffix}`,
    18,
    boxY + 18,
  )
  doc.text(
    `${T.summary.completionPercent}: ${formatTranscriptPercent(record.progress_percent, lang, 0)}`,
    82,
    boxY + 18,
  )
  doc.text(
    `${avgLabel}: ${
      record.average_grade !== null
        ? formatTranscriptPercent(record.average_grade, lang, 1)
        : T.curriculum.gradeNotAvailable
    }`,
    18,
    boxY + 24,
  )
  doc.text(
    `${T.summary.passingGrade}: ${formatTranscriptPercent(snap.passing_grade_percent, lang, 0)}`,
    82,
    boxY + 24,
  )
  doc.text(
    `${T.summary.overallStanding}: ${isCompleted ? T.curriculum.status.completed : T.curriculum.status.inProgress}`,
    18,
    boxY + 30,
  )

  // QR Code de validação
  const validateUrl = `${window.location.origin}/validar-historico/${record.verification_code}`
  try {
    const qrDataUrl = await QRCode.toDataURL(validateUrl, { width: 140, margin: 1 })
    doc.addImage(qrDataUrl, 'PNG', 158, boxY + 1, 28, 28)
    doc.setFont(fontName, 'normal')
    doc.setFontSize(6.5)
    doc.setTextColor(71, 85, 105)
    doc.text(T.auth.qrCaption, 172, boxY + 32.5, { align: 'center' })
  } catch {
    // ignore qr failure
  }

  // Assinatura e Critérios
  const sigY = boxY + 42
  doc.setDrawColor(100, 116, 139)
  doc.line(14, sigY, 98, sigY)
  doc.setFont(fontName, 'bold')
  doc.setFontSize(8.2)
  doc.setTextColor(15, 27, 47)
  doc.text(INSTITUTION_CONFIG.signatureName || T.auth.signaturePlaceholder, 14, sigY + 4.5)
  doc.setFont(fontName, 'normal')
  doc.setFontSize(7.2)
  doc.setTextColor(71, 85, 105)
  doc.text(INSTITUTION_CONFIG.signatureTitle || T.auth.signatureLabel, 14, sigY + 8.5)

  doc.setFont(fontName, 'bold')
  doc.text(`${T.header.verificationCodeLabel}: ${record.verification_code}`, 110, sigY + 4.5)
  doc.setFont(fontName, 'normal')
  doc.text(`${T.auth.verifyOnlineText} /validar-historico/${record.verification_code}`, 110, sigY + 8.5, {
    maxWidth: 86,
  })

  // Notas de Avaliação e Disclaimers
  doc.setFontSize(6.8)
  doc.setTextColor(100, 116, 139)
  const criteriaText = [
    formatTranscriptText(T.evaluation.scaleNote, { passingGrade: snap.passing_grade_percent }),
    T.evaluation.lessonScoreRule,
    T.evaluation.moduleAvgRule,
    T.evaluation.hoursRule,
    formatDripText(DRIP_I18N[lang].transcriptDripNote, { days: 7 }),
  ].join(' ')
  doc.text(criteriaText, 14, sigY + 15, { maxWidth: 182 })
  doc.text(T.footer.disclaimerVocational, 14, sigY + 27, { maxWidth: 182 })
  doc.text(T.footer.disclaimerJurisdiction, 14, sigY + 36, { maxWidth: 182 })

  applyPageCounters(doc, fontName, lang)

  doc.save(`historico-${record.transcript_status}-${lang}-${record.verification_code}.pdf`)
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
