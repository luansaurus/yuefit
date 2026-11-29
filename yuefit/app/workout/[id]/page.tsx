'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  X,
  CheckCircle,
  Timer,
  Loader2,
  Users,
  Save,
  AlignLeft,
  Pencil,
  History,
  ChevronDown,
  ChevronUp,
  HeartPulse,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CARDIO_OPTIONS } from '@/lib/constants'
import DumbbellLoader from '@/components/DumbbellLoader'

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

type LogRow = {
  id: string
  session_id: string
  exercise_id: string
  set_number: number
  weight: number
  reps: number
  is_partner: boolean
}

export default function WorkoutExecutionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: workoutId } = use(params)
  const router = useRouter()

  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savingStatus, setSavingStatus] = useState<string>('')
  const [canceling, setCanceling] = useState(false)
  const [workout, setWorkout] = useState<Workout | null>(null)

  const [existingSessionId, setExistingSessionId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isDuoMode, setIsDuoMode] = useState(false)

  const [savedExercises, setSavedExercises] = useState<Record<string, boolean>>({})
  const [savingExercise, setSavingExercise] = useState<Record<string, boolean>>({})

  const [expandedExercises, setExpandedExercises] = useState<Record<string, boolean>>({})
  const [unlockedReps, setUnlockedReps] = useState<Record<string, Record<number, boolean>>>({})
  const [unlockedSets, setUnlockedSets] = useState<Record<string, Record<number, boolean>>>({})

  const [logs, setLogs] = useState<Record<string, Record<number, any>>>({})
  const [logIds, setLogIds] = useState<Record<string, Record<number, any>>>({})

  const [previousLogs, setPreviousLogs] = useState<Record<string, any>>({})
  const [showCancelModal, setShowCancelModal] = useState(false)

  const [hasCardio, setHasCardio] = useState(false)
  const [cardioType, setCardioType] = useState('')
  const [cardioMinutes, setCardioMinutes] = useState('')

  const supabase = createClient()

  useEffect(() => {
    async function loadWorkoutAndSession() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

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
        target_reps: we.target_reps,
      }))

      setWorkout({
        id: workoutData.id,
        routine_id: workoutData.routine_id,
        name: workoutData.name,
        is_duo: !!workoutData.is_duo,
        exercises: formattedExercises,
      })
      setIsDuoMode(!!workoutData.is_duo)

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
        const { data: dbLogs } = await supabase.from('workout_logs').select('*').eq('session_id', sessionData.id)

        if (dbLogs) {
          dbLogs.forEach((log) => {
            const exId = log.exercise_id
            const sIdx = log.set_number - 1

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

      const exerciseIds = formattedExercises.map((e: any) => e.id)

      const { data: historyData } = await supabase
        .from('workout_logs')
        .select('exercise_id, weight, reps, is_partner, created_at, workout_sessions!inner(user_id, completed_at)')
        .in('exercise_id', exerciseIds)
        .eq('workout_sessions.user_id', user.id)
        .not('workout_sessions.completed_at', 'is', null)
        .order('created_at', { ascending: false })
        .limit(300)

      const lastLogsRecord: Record<
        string,
        { personal?: { weight: string; reps: string }; partner?: { weight: string; reps: string } }
      > = {}

      if (historyData) {
        historyData.forEach((log: any) => {
          if (!lastLogsRecord[log.exercise_id]) lastLogsRecord[log.exercise_id] = {}

          if (log.is_partner && !lastLogsRecord[log.exercise_id].partner) {
            lastLogsRecord[log.exercise_id].partner = { weight: log.weight, reps: log.reps }
          } else if (!log.is_partner && !lastLogsRecord[log.exercise_id].personal) {
            lastLogsRecord[log.exercise_id].personal = { weight: log.weight, reps: log.reps }
          }
        })
      }
      setPreviousLogs(lastLogsRecord)

      const initialLogs: Record<string, Record<number, any>> = {}
      formattedExercises.forEach((ex: any) => {
        initialLogs[ex.id] = {}
        const defaultReps = ex.target_reps.match(/\d+/)?.[0] || ''

        for (let i = 0; i < ex.target_sets; i++) {
          const currentLog = loadedLogs[ex.id]?.[i] || {}

          const prevPersonal = lastLogsRecord[ex.id]?.personal
          const prevPartner = lastLogsRecord[ex.id]?.partner

          initialLogs[ex.id][i] = {
            weight: currentLog.weight || prevPersonal?.weight || '',
            reps: currentLog.reps || prevPersonal?.reps || defaultReps,
            partnerWeight: currentLog.partnerWeight || prevPartner?.weight || '',
            partnerReps: currentLog.partnerReps || prevPartner?.reps || defaultReps,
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
    if (!workout || starting) return
    setStarting(true)

    if (existingSessionId) {
      setSessionId(existingSessionId)
      setStarting(false)
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setStarting(false)
      return
    }

    const { data, error } = await supabase
      .from('workout_sessions')
      .insert({ user_id: user.id, workout_id: workoutId })
      .select('id')
      .single()

    if (data && !error) {
      setSessionId(data.id)
    }
    setStarting(false)
  }

  const handleCancelWorkout = async () => {
    if (!sessionId) {
      router.push('/')
      return
    }
    setCanceling(true)
    await supabase.from('workout_sessions').delete().eq('id', sessionId)
    router.push('/')
    router.refresh()
  }

  const updateLog = (exerciseId: string, setIndex: number, field: string, value: string) => {
    if (savedExercises[exerciseId]) return
    const exercise = workout?.exercises.find((e) => e.id === exerciseId)
    const totalSets = exercise?.target_sets || 1

    setLogs((prev) => {
      const exerciseLogs = { ...(prev[exerciseId] || {}) }
      exerciseLogs[setIndex] = {
        ...(exerciseLogs[setIndex] || {}),
        [field]: value,
      }

      if (setIndex === 0) {
        for (let i = 1; i < totalSets; i++) {
          if (!unlockedSets[exerciseId]?.[i]) {
            exerciseLogs[i] = {
              ...(exerciseLogs[i] || {}),
              [field]: value,
            }
          }
        }
      }

      return {
        ...prev,
        [exerciseId]: exerciseLogs,
      }
    })
  }

  const mergeNewLogIds = (
    newIds: Record<string, Record<number, { personal?: string; partner?: string }>>
  ) => {
    if (Object.keys(newIds).length === 0) return
    setLogIds((prev) => {
      const next = { ...prev }
      for (const exId of Object.keys(newIds)) {
        next[exId] = { ...(next[exId] || {}) }
        for (const sIdxStr of Object.keys(newIds[exId])) {
          const sIdx = Number(sIdxStr)
          next[exId][sIdx] = {
            ...(next[exId][sIdx] || {}),
            ...newIds[exId][sIdx],
          }
        }
      }
      return next
    })
  }

  const buildRowForSet = (
    exerciseId: string,
    setIndex: number,
    isPartner: boolean,
    forceZero: boolean,
    newIdsCollector: Record<string, Record<number, { personal?: string; partner?: string }>>
  ): LogRow | null => {
    if (!sessionId) return null
    const setData = logs[exerciseId]?.[setIndex] || {}

    const rawWeight = isPartner ? setData.partnerWeight : setData.weight
    const rawReps = isPartner ? setData.partnerReps : setData.reps

    if (!forceZero && (!rawWeight || !rawReps)) return null

    const finalWeight = rawWeight !== undefined && rawWeight !== '' ? parseFloat(rawWeight) : 0
    const finalReps = rawReps !== undefined && rawReps !== '' ? parseInt(rawReps, 10) : 0

    const logIdKey = isPartner ? 'partner' : 'personal'
    let id = logIds[exerciseId]?.[setIndex]?.[logIdKey]

    if (!id) {
      id = crypto.randomUUID()
      if (!newIdsCollector[exerciseId]) newIdsCollector[exerciseId] = {}
      if (!newIdsCollector[exerciseId][setIndex]) newIdsCollector[exerciseId][setIndex] = {}
      newIdsCollector[exerciseId][setIndex][logIdKey] = id
    }

    return {
      id,
      session_id: sessionId,
      exercise_id: exerciseId,
      set_number: setIndex + 1,
      weight: finalWeight,
      reps: finalReps,
      is_partner: isPartner,
    }
  }

  const buildLogRows = (exerciseIds: string[], forceZero: boolean): LogRow[] => {
    if (!sessionId || !workout) return []
    const rows: LogRow[] = []
    const newIds: Record<string, Record<number, { personal?: string; partner?: string }>> = {}

    for (const exerciseId of exerciseIds) {
      const ex = workout.exercises.find((e) => e.id === exerciseId)
      if (!ex) continue

      for (let i = 0; i < ex.target_sets; i++) {
        const personalRow = buildRowForSet(exerciseId, i, false, forceZero, newIds)
        if (personalRow) rows.push(personalRow)

        if (isDuoMode) {
          const partnerRow = buildRowForSet(exerciseId, i, true, forceZero, newIds)
          if (partnerRow) rows.push(partnerRow)
        }
      }
    }

    mergeNewLogIds(newIds)
    return rows
  }

  const saveLogRows = async (rows: LogRow[]): Promise<boolean> => {
    if (rows.length === 0) return true
    const { error } = await supabase
      .from('workout_logs')
      .upsert(rows, { onConflict: 'id' })

    if (error) {
      console.error('Erro ao salvar séries:', error)
      alert('Erro ao salvar séries: ' + error.message)
      return false
    }
    return true
  }

  const handleAutoSaveSet = async (
    exerciseId: string,
    setIndex: number,
    isPartner: boolean = false,
    forceZero: boolean = false
  ) => {
    const newIds: Record<string, Record<number, { personal?: string; partner?: string }>> = {}
    const row = buildRowForSet(exerciseId, setIndex, isPartner, forceZero, newIds)
    if (!row) return

    mergeNewLogIds(newIds)
    await saveLogRows([row])
  }

  const handleBlurSet = async (exerciseId: string, setIndex: number, isPartner: boolean = false) => {
    if (setIndex === 0) {
      const exercise = workout?.exercises.find((e) => e.id === exerciseId)
      const totalSets = exercise?.target_sets || 1
      const rows: LogRow[] = []
      const newIds: Record<string, Record<number, { personal?: string; partner?: string }>> = {}

      for (let i = 0; i < totalSets; i++) {
        if (i === 0 || !unlockedSets[exerciseId]?.[i]) {
          const row = buildRowForSet(exerciseId, i, isPartner, false, newIds)
          if (row) rows.push(row)
        }
      }

      mergeNewLogIds(newIds)
      await saveLogRows(rows)
    } else {
      await handleAutoSaveSet(exerciseId, setIndex, isPartner, false)
    }
  }

  const toggleExercise = (exerciseId: string) => {
    setExpandedExercises((prev) => ({
      ...prev,
      [exerciseId]: !prev[exerciseId],
    }))
  }

  const toggleUnlockReps = (exerciseId: string, setIndex: number) => {
    const isCurrentlyUnlocked = !!unlockedReps[exerciseId]?.[setIndex]
    setUnlockedReps((prev) => ({
      ...prev,
      [exerciseId]: {
        ...(prev[exerciseId] || {}),
        [setIndex]: !isCurrentlyUnlocked,
      },
    }))
  }

  const toggleUnlockSet = (exerciseId: string, setIndex: number) => {
    const isCurrentlyUnlocked = !!unlockedSets[exerciseId]?.[setIndex]

    setUnlockedSets((prev) => ({
      ...prev,
      [exerciseId]: {
        ...(prev[exerciseId] || {}),
        [setIndex]: !isCurrentlyUnlocked,
      },
    }))

    if (isCurrentlyUnlocked) {
      setLogs((prev) => {
        const firstSet = prev[exerciseId]?.[0]
        if (!firstSet) return prev
        return {
          ...prev,
          [exerciseId]: {
            ...(prev[exerciseId] || {}),
            [setIndex]: { ...firstSet },
          },
        }
      })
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
    setSavingExercise((prev) => ({ ...prev, [exerciseId]: true }))

    const rows = buildLogRows([exerciseId], false)
    const ok = await saveLogRows(rows)

    if (ok) {
      setSavedExercises((prev) => ({ ...prev, [exerciseId]: true }))
      setExpandedExercises((prev) => ({ ...prev, [exerciseId]: false }))
    }
    setSavingExercise((prev) => ({ ...prev, [exerciseId]: false }))
  }

  const handleFinishWorkout = async () => {
    if (!sessionId || !workout) return
    setSaving(true)
    setSavingStatus('Salvando todas as séries...')

    try {
      const unsavedExerciseIds = workout.exercises
        .filter((ex) => !savedExercises[ex.id])
        .map((ex) => ex.id)

      const rows = buildLogRows(unsavedExerciseIds, true)
      const ok = await saveLogRows(rows)
      if (!ok) return

      setSavingStatus('Finalizando sessão de treino...')
      const updatePayload: {
        completed_at: string
        cardio_type?: string
        cardio_minutes?: number
      } = {
        completed_at: new Date().toISOString(),
      }

      const parsedMinutes = parseInt(cardioMinutes, 10)
      if (hasCardio && cardioType.trim() && parsedMinutes > 0) {
        updatePayload.cardio_type = cardioType.trim()
        updatePayload.cardio_minutes = parsedMinutes
      }

      const { error: sessionError } = await supabase
        .from('workout_sessions')
        .update(updatePayload)
        .eq('id', sessionId)

      if (sessionError) throw sessionError

      setSavingStatus('Treino salvo! Voltando ao início...')
      router.push('/')
      router.refresh()
    } catch (error: any) {
      alert('Erro ao finalizar treino: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  const moveExercise = (index: number, direction: 'up' | 'down') => {
    if (!workout) return
    const newExercises = [...workout.exercises]

    if (direction === 'up' && index > 0) {
      const temp = newExercises[index - 1]
      newExercises[index - 1] = newExercises[index]
      newExercises[index] = temp
    } else if (direction === 'down' && index < newExercises.length - 1) {
      const temp = newExercises[index + 1]
      newExercises[index + 1] = newExercises[index]
      newExercises[index] = temp
    } else {
      return
    }

    setWorkout({ ...workout, exercises: newExercises })
  }

  if (loading) return <DumbbellLoader fullScreen text="Preparando seu treino..." />
  if (!workout) return <div className="min-h-screen flex items-center justify-center text-text-primary">Treino não encontrado.</div>

  return (
    <div className="min-h-screen bg-background text-text-primary pb-24 relative overflow-hidden">
      {/* OVERLAYS DE LOADING */}
      {starting && <DumbbellLoader fullScreen text="Iniciando treino..." />}
      {saving && <DumbbellLoader fullScreen text={savingStatus || 'Salvando treino...'} />}

      {/* MODAL DE CANCELAMENTO */}
      {showCancelModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface border border-border/50 p-6 rounded-3xl max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-heading font-bold text-text-primary mb-2 text-center">Cancelar Treino?</h3>
            <p className="text-sm text-text-secondary mb-6 text-center">
              Você perderá todo o progresso desta sessão. Se quiser apenas sair e continuar depois, use a seta de voltar no canto esquerdo.
            </p>
            <div className="flex gap-3 w-full">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 py-3 bg-background border border-border rounded-xl font-bold text-text-primary hover:bg-surface-hover active:scale-[0.98] transition-all"
              >
                Não, voltar
              </button>
              <button
                onClick={handleCancelWorkout}
                disabled={canceling}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold flex justify-center items-center gap-2 hover:bg-red-600 active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(239,68,68,0.3)]"
              >
                {canceling ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Sim, abortar'}
              </button>
            </div>
          </div>
        </div>
      )}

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
              {workout.exercises.map((exercise, exIndex) => {
                const isSaved = savedExercises[exercise.id]
                const isSaving = savingExercise[exercise.id]
                const isExpanded = expandedExercises[exercise.id]

                return (
                  <div
                    key={exercise.id}
                    className={`glass rounded-[1.5rem] transition-all duration-300 overflow-hidden flex items-stretch ${
                      isSaved ? 'border-accent/40 opacity-70' : 'border-border'
                    }`}
                  >
                    <div className="flex flex-col items-center justify-center px-1 sm:px-2 border-r border-border/30 bg-surface-hover/20">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          moveExercise(exIndex, 'up')
                        }}
                        disabled={exIndex === 0}
                        className="p-2 -my-1 text-text-secondary/40 hover:text-accent active:scale-90 disabled:opacity-20 disabled:hover:text-text-secondary/40 transition-all"
                      >
                        <ChevronUp className="w-5 h-5" />
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          moveExercise(exIndex, 'down')
                        }}
                        disabled={exIndex === workout.exercises.length - 1}
                        className="p-2 -my-1 text-text-secondary/40 hover:text-accent active:scale-90 disabled:opacity-20 disabled:hover:text-text-secondary/40 transition-all"
                      >
                        <ChevronDown className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex-1">
                      <div
                        onClick={() => toggleExercise(exercise.id)}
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
                          {(previousLogs[exercise.id]?.personal ||
                            (isDuoMode && previousLogs[exercise.id]?.partner)) && (
                            <div className="px-4 sm:px-5 py-3 bg-background border-b border-border/30 flex items-center gap-3">
                              <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest flex items-center gap-1.5 shrink-0">
                                <History className="w-3.5 h-3.5" /> Último
                              </span>
                              <div className="flex gap-2 flex-wrap">
                                {previousLogs[exercise.id]?.personal && (
                                  <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider bg-surface-hover px-2 py-1 rounded-lg border border-border/50">
                                    Você: {previousLogs[exercise.id].personal.weight}kg{' '}
                                    <span className="opacity-50 lowercase">x</span>{' '}
                                    {previousLogs[exercise.id].personal.reps}
                                  </span>
                                )}
                                {isDuoMode && previousLogs[exercise.id]?.partner && (
                                  <span className="text-[10px] font-bold text-accent/80 uppercase tracking-wider bg-accent/5 px-2 py-1 rounded-lg border border-accent/20">
                                    Dupla: {previousLogs[exercise.id].partner.weight}kg{' '}
                                    <span className="opacity-50 lowercase">x</span>{' '}
                                    {previousLogs[exercise.id].partner.reps}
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
                              const isSetUnlocked = isFirstSet || !!unlockedSets[exercise.id]?.[setIndex]
                              const repsUnlocked = isFirstSet
                                ? !!unlockedReps[exercise.id]?.[setIndex]
                                : isSetUnlocked
                              const isEditActive = isFirstSet ? repsUnlocked : isSetUnlocked

                              return (
                                <div
                                  key={setIndex}
                                  className="flex flex-col gap-1.5 p-3 bg-surface/50 rounded-xl border border-border/30"
                                >
                                  <div className="flex items-center gap-2 sm:gap-3">
                                    <div className="w-8 text-xs font-bold text-text-secondary/70 text-center shrink-0">
                                      {setIndex + 1}º
                                    </div>

                                    <input
                                      type="number"
                                      placeholder="Kg"
                                      disabled={isSaved || !isSetUnlocked}
                                      value={logs[exercise.id]?.[setIndex]?.weight || ''}
                                      onChange={(e) => updateLog(exercise.id, setIndex, 'weight', e.target.value)}
                                      onBlur={() => handleBlurSet(exercise.id, setIndex, false)}
                                      onKeyDown={handleKeyDown}
                                      className="workout-input flex-1 w-0 px-3 py-2.5 bg-background border border-border rounded-lg text-text-primary focus:border-accent outline-none text-center text-sm font-bold disabled:opacity-50 transition-colors"
                                    />
                                    <span className="text-text-secondary/30 text-xs">✕</span>

                                    <input
                                      type="number"
                                      placeholder="Reps"
                                      disabled={isSaved || !repsUnlocked}
                                      value={logs[exercise.id]?.[setIndex]?.reps || ''}
                                      onChange={(e) => updateLog(exercise.id, setIndex, 'reps', e.target.value)}
                                      onBlur={() => handleBlurSet(exercise.id, setIndex, false)}
                                      onKeyDown={handleKeyDown}
                                      className="workout-input flex-1 w-0 px-3 py-2.5 bg-background border border-border rounded-lg text-text-primary focus:border-accent outline-none text-center text-sm font-bold disabled:opacity-50 transition-colors"
                                    />

                                    {!isSaved && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          isFirstSet
                                            ? toggleUnlockReps(exercise.id, setIndex)
                                            : toggleUnlockSet(exercise.id, setIndex)
                                        }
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
                                        value={logs[exercise.id]?.[setIndex]?.partnerWeight || ''}
                                        onChange={(e) =>
                                          updateLog(exercise.id, setIndex, 'partnerWeight', e.target.value)
                                        }
                                        onBlur={() => handleBlurSet(exercise.id, setIndex, true)}
                                        onKeyDown={handleKeyDown}
                                        className="workout-input flex-1 w-0 px-3 py-2.5 bg-accent/5 border border-accent/20 rounded-lg text-accent focus:border-accent outline-none text-center text-sm font-bold placeholder-accent/30 disabled:opacity-50 transition-colors"
                                      />
                                      <span className="text-accent/30 text-xs">✕</span>

                                      <input
                                        type="number"
                                        placeholder="Reps (Dupla)"
                                        disabled={isSaved || !repsUnlocked}
                                        value={logs[exercise.id]?.[setIndex]?.partnerReps || ''}
                                        onChange={(e) =>
                                          updateLog(exercise.id, setIndex, 'partnerReps', e.target.value)
                                        }
                                        onBlur={() => handleBlurSet(exercise.id, setIndex, true)}
                                        onKeyDown={handleKeyDown}
                                        className="workout-input flex-1 w-0 px-3 py-2.5 bg-accent/5 border border-accent/20 rounded-lg text-accent focus:border-accent outline-none text-center text-sm font-bold placeholder-accent/30 disabled:opacity-50 transition-colors"
                                      />

                                      {!isSaved && <div className="w-8 shrink-0" />}
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>

                          <div className="px-4 sm:px-5 pb-5">
                            {isSaved ? (
                              <button
                                onClick={() => {
                                  setSavedExercises((prev) => ({ ...prev, [exercise.id]: false }))
                                }}
                                className="w-full py-3 rounded-xl font-bold text-sm flex justify-center items-center gap-2 transition-all active:scale-[0.98] shadow-sm bg-surface-hover border border-border text-text-primary hover:bg-accent/10 hover:border-accent/30"
                              >
                                <Pencil className="w-4 h-4" /> Editar Séries
                              </button>
                            ) : (
                              <button
                                onClick={() => handleSaveExercise(exercise.id)}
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
              })}

              {/* BLOCO DE CARDIO OPCIONAL */}
              <div className="glass rounded-[1.5rem] border border-border overflow-hidden transition-all">
                <div
                  onClick={() => setHasCardio(!hasCardio)}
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
                      setHasCardio(!hasCardio)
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
                          onClick={() => setCardioType(option)}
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
                        onChange={(e) => setCardioType(e.target.value)}
                        placeholder="Qual cardio? (Ex: Esteira)"
                        className="flex-1 px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm font-bold text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
                      />
                      <div className="relative w-28 shrink-0">
                        <input
                          type="number"
                          min="1"
                          value={cardioMinutes}
                          onChange={(e) => setCardioMinutes(e.target.value)}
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