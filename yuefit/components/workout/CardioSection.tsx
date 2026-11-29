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
    <div className="glass rounded-[1.5rem] border border-border overflow-hidden transition-all">
      <div
        onClick={onToggleCardio}
        className="p-4 sm:p-5 flex items-center justify-between cursor-pointer select-none hover:bg-surface-hover/40 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-xl border transition-colors ${
              hasCardio
                ? 'bg-accent/15 border-accent/30 text-accent'
                : 'bg-surface border border-border text-text-secondary'
            }`}
          >
            <HeartPulse className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-base text-text-primary">Adicionar Cardio?</h3>
            <p className="text-xs text-text-secondary">Opcional • Registre o cardio feito hoje</p>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onToggleCardio()
          }}
          className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-300 shrink-0 ${
            hasCardio ? 'bg-accent' : 'bg-surface border border-border'
          }`}
        >
          <div
            className={`w-5 h-5 rounded-full bg-white transition-transform duration-300 shadow-sm ${
              hasCardio ? 'translate-x-6' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {hasCardio && (
        <div className="p-4 sm:p-5 pt-0 space-y-4 border-t border-border/30 bg-background/30">
          <div className="flex flex-wrap gap-2 pt-4">
            {CARDIO_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => onChangeType(option)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${
                  cardioType === option
                    ? 'bg-accent text-[#09090b] border-accent'
                    : 'bg-surface border-border/60 text-text-secondary hover:text-text-primary hover:border-accent/40'
                }`}
              >
                {option}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={cardioType}
              onChange={(e) => onChangeType(e.target.value)}
              placeholder="Qual cardio? (Ex: Esteira)"
              className="flex-1 px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm font-bold text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
            />
            <div className="relative w-28 shrink-0">
              <input
                type="number"
                min="1"
                value={cardioMinutes}
                onChange={(e) => onChangeMinutes(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2.5 pr-10 bg-background border border-border rounded-xl text-center text-sm font-bold text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-text-secondary">
                min
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}