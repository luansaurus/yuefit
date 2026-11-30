'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createBrowserClient } from '@supabase/ssr'
import { ArrowLeft, Plus, Trash2, Dumbbell, Users, Clock, CheckCircle, Sparkles } from 'lucide-react'
import DumbbellLoader from '@/components/DumbbellLoader'
import { useToast } from '@/contexts/ToastContext'

type FreeSet = {
  id: string
  weight: string
  reps: string
  partnerWeight: string
  partnerReps: string
}

type FreeExercise = {
  id: string
  name: string
  sets: FreeSet[]
}

export default function FreeWorkoutPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [savingText, setSavingText] = useState('')
  const toast = useToast()

  const [customName, setCustomName] = useState('')
  const [durationMin, setDurationMin] = useState('45')
  const [isDuoMode, setIsDuoMode] = useState(false)
  const [exercises, setExercises] = useState<FreeExercise[]>([
    {
      id: crypto.randomUUID(),
      name: '',
      sets: [{ id: crypto.randomUUID(), weight: '0', reps: '15', partnerWeight: '0', partnerReps: '15' }],
    },
  ])

  const [dbExercises, setDbExercises] = useState<{ id: string; name: string; muscle_group: string | null }[]>([])
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  useEffect(() => {
    async function loadExercises() {
      const { data } = await supabase.from('exercises').select('id, name, muscle_group').order('name')
      if (data) setDbExercises(data)
    }
    loadExercises()
  }, [supabase])

  const addExercise = () => {
    setExercises((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: '',
        sets: [{ id: crypto.randomUUID(), weight: '0', reps: '15', partnerWeight: '0', partnerReps: '15' }],
      },
    ])
  }

  const removeExercise = (exId: string) => {
    setExercises((prev) => prev.filter((ex) => ex.id !== exId))
  }

  const updateExerciseName = (exId: string, name: string) => {
    setExercises((prev) => prev.map((ex) => (ex.id === exId ? { ...ex, name } : ex)))
  }

  const addSet = (exId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex
        const last = ex.sets[ex.sets.length - 1]
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: crypto.randomUUID(),
              weight: last?.weight || '0',
              reps: last?.reps || '15',
              partnerWeight: last?.partnerWeight || '0',
              partnerReps: last?.partnerReps || '15',
            },
          ],
        }
      })
    )
  }

  const removeSet = (exId: string, setId: string) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exId && ex.sets.length > 1
          ? { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
          : ex
      )
    )
  }

  const updateSet = (exId: string, setId: string, field: keyof FreeSet, value: string) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exId
          ? {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, [field]: value } : s)),
            }
          : ex
      )
    )
  }

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSavingText('Salvando treino livre...')

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const minutes = Math.max(1, parseInt(durationMin, 10) || 30)
      const completedAt = new Date()
      const startedAt = new Date(completedAt.getTime() - minutes * 60000)

      // 1. Cria a sessão já concluída
      const { data: session, error: sessionError } = await supabase
        .from('workout_sessions')
        .insert({
          user_id: user.id,
          workout_id: null,
          custom_name: customName.trim() || 'Treino Livre',
          started_at: startedAt.toISOString(),
          completed_at: completedAt.toISOString(),
        })
        .select('id')
        .single()

      if (sessionError || !session) throw sessionError || new Error('Erro ao criar sessão')

      // 2. Garante todos os exercícios em 1 chamada RPC
      const validExercises = exercises.filter((ex) => ex.name.trim() !== '')

      if (validExercises.length > 0) {
        const { data: ensuredExercises, error: ensureError } = await supabase.rpc('ensure_exercises', {
          p_names: validExercises.map((ex) => ex.name.trim()),
        })

        if (ensureError) throw ensureError

        const exerciseIdMap = new Map<string, string>()
        ;(ensuredExercises || []).forEach((row: { exercise_id: string; exercise_name: string }) => {
          exerciseIdMap.set(row.exercise_name.trim().toLowerCase(), row.exercise_id)
        })

        // 3. Monta todas as séries em um único array e faz 1 insert em lote
        const logRows: {
          session_id: string
          exercise_id: string
          set_number: number
          weight: number
          reps: number
          is_partner: boolean
        }[] = []

        for (const ex of validExercises) {
          const exerciseId = exerciseIdMap.get(ex.name.trim().toLowerCase())
          if (!exerciseId) continue

          for (let i = 0; i < ex.sets.length; i++) {
            const s = ex.sets[i]
            logRows.push({
              session_id: session.id,
              exercise_id: exerciseId,
              set_number: i + 1,
              weight: parseFloat(s.weight) || 0,
              reps: parseInt(s.reps, 10) || 0,
              is_partner: false,
            })

            if (isDuoMode) {
              logRows.push({
                session_id: session.id,
                exercise_id: exerciseId,
                set_number: i + 1,
                weight: parseFloat(s.partnerWeight) || 0,
                reps: parseInt(s.partnerReps, 10) || 0,
                is_partner: true,
              })
            }
          }
        }

        if (logRows.length > 0) {
          const { error: logsError } = await supabase.from('workout_logs').insert(logRows)
          if (logsError) throw logsError
        }
      }

      setSavingText('Treino salvo! Voltando ao início...')
      router.push('/')
      router.refresh()
    } catch (err: any) {
      toast.error('Erro ao salvar treino livre: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen pb-32 bg-background text-text-primary relative overflow-hidden">
      {saving && <DumbbellLoader fullScreen text={savingText} />}

      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0" />

      <header className="bg-background/80 backdrop-blur-xl border-b border-border/50 sticky top-0 z-50 px-4 sm:px-6 h-16 flex items-center">
        <div className="max-w-3xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 -ml-2 text-text-secondary hover:text-accent active:scale-95 transition-all rounded-xl"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="font-heading font-extrabold text-lg flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" /> Treino Livre
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setIsDuoMode(!isDuoMode)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all active:scale-95 text-xs font-bold ${
              isDuoMode
                ? 'bg-accent/10 border-accent/30 text-accent'
                : 'bg-surface border-border text-text-secondary'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Dupla
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 mt-6 relative z-10">
        <form onSubmit={handleFinish} className="space-y-6">
          {/* Nome + Duração */}
          <div className="glass p-5 rounded-2xl border border-border/50 space-y-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-accent block mb-1.5">
                Nome da Atividade
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Ex: Caminhada + Abdominais em casa"
                className="w-full px-4 py-3 bg-background border border-border rounded-xl text-base font-bold text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2 text-sm font-bold text-text-secondary">
                <Clock className="w-4 h-4 text-accent" /> Duração aproximada (min)
              </div>
              <input
                type="number"
                min="1"
                required
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="w-24 px-3 py-2 bg-background border border-border rounded-xl text-center text-sm font-bold text-text-primary focus:border-accent outline-none"
              />
            </div>
          </div>

          {/* Lista de Exercícios */}
          <div className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-accent" /> Exercícios / Atividades (Opcional)
            </h2>

            {exercises.map((ex) => (
              <div
                key={ex.id}
                className="glass rounded-2xl border border-border/50 p-4 space-y-3 relative"
              >
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={ex.name}
                      onChange={(e) => {
                        updateExerciseName(ex.id, e.target.value)
                        setActiveSearchId(ex.id)
                      }}
                      onFocus={() => setActiveSearchId(ex.id)}
                      onBlur={() => setTimeout(() => setActiveSearchId(null), 200)}
                      placeholder="Ex: Abdominal Supra, Caminhada, Prancha..."
                      className="w-full px-3 py-2 bg-background border border-border rounded-xl font-bold text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
                    />

                    {activeSearchId === ex.id && ex.name.length >= 2 && (
                      <div className="absolute top-full left-0 mt-1.5 w-full max-h-48 overflow-y-auto bg-surface/95 backdrop-blur-xl border border-border/60 rounded-xl shadow-2xl z-50">
                        {dbExercises
                          .filter((d) => d.name.toLowerCase().includes(ex.name.toLowerCase()))
                          .slice(0, 8)
                          .map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                updateExerciseName(ex.id, d.name)
                                setActiveSearchId(null)
                              }}
                              className="w-full text-left px-3.5 py-2.5 text-sm font-bold text-text-primary hover:bg-accent/10 hover:text-accent border-b border-border/30 last:border-0"
                            >
                              {d.name}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeExercise(ex.id)}
                    className="p-2 text-text-secondary/50 hover:text-red-500 rounded-lg transition-colors"
                    title="Remover exercício"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Séries */}
                <div className="space-y-2">
                  {ex.sets.map((set, sIdx) => (
                    <div
                      key={set.id}
                      className="p-2.5 bg-surface/50 rounded-xl border border-border/30 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-7 text-[11px] font-bold text-text-secondary text-center">
                          {sIdx + 1}º
                        </span>
                        <input
                          type="number"
                          step="0.5"
                          value={set.weight}
                          onChange={(e) => updateSet(ex.id, set.id, 'weight', e.target.value)}
                          placeholder="Kg"
                          className="flex-1 w-0 px-2.5 py-2 bg-background border border-border rounded-lg text-center text-sm font-bold focus:border-accent outline-none"
                        />
                        <span className="text-text-secondary/40 text-xs">✕</span>
                        <input
                          type="number"
                          value={set.reps}
                          onChange={(e) => updateSet(ex.id, set.id, 'reps', e.target.value)}
                          placeholder="Reps"
                          className="flex-1 w-0 px-2.5 py-2 bg-background border border-border rounded-lg text-center text-sm font-bold focus:border-accent outline-none"
                        />
                        {ex.sets.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSet(ex.id, set.id)}
                            className="p-1.5 text-text-secondary/40 hover:text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {isDuoMode && (
                        <div className="flex items-center gap-2 pt-2 border-t border-border/30">
                          <span className="w-7 flex justify-center">
                            <Users className="w-3.5 h-3.5 text-accent/70" />
                          </span>
                          <input
                            type="number"
                            step="0.5"
                            value={set.partnerWeight}
                            onChange={(e) => updateSet(ex.id, set.id, 'partnerWeight', e.target.value)}
                            placeholder="Kg"
                            className="flex-1 w-0 px-2.5 py-2 bg-accent/5 border border-accent/20 rounded-lg text-center text-sm font-bold text-accent focus:border-accent outline-none"
                          />
                          <span className="text-accent/40 text-xs">✕</span>
                          <input
                            type="number"
                            value={set.partnerReps}
                            onChange={(e) => updateSet(ex.id, set.id, 'partnerReps', e.target.value)}
                            placeholder="Reps"
                            className="flex-1 w-0 px-2.5 py-2 bg-accent/5 border border-accent/20 rounded-lg text-center text-sm font-bold text-accent focus:border-accent outline-none"
                          />
                          {ex.sets.length > 1 && <div className="w-6" />}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => addSet(ex.id)}
                  className="w-full py-2 rounded-xl border border-dashed border-border/60 text-xs font-bold text-text-secondary hover:text-accent hover:border-accent/50 transition-colors"
                >
                  + Adicionar Série
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={addExercise}
              className="w-full py-3.5 rounded-2xl border-2 border-dashed border-border/50 text-sm font-bold text-text-secondary hover:border-accent/50 hover:text-accent hover:bg-accent/5 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Adicionar Exercício
            </button>
          </div>

          {/* Botão Salvar */}
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-xl border-t border-border/30 z-40">
            <div className="max-w-3xl mx-auto">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-4 bg-accent text-[#09090b] rounded-2xl font-black text-lg flex justify-center items-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-neon transition-all disabled:opacity-60"
              >
                <CheckCircle className="w-5 h-5" /> Salvar Treino Livre
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}