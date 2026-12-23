import React, { useEffect, useState } from 'react'
import { CheckCircle2, ShieldAlert, ShieldCheck, ArrowLeft, Award, Globe } from 'lucide-react'
import { INSTITUTION_CONFIG } from '../../config/institutionConfig'
import { academicTranscriptService } from '../../services/academicTranscriptService'
import { TRANSCRIPT_I18N, type TranscriptLanguage } from '../../i18n/transcriptI18n'
import {
  formatTranscriptDateTime,
  formatTranscriptNumber,
  formatTranscriptPercent,
} from '../../utils/transcriptFormatters'

interface TranscriptValidationPageProps {
  code: string
}

export const TranscriptValidationPage: React.FC<TranscriptValidationPageProps> = ({ code }) => {
  const [loading, setLoading] = useState(true)
  const [lang, setLang] = useState<TranscriptLanguage>('pt')
  const [result, setResult] = useState<{
    valid: boolean
    verification_code: string
    student_name?: string
    course_title?: string
    transcript_status?: 'cursando' | 'concluido'
    language?: TranscriptLanguage
    completed_hours?: number
    total_hours?: number
    progress_percent?: number
    average_grade?: number | null
    issued_at?: string
  } | null>(null)

  useEffect(() => {
    const verify = async () => {
      setLoading(true)
      try {
        const res = await academicTranscriptService.verifyByCode(code)
        setResult(res)
        if ((res as { language?: TranscriptLanguage }).language) {
          setLang((res as { language?: TranscriptLanguage }).language || 'pt')
        }
      } finally {
        setLoading(false)
      }
    }
    verify()
  }, [code])

  const T = TRANSCRIPT_I18N[lang]

  return (
    <div className="min-h-screen bg-[#FAF8F2] flex flex-col items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="bg-[#0F1B2F] text-[#FAF8F2] p-6 border-b-4 border-[#C59E5D] text-center relative">
          <div className="flex justify-end mb-2">
            <div className="inline-flex items-center gap-1 bg-white/10 rounded-lg p-0.5">
              <Globe className="w-3 h-3 text-[#C59E5D] ml-1.5" />
              {(['pt', 'en', 'es'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                    lang === l ? 'bg-[#C59E5D] text-[#0F1B2F]' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <Award className="w-8 h-8 text-[#C59E5D] mx-auto mb-2" />
          <h1 className="text-lg font-extrabold uppercase tracking-wide">
            {INSTITUTION_CONFIG.schoolName || T.header.brandName}
          </h1>
          <p className="text-xs text-[#EADBBE]/80">{T.auth.sectionTitle}</p>
        </div>

        <div className="p-6 space-y-4">
          {loading ? (
            <div className="py-10 text-center">
              <div className="w-8 h-8 border-4 border-[#C59E5D]/30 border-t-[#C59E5D] rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-500 font-mono">{code}</p>
            </div>
          ) : result?.valid ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                <ShieldCheck className="w-7 h-7 text-emerald-600 shrink-0" />
                <div>
                  <h2 className="text-sm font-extrabold text-emerald-900">
                    {T.verificationPage.validTitle}
                  </h2>
                  <p className="text-xs text-emerald-700">{T.verificationPage.validDesc}</p>
                  <p className="text-xs text-emerald-800 font-mono font-bold mt-0.5">
                    {result.verification_code}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{T.identification.studentName}:</span>
                  <strong className="text-slate-900 text-right">{result.student_name}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{T.identification.programName}:</span>
                  <strong className="text-slate-900 text-right">{result.course_title}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{T.summary.overallStanding}:</span>
                  <strong className="uppercase text-slate-900">
                    {result.transcript_status === 'concluido'
                      ? T.curriculum.status.completed
                      : T.curriculum.status.inProgress}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{T.summary.completedHours}:</span>
                  <strong className="text-slate-900">
                    {formatTranscriptNumber(result.completed_hours, lang, 0)}
                    {T.curriculum.hoursSuffix} {T.summary.ofConnector}{' '}
                    {formatTranscriptNumber(result.total_hours, lang, 0)}
                    {T.curriculum.hoursSuffix} ({formatTranscriptPercent(result.progress_percent, lang, 0)})
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{T.summary.averageGradePartial}:</span>
                  <strong className="text-slate-900">
                    {formatTranscriptPercent(result.average_grade, lang, 1)}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{T.header.issuedAtLabel}:</span>
                  <strong className="text-slate-900">
                    {formatTranscriptDateTime(result.issued_at, lang)}
                  </strong>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{T.verificationPage.privacyNote}</span>
              </p>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-red-600 shrink-0" />
              <div>
                <h2 className="text-sm font-extrabold text-red-900">
                  {T.verificationPage.invalidTitle}
                </h2>
                <p className="text-xs text-red-700 mt-1">{T.verificationPage.invalidDesc}</p>
                <p className="text-xs text-red-800 font-mono font-bold mt-1">{code}</p>
              </div>
            </div>
          )}

          <a
            href="/"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#0F1B2F] text-[#FAF8F2] text-xs font-bold hover:bg-[#1C2E4A]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{T.header.brandName}</span>
          </a>
        </div>
      </div>
    </div>
  )
}
