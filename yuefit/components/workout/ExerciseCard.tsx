'use client'

import {
  AlignLeft,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  History,
  Loader2,
  Pencil,
  Save,
} from 'lucide-react'
import type { ExecutionExercise, LastLogsByExercise } from '@/lib/data/workoutExecution'
import type { SetLog } from '@/hooks/useWorkoutSession'
import SetRow from './SetRow'

type ExerciseCardProps = {
  exercise: ExecutionExercise
  exIndex: number
  totalExercises: number
  isSaved: boolean
  isSaving: boolean
  isExpanded: boolean
  isDuoMode: boolean
  previousLog?: LastLogsByExercise[string]
  exerciseLogs?: Record<number, SetLog>
  unlockedReps?: Record<number, boolean>
  unlockedSets?: Record<number, boolean>
  onToggleExpand: () => void
  onMove: (direction: 'up' | 'down') => void
  onUpdateLog: (setIndex: number, field: keyof SetLog, value: string) => void
  onBlurSet: (setIndex: number, isPartner: boolean) => void
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onToggleUnlockReps: (setIndex: number) => void
  onToggleUnlockSet: (setIndex: number) => void
  onSaveExercise: () => void
  onEditExercise: () => void
}

export default function ExerciseCard({
  exercise,
  exIndex,
  totalExercises,
  isSaved,
  isSaving,
  isExpanded,
  isDuoMode,
  previousLog,
  exerciseLogs,
  unlockedReps,
  unlockedSets,
  onToggleExpand,
  onMove,
  onUpdateLog,
  onBlurSet,
  onKeyDown,
  onToggleUnlockReps,
  onToggleUnlockSet,
  onSaveExercise,
  onEditExercise,
}: ExerciseCardProps) {
  return (
    <div
      className={`glass rounded-[1.5rem] transition-all duration-300 overflow-hidden flex items-stretch ${
        isSaved ? 'border-accent/40 opacity-70' : 'border-border'
      }`}
    >
      <div className="flex flex-col items-center justify-center px-1 sm:px-2 border-r border-border/30 bg-surface-hover/20">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onMove('up')
          }}
          disabled={exIndex === 0}
          className="p-2 -my-1 text-text-secondary/40 hover:text-accent active:scale-90 disabled:opacity-20 disabled:hover:text-text-secondary/40 transition-all"
        >
          <ChevronUp className="w-5 h-5" />
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation()
            onMove('down')
          }}
          disabled={exIndex === totalExercises - 1}
          className="p-2 -my-1 text-text-secondary/40 hover:text-accent active:scale-90 disabled:opacity-20 disabled:hover:text-text-secondary/40 transition-all"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1">
        <div
          onClick={onToggleExpand}
          className={`p-4 sm:p-5 flex justify-between items-start gap-4 cursor-pointer select-none transition-colors hover:bg-surface-hover/40 ${
            isExpanded ? 'bg-surface-hover/20 border-b border-border/30' : ''
          }`}
        >
          <div className="flex-1">
            <span className="text-accent text-[10px] font-bold uppercase tracking-widest block mb-1">
              Ex {exIndex + 1}
            </span>
            <h3
              className={`text-lg font-heading font-bold leading-tight flex items-center flex-wrap gap-2 ${
                isSaved ? 'text-accent' : 'text-text-primary'
              }`}
            >
              {exercise.name}
              {exercise.technique && (
                <span className="px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-accent/10 text-accent border border-accent/20">
                  {exercise.technique}
                </span>
              )}
            </h3>

            {exercise.notes && (
              <p className="text-text-secondary/80 text-xs mt-2 flex items-start gap-1.5">
                <AlignLeft className="w-3.5 h-3.5 shrink-0 mt-0.5 text-accent/50" />
                <span className="italic leading-relaxed">{exercise.notes}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col items-end gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-text-primary font-bold text-sm bg-surface px-3 py-1.5 rounded-xl border border-border/50 whitespace-nowrap shadow-sm">
                {exercise.target_sets}x {exercise.target_reps}
              </span>
            </div>

            {isSaved && !isExpanded && (
              <span className="text-[10px] font-bold text-accent uppercase tracking-widest flex items-center gap-1">
                <CheckCircle className="w-3 h-3" /> Salvo
              </span>
            )}
          </div>
        </div>

        {isExpanded && (
          <div>
            {(previousLog?.personal || (isDuoMode && previousLog?.partner)) && (
              <div className="px-4 sm:px-5 py-3 bg-background border-b border-border/30 flex items-center gap-3">
                <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest flex items-center gap-1.5 shrink-0">
                  <History className="w-3.5 h-3.5" /> Último
                </span>
                <div className="flex gap-2 flex-wrap">
                  {previousLog?.personal && (
                    <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider bg-surface-hover px-2 py-1 rounded-lg border border-border/50">
                      Você: {previousLog.personal.weight}kg{' '}
                      <span className="opacity-50 lowercase">x</span>{' '}
                      {previousLog.personal.reps}
                    </span>
                  )}
                  {isDuoMode && previousLog?.partner && (
                    <span className="text-[10px] font-bold text-accent/80 uppercase tracking-wider bg-accent/5 px-2 py-1 rounded-lg border border-accent/20">
                      Dupla: {previousLog.partner.weight}kg{' '}
                      <span className="opacity-50 lowercase">x</span>{' '}
                      {previousLog.partner.reps}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="p-4 sm:p-5 space-y-3 relative">
              {isSaved && (
                <div className="absolute inset-0 bg-background/50 z-10 pointer-events-none backdrop-blur-[1px]" />
              )}

              {Array.from({ length: exercise.target_sets }).map((_, setIndex) => {
                const isFirstSet = setIndex === 0
                const isSetUnlocked = isFirstSet || !!unlockedSets?.[setIndex]
                const repsUnlocked = isFirstSet ? !!unlockedReps?.[setIndex] : isSetUnlocked
                const isEditActive = isFirstSet ? repsUnlocked : isSetUnlocked

                return (
                  <SetRow
                    key={setIndex}
                    setIndex={setIndex}
                    setLog={exerciseLogs?.[setIndex]}
                    isSaved={isSaved}
                    isDuoMode={isDuoMode}
                    isSetUnlocked={isSetUnlocked}
                    repsUnlocked={repsUnlocked}
                    isEditActive={isEditActive}
                    onChange={(field, value) => onUpdateLog(setIndex, field, value)}
                    onBlur={(isPartner) => onBlurSet(setIndex, isPartner)}
                    onKeyDown={onKeyDown}
                    onToggleEdit={() =>
                      isFirstSet ? onToggleUnlockReps(setIndex) : onToggleUnlockSet(setIndex)
                    }
                  />
                )
              })}
            </div>

            <div className="px-4 sm:px-5 pb-5">
              {isSaved ? (
                <button
                  onClick={onEditExercise}
                  className="w-full py-3 rounded-xl font-bold text-sm flex justify-center items-center gap-2 transition-all active:scale-[0.98] shadow-sm bg-surface-hover border border-border text-text-primary hover:bg-accent/10 hover:border-accent/30"
                >
                  <Pencil className="w-4 h-4" /> Editar Séries
                </button>
              ) : (
                <button
                  onClick={onSaveExercise}
                  disabled={isSaving}
                  className="w-full py-3 rounded-xl font-bold text-sm flex justify-center items-center gap-2 transition-all active:scale-[0.98] shadow-sm bg-surface border border-border text-text-primary hover:bg-accent hover:text-[#09090b] hover:border-accent"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> Salvar Séries
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}