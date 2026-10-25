'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { X, CheckCircle, Timer, Loader2, Users, Info, Save, AlignLeft } from 'lucide-react'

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
        setIsDuoMode(data.is_duo)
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
    if (savedExercises[exerciseId]) return
    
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

  const handleFinishWorkout = async () => {
    if (!sessionId || !workout) return
    setSaving(true)

    const logsToInsert: any[] = []

    Object.keys(logs).forEach(exerciseId => {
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
    <div className="min-h-screen bg-background text-text-primary pb-24 relative overflow-hidden">
      
      {/* Luzes Neon */}
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0 mix-blend-screen" />
      <div className="fixed bottom-[10%] right-[-10%] w-[30%] h-[30%] bg-accent/5 blur-[100px] rounded-full pointer-events-none z-0 mix-blend-screen" />

      <div className="relative z-10">
        <header className="bg-background/80 backdrop-blur-xl border-b border-border/50 sticky top-0 z-50 px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Timer className={`w-5 h-5 ${sessionId ? 'text-accent animate-pulse' : 'text-text-secondary'}`} />
            <h1 className="font-heading font-extrabold text-lg tracking-wide">{workout.name}</h1>
          </div>
          <button onClick={() => router.push('/')} className="p-2 -mr-2 text-text-secondary hover:text-red-500 transition-colors">
            <X className="w-6 h-6" />
          </button>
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
                    <div className={`p-2.5 rounded-xl transition-all shadow-sm ${isDuoMode ? 'bg-accent/20 text-accent border border-accent/30' : 'bg-surface border border-border text-text-secondary'}`}>
                      <Users className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <span className="font-bold text-text-primary block text-sm">Treinar em Dupla?</span>
                      <span className="text-xs text-text-secondary">Ativar registros para o parceiro</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsDuoMode(!isDuoMode)}
                    className={`w-14 h-7 rounded-full p-1 transition-colors duration-300 shadow-inner ${isDuoMode ? 'bg-accent' : 'bg-surface border border-border'}`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white transition-transform duration-300 shadow-md ${isDuoMode ? 'translate-x-7' : 'translate-x-0'}`} />
                  </button>
                </div>

                <button 
                  onClick={handleStartWorkout}
                  className="w-full py-5 bg-accent text-[#09090b] rounded-2xl font-black text-xl hover:brightness-110 shadow-neon transition-all"
                >
                  Iniciar Treino
                </button>
              </div>

              {/* O NOVO PREVIEW DO TREINO */}
              <div className="mt-8 px-2 animate-fade-in-up delay-100">
                <h3 className="text-sm font-bold text-text-secondary uppercase tracking-widest mb-4 px-2">Prévia do Treino</h3>
                <div className="space-y-3">
                  {workout.exercises.map((ex, idx) => (
                    <div key={ex.id} className="glass p-4 rounded-2xl border-l-4 border-l-border hover:border-l-accent transition-colors">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <p className="font-bold text-text-primary flex items-center flex-wrap gap-2 text-sm">
                            <span className="text-accent font-mono text-xs w-4">{idx + 1}.</span> 
                            {ex.name}
                            {ex.technique && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-accent/10 text-accent border border-accent/20">
                                {ex.technique}
                              </span>
                            )}
                          </p>
                          {ex.notes && (
                            <p className="text-text-secondary/80 text-xs pl-7 mt-1.5 flex items-start gap-1.5">
                              <AlignLeft className="w-3 h-3 shrink-0 text-accent/50 mt-0.5" />
                              <span className="italic leading-relaxed">{ex.notes}</span>
                            </p>
                          )}
                        </div>
                        <span className="text-accent font-bold text-xs whitespace-nowrap bg-accent/10 px-2 py-1 rounded-lg">
                          {ex.target_sets}x {ex.target_reps}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6 animate-fade-in-up">
              {workout.exercises.map((exercise, exIndex) => {
                const isSaved = savedExercises[exercise.id]
                const isSaving = savingExercise[exercise.id]

                return (
                  <div key={exercise.id} className={`glass rounded-[1.5rem] transition-all duration-300 overflow-hidden ${isSaved ? 'border-green-500/50 opacity-70' : 'border-border'}`}>
                    
                    <div className="p-4 border-b border-border/30 bg-surface-hover/20 flex justify-between items-start gap-4">
                      <div>
                        <span className="text-accent text-[10px] font-bold uppercase tracking-widest block mb-1">
                          Ex {exIndex + 1}
                        </span>
                        <h3 className={`text-lg font-heading font-bold leading-tight flex items-center flex-wrap gap-2 ${isSaved ? 'text-green-500' : 'text-text-primary'}`}>
                          {exercise.name}
                          {exercise.technique && (
                            <span className="px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-accent/10 text-accent border border-accent/20">
                              {exercise.technique}
                            </span>
                          )}
                        </h3>
                      </div>
                      <span className="text-text-secondary font-bold text-sm bg-surface px-3 py-1.5 rounded-xl border border-border/50 whitespace-nowrap">
                        {exercise.target_sets}x {exercise.target_reps}
                      </span>
                    </div>

                    {exercise.notes && (
                      <div className="px-4 py-3 bg-surface-hover/30 border-b border-border/30 text-xs text-text-secondary flex items-start gap-2">
                        <AlignLeft className="w-4 h-4 shrink-0 mt-0.5 text-accent/50" /> 
                        <span className="italic leading-relaxed">{exercise.notes}</span>
                      </div>
                    )}

                    <div className="p-4 space-y-3 relative">
                      {isSaved && <div className="absolute inset-0 bg-background/50 z-10 pointer-events-none backdrop-blur-[1px]" />}
                      
                      {Array.from({ length: exercise.target_sets }).map((_, setIndex) => (
                        <div key={setIndex} className="flex flex-col gap-1.5 p-3 bg-surface/50 rounded-xl border border-border/30">
                          
                          <div className="flex items-center gap-3">
                            <div className="w-8 text-xs font-bold text-text-secondary/70 text-center">{setIndex + 1}º</div>
                            <input
                              type="number"
                              placeholder="Kg"
                              disabled={isSaved}
                              value={logs[exercise.id]?.[setIndex]?.weight || ''}
                              onChange={(e) => updateLog(exercise.id, setIndex, 'weight', e.target.value)}
                              onKeyDown={handleKeyDown}
                              className="workout-input flex-1 w-0 px-3 py-2.5 bg-background border border-border rounded-lg text-text-primary focus:border-accent outline-none text-center text-sm font-bold disabled:opacity-50 transition-colors"
                            />
                            <span className="text-text-secondary/30 text-xs">✕</span>
                            <input
                              type="number"
                              placeholder="Reps"
                              disabled={isSaved}
                              value={logs[exercise.id]?.[setIndex]?.reps || ''}
                              onChange={(e) => updateLog(exercise.id, setIndex, 'reps', e.target.value)}
                              onKeyDown={handleKeyDown}
                              className="workout-input flex-1 w-0 px-3 py-2.5 bg-background border border-border rounded-lg text-text-primary focus:border-accent outline-none text-center text-sm font-bold disabled:opacity-50 transition-colors"
                            />
                          </div>

                          {isDuoMode && (
                            <div className="flex items-center gap-3 mt-1.5 border-t border-border/30 pt-3">
                              <div className="w-8 flex justify-center"><Users className="w-4 h-4 text-accent/70" /></div>
                              <input
                                type="number"
                                placeholder="Kg (Dupla)"
                                disabled={isSaved}
                                value={logs[exercise.id]?.[setIndex]?.partnerWeight || ''}
                                onChange={(e) => updateLog(exercise.id, setIndex, 'partnerWeight', e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="workout-input flex-1 w-0 px-3 py-2.5 bg-accent/5 border border-accent/20 rounded-lg text-accent focus:border-accent outline-none text-center text-sm font-bold placeholder-accent/30 disabled:opacity-50 transition-colors"
                              />
                              <span className="text-accent/30 text-xs">✕</span>
                              <input
                                type="number"
                                placeholder="Reps (Dupla)"
                                disabled={isSaved}
                                value={logs[exercise.id]?.[setIndex]?.partnerReps || ''}
                                onChange={(e) => updateLog(exercise.id, setIndex, 'partnerReps', e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="workout-input flex-1 w-0 px-3 py-2.5 bg-accent/5 border border-accent/20 rounded-lg text-accent focus:border-accent outline-none text-center text-sm font-bold placeholder-accent/30 disabled:opacity-50 transition-colors"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="px-4 pb-4">
                      <button
                        onClick={() => handleSaveExercise(exercise.id)}
                        disabled={isSaved || isSaving}
                        className={`w-full py-3 rounded-xl font-bold text-sm flex justify-center items-center gap-2 transition-all shadow-sm ${
                          isSaved 
                            ? 'bg-green-500/10 text-green-500 border border-green-500/20' 
                            : 'bg-surface-hover border border-border text-text-primary hover:bg-accent hover:text-[#09090b] hover:border-accent'
                        }`}
                      >
                        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                          isSaved ? <><CheckCircle className="w-4 h-4" /> Exercício Salvo</> : <><Save className="w-4 h-4" /> Salvar Séries</>
                        )}
                      </button>
                    </div>

                  </div>
                )
              })}

              <div className="pt-4 pb-8">
                <button
                  onClick={handleFinishWorkout}
                  disabled={saving}
                  className="w-full py-5 bg-accent text-[#09090b] rounded-2xl font-black text-xl flex justify-center items-center gap-3 hover:brightness-110 disabled:opacity-70 shadow-neon transition-all"
                >
                  {saving ? <Loader2 className="w-6 h-6 animate-spin" /> : <><CheckCircle className="w-6 h-6" /> Finalizar Treino</>}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}