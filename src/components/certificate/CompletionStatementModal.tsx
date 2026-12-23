import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Printer,
  X,
  Award,
  ShieldCheck,
  Download,
  Loader2,
} from 'lucide-react'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import type { SupportedLanguageCode } from '../../locales/i18n'

interface CompletionStatementModalProps {
  isOpen: boolean
  onClose: () => void
  studentName: string
  studentDocumentType?: string
  studentDocumentNumber?: string
  courseTitle: string
  availableCourses?: { id: string; title: string }[]
  completionDate?: string
  enrollmentId?: string
}

export const CompletionStatementModal: React.FC<CompletionStatementModalProps> = ({
  isOpen,
  onClose,
  studentName,
  studentDocumentType = 'Passaporte',
  studentDocumentNumber = 'USA-8839201',
  courseTitle,
  availableCourses,
  completionDate,
  enrollmentId = 'HEM-8849-2026',
}) => {
  const { i18n } = useTranslation()
  const currentLang = (i18n.language?.slice(0, 2) as SupportedLanguageCode) || 'pt'
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)
  const [activeCourseTitle, setActiveCourseTitle] = useState(courseTitle)

  useEffect(() => {
    if (!isOpen) return
    if (availableCourses && availableCourses.length > 0) {
      setActiveCourseTitle(availableCourses[0].title)
    } else {
      setActiveCourseTitle(courseTitle)
    }
  }, [isOpen, courseTitle, availableCourses])

  if (!isOpen) return null

  // Data oficial sempre em inglês (padrão institucional nos EUA)
  const today = completionDate ? new Date(completionDate) : new Date()

  const formattedDate = today.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  const normalizeDocTypeToEnglish = (docType: string): string => {
    const clean = (docType || '').trim().toLowerCase()
    if (clean.includes('passaport')) return 'Passport'
    if (clean.includes('estadual') || clean.includes('state')) return 'State ID'
    if (clean.includes('driver')) return 'Driver License'
    if (clean.includes('itin')) return 'ITIN'
    if (clean.includes('cpf')) return 'CPF (Brazil Tax ID)'
    return docType || 'Passport'
  }

  const docTypeLabel = normalizeDocTypeToEnglish(studentDocumentType)

  const translateCourseTitleToEnglish = (rawTitle: string): string => {
    const clean = (rawTitle || '').trim()
    if (!clean) return 'Hemingway School Program'

    const normalized = clean.toLowerCase()

    const exactMap: Record<string, string> = {
      'gestão de hospitalidade e serviços': 'Hospitality and Services Management',
      'gestao de hospitalidade e servicos': 'Hospitality and Services Management',
      'treinamento equipe interna estude mais': 'Estude Mais Internal Team Training',
      'segurança alimentar e sanitária': 'Food Safety and Sanitation',
      'seguranca alimentar e sanitaria': 'Food Safety and Sanitation',
      'empreendedorismo para autônomos nos eua (compliance, fiscal e operação)':
        'Entrepreneurship for Independent Contractors in the US (Compliance, Tax, and Operations)',
      'empreendedorismo para autonomos nos eua (compliance, fiscal e operacao)':
        'Entrepreneurship for Independent Contractors in the US (Compliance, Tax, and Operations)',
      'formação geral hemingway school': 'Hemingway School General Program',
      'formacao geral hemingway school': 'Hemingway School General Program',
    }

    if (exactMap[normalized]) {
      return exactMap[normalized]
    }

    // Tradução automática de termos acadêmicos comuns caso seja um novo curso em PT/ES
    const termPairs: [RegExp, string][] = [
      [/\bgest[aã]o\s+de\b/gi, 'Management of'],
      [/\bcurso\s+de\b/gi, 'Course in'],
      [/\bintrodu[cç][aã]o\s+[aà]\b/gi, 'Introduction to'],
      [/\bfundamentos\s+de\b/gi, 'Fundamentals of'],
      [/\bseguran[cç]a\s+alimentar\b/gi, 'Food Safety'],
      [/\bsanit[aá]ria\b/gi, 'Sanitation'],
      [/\bhospitalidade\b/gi, 'Hospitality'],
      [/\bservi[cç]os\b/gi, 'Services'],
      [/\batendimento\s+ao\s+cliente\b/gi, 'Customer Service'],
      [/\btreinamento\b/gi, 'Training'],
      [/\bequipe\s+interna\b/gi, 'Internal Team'],
      [/\blideran[cç]a\b/gi, 'Leadership'],
      [/\bingl[eê]s\b/gi, 'English'],
      [/\bprofissional\b/gi, 'Professional'],
      [/\bb[aá]sico\b/gi, 'Basic'],
      [/\bavan[cç]ado\b/gi, 'Advanced'],
      [/\bpara\b/gi, 'for'],
      [/\be\b/gi, 'and'],
      [/\bde\b/gi, 'of'],
    ]

    let translated = clean
    for (const [pattern, replacement] of termPairs) {
      translated = translated.replace(pattern, replacement)
    }
    return translated
  }

  const englishCourseTitle = translateCourseTitleToEnglish(activeCourseTitle)

  // Documento oficial sempre em Inglês (instituição registrada nos EUA)
  const documentContent = {
    docTitle: 'COURSE COMPLETION STATEMENT',
    subTitle: 'Hemingway School • Academic Board & Degree Registry',
    introP1: 'We hereby declare, for all relevant academic and professional purposes, that',
    introP2: 'holder of identification document',
    introP3: 'has successfully completed on',
    introP4: 'all academic requirements, disciplines, and examinations of the course',
    introP5: 'administered by Hemingway School.',
    p2: 'This statement officially certifies the full and final completion of studies with immediate academic validity. The permanent University Diploma / Certificate is currently undergoing formal registration and academic processing, and will be issued and delivered to the graduate within up to sixty (60) days from this date.',
    location: 'Stuart, Florida, United States',
    signTitle: 'Hemingway School • Brazilian Education LLC',
    signOffice: '759 SW Federal Hwy, Suite 304, Stuart, FL 34994 • Doc# L21000524316',
    authCodeLabel: 'Digital Verification Code:',
    verifiedText: 'Official Document with Immediate Validity',
    sealTitle: 'OFFICIAL SEAL',
  }

  // Botões e barra de controle acompanham o idioma do usuário no painel
  const uiLabels = {
    pt: {
      downloadBtn: 'Baixar em PDF',
      downloadingText: 'Gerando PDF...',
      printBtn: 'Imprimir Declaração',
      closeBtn: 'Fechar',
      badgeNotice: 'Credencial Oficial com Validade Imediata',
      footerNotice: 'Documento oficial com validade imediata para fins acadêmicos e profissionais.',
    },
    en: {
      downloadBtn: 'Download as PDF',
      downloadingText: 'Generating PDF...',
      printBtn: 'Print Statement',
      closeBtn: 'Close',
      badgeNotice: 'Official Credential with Immediate Validity',
      footerNotice: 'Official document with immediate validity for academic and professional purposes.',
    },
    es: {
      downloadBtn: 'Descargar en PDF',
      downloadingText: 'Generando PDF...',
      printBtn: 'Imprimir Declaración',
      closeBtn: 'Cerrar',
      badgeNotice: 'Credencial Oficial con Validez Inmediata',
      footerNotice: 'Documento oficial con validez inmediata para fines académicos y profesionales.',
    },
  }[currentLang]

  const content = { ...documentContent, ...uiLabels }

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPdf = async () => {
    const element = document.getElementById('hemingway-certificate-print')
    if (!element) return

    try {
      setIsGeneratingPdf(true)

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FAF8F2',
        windowWidth: 1024,
        logging: false,
        onclone: (clonedDoc) => {
          // Remove folhas de estilo Tailwind v4 (oklch/@layer) que quebram o parser do html2canvas
          clonedDoc.querySelectorAll('style, link[rel="stylesheet"]').forEach((el) => el.remove())

          const clonedEl = clonedDoc.getElementById('hemingway-certificate-print')
          if (clonedEl) {
            clonedEl.style.width = '900px'
            clonedEl.style.maxWidth = '900px'
            clonedEl.style.minHeight = '1272px'
            clonedEl.style.margin = '0'
            clonedEl.style.padding = '32px'
            clonedEl.style.boxSizing = 'border-box'
            clonedEl.style.overflow = 'visible'
            clonedEl.style.display = 'flex'
            clonedEl.style.flexDirection = 'column'
            clonedEl.style.fontFamily = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif'

            const outerFrame = clonedEl.firstElementChild as HTMLElement | null
            if (outerFrame) {
              outerFrame.style.flex = '1'
              outerFrame.style.display = 'flex'
              outerFrame.style.flexDirection = 'column'
              const innerFrame = outerFrame.firstElementChild as HTMLElement | null
              if (innerFrame) {
                innerFrame.style.flex = '1'
                innerFrame.style.display = 'flex'
                innerFrame.style.flexDirection = 'column'
                innerFrame.style.justifyContent = 'space-between'
                innerFrame.style.padding = '48px 44px'
              }
            }
          }
        },
      })

      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4',
      })

      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()

      // Margem segura
      const margin = 8
      const availWidth = pageWidth - margin * 2
      const availHeight = pageHeight - margin * 2

      const imgWidth = canvas.width
      const imgHeight = canvas.height
      const ratio = Math.min(availWidth / imgWidth, availHeight / imgHeight)

      const renderWidth = imgWidth * ratio
      const renderHeight = imgHeight * ratio

      const x = (pageWidth - renderWidth) / 2
      const y = (pageHeight - renderHeight) / 2

      pdf.addImage(imgData, 'PNG', x, y, renderWidth, renderHeight)
      const safeName = (englishCourseTitle || 'Hemingway-School')
        .replace(/[^a-zA-Z0-9À-ÿ\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
      pdf.save(`Completion-Statement-${safeName}.pdf`)
    } catch (err) {
      console.error('Erro na geração do PDF:', err)
      window.print()
    } finally {
      setIsGeneratingPdf(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md p-3 sm:p-6 flex justify-center items-start print:p-0 print:bg-white print:static print:overflow-visible">
      <div className="relative w-full max-w-4xl my-4 sm:my-8 bg-[#FAF8F2] rounded-3xl shadow-2xl border-2 border-[#C59E5D]/50 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 print:shadow-none print:border-none print:rounded-none print:w-full print:max-w-none print:m-0">
        
        {/* BARRA SUPERIOR DE AÇÕES (Oculta na Impressão, fixa no topo) */}
        <div className="print:hidden sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3.5 sm:py-4 bg-[#0F1B2F] border-b-2 border-[#C59E5D]/60 shadow-lg text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#C59E5D] text-[#0F1B2F] flex items-center justify-center font-bold shrink-0 shadow-sm">
              <Award className="w-5 h-5 text-[#0F1B2F]" />
            </div>
            <div>
              <span className="text-xs sm:text-sm font-bold text-[#FAF8F2] block leading-tight">
                {content.docTitle}
              </span>
              <span className="text-[10px] sm:text-[11px] text-[#C59E5D] font-medium">
                Hemingway School • {content.badgeNotice}
              </span>
            </div>
          </div>

          {/* BOTÕES DE AÇÃO DESTACADOS */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 ml-auto">
            {availableCourses && availableCourses.length > 1 && (
              <select
                value={activeCourseTitle}
                onChange={(e) => setActiveCourseTitle(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#1C2E4A] text-[#FAF8F2] border border-[#C59E5D]/50 text-xs font-semibold outline-none cursor-pointer max-w-[220px]"
                title="Selecionar curso matriculado"
              >
                {availableCourses.map((c) => (
                  <option key={c.id} value={c.title}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}

            {/* Botão 1 (Principal): Dourado #C59E5D com texto #0F1B2F */}
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C59E5D] hover:bg-[#B38C4B] active:scale-95 text-[#0F1B2F] font-bold text-xs shadow-md shadow-[#C59E5D]/30 transition-all cursor-pointer disabled:opacity-75 disabled:cursor-wait"
            >
              {isGeneratingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#0F1B2F]" />
                  <span>{content.downloadingText}</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-[#0F1B2F]" />
                  <span>{content.downloadBtn}</span>
                </>
              )}
            </button>

            {/* Botão 2 (Secundário): Azul Marinho #0F1B2F com texto branco e borda dourada */}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F1B2F] hover:bg-[#1C2E4A] active:scale-95 text-[#FAF8F2] font-bold text-xs border border-[#C59E5D]/70 shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#C59E5D]" />
              <span>{content.printBtn}</span>
            </button>

            {/* Botão 3: Fechar */}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#0A1220] hover:bg-[#1C2E4A] text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>{content.closeBtn}</span>
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* ÁREA DO DOCUMENTO FORMAL (IMPRESSÃO A4 PAISAGEM/RETRATO) */}
        {/* ======================================================== */}
        <div
          id="hemingway-certificate-print"
          className="p-6 sm:p-10 md:p-12 print:p-8 bg-[#FAF8F2] text-[#1C2E4A]"
          style={{ backgroundColor: '#FAF8F2', color: '#1C2E4A', boxSizing: 'border-box' }}
        >
          {/* MOLDURA DUPLA FORMAL (Azul Marinho #0F1B2F externo + Dourado #C59E5D interno) */}
          <div
            className="relative border-4 sm:border-8 border-[#0F1B2F] p-4 sm:p-8 bg-[#FAF8F2] rounded-2xl shadow-inner"
            style={{
              position: 'relative',
              border: '8px solid #0F1B2F',
              padding: '28px',
              backgroundColor: '#FAF8F2',
              borderRadius: '16px',
            }}
          >
            {/* Filete Interno Dourado com Cantos Decorativos */}
            <div
              className="border sm:border-2 border-[#C59E5D] p-6 sm:p-10 relative"
              style={{
                position: 'relative',
                border: '2px solid #C59E5D',
                padding: '36px',
              }}
            >
              {/* Ornamentos nos 4 cantos */}
              <div
                className="absolute -top-3 -left-3 w-6 h-6 border-t-4 border-l-4 border-[#C59E5D] bg-[#FAF8F2]"
                style={{ position: 'absolute', top: '-12px', left: '-12px', width: '24px', height: '24px', borderTop: '4px solid #C59E5D', borderLeft: '4px solid #C59E5D', backgroundColor: '#FAF8F2' }}
              />
              <div
                className="absolute -top-3 -right-3 w-6 h-6 border-t-4 border-r-4 border-[#C59E5D] bg-[#FAF8F2]"
                style={{ position: 'absolute', top: '-12px', right: '-12px', width: '24px', height: '24px', borderTop: '4px solid #C59E5D', borderRight: '4px solid #C59E5D', backgroundColor: '#FAF8F2' }}
              />
              <div
                className="absolute -bottom-3 -left-3 w-6 h-6 border-b-4 border-l-4 border-[#C59E5D] bg-[#FAF8F2]"
                style={{ position: 'absolute', bottom: '-12px', left: '-12px', width: '24px', height: '24px', borderBottom: '4px solid #C59E5D', borderLeft: '4px solid #C59E5D', backgroundColor: '#FAF8F2' }}
              />
              <div
                className="absolute -bottom-3 -right-3 w-6 h-6 border-b-4 border-r-4 border-[#C59E5D] bg-[#FAF8F2]"
                style={{ position: 'absolute', bottom: '-12px', right: '-12px', width: '24px', height: '24px', borderBottom: '4px solid #C59E5D', borderRight: '4px solid #C59E5D', backgroundColor: '#FAF8F2' }}
              />

              {/* CABEÇALHO COM LOGO E TÍTULO SERIFADO */}
              <div className="text-center space-y-3 mb-8" style={{ textAlign: 'center', marginBottom: '28px' }}>
                <div className="inline-flex justify-center mb-2" style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: '12px' }}>
                  <div
                    className="bg-white px-6 py-2.5 rounded-2xl border border-[#C59E5D]/40 shadow-xs inline-flex items-center justify-center"
                    style={{
                      backgroundColor: '#FFFFFF',
                      padding: '10px 24px',
                      borderRadius: '14px',
                      border: '1px solid #C59E5D',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <img
                      src="/logo-hemingway.png"
                      alt="Hemingway School"
                      className="h-14 sm:h-16 w-auto object-contain"
                      style={{ height: '60px', width: 'auto', objectFit: 'contain', display: 'block' }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <h1
                    className="font-serif text-xl sm:text-2xl md:text-3xl font-extrabold text-[#0F1B2F] tracking-wider uppercase"
                    style={{
                      fontFamily: 'Georgia, "Times New Roman", serif',
                      fontSize: '26px',
                      fontWeight: 800,
                      color: '#0F1B2F',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      margin: '0 0 6px 0',
                    }}
                  >
                    {content.docTitle}
                  </h1>
                  <p
                    className="text-xs sm:text-sm text-[#C59E5D] font-semibold tracking-widest uppercase"
                    style={{
                      fontSize: '12px',
                      color: '#C59E5D',
                      fontWeight: 600,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      margin: 0,
                    }}
                  >
                    {content.subTitle}
                  </p>
                </div>

                <div
                  className="flex items-center justify-center gap-3 pt-1"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', paddingTop: '10px' }}
                >
                  <span className="h-px w-16 bg-[#C59E5D]" style={{ height: '1px', width: '64px', backgroundColor: '#C59E5D', display: 'inline-block' }} />
                  <Award className="w-5 h-5 text-[#C59E5D]" style={{ width: '20px', height: '20px', color: '#C59E5D' }} />
                  <span className="h-px w-16 bg-[#C59E5D]" style={{ height: '1px', width: '64px', backgroundColor: '#C59E5D', display: 'inline-block' }} />
                </div>
              </div>

              {/* CORPO DO TEXTO FORMAL DINÂMICO */}
              <div
                className="max-w-2xl mx-auto space-y-6 text-justify text-sm sm:text-base leading-relaxed text-[#1C2E4A]"
                style={{
                  maxWidth: '672px',
                  margin: '0 auto',
                  textAlign: 'justify',
                  fontSize: '15px',
                  lineHeight: 1.7,
                  color: '#1C2E4A',
                }}
              >
                <p style={{ margin: '0 0 20px 0' }}>
                  {content.introP1}{' '}
                  <span
                    className="font-bold text-[#0F1B2F] text-base sm:text-lg border-b border-[#0F1B2F]/40 pb-0.5"
                    style={{ fontWeight: 700, color: '#0F1B2F', fontSize: '17px', borderBottom: '1px solid #0F1B2F', paddingBottom: '2px' }}
                  >
                    {studentName}
                  </span>
                  , {content.introP2}{' '}
                  <span className="font-semibold text-[#0F1B2F]" style={{ fontWeight: 600, color: '#0F1B2F' }}>
                    {docTypeLabel} No. {studentDocumentNumber}
                  </span>
                  , {content.introP3}{' '}
                  <span className="font-semibold text-[#0F1B2F]" style={{ fontWeight: 600, color: '#0F1B2F' }}>{formattedDate}</span>
                  , {content.introP4}:
                </p>

                {/* Nome do Curso em Destaque Solene */}
                <div
                  className="text-center py-3 px-4 bg-[#FAF8F2] border-y-2 border-[#C59E5D]/60 my-2"
                  style={{
                    textAlign: 'center',
                    padding: '14px 16px',
                    backgroundColor: '#FAF8F2',
                    borderTop: '2px solid #C59E5D',
                    borderBottom: '2px solid #C59E5D',
                    margin: '16px 0',
                  }}
                >
                  <span
                    className="font-serif text-lg sm:text-2xl font-bold text-[#0F1B2F] tracking-wide block"
                    style={{
                      fontFamily: 'Georgia, "Times New Roman", serif',
                      fontSize: '22px',
                      fontWeight: 700,
                      color: '#0F1B2F',
                      display: 'block',
                    }}
                  >
                    {englishCourseTitle}
                  </span>
                  <span
                    className="text-xs text-[#C59E5D] font-medium tracking-wider uppercase mt-1 block"
                    style={{
                      fontSize: '11px',
                      color: '#C59E5D',
                      fontWeight: 600,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      marginTop: '4px',
                      display: 'block',
                    }}
                  >
                    {content.introP5}
                  </span>
                </div>

                {/* Parágrafo do Prazo de 60 Dias para Certificado Universitário */}
                <p
                  className="text-xs sm:text-sm text-[#1C2E4A]/90 italic bg-[#FAF8F2] p-3 rounded-xl border border-[#C59E5D]/20 leading-normal"
                  style={{
                    fontSize: '13px',
                    fontStyle: 'italic',
                    color: '#1C2E4A',
                    backgroundColor: '#FAF8F2',
                    padding: '14px',
                    borderRadius: '10px',
                    border: '1px solid #C59E5D',
                    lineHeight: 1.55,
                    margin: '16px 0 0 0',
                  }}
                >
                  {content.p2}
                </p>
              </div>

              {/* RODAPÉ: LOCAL/DATA, ASSINATURA, CÓDIGO E SELO */}
              <div
                className="mt-10 sm:mt-12 pt-6 border-t border-[#C59E5D]/40 grid grid-cols-1 sm:grid-cols-3 gap-6 items-end"
                style={{
                  marginTop: '36px',
                  paddingTop: '24px',
                  borderTop: '1px solid #C59E5D',
                  display: 'grid',
                  gridTemplateColumns: '1fr 120px 1fr',
                  gap: '20px',
                  alignItems: 'end',
                }}
              >
                {/* Esquerda: Local, Data e Código de Autenticação */}
                <div className="text-left space-y-1 text-xs" style={{ textAlign: 'left', fontSize: '12px' }}>
                  <p className="font-semibold text-[#0F1B2F]" style={{ fontWeight: 600, color: '#0F1B2F', margin: '0 0 2px 0' }}>{content.location}</p>
                  <p className="text-slate-600" style={{ color: '#475569', margin: '0 0 10px 0' }}>{formattedDate}</p>

                  <div className="pt-2" style={{ paddingTop: '6px' }}>
                    <span
                      className="text-[10px] text-slate-500 uppercase block font-medium"
                      style={{ fontSize: '10px', color: '#64748B', textTransform: 'uppercase', display: 'block', fontWeight: 600, marginBottom: '4px' }}
                    >
                      {content.authCodeLabel}
                    </span>
                    <span
                      className="font-mono text-[11px] font-bold text-[#0F1B2F] bg-[#FAF8F2] px-2 py-0.5 rounded border border-[#C59E5D]/40 inline-block"
                      style={{ fontFamily: 'monospace', fontSize: '11px', fontWeight: 700, color: '#0F1B2F', backgroundColor: '#FAF8F2', padding: '3px 8px', borderRadius: '4px', border: '1px solid #C59E5D', display: 'inline-block' }}
                    >
                      {enrollmentId}
                    </span>
                  </div>

                  <div
                    className="flex items-center gap-1.5 text-[10px] text-emerald-700 font-semibold pt-1"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', color: '#047857', fontWeight: 600, paddingTop: '6px' }}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#C59E5D]" style={{ width: '14px', height: '14px', color: '#C59E5D', flexShrink: 0 }} />
                    <span>{content.verifiedText}</span>
                  </div>
                </div>

                {/* Centro: Selo Institucional Dourado */}
                <div className="flex flex-col items-center justify-center" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div
                    className="w-20 h-20 rounded-full border-2 border-[#C59E5D] p-1 flex items-center justify-center bg-[#FAF8F2] shadow-xs relative"
                    style={{ width: '80px', height: '80px', borderRadius: '9999px', border: '2px solid #C59E5D', padding: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAF8F2' }}
                  >
                    <div
                      className="w-full h-full rounded-full border border-dashed border-[#C59E5D] flex flex-col items-center justify-center text-center p-1"
                      style={{ width: '100%', height: '100%', borderRadius: '9999px', border: '1px dashed #C59E5D', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '4px' }}
                    >
                      <Award className="w-6 h-6 text-[#C59E5D] mb-0.5" style={{ width: '22px', height: '22px', color: '#C59E5D', marginBottom: '2px' }} />
                      <span className="text-[7px] font-bold text-[#0F1B2F] leading-tight tracking-wider" style={{ fontSize: '7px', fontWeight: 700, color: '#0F1B2F', lineHeight: 1.2 }}>
                        {content.sealTitle}
                      </span>
                      <span className="text-[6px] text-[#C59E5D] font-bold leading-none" style={{ fontSize: '6px', color: '#C59E5D', fontWeight: 700, lineHeight: 1 }}>
                        HEMINGWAY
                      </span>
                    </div>
                  </div>
                </div>

                {/* Direita: Linha de Assinatura Formal */}
                <div className="text-center sm:text-right space-y-1" style={{ textAlign: 'right' }}>
                  <div
                    className="w-48 sm:ml-auto border-b border-[#0F1B2F] pb-1"
                    style={{ width: '192px', marginLeft: 'auto', borderBottom: '1px solid #0F1B2F', paddingBottom: '4px', marginBottom: '4px' }}
                  >
                    <span
                      className="font-serif italic text-sm text-[#0F1B2F] font-semibold block"
                      style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'italic', fontSize: '14px', color: '#0F1B2F', fontWeight: 600, display: 'block' }}
                    >
                      Academic Board • Brazilian Education LLC
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#0F1B2F] leading-tight" style={{ fontSize: '11px', fontWeight: 700, color: '#0F1B2F', margin: '0 0 2px 0' }}>
                    {content.signTitle}
                  </p>
                  <p className="text-[10px] text-slate-500 leading-tight" style={{ fontSize: '10px', color: '#64748B', margin: 0 }}>
                    {content.signOffice}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BARRA INFERIOR DE AÇÕES (Oculta na Impressão) */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#0F1B2F] border-t-2 border-[#C59E5D]/60 text-white">
          <div className="flex items-center gap-2 text-xs text-[#EADBBE]/90">
            <ShieldCheck className="w-4 h-4 text-[#C59E5D]" />
            <span>{content.footerNotice}</span>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C59E5D] hover:bg-[#B38C4B] active:scale-95 text-[#0F1B2F] font-bold text-xs shadow-md shadow-[#C59E5D]/30 transition-all cursor-pointer disabled:opacity-75 disabled:cursor-wait"
            >
              {isGeneratingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#0F1B2F]" />
                  <span>{content.downloadingText}</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-[#0F1B2F]" />
                  <span>{content.downloadBtn}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F1B2F] hover:bg-[#1C2E4A] active:scale-95 text-[#FAF8F2] font-bold text-xs border border-[#C59E5D]/70 shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#C59E5D]" />
              <span>{content.printBtn}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0A1220] hover:bg-[#1C2E4A] text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>{content.closeBtn}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
