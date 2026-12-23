import React, { useEffect, useState } from 'react'
import { CheckCircle2, ShieldAlert, ShieldCheck, ArrowLeft, Award } from 'lucide-react'
import { INSTITUTION_CONFIG } from '../../config/institutionConfig'
import { academicTranscriptService } from '../../services/academicTranscriptService'

interface TranscriptValidationPageProps {
  code: string
}

export const TranscriptValidationPage: React.FC<TranscriptValidationPageProps> = ({ code }) => {
  const [loading, setLoading] = useState(true)
  const [result, setResult] = useState<{
    valid: boolean
    verification_code: string
    student_name?: string
    course_title?: string
    transcript_status?: 'cursando' | 'concluido'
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
      } finally {
        setLoading(false)
      }
    }
    verify()
  }, [code])

  return (
    <div className="min-h-screen bg-[#FAF8F2] flex flex-col items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="bg-[#0F1B2F] text-[#FAF8F2] p-6 border-b-4 border-[#C59E5D] text-center">
          <Award className="w-8 h-8 text-[#C59E5D] mx-auto mb-2" />
          <h1 className="text-lg font-extrabold uppercase tracking-wide">
            {INSTITUTION_CONFIG.schoolName}
          </h1>
          <p className="text-xs text-[#EADBBE]/80">
            Validação Pública de Autenticidade — Histórico Escolar
          </p>
        </div>

        <div className="p-6 space-y-4">
          {loading ? (
            <div className="py-10 text-center">
              <div className="w-8 h-8 border-4 border-[#C59E5D]/30 border-t-[#C59E5D] rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-500">Consultando código {code}...</p>
            </div>
          ) : result?.valid ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                <ShieldCheck className="w-7 h-7 text-emerald-600 shrink-0" />
                <div>
                  <h2 className="text-sm font-extrabold text-emerald-900">
                    Documento Autêntico e Válido
                  </h2>
                  <p className="text-xs text-emerald-700 font-mono">{result.verification_code}</p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Titular:</span>
                  <strong className="text-slate-900 text-right">{result.student_name}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Curso:</span>
                  <strong className="text-slate-900 text-right">{result.course_title}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Situação na Emissão:</span>
                  <strong className="uppercase text-slate-900">
                    {result.transcript_status === 'concluido' ? 'CONCLUÍDO' : 'CURSANDO'}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Carga Horária Integralizada:</span>
                  <strong className="text-slate-900">
                    {result.completed_hours}h / {result.total_hours}h ({result.progress_percent}%)
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Média Geral:</span>
                  <strong className="text-slate-900">
                    {result.average_grade !== null && result.average_grade !== undefined
                      ? `${result.average_grade}%`
                      : '—'}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Data de Emissão:</span>
                  <strong className="text-slate-900">
                    {result.issued_at ? new Date(result.issued_at).toLocaleString() : '—'}
                  </strong>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  Dados pessoais sensíveis (e-mail, telefone e endereço) são protegidos e omitidos na consulta pública.
                </span>
              </p>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-red-600 shrink-0" />
              <div>
                <h2 className="text-sm font-extrabold text-red-900">Código não encontrado</h2>
                <p className="text-xs text-red-700 mt-1">
                  O código <strong className="font-mono">{code}</strong> não corresponde a nenhum histórico emitido na base oficial da Hemingway School.
                </p>
              </div>
            </div>
          )}

          <a
            href="/"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#0F1B2F] text-[#FAF8F2] text-xs font-bold hover:bg-[#1C2E4A]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ir para o Portal Hemingway School</span>
          </a>
        </div>
      </div>
    </div>
  )
}
