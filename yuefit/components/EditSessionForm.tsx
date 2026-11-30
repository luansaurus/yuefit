'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createBrowserClient } from '@supabase/ssr'
import { ArrowLeft, Dumbbell, Save, Trash2, Users, Calendar } from 'lucide-react'
import DumbbellLoader from '@/components/DumbbellLoader'
import { useToast } from '@/contexts/ToastContext'

type EditableLog = {
  id: string
  exercise_id: string
  exercise_name: string
  set_number: number
  weight: string
  reps: string
  is_partner: boolean
}

export default function EditSessionForm({ sessionId }: { sessionId: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingText, setSavingText] = useState('')
  const toast = useToast()

  const [workoutName, setWorkoutName] = useState('Treino')
  const [startedAt, setStartedAt] = useState('')
  const [isSessionOwner, setIsSessionOwner] = useState(true)
  const [logs, setLogs] = useState<EditableLog[]>([])
  const [deletedLogIds, setDeletedLogIds] = useState<string[]>([])

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  useEffect(() => {
    async function loadSession() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data, error } = await supabase
        .from('workout_sessions')
        .select(`
          id, user_id, started_at,
          workouts ( name ),
          workout_logs (
            id, exercise_id, set_number, weight, reps, is_partner,
            exercises ( name )
          )
        `)
        .eq('id', sessionId)
        .single()

      if (error || !data) {
        router.push('/history')
        return
      }

      const workoutObj: any = Array.isArray(data.workouts) ? data.workouts[0] : data.workouts
      setWorkoutName(workoutObj?.name || 'Treino Livre')
      setStartedAt(data.started_at)
      setIsSessionOwner(data.user_id === user.id)

      const formattedLogs: EditableLog[] = (data.workout_logs || [])
        .map((log: any) => ({
          id: log.id,
          exercise_id: log.exercise_id,
          exercise_name: log.exercises?.name || 'Exercício',
          set_number: log.set_number,
          weight: String(log.weight ?? ''),
          reps: String(log.reps ?? ''),
          is_partner: !!log.is_partner,
        }))
        .sort((a: EditableLog, b: EditableLog) => a.set_number - b.set_number)

      setLogs(formattedLogs)
      setLoading(false)
    }

    loadSession()
  }, [sessionId, supabase, router])

  const updateLogField = (logId: string, field: 'weight' | 'reps', value: string) => {
    setLogs(prev => prev.map(log => (log.id === logId ? { ...log, [field]: value } : log)))
  }

  const removeLog = (logId: string) => {
    setLogs(prev => prev.filter(log => log.id !== logId))
    setDeletedLogIds(prev => [...prev, logId])
  }

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSavingText('Salvando alterações...')

    try {
      if (deletedLogIds.length > 0) {
        const { error: deleteError } = await supabase
          .from('workout_logs')
          .delete()
          .in('id', deletedLogIds)
        if (deleteError) throw deleteError
      }

      const validRows = logs
        .filter((log) => log.weight !== '' && log.reps !== '')
        .map((log) => ({
          id: log.id,
          session_id: sessionId,
          exercise_id: log.exercise_id,
          set_number: log.set_number,
          weight: parseFloat(log.weight),
          reps: parseInt(log.reps, 10),
          is_partner: log.is_partner,
        }))

      if (validRows.length > 0) {
        const { error: upsertError } = await supabase
          .from('workout_logs')
          .upsert(validRows, { onConflict: 'id' })
        if (upsertError) throw upsertError
      }

      setSavingText('Alterações salvas!')
      router.push('/history')
      router.refresh()
    } catch (err: any) {
      toast.error('Erro ao salvar alterações: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <DumbbellLoader fullScreen text="Carregando sessão..." />

  // Agrupa os logs por exercício para exibição organizada
  const groupedExercises = logs.reduce((acc, log) => {
    if (!acc[log.exercise_id]) {
      acc[log.exercise_id] = { name: log.exercise_name, items: [] }
    }
    acc[log.exercise_id].items.push(log)
    return acc
  }, {} as Record<string, { name: string; items: EditableLog[] }>)

  return (
    <div className="min-h-screen pb-32 bg-background text-text-primary relative overflow-hidden">
      {saving && <DumbbellLoader fullScreen text={savingText} />}

      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0" />

      <header className="bg-background/80 backdrop-blur-xl border-b border-border/50 sticky top-0 z-50 px-6 h-16 flex items-center">
        <div className="max-w-3xl mx-auto w-full flex items-center gap-4">
          <Link
            href="/history"
            className="p-2 text-text-secondary hover:text-accent transition-colors bg-surface border border-border/50 rounded-xl active:scale-95"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="truncate">
            <h1 className="font-heading font-extrabold text-lg truncate">Editar: {workoutName}</h1>
            {startedAt && (
              <p className="text-xs text-text-secondary flex items-center gap-1">
                <Calendar className="w-3 h-3 text-accent" />
                {new Date(startedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 mt-6 relative z-10">
        <form onSubmit={handleSaveChanges} className="space-y-5">
          {Object.entries(groupedExercises).map(([exId, group]) => (
            <div key={exId} className="glass rounded-2xl border border-border/50 overflow-hidden">
              <div className="p-4 bg-surface/60 border-b border-border/30 flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-accent" />
                <h2 className="font-heading font-bold text-base text-text-primary">{group.name}</h2>
              </div>

              <div className="p-4 space-y-2.5">
                {group.items.map((log) => {
                  const isMyLog = isSessionOwner ? !log.is_partner : log.is_partner

                  return (
                    <div
                      key={log.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border ${
                        isMyLog ? 'bg-surface/50 border-border/40' : 'bg-accent/5 border-accent/20'
                      }`}
                    >
                      <div className="w-16 shrink-0 flex flex-col items-center">
                        <span className="font-mono text-[10px] font-bold text-text-secondary uppercase">
                          {log.set_number}ª Série
                        </span>
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 mt-0.5 ${
                            isMyLog ? 'text-text-secondary/70' : 'text-accent'
                          }`}
                        >
                          {!isMyLog && <Users className="w-2.5 h-2.5" />}
                          {isMyLog ? 'Você' : 'Dupla'}
                        </span>
                      </div>

                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="number"
                          step="0.5"
                          required
                          value={log.weight}
                          onChange={(e) => updateLogField(log.id, 'weight', e.target.value)}
                          placeholder="Kg"
                          className="w-full px-3 py-2 bg-background border border-border rounded-lg text-center text-sm font-bold text-text-primary focus:border-accent outline-none"
                        />
                        <span className="text-text-secondary/40 text-xs">✕</span>
                        <input
                          type="number"
                          required
                          value={log.reps}
                          onChange={(e) => updateLogField(log.id, 'reps', e.target.value)}
                          placeholder="Reps"
                          className="w-full px-3 py-2 bg-background border border-border rounded-lg text-center text-sm font-bold text-text-primary focus:border-accent outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => removeLog(log.id)}
                        className="p-2 text-text-secondary/40 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors active:scale-95"
                        title="Remover série"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}

          {logs.length === 0 && (
            <div className="text-center py-12 glass rounded-2xl border border-border/50 text-sm text-text-secondary">
              Nenhuma série restante nesta sessão.
            </div>
          )}

          <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-xl border-t border-border/30 z-40">
            <div className="max-w-3xl mx-auto">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-4 bg-accent text-[#09090b] rounded-2xl font-black text-lg flex justify-center items-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-neon transition-all disabled:opacity-60"
              >
                <Save className="w-5 h-5" /> Salvar Alterações
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}