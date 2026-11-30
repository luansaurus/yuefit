'use client'

import { HeartPulse } from 'lucide-react'
import { CARDIO_OPTIONS } from '@/lib/constants'

type CardioSectionProps = {
  hasCardio: boolean
  cardioType: string
  cardioMinutes: string
  onToggleCardio: () => void
  onChangeType: (value: string) => void
  onChangeMinutes: (value: string) => void
}

export default function CardioSection({
  hasCardio,
  cardioType,
  cardioMinutes,
  onToggleCardio,
  onChangeType,
  onChangeMinutes,
}: CardioSectionProps) {
  return (
    <div
      className={`rounded-[1.75rem] bg-surface border overflow-hidden transition-colors ${
        hasCardio ? 'border-secondary/60' : 'border-border'
      }`}
    >
      <div
        onClick={onToggleCardio}
        className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-surface-hover/50 transition-colors"
      >
        <div className="flex items-center gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
              hasCardio
                ? 'bg-secondary text-white'
                : 'bg-background border border-border text-text-secondary'
            }`}
          >
            <HeartPulse className={`w-5 h-5 ${hasCardio ? 'text-accent' : ''}`} />
          </div>
          <div>
            <h3 className="font-heading font-bold text-sm sm:text-base text-text-primary">
              Adicionar Cardio
            </h3>
            <p className="text-xs text-text-secondary">
              Opcional • Registre o cardio feito hoje
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onToggleCardio()
          }}
          aria-pressed={hasCardio}
          aria-label="Alternar cardio"
          className={`w-12 h-7 rounded-full p-1 transition-colors duration-200 shrink-0 cursor-pointer ${
            hasCardio ? 'bg-accent' : 'bg-surface-hover border border-border'
          }`}
        >
          <div
            className={`w-5 h-5 rounded-full transition-transform duration-200 shadow-sm ${
              hasCardio ? 'translate-x-5 bg-[#030407]' : 'translate-x-0 bg-text-secondary'
            }`}
          />
        </button>
      </div>

      {hasCardio && (
        <div className="p-4 sm:p-5 pt-4 space-y-4 border-t border-border bg-background/50">
          <div className="flex flex-wrap gap-2">
            {CARDIO_OPTIONS.map((option) => {
              const active = cardioType === option
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onChangeType(option)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 cursor-pointer ${
                    active
                      ? 'bg-accent text-[#030407] border-accent shadow-neon'
                      : 'bg-surface border-border text-text-secondary hover:text-text-primary hover:border-white/20'
                  }`}
                >
                  {option}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={cardioType}
              onChange={(e) => onChangeType(e.target.value)}
              placeholder="Qual cardio? (Ex: Esteira)"
              className="flex-1 px-4 py-3 bg-background border border-border rounded-2xl text-sm font-bold text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
            />
            <div className="relative w-28 shrink-0">
              <input
                type="number"
                min="1"
                value={cardioMinutes}
                onChange={(e) => onChangeMinutes(e.target.value)}
                placeholder="20"
                className="w-full px-3 py-3 pr-10 bg-background border border-border rounded-2xl text-center metric-numeral text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-text-secondary">
                min
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}