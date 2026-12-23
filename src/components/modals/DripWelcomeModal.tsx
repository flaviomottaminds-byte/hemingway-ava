import React from 'react'
import { Calendar, CheckCircle2, Lock, Sparkles } from 'lucide-react'
import { DRIP_I18N, formatDripText } from '../../i18n/dripI18n'
import type { TranscriptLanguage } from '../../i18n/transcriptI18n'
import { formatTranscriptDate } from '../../utils/transcriptFormatters'

interface DripWelcomeModalProps {
  isOpen: boolean
  language: TranscriptLanguage
  courseTitle: string
  firstAccessedAt: string
  intervalDays?: number
  totalWeeks?: number
  onAcknowledge: () => void
}

export const DripWelcomeModal: React.FC<DripWelcomeModalProps> = ({
  isOpen,
  language,
  courseTitle,
  firstAccessedAt,
  intervalDays = 7,
  totalWeeks = 10,
  onAcknowledge,
}) => {
  if (!isOpen) return null
  const D = DRIP_I18N[language]
  const baseDate = new Date(firstAccessedAt || new Date().toISOString())
  const weeks = Array.from({ length: Math.min(10, Math.max(1, totalWeeks)) }, (_, idx) => {
    const weekNum = idx + 1
    const unlockDate = new Date(baseDate.getTime() + idx * intervalDays * 86400000)
    return {
      weekNum,
      dateLabel: formatTranscriptDate(unlockDate, language, 'medium'),
      isToday: idx === 0,
    }
  })

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-w-xl w-full bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-gradient-to-r from-[#0F1B2F] to-[#1C2E4A] p-6 text-white border-b-4 border-[#C59E5D]">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C59E5D]/20 text-[#EADBBE] text-[11px] font-bold mb-2 border border-[#C59E5D]/40">
            <Sparkles className="w-3.5 h-3.5 text-[#C59E5D]" />
            <span>{courseTitle}</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#FAF8F2]">{D.dripRuleTitle}</h2>
          <p className="text-xs text-[#EADBBE]/85 mt-1 leading-relaxed">
            {D.welcomeModalSubtitle}
          </p>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-slate-700 leading-relaxed bg-[#FAF8F2] p-3.5 rounded-2xl border border-[#C59E5D]/30">
            {formatDripText(D.dripRuleDescription, {
              days: intervalDays,
              firstAccess: formatTranscriptDate(baseDate, language, 'long'),
            })}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
            {weeks.map((w) => (
              <div
                key={w.weekNum}
                className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between ${
                  w.isToday
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-bold'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {w.isToday ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>{formatDripText(D.weekLabel, { week: w.weekNum })}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px]">
                  <Calendar className="w-3 h-3 opacity-60" />
                  {w.dateLabel}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onAcknowledge}
            className="w-full py-3 rounded-2xl bg-[#0F1B2F] hover:bg-[#1C2E4A] text-[#FAF8F2] text-sm font-bold shadow-lg cursor-pointer transition-colors"
          >
            {D.acknowledgeButton}
          </button>
        </div>
      </div>
    </div>
  )
}
