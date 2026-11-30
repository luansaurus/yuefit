'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  CheckCircle2,
  Dumbbell,
  FolderOpen,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { WEEK_DAYS_SHORT } from '@/lib/constants'
import DumbbellLoader from '@/components/DumbbellLoader'
import { useRoutineForm } from '@/hooks/useRoutineForm'
import ImportRoutineModal from '@/components/routine/ImportRoutineModal'
import WorkoutTabs from '@/components/routine/WorkoutTabs'
import ExerciseEditor from '@/components/routine/ExerciseEditor'

export default function RoutineForm({ routineId }: { routineId?: string }) {
  const {
    isEditing,
    fetching,
    loading,
    routineName,
    setRoutineName,
    workouts,
    activeWorkoutId,
    setActiveWorkoutId,
    activeWorkout,
    dbExercises,
    draggedExerciseId,
    applyImportedRoutine,
    handleAddWorkout,
    handleRemoveWorkout,
    updateWorkout,
    toggleDay,
    handleAddExercise,
    handleRemoveExercise,
    updateExercise,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
    handleSubmit,
  } = useRoutineForm(routineId)

  const [showImportModal, setShowImportModal] = useState(false)
  const [importedBanner, setImportedBanner] = useState(false)
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null)

  if (fetching) {
    return <DumbbellLoader fullScreen text="Carregando ficha..." />
  }

  return (
    <div className="min-h-screen pb-32 bg-background relative selection:bg-accent/30 selection:text-accent">
      {loading && <DumbbellLoader fullScreen text="Salvando ficha..." />}

      <ImportRoutineModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImported={(name, importedWorkouts) => {
          applyImportedRoutine(name, importedWorkouts)
          setImportedBanner(true)
        }}
      />

      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0" />

      <header className="border-b border-border/50 bg-background/60 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link
            href="/routines"
            className="flex items-center gap-2 text-text-secondary hover:text-accent transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="font-heading font-bold text-lg text-text-primary tracking-wide uppercase">
            {isEditing ? 'Editar Ficha' : 'Nova Ficha'}
          </h1>
          <div className="w-5"></div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 mt-8 relative z-10">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Botão de Importar com IA (apenas ao criar nova ficha) */}
          {!isEditing && (
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="w-full p-4 rounded-2xl border border-dashed border-accent/40 bg-accent/5 hover:bg-accent/10 hover:border-accent transition-all flex items-center justify-between gap-4 text-left group active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 text-accent flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-heading font-bold text-sm text-text-primary">
                    Importar ficha com IA
                  </p>
                  <p className="text-xs text-text-secondary">
                    Suba uma foto, PDF ou cole o texto para preencher tudo automaticamente
                  </p>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-accent text-[#09090b] text-xs font-black shrink-0">
                Importar
              </span>
            </button>
          )}

          {importedBanner && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-accent/10 border border-accent/30 text-accent text-xs font-bold">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Ficha preenchida pela IA! Revise os treinos e exercícios abaixo antes de salvar.
              </span>
              <button
                type="button"
                onClick={() => setImportedBanner(false)}
                className="p-1 hover:bg-accent/10 rounded-lg"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="group relative">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-accent/50 to-accent/0 rounded-2xl blur opacity-20 group-focus-within:opacity-50 transition duration-500"></div>
            <div className="relative bg-surface p-6 rounded-2xl border border-border/60">
              <label className="text-xs font-bold text-accent uppercase tracking-wider mb-2 flex items-center gap-2">
                <FolderOpen className="w-4 h-4" /> Nome do Pacote
              </label>
              <input
                type="text"
                required
                value={routineName}
                onChange={(e) => setRoutineName(e.target.value)}
                placeholder="Ex: Projeto Verão 2027"
                className="w-full bg-transparent text-2xl font-heading font-bold text-text-primary placeholder:text-text-secondary/30 focus:outline-none"
              />
            </div>
          </div>

          <WorkoutTabs
            workouts={workouts}
            activeWorkoutId={activeWorkoutId}
            onSelect={setActiveWorkoutId}
            onAdd={handleAddWorkout}
          />

          {activeWorkout && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-6">
              <div className="bg-surface/50 backdrop-blur-md p-6 rounded-3xl border border-border/50 relative overflow-hidden">
                {workouts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveWorkout(activeWorkout.id)}
                    className="absolute top-6 right-6 text-text-secondary hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}

                <input
                  type="text"
                  required
                  value={activeWorkout.name}
                  onChange={(e) => updateWorkout(activeWorkout.id, 'name', e.target.value)}
                  className="w-3/4 bg-transparent text-xl font-heading font-bold text-text-primary focus:outline-none border-b border-transparent focus:border-accent/50 pb-1 mb-6"
                  placeholder="Nome deste Treino"
                />

                <div className="space-y-6">
                  <div>
                    <label className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-3 block">
                      Dias da Semana (Múltiplos)
                    </label>
                    <div className="flex gap-2 justify-between max-w-sm">
                      {WEEK_DAYS_SHORT.map((day) => {
                        const isSelected = activeWorkout.targetDays.includes(day.value)
                        return (
                          <button
                            key={day.value}
                            type="button"
                            onClick={() => toggleDay(activeWorkout.id, day.value)}
                            className={`w-10 h-10 rounded-full font-bold text-sm transition-all duration-300 flex items-center justify-center ${
                              isSelected
                                ? 'bg-accent/20 text-accent border border-accent ring-2 ring-accent/20 ring-offset-2 ring-offset-surface'
                                : 'bg-background border border-border/50 text-text-secondary hover:border-text-secondary'
                            }`}
                          >
                            {day.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4">
                <h3 className="text-sm font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2 mb-2">
                  <Dumbbell className="w-4 h-4" /> Exercícios
                </h3>

                {activeWorkout.exercises.map((ex) => (
                  <ExerciseEditor
                    key={ex.id}
                    exercise={ex}
                    canRemove={activeWorkout.exercises.length > 1}
                    dbExercises={dbExercises}
                    isSearchOpen={activeSearchId === ex.id}
                    isDragged={draggedExerciseId === ex.id}
                    onUpdate={(field, value) =>
                      updateExercise(activeWorkout.id, ex.id, field, value)
                    }
                    onRemove={() => handleRemoveExercise(activeWorkout.id, ex.id)}
                    onSearchFocus={() => setActiveSearchId(ex.id)}
                    onSearchBlur={() => setActiveSearchId(null)}
                    onDragStart={(e) => handleDragStart(e, ex.id)}
                    onDragEnd={handleDragEnd}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, ex.id, activeWorkout.id)}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleAddExercise(activeWorkout.id)}
                className="w-full py-4 rounded-2xl border-2 border-dashed border-border/50 text-text-secondary font-bold hover:border-accent/50 hover:text-accent hover:bg-accent/5 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" /> Adicionar Exercício
              </button>
            </div>
          )}
        </form>
      </main>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-xl border-t border-border/30 z-40">
        <div className="max-w-3xl mx-auto">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-4 bg-accent text-background rounded-2xl font-bold text-lg flex justify-center items-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-[0_0_30px_rgba(var(--theme-accent-rgb),0.2)] disabled:opacity-70 transition-all"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Finalizar e Salvar'}
          </button>
        </div>
      </div>
    </div>
  )
}