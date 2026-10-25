'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { X, CheckCircle, Timer, Loader2, Users, Info, Save } from 'lucide-react'

type Exercise = {
  id: string
  name: string
  technique: string | null
  notes: string | null
  target_sets: number
  target_reps: string
}

type Workout = {
  id: string
  name: string
  is_duo: boolean
  exercises: Exercise[]
}

export default function WorkoutExecutionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: workoutId } = use(params)
  const router = useRouter()
  
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [workout, setWorkout] = useState<Workout | null>(null)
  
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isDuoMode, setIsDuoMode] = useState(false)
  
  // Estados para salvar por exercício (Checkpoints)
  const [savedExercises, setSavedExercises] = useState<Record<string, boolean>>({})
  const [savingExercise, setSavingExercise] = useState<Record<string, boolean>>({})
  
  const [logs, setLogs] = useState<Record<string, Record<number, any>>>({})

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  useEffect(() => {
    async function loadWorkout() {
      const { data, error } = await supabase
        .from('workouts')
        .select(`
          id, name, is_duo,
          workout_exercises (
            target_sets, target_reps, technique, notes,
            exercises (id, name)
          )
        `)
        .eq('id', workoutId)
        .single()

      if (data && !error) {
        const formattedExercises = data.workout_exercises.map((we: any) => ({
          id: we.exercises.id,
          name: we.exercises.name,
          technique: we.technique,
          notes: we.notes,
          target_sets: we.target_sets,
          target_reps: we.target_reps
        }))

        setWorkout({
          id: data.id,
          name: data.name,
          is_duo: data.is_duo,
          exercises: formattedExercises
        })
        setIsDuoMode(data.is_duo) // Herda a configuração original da ficha
      }
      setLoading(false)
    }
    loadWorkout()
  }, [workoutId, supabase])

  const handleStartWorkout = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !workout) return

    const { data, error } = await supabase
      .from('workout_sessions')
      .insert({ user_id: user.id, workout_id: workoutId })
      .select('id')
      .single()

    if (data && !error) {
      setSessionId(data.id)
      
      const initialLogs: Record<string, Record<number, any>> = {}
      workout.exercises.forEach(ex => {
        initialLogs[ex.id] = {}
        const defaultReps = ex.target_reps.match(/\d+/)?.[0] || '' 
        
        for (let i = 0; i < ex.target_sets; i++) {
          initialLogs[ex.id][i] = { reps: defaultReps }
          if (isDuoMode) {
            initialLogs[ex.id][i].partnerReps = defaultReps
          }
        }
      })
      setLogs(initialLogs)
    }
  }

  const updateLog = (exerciseId: string, setIndex: number, field: string, value: string) => {
    if (savedExercises[exerciseId]) return // Bloqueia edição se já foi salvo
    
    setLogs(prev => ({
      ...prev,
      [exerciseId]: {
        ...(prev[exerciseId] || {}),
        [setIndex]: {
          ...(prev[exerciseId]?.[setIndex] || {}),
          [field]: value
        }
      }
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

  // NOVO: Salva um único exercício no banco
  const handleSaveExercise = async (exerciseId: string) => {
    if (!sessionId) return
    setSavingExercise(prev => ({ ...prev, [exerciseId]: true }))

    const logsToInsert: any[] = []
    const exLogs = logs[exerciseId] || {}

    Object.keys(exLogs).forEach(setIndex => {
      const setData = exLogs[parseInt(setIndex)]
      
      if (setData.weight && setData.reps) {
        logsToInsert.push({
          session_id: sessionId,
          exercise_id: exerciseId,
          set_number: parseInt(setIndex) + 1,
          weight: parseFloat(setData.weight),
          reps: parseInt(setData.reps),
          is_partner: false
        })
      }

      if (isDuoMode && setData.partnerWeight && setData.partnerReps) {
        logsToInsert.push({
          session_id: sessionId,
          exercise_id: exerciseId,
          set_number: parseInt(setIndex) + 1,
          weight: parseFloat(setData.partnerWeight),
          reps: parseInt(setData.partnerReps),
          is_partner: true
        })
      }
    })

    if (logsToInsert.length > 0) {
      await supabase.from('workout_logs').insert(logsToInsert)
    }

    setSavedExercises(prev => ({ ...prev, [exerciseId]: true }))
    setSavingExercise(prev => ({ ...prev, [exerciseId]: false }))
  }

  // ATUALIZADO: Salva apenas o que faltou e encerra a sessão
  const handleFinishWorkout = async () => {
    if (!sessionId || !workout) return
    setSaving(true)

    const logsToInsert: any[] = []

    Object.keys(logs).forEach(exerciseId => {
      // Ignora exercícios que já foram salvos individualmente
      if (savedExercises[exerciseId]) return 

      Object.keys(logs[exerciseId]).forEach(setIndex => {
        const setData = logs[exerciseId][parseInt(setIndex)]
        
        if (setData.weight && setData.reps) {
          logsToInsert.push({ session_id: sessionId, exercise_id: exerciseId, set_number: parseInt(setIndex) + 1, weight: parseFloat(setData.weight), reps: parseInt(setData.reps), is_partner: false })
        }
        if (isDuoMode && setData.partnerWeight && setData.partnerReps) {
          logsToInsert.push({ session_id: sessionId, exercise_id: exerciseId, set_number: parseInt(setIndex) + 1, weight: parseFloat(setData.partnerWeight), reps: parseInt(setData.partnerReps), is_partner: true })
        }
      })
    })

    if (logsToInsert.length > 0) {
      await supabase.from('workout_logs').insert(logsToInsert)
    }

    await supabase.from('workout_sessions').update({ completed_at: new Date().toISOString() }).eq('id', sessionId)

    setSaving(false)
    router.push('/')
    router.refresh()
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-8 h-8 animate-spin text-accent" /></div>
  if (!workout) return <div className="min-h-screen flex items-center justify-center text-text-primary">Treino não encontrado.</div>

  return (
    <div className="min-h-screen bg-background text-text-primary pb-24">
      <header className="bg-surface border-b border-border sticky top-0 z-50 px-6 h-16 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <Timer className={`w-5 h-5 ${sessionId ? 'text-accent animate-pulse' : 'text-text-secondary'}`} />
          <h1 className="font-heading font-bold text-lg">{workout.name}</h1>
        </div>
        <button onClick={() => router.push('/')} className="p-2 -mr-2 text-text-secondary hover:text-red-500 transition-colors">
          <X className="w-6 h-6" />
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 mt-6">
        
        {!sessionId ? (
          <div className="bg-surface p-8 rounded-3xl border border-border text-center flex flex-col items-center mt-12 shadow-lg">
            <h2 className="text-2xl font-heading font-bold mb-2">Pronto para treinar?</h2>
            <p className="text-text-secondary mb-8">
              {workout.exercises.length} exercícios na lista.
            </p>
            
            {/* NOVO: Toggle Dinâmico de Dupla antes de começar */}
            <div className="w-full bg-background border border-border rounded-2xl p-4 mb-8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg transition-colors ${isDuoMode ? 'bg-accent/20 text-accent' : 'bg-surface text-text-secondary'}`}>
                  <Users className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <span className="font-bold text-text-primary block text-sm">Treinar em Dupla?</span>
                  <span className="text-xs text-text-secondary">Liberar campos extras</span>
                </div>
              </div>
              <button 
                onClick={() => setIsDuoMode(!isDuoMode)}
                className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${isDuoMode ? 'bg-accent' : 'bg-border/50'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition-transform duration-300 ${isDuoMode ? 'translate-x-6 shadow-md' : 'translate-x-0'}`} />
              </button>
            </div>

            <button 
              onClick={handleStartWorkout}
              className="w-full py-4 bg-accent text-accent-foreground rounded-2xl font-bold text-xl hover:bg-accent-hover shadow-[0_0_30px_rgba(var(--theme-accent-rgb),0.3)] transition-all"
            >
              Iniciar Treino
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {workout.exercises.map((exercise, exIndex) => {
              const isSaved = savedExercises[exercise.id]
              const isSaving = savingExercise[exercise.id]

              return (
                <div key={exercise.id} className={`bg-surface rounded-xl border transition-colors duration-300 overflow-hidden ${isSaved ? 'border-green-500/50 opacity-80' : 'border-border'}`}>
                  
                  <div className="p-3 border-b border-border/50 bg-surface-hover/30 flex justify-between items-center">
                    <div>
                      <span className="text-accent text-[10px] font-bold uppercase tracking-wider block mb-0.5">
                        Ex {exIndex + 1} • {exercise.target_sets}x {exercise.target_reps}
                      </span>
                      <h3 className={`text-base font-bold leading-tight ${isSaved ? 'text-green-500' : ''}`}>
                        {exercise.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      {exercise.technique && (
                        <span className="bg-accent/10 text-accent text-xs px-2 py-1 rounded border border-accent/20 font-medium">
                          {exercise.technique}
                        </span>
                      )}
                    </div>
                  </div>

                  {exercise.notes && (
                    <div className="px-3 py-2 bg-accent/5 border-b border-accent/10 text-xs text-accent/90 flex items-start gap-2">
                      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {exercise.notes}
                    </div>
                  )}

                  <div className="p-3 space-y-2.5 relative">
                    {/* Overlay visual quando está salvo */}
                    {isSaved && <div className="absolute inset-0 bg-background/40 z-10 pointer-events-none" />}
                    
                    {Array.from({ length: exercise.target_sets }).map((_, setIndex) => (
                      <div key={setIndex} className="flex flex-col gap-1 p-2 bg-background rounded-lg border border-border/50">
                        
                        <div className="flex items-center gap-2">
                          <div className="w-6 text-xs font-bold text-text-secondary text-center">{setIndex + 1}º</div>
                          <input
                            type="number"
                            placeholder="Kg"
                            disabled={isSaved}
                            value={logs[exercise.id]?.[setIndex]?.weight || ''}
                            onChange={(e) => updateLog(exercise.id, setIndex, 'weight', e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="workout-input flex-1 w-0 px-2 py-2 bg-surface border border-border rounded-md text-text-primary focus:border-accent outline-none text-center text-sm font-bold disabled:opacity-50"
                          />
                          <span className="text-text-secondary/50 text-xs">✕</span>
                          <input
                            type="number"
                            placeholder="Reps"
                            disabled={isSaved}
                            value={logs[exercise.id]?.[setIndex]?.reps || ''}
                            onChange={(e) => updateLog(exercise.id, setIndex, 'reps', e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="workout-input flex-1 w-0 px-2 py-2 bg-surface border border-border rounded-md text-text-primary focus:border-accent outline-none text-center text-sm font-bold disabled:opacity-50"
                          />
                        </div>

                        {isDuoMode && (
                          <div className="flex items-center gap-2 mt-1 border-t border-border/30 pt-1.5">
                            <div className="w-6 flex justify-center"><Users className="w-3.5 h-3.5 text-accent" /></div>
                            <input
                              type="number"
                              placeholder="Kg (Dupla)"
                              disabled={isSaved}
                              value={logs[exercise.id]?.[setIndex]?.partnerWeight || ''}
                              onChange={(e) => updateLog(exercise.id, setIndex, 'partnerWeight', e.target.value)}
                              onKeyDown={handleKeyDown}
                              className="workout-input flex-1 w-0 px-2 py-2 bg-surface border border-border rounded-md text-accent focus:border-accent outline-none text-center text-sm font-bold placeholder-accent/30 disabled:opacity-50"
                            />
                            <span className="text-accent/30 text-xs">✕</span>
                            <input
                              type="number"
                              placeholder="Reps (Dupla)"
                              disabled={isSaved}
                              value={logs[exercise.id]?.[setIndex]?.partnerReps || ''}
                              onChange={(e) => updateLog(exercise.id, setIndex, 'partnerReps', e.target.value)}
                              onKeyDown={handleKeyDown}
                              className="workout-input flex-1 w-0 px-2 py-2 bg-surface border border-border rounded-md text-accent focus:border-accent outline-none text-center text-sm font-bold placeholder-accent/30 disabled:opacity-50"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* NOVO: Botão de Salvar individual */}
                  <div className="px-3 pb-3">
                    <button
                      onClick={() => handleSaveExercise(exercise.id)}
                      disabled={isSaved || isSaving}
                      className={`w-full py-2.5 rounded-lg font-bold text-sm flex justify-center items-center gap-2 transition-all ${
                        isSaved 
                          ? 'bg-green-500/10 text-green-500 border border-green-500/20' 
                          : 'bg-background border border-accent/30 text-text-primary hover:bg-accent hover:text-background'
                      }`}
                    >
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                        isSaved ? <><CheckCircle className="w-4 h-4" /> Exercício Concluído</> : <><Save className="w-4 h-4" /> Salvar Exercício</>
                      )}
                    </button>
                  </div>

                </div>
              )
            })}

            <div className="pt-2">
              <button
                onClick={handleFinishWorkout}
                disabled={saving}
                className="w-full py-4 bg-accent text-accent-foreground rounded-2xl font-bold text-lg flex justify-center items-center gap-2 hover:bg-accent-hover disabled:opacity-70 shadow-lg"
              >
                {saving ? <Loader2 className="w-6 h-6 animate-spin" /> : <><CheckCircle className="w-6 h-6" /> Finalizar Treino</>}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}