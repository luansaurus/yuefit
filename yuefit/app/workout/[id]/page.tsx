'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { X, CheckCircle, Timer, Loader2, Users, Save, AlignLeft } from 'lucide-react'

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
  routine_id: string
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
  
  const [existingSessionId, setExistingSessionId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isDuoMode, setIsDuoMode] = useState(false)
  
  const [savedExercises, setSavedExercises] = useState<Record<string, boolean>>({})
  const [savingExercise, setSavingExercise] = useState<Record<string, boolean>>({})
  
  const [logs, setLogs] = useState<Record<string, Record<number, any>>>({})
  const [logIds, setLogIds] = useState<Record<string, Record<number, any>>>({}) // Rastreia o ID do log no banco para fazer UPDATE ao invés de INSERT

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  useEffect(() => {
    async function loadWorkoutAndSession() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // 1. Carrega os dados da Ficha
      const { data: workoutData, error: workoutError } = await supabase
        .from('workouts')
        .select(`
          id, name, is_duo, routine_id,
          workout_exercises (
            target_sets, target_reps, technique, notes,
            exercises (id, name)
          )
        `)
        .eq('id', workoutId)
        .single()

      if (workoutError || !workoutData) {
        setLoading(false)
        return
      }

      const formattedExercises = workoutData.workout_exercises.map((we: any) => ({
        id: we.exercises.id,
        name: we.exercises.name,
        technique: we.technique,
        notes: we.notes,
        target_sets: we.target_sets,
        target_reps: we.target_reps
      }))

      setWorkout({
        id: workoutData.id,
        routine_id: workoutData.routine_id,
        name: workoutData.name,
        is_duo: workoutData.is_duo,
        exercises: formattedExercises
      })
      setIsDuoMode(workoutData.is_duo)

      // 2. Procura se existe um treino "Em Andamento" (sem data de conclusão)
      const { data: sessionData } = await supabase
        .from('workout_sessions')
        .select('id')
        .eq('workout_id', workoutId)
        .eq('user_id', user.id)
        .is('completed_at', null)
        .maybeSingle()

      const loadedLogs: Record<string, Record<number, any>> = {}
      const loadedLogIds: Record<string, Record<number, any>> = {}

      if (sessionData) {
        setExistingSessionId(sessionData.id)
        
        // 3. Se achou sessão aberta, recupera tudo que a pessoa já tinha digitado
        const { data: dbLogs } = await supabase.from('workout_logs').select('*').eq('session_id', sessionData.id)
        
        if (dbLogs) {
          dbLogs.forEach(log => {
            const exId = log.exercise_id
            const sIdx = log.set_number - 1 // Banco começa no 1, UI começa no 0

            if (!loadedLogs[exId]) loadedLogs[exId] = {}
            if (!loadedLogs[exId][sIdx]) loadedLogs[exId][sIdx] = {}
            if (!loadedLogIds[exId]) loadedLogIds[exId] = {}
            if (!loadedLogIds[exId][sIdx]) loadedLogIds[exId][sIdx] = {}

            if (log.is_partner) {
              loadedLogs[exId][sIdx].partnerWeight = log.weight.toString()
              loadedLogs[exId][sIdx].partnerReps = log.reps.toString()
              loadedLogIds[exId][sIdx].partner = log.id
            } else {
              loadedLogs[exId][sIdx].weight = log.weight.toString()
              loadedLogs[exId][sIdx].reps = log.reps.toString()
              loadedLogIds[exId][sIdx].personal = log.id
            }
          })
        }
      }

      // 4. Mescla o que veio do banco (se houver) com os valores padrão
      const initialLogs: Record<string, Record<number, any>> = {}
      formattedExercises.forEach(ex => {
        initialLogs[ex.id] = {}
        const defaultReps = ex.target_reps.match(/\d+/)?.[0] || '' 
        
        for (let i = 0; i < ex.target_sets; i++) {
          initialLogs[ex.id][i] = loadedLogs[ex.id]?.[i] || { reps: defaultReps }
          if (workoutData.is_duo && !initialLogs[ex.id][i].partnerReps) {
            initialLogs[ex.id][i].partnerReps = defaultReps
          }
        }
      })
      
      setLogs(initialLogs)
      setLogIds(loadedLogIds)
      setLoading(false)
    }

    loadWorkoutAndSession()
  }, [workoutId, supabase])

  const handleStartWorkout = async () => {
    if (!workout) return

    if (existingSessionId) {
      setSessionId(existingSessionId)
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase
      .from('workout_sessions')
      .insert({ user_id: user.id, workout_id: workoutId })
      .select('id')
      .single()

    if (data && !error) {
      setSessionId(data.id)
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

  // NOVA FUNÇÃO: Auto-Salvar quando sair do input (onBlur)
  const handleAutoSaveSet = async (exerciseId: string, setIndex: number, isPartner: boolean = false) => {
    if (!sessionId) return
    const setData = logs[exerciseId]?.[setIndex]
    if (!setData) return

    const weight = isPartner ? setData.partnerWeight : setData.weight
    const reps = isPartner ? setData.partnerReps : setData.reps

    // Só salva se os dois campos estiverem preenchidos
    if (!weight || !reps) return 

    const logIdKey = isPartner ? 'partner' : 'personal'
    const existingId = logIds[exerciseId]?.[setIndex]?.[logIdKey]

    if (existingId) {
      // Já existe no banco, apenas atualiza
      await supabase.from('workout_logs').update({
        weight: parseFloat(weight),
        reps: parseInt(reps)
      }).eq('id', existingId)
    } else {
      // Não existe no banco, cria e salva o ID retornado
      const { data } = await supabase.from('workout_logs').insert({
        session_id: sessionId,
        exercise_id: exerciseId,
        set_number: setIndex + 1,
        weight: parseFloat(weight),
        reps: parseInt(reps),
        is_partner: isPartner
      }).select('id').single()

      if (data) {
        setLogIds(prev => ({
          ...prev,
          [exerciseId]: {
            ...(prev[exerciseId] || {}),
            [setIndex]: {
              ...(prev[exerciseId]?.[setIndex] || {}),
              [logIdKey]: data.id
            }
          }
        }))
      }
    }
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

    // Força o auto-save de todas as séries (caso ele tenha clicado sem sair do campo)
    const ex = workout?.exercises.find(e => e.id === exerciseId)
    if (ex) {
      for (let i = 0; i < ex.target_sets; i++) {
        await handleAutoSaveSet(exerciseId, i, false)
        if (isDuoMode) await handleAutoSaveSet(exerciseId, i, true)
      }
    }

    setSavedExercises(prev => ({ ...prev, [exerciseId]: true }))
    setSavingExercise(prev => ({ ...prev, [exerciseId]: false }))
  }

  const handleFinishWorkout = async () => {
    if (!sessionId || !workout) return
    setSaving(true)

    // Força salvar qualquer exercício que a pessoa esqueceu de clicar em "Salvar Séries"
    for (const ex of workout.exercises) {
      if (!savedExercises[ex.id]) {
        for (let i = 0; i < ex.target_sets; i++) {
          await handleAutoSaveSet(ex.id, i, false)
          if (isDuoMode) await handleAutoSaveSet(ex.id, i, true)
        }
      }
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
                  {existingSessionId ? 'Continuar Treino em Andamento' : 'Iniciar Treino'}
                </button>
              </div>

              <div className="mt-8 px-2 animate-fade-in-up delay-100">
                <div className="flex justify-between items-center mb-4 px-2">
                  <h3 className="text-sm font-bold text-text-secondary uppercase tracking-widest">Prévia do Treino</h3>
                </div>

                <div className="space-y-3">
                  {workout.exercises.map((ex, idx) => (
                    <div key={ex.id} className="glass p-4 rounded-2xl border-l-4 border-l-border">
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
                              onBlur={() => handleAutoSaveSet(exercise.id, setIndex, false)}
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
                              onBlur={() => handleAutoSaveSet(exercise.id, setIndex, false)}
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
                                onBlur={() => handleAutoSaveSet(exercise.id, setIndex, true)}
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
                                onBlur={() => handleAutoSaveSet(exercise.id, setIndex, true)}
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