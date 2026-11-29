'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CheckCircle, Loader2, Timer, Users, X } from 'lucide-react'
import DumbbellLoader from '@/components/DumbbellLoader'
import { useWorkoutSession } from '@/hooks/useWorkoutSession'
import ExerciseCard from './ExerciseCard'
import CardioSection from './CardioSection'
import CancelWorkoutModal from './CancelWorkoutModal'

export default function WorkoutExecution({ workoutId }: { workoutId: string }) {
  const {
    loading,
    starting,
    saving,
    savingStatus,
    canceling,
    workout,
    existingSessionId,
    sessionId,
    isDuoMode,
    setIsDuoMode,
    savedExercises,
    savingExercise,
    unlockedReps,
    unlockedSets,
    logs,
    previousLogs,
    hasCardio,
    setHasCardio,
    cardioType,
    setCardioType,
    cardioMinutes,
    setCardioMinutes,
    handleStartWorkout,
    handleCancelWorkout,
    handleFinishWorkout,
    updateLog,
    handleBlurSet,
    handleSaveExercise,
    unlockSavedExercise,
    toggleUnlockReps,
    toggleUnlockSet,
    moveExercise,
  } = useWorkoutSession(workoutId)

  const [expandedExercises, setExpandedExercises] = useState<Record<string, boolean>>({})
  const [showCancelModal, setShowCancelModal] = useState(false)

  const toggleExercise = (exerciseId: string) => {
    setExpandedExercises((prev) => ({
      ...prev,
      [exerciseId]: !prev[exerciseId],
    }))
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const inputs = Array.from(document.querySelectorAll('.workout-input:not(:disabled)')) as HTMLInputElement[]
      const currentIndex = inputs.indexOf(e.currentTarget)
      if (currentIndex > -1 && currentIndex < inputs.length - 1) {
        inputs[currentIndex + 1].focus()
      }
    }
  }

  const onSaveExercise = async (exerciseId: string) => {
    const ok = await handleSaveExercise(exerciseId)
    if (ok) {
      setExpandedExercises((prev) => ({ ...prev, [exerciseId]: false }))
    }
  }

  if (loading) return <DumbbellLoader fullScreen text="Preparando seu treino..." />
  if (!workout) return <div className="min-h-screen flex items-center justify-center text-text-primary">Treino não encontrado.</div>

  return (
    <div className="min-h-screen bg-background text-text-primary pb-24 relative overflow-hidden">
      {/* OVERLAYS DE LOADING */}
      {starting && <DumbbellLoader fullScreen text="Iniciando treino..." />}
      {saving && <DumbbellLoader fullScreen text={savingStatus || 'Salvando treino...'} />}

      {/* MODAL DE CANCELAMENTO */}
      <CancelWorkoutModal
        isOpen={showCancelModal}
        canceling={canceling}
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleCancelWorkout}
      />

      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0 mix-blend-screen" />
      <div className="fixed bottom-[10%] right-[-10%] w-[30%] h-[30%] bg-accent/5 blur-[100px] rounded-full pointer-events-none z-0 mix-blend-screen" />

      <div className="relative z-10">
        <header className="bg-background/80 backdrop-blur-xl border-b border-border/50 sticky top-0 z-50 px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              title="Voltar ao início (mantém o treino em andamento)"
              className="p-2 -ml-2 text-text-secondary hover:text-accent active:scale-95 transition-all rounded-lg"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <Timer className={`w-5 h-5 shrink-0 ${sessionId ? 'text-accent animate-pulse' : 'text-text-secondary'}`} />
            <h1 className="font-heading font-extrabold text-lg tracking-wide truncate max-w-[150px] sm:max-w-xs">
              {workout.name}
            </h1>
          </div>

          {sessionId && (
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDuoMode(!isDuoMode)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-all active:scale-95 text-xs font-bold ${
                  isDuoMode ? 'bg-accent/10 border-accent/30 text-accent' : 'bg-surface border border-border text-text-secondary'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Dupla</span>
              </button>
              <button
                onClick={() => setShowCancelModal(true)}
                title="Cancelar e descartar treino"
                className="p-2 -mr-2 text-text-secondary hover:text-red-500 active:scale-95 transition-all"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          )}
        </header>

        <main className="max-w-3xl mx-auto px-4 sm:px-6 mt-6">
          {!sessionId ? (
            <div className="animate-fade-in-up">
              <div className="glass p-8 rounded-[2rem] text-center flex flex-col items-center shadow-lg border-t-accent/20">
                <h2 className="text-3xl font-heading font-extrabold mb-2 text-gradient">Pronto para treinar?</h2>
                <p className="text-text-secondary mb-8 font-medium">
                  {workout.exercises.length} exercícios na lista.
                </p>

                <div className="w-full bg-surface-hover/50 border border-border/50 rounded-2xl p-4 mb-8 flex items-center justify-between transition-colors">
                  <div className="flex items-center gap-4">
                    <div
                      className={`p-2.5 rounded-xl transition-all shadow-sm ${
                        isDuoMode ? 'bg-accent/20 text-accent border border-accent/30' : 'bg-surface border border-border text-text-secondary'
                      }`}
                    >
                      <Users className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <span className="font-bold text-text-primary block text-sm">Treinar em Dupla?</span>
                      <span className="text-xs text-text-secondary">Ativar registros para o parceiro</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsDuoMode(!isDuoMode)}
                    className={`w-14 h-7 rounded-full p-1 transition-colors duration-300 shadow-inner ${
                      isDuoMode ? 'bg-accent' : 'bg-surface border border-border'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform duration-300 shadow-md ${
                        isDuoMode ? 'translate-x-7' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <button
                  onClick={handleStartWorkout}
                  disabled={starting}
                  className="w-full py-5 bg-accent text-[#09090b] rounded-2xl font-black text-xl hover:brightness-110 active:scale-[0.98] disabled:opacity-70 shadow-neon transition-all"
                >
                  {existingSessionId ? 'Continuar Treino em Andamento' : 'Iniciar Treino'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6 animate-fade-in-up">
              {workout.exercises.map((exercise, exIndex) => (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  exIndex={exIndex}
                  totalExercises={workout.exercises.length}
                  isSaved={!!savedExercises[exercise.id]}
                  isSaving={!!savingExercise[exercise.id]}
                  isExpanded={!!expandedExercises[exercise.id]}
                  isDuoMode={isDuoMode}
                  previousLog={previousLogs[exercise.id]}
                  exerciseLogs={logs[exercise.id]}
                  unlockedReps={unlockedReps[exercise.id]}
                  unlockedSets={unlockedSets[exercise.id]}
                  onToggleExpand={() => toggleExercise(exercise.id)}
                  onMove={(direction) => moveExercise(exIndex, direction)}
                  onUpdateLog={(setIndex, field, value) => updateLog(exercise.id, setIndex, field, value)}
                  onBlurSet={(setIndex, isPartner) => handleBlurSet(exercise.id, setIndex, isPartner)}
                  onKeyDown={handleKeyDown}
                  onToggleUnlockReps={(setIndex) => toggleUnlockReps(exercise.id, setIndex)}
                  onToggleUnlockSet={(setIndex) => toggleUnlockSet(exercise.id, setIndex)}
                  onSaveExercise={() => onSaveExercise(exercise.id)}
                  onEditExercise={() => unlockSavedExercise(exercise.id)}
                />
              ))}

              <CardioSection
                hasCardio={hasCardio}
                cardioType={cardioType}
                cardioMinutes={cardioMinutes}
                onToggleCardio={() => setHasCardio(!hasCardio)}
                onChangeType={setCardioType}
                onChangeMinutes={setCardioMinutes}
              />

              <div className="pt-4 pb-8">
                <button
                  onClick={handleFinishWorkout}
                  disabled={saving}
                  className="w-full py-5 bg-accent text-[#09090b] rounded-2xl font-black text-xl flex justify-center items-center gap-3 hover:brightness-110 active:scale-[0.98] disabled:opacity-70 shadow-neon transition-all"
                >
                  {saving ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <>
                      <CheckCircle className="w-6 h-6" /> Finalizar Treino
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}