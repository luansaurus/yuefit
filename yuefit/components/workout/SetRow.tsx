'use client'

import { Pencil, Users, X } from 'lucide-react'
import type { SetLog } from '@/hooks/useWorkoutSession'

type SetRowProps = {
  setIndex: number
  setLog?: SetLog
  isSaved: boolean
  isDuoMode: boolean
  isSetUnlocked: boolean
  repsUnlocked: boolean
  isEditActive: boolean
  onChange: (field: keyof SetLog, value: string) => void
  onBlur: (isPartner: boolean) => void
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onToggleEdit: () => void
}

export default function SetRow({
  setIndex,
  setLog,
  isSaved,
  isDuoMode,
  isSetUnlocked,
  repsUnlocked,
  isEditActive,
  onChange,
  onBlur,
  onKeyDown,
  onToggleEdit,
}: SetRowProps) {
  const isFirstSet = setIndex === 0

  return (
    <div className="flex flex-col gap-1.5 p-3 bg-surface/50 rounded-xl border border-border/30">
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="w-8 text-xs font-bold text-text-secondary/70 text-center shrink-0">
          {setIndex + 1}º
        </div>

        <input
          type="number"
          placeholder="Kg"
          disabled={isSaved || !isSetUnlocked}
          value={setLog?.weight || ''}
          onChange={(e) => onChange('weight', e.target.value)}
          onBlur={() => onBlur(false)}
          onKeyDown={onKeyDown}
          className="workout-input flex-1 w-0 px-3 py-2.5 bg-background border border-border rounded-lg text-text-primary focus:border-accent outline-none text-center text-sm font-bold disabled:opacity-50 transition-colors"
        />
        <span className="text-text-secondary/30 text-xs">✕</span>

        <input
          type="number"
          placeholder="Reps"
          disabled={isSaved || !repsUnlocked}
          value={setLog?.reps || ''}
          onChange={(e) => onChange('reps', e.target.value)}
          onBlur={() => onBlur(false)}
          onKeyDown={onKeyDown}
          className="workout-input flex-1 w-0 px-3 py-2.5 bg-background border border-border rounded-lg text-text-primary focus:border-accent outline-none text-center text-sm font-bold disabled:opacity-50 transition-colors"
        />

        {!isSaved && (
          <button
            type="button"
            onClick={onToggleEdit}
            title={
              isFirstSet
                ? isEditActive
                  ? 'Fechar edição de repetições'
                  : 'Editar repetições'
                : isEditActive
                  ? 'Cancelar edição desta série'
                  : `Editar ${setIndex + 1}ª série individualmente`
            }
            className={`p-2 rounded-lg transition-colors active:scale-95 shrink-0 ${
              isEditActive
                ? 'text-red-400 hover:text-red-500 hover:bg-red-500/10'
                : 'text-text-secondary/50 hover:text-accent hover:bg-accent/10'
            }`}
          >
            {isEditActive ? <X className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
          </button>
        )}
      </div>

      {isDuoMode && (
        <div className="flex items-center gap-2 sm:gap-3 mt-1.5 border-t border-border/30 pt-3">
          <div className="w-8 flex justify-center shrink-0">
            <Users className="w-4 h-4 text-accent/70" />
          </div>

          <input
            type="number"
            placeholder="Kg (Dupla)"
            disabled={isSaved || !isSetUnlocked}
            value={setLog?.partnerWeight || ''}
            onChange={(e) => onChange('partnerWeight', e.target.value)}
            onBlur={() => onBlur(true)}
            onKeyDown={onKeyDown}
            className="workout-input flex-1 w-0 px-3 py-2.5 bg-accent/5 border border-accent/20 rounded-lg text-accent focus:border-accent outline-none text-center text-sm font-bold placeholder-accent/30 disabled:opacity-50 transition-colors"
          />
          <span className="text-accent/30 text-xs">✕</span>

          <input
            type="number"
            placeholder="Reps (Dupla)"
            disabled={isSaved || !repsUnlocked}
            value={setLog?.partnerReps || ''}
            onChange={(e) => onChange('partnerReps', e.target.value)}
            onBlur={() => onBlur(true)}
            onKeyDown={onKeyDown}
            className="workout-input flex-1 w-0 px-3 py-2.5 bg-accent/5 border border-accent/20 rounded-lg text-accent focus:border-accent outline-none text-center text-sm font-bold placeholder-accent/30 disabled:opacity-50 transition-colors"
          />

          {!isSaved && <div className="w-8 shrink-0" />}
        </div>
      )}
    </div>
  )
}