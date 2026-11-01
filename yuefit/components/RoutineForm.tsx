'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { ArrowLeft, Plus, Trash2, Dumbbell, Loader2, FolderOpen, GripVertical } from 'lucide-react'
import Link from 'next/link'

type ExerciseInput = {
  id: string
  name: string
  sets: string
  reps: string
  technique: string
  notes: string
}

type WorkoutInput = {
  id: string
  name: string
  targetDays: number[]
  isDuo: boolean
  exercises: ExerciseInput[]
}

const DAYS_OF_WEEK = [
  { value: 0, label: 'D' }, { value: 1, label: 'S' }, { value: 2, label: 'T' },
  { value: 3, label: 'Q' }, { value: 4, label: 'Q' }, { value: 5, label: 'S' }, { value: 6, label: 'S' }
]
const TECHNIQUES = ['Padrão', 'Até a falha', 'Drop Set', 'Rest-Pause', 'Pirâmide', 'Bi-set']

export default function RoutineForm({ routineId }: { routineId?: string }) {
  const router = useRouter()
  const isEditing = !!routineId

  const [fetching, setFetching] = useState(true)
  const [loading, setLoading] = useState(false)
  const [routineName, setRoutineName] = useState('')
  const [workouts, setWorkouts] = useState<WorkoutInput[]>([])
  const [activeWorkoutId, setActiveWorkoutId] = useState('')

  const [dbExercises, setDbExercises] = useState<{name: string, muscle_group: string}[]>([])
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null)
  
  // ESTADOS DO DRAG AND DROP
  const [draggedExerciseId, setDraggedExerciseId] = useState<string | null>(null)

  const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

  useEffect(() => {
    async function loadData() {
      const { data: exData } = await supabase.from('exercises').select('name, muscle_group').order('name')
      if (exData) setDbExercises(exData)

      if (isEditing) {
        const { data, error } = await supabase
          .from('routines')
          .select(`
            name,
            workouts (
              id, name, target_days, is_duo, created_at,
              workout_exercises (
                target_sets, target_reps, technique, sort_order, notes,
                exercises (name)
              )
            )
          `)
          .eq('id', routineId)
          .single()

        if (error || !data) {
          alert('Erro ao carregar ficha.')
          router.push('/routines')
          return
        }

        setRoutineName(data.name)
        
        if (data.workouts && data.workouts.length > 0) {
          const sortedWorkouts = data.workouts.sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
          
          const mappedWorkouts: WorkoutInput[] = sortedWorkouts.map((w: any) => ({
            id: w.id,
            name: w.name,
            targetDays: w.target_days || [],
            isDuo: w.is_duo,
            exercises: w.workout_exercises
              .sort((a: any, b: any) => a.sort_order - b.sort_order)
              .map((we: any) => ({
                id: crypto.randomUUID(),
                name: we.exercises.name,
                sets: we.target_sets.toString(),
                reps: we.target_reps,
                technique: we.technique || 'Padrão',
                notes: we.notes || ''
              }))
          }))
          setWorkouts(mappedWorkouts)
          setActiveWorkoutId(mappedWorkouts[0].id)
        }
      } else {
        const initialId = 'temp-' + crypto.randomUUID()
        setWorkouts([{ 
          id: initialId, name: 'Treino A', targetDays: [], isDuo: false, 
          exercises: [{ id: crypto.randomUUID(), name: '', sets: '4', reps: '10-12', technique: 'Padrão', notes: '' }] 
        }])
        setActiveWorkoutId(initialId)
      }
      setFetching(false)
    }

    loadData()
  }, [routineId, isEditing, supabase, router])

  const handleAddWorkout = () => {
    const newId = 'temp-' + crypto.randomUUID()
    const nextLetter = String.fromCharCode(65 + workouts.length)
    setWorkouts([...workouts, { id: newId, name: `Treino ${nextLetter}`, targetDays: [], isDuo: false, exercises: [] }])
    setActiveWorkoutId(newId)
  }

  const handleRemoveWorkout = (id: string) => {
    if (workouts.length > 1) {
      const filtered = workouts.filter(w => w.id !== id)
      setWorkouts(filtered)
      if (activeWorkoutId === id) setActiveWorkoutId(filtered[0].id)
    }
  }

  const updateWorkout = (id: string, field: keyof WorkoutInput, value: any) => {
    setWorkouts(workouts.map(w => w.id === id ? { ...w, [field]: value } : w))
  }

  const toggleDay = (workoutId: string, dayValue: number) => {
    setWorkouts(workouts.map(w => {
      if (w.id === workoutId) {
        const days = w.targetDays.includes(dayValue) 
          ? w.targetDays.filter(d => d !== dayValue) 
          : [...w.targetDays, dayValue].sort()
        return { ...w, targetDays: days }
      }
      return w
    }))
  }

  const handleAddExercise = (workoutId: string) => {
    setWorkouts(workouts.map(w => w.id === workoutId ? { ...w, exercises: [...w.exercises, { id: crypto.randomUUID(), name: '', sets: '4', reps: '10-12', technique: 'Padrão', notes: '' }] } : w))
  }

  const handleRemoveExercise = (workoutId: string, exerciseId: string) => {
    setWorkouts(workouts.map(w => (w.id === workoutId && w.exercises.length > 1) ? { ...w, exercises: w.exercises.filter(e => e.id !== exerciseId) } : w))
  }

  const updateExercise = (workoutId: string, exerciseId: string, field: keyof ExerciseInput, value: string) => {
    setWorkouts(workouts.map(w => w.id === workoutId ? { ...w, exercises: w.exercises.map(e => e.id === exerciseId ? { ...e, [field]: value } : e) } : w))
  }

  // LÓGICA DE DRAG AND DROP (ARRASTE E SOLTE)
  const handleDragStart = (e: React.DragEvent, exerciseId: string) => {
    setDraggedExerciseId(exerciseId)
    // Efeito visual sutil de quem está sendo arrastado
    e.currentTarget.classList.add('opacity-50', 'scale-[0.98]')
  }

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedExerciseId(null)
    e.currentTarget.classList.remove('opacity-50', 'scale-[0.98]')
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault() // Necessário para permitir o "drop"
  }

  const handleDrop = (e: React.DragEvent, targetExerciseId: string, workoutId: string) => {
    e.preventDefault()
    if (!draggedExerciseId || draggedExerciseId === targetExerciseId) return

    setWorkouts(currentWorkouts => {
      return currentWorkouts.map(w => {
        if (w.id !== workoutId) return w

        const newExercises = [...w.exercises]
        const draggedIndex = newExercises.findIndex(ex => ex.id === draggedExerciseId)
        const targetIndex = newExercises.findIndex(ex => ex.id === targetExerciseId)

        // Remove o arrastado da posição antiga e insere na nova
        const [draggedItem] = newExercises.splice(draggedIndex, 1)
        newExercises.splice(targetIndex, 0, draggedItem)

        return { ...w, exercises: newExercises }
      })
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    try {
      let currentRoutineId = routineId

      if (isEditing && currentRoutineId) {
        await supabase.from('routines').update({ name: routineName }).eq('id', currentRoutineId)
      } else {
        const { data: newRoutine, error: routineError } = await supabase.from('routines').insert({ name: routineName }).select('id').single()
        if (routineError) throw routineError
        currentRoutineId = newRoutine.id
      }

      if (isEditing && currentRoutineId) {
        const activeWorkoutIds = workouts.filter(w => !w.id.startsWith('temp-')).map(w => w.id)
        const { data: existingWorkouts } = await supabase.from('workouts').select('id').eq('routine_id', currentRoutineId)
        const idsToDelete = (existingWorkouts?.map(w => w.id) || []).filter(id => !activeWorkoutIds.includes(id))
        if (idsToDelete.length > 0) {
          await supabase.from('workouts').delete().in('id', idsToDelete)
        }
      }

      for (const workout of workouts) {
        let currentDbWorkoutId = workout.id

        if (workout.id.startsWith('temp-')) {
          const { data: newWorkout, error: workoutError } = await supabase.from('workouts')
            .insert({ routine_id: currentRoutineId, name: workout.name, target_days: workout.targetDays, is_duo: workout.isDuo })
            .select('id').single()
            
          if (workoutError) throw workoutError
          currentDbWorkoutId = newWorkout.id
        } else {
          await supabase.from('workouts')
            .update({ name: workout.name, target_days: workout.targetDays, is_duo: workout.isDuo })
            .eq('id', currentDbWorkoutId)
        }

        await supabase.from('workout_exercises').delete().eq('workout_id', currentDbWorkoutId)

        for (let i = 0; i < workout.exercises.length; i++) {
          const ex = workout.exercises[i]
          
          let { data: existingEx } = await supabase.from('exercises').select('id').ilike('name', ex.name).single()
          let exerciseId = existingEx?.id
          
          if (!exerciseId) {
            const { data: newEx } = await supabase.from('exercises').insert({ name: ex.name }).select('id').single()
            exerciseId = newEx?.id
          }

          if (exerciseId) {
            await supabase.from('workout_exercises').insert({
              workout_id: currentDbWorkoutId, 
              exercise_id: exerciseId, 
              sort_order: i + 1, 
              target_sets: parseInt(ex.sets), 
              target_reps: ex.reps, 
              technique: ex.technique === 'Padrão' ? null : ex.technique,
              notes: ex.notes
            })
          }
        }
      }
      
      router.push('/routines')
      router.refresh()
    } catch (error: any) {
      alert('Erro ao salvar: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const activeWorkout = workouts.find(w => w.id === activeWorkoutId)

  if (fetching) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-10 h-10 animate-spin text-accent" /></div>
  }

  return (
    <div className="min-h-screen pb-32 bg-background relative selection:bg-accent/30 selection:text-accent">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0" />

      <header className="border-b border-border/50 bg-background/60 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/routines" className="flex items-center gap-2 text-text-secondary hover:text-accent transition-colors">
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
          
          <div className="group relative">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-accent/50 to-accent/0 rounded-2xl blur opacity-20 group-focus-within:opacity-50 transition duration-500"></div>
            <div className="relative bg-surface p-6 rounded-2xl border border-border/60">
              <label className="text-xs font-bold text-accent uppercase tracking-wider mb-2 flex items-center gap-2">
                <FolderOpen className="w-4 h-4" /> Nome do Pacote
              </label>
              <input
                type="text" required value={routineName} onChange={(e) => setRoutineName(e.target.value)}
                placeholder="Ex: Projeto Verão 2027"
                className="w-full bg-transparent text-2xl font-heading font-bold text-text-primary placeholder:text-text-secondary/30 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x">
            {workouts.map((w) => (
              <button
                key={w.id} type="button" onClick={() => setActiveWorkoutId(w.id)}
                className={`snap-center flex-shrink-0 px-6 py-2.5 rounded-full font-bold text-sm transition-all duration-300 ${
                  activeWorkoutId === w.id 
                    ? 'bg-accent text-background shadow-[0_0_20px_rgba(var(--theme-accent-rgb),0.4)] scale-105' 
                    : 'bg-surface border border-border/50 text-text-secondary hover:text-text-primary'
                }`}
              >
                {w.name}
              </button>
            ))}
            <button
              type="button" onClick={handleAddWorkout}
              className="snap-center flex-shrink-0 w-10 h-10 rounded-full border border-dashed border-text-secondary/50 text-text-secondary flex items-center justify-center hover:border-accent hover:text-accent transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          {activeWorkout && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-6">
              <div className="bg-surface/50 backdrop-blur-md p-6 rounded-3xl border border-border/50 relative overflow-hidden">
                {workouts.length > 1 && (
                  <button type="button" onClick={() => handleRemoveWorkout(activeWorkout.id)} className="absolute top-6 right-6 text-text-secondary hover:text-red-500 transition-colors">
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
                
                <input
                  type="text" required value={activeWorkout.name} onChange={(e) => updateWorkout(activeWorkout.id, 'name', e.target.value)}
                  className="w-3/4 bg-transparent text-xl font-heading font-bold text-text-primary focus:outline-none border-b border-transparent focus:border-accent/50 pb-1 mb-6"
                  placeholder="Nome deste Treino"
                />

                <div className="space-y-6">
                  <div>
                    <label className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-3 block">Dias da Semana (Múltiplos)</label>
                    <div className="flex gap-2 justify-between max-w-sm">
                      {DAYS_OF_WEEK.map((day) => {
                        const isSelected = activeWorkout.targetDays.includes(day.value)
                        return (
                          <button
                            key={day.value} type="button" onClick={() => toggleDay(activeWorkout.id, day.value)}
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
                
                {activeWorkout.exercises.map((ex, index) => (
                  <div 
                    key={ex.id} 
                    draggable // ATIVA O ARRASTE NESTE CONTAINER
                    onDragStart={(e) => handleDragStart(e, ex.id)}
                    onDragEnd={handleDragEnd}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, ex.id, activeWorkout.id)}
                    className={`group relative bg-surface border rounded-2xl flex items-stretch overflow-visible transition-all duration-300 ${
                      activeSearchId === ex.id ? 'border-accent/50 shadow-md' : 'border-border/50 hover:border-accent/30'
                    } ${draggedExerciseId === ex.id ? 'opacity-50 scale-95 border-dashed border-accent' : ''}`}
                  >
                    {/* Haste colorida lateral */}
                    <div className={`w-1.5 bg-border/50 transition-colors rounded-l-2xl ${activeSearchId === ex.id ? 'bg-accent' : 'group-hover:bg-accent/50'}`} />
                    
                    <div className="flex-1 p-4">
                      
                      <div className="flex justify-between items-start gap-4 mb-3">
                        <div className="flex-1 flex items-center gap-3 relative">
                          {/* ÍCONE DE GRIP: Cursor de agarrar */}
                          <div className="cursor-grab active:cursor-grabbing p-1 -ml-1 hover:bg-surface-hover rounded-md transition-colors">
                            <GripVertical className="w-4 h-4 text-text-secondary/50" />
                          </div>
                          
                          <div className="relative w-full">
                            <input
                              type="text" required value={ex.name} 
                              onChange={(e) => {
                                updateExercise(activeWorkout.id, ex.id, 'name', e.target.value)
                                setActiveSearchId(ex.id)
                              }}
                              onFocus={() => setActiveSearchId(ex.id)}
                              onBlur={() => setTimeout(() => setActiveSearchId(null), 200)}
                              placeholder="Buscar exercício..."
                              className="w-full bg-transparent font-bold text-text-primary placeholder:text-text-secondary/50 focus:outline-none py-1"
                            />
                            
                            {activeSearchId === ex.id && ex.name.length >= 3 && (
                              <div className="absolute top-full left-0 mt-2 w-full max-h-60 overflow-y-auto bg-surface/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl z-[100] flex flex-col">
                                {dbExercises
                                  .filter(dbEx => dbEx.name.toLowerCase().includes(ex.name.toLowerCase()))
                                  .map(dbEx => (
                                  <button
                                    key={dbEx.name} type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault(); 
                                      updateExercise(activeWorkout.id, ex.id, 'name', dbEx.name)
                                      setActiveSearchId(null)
                                    }}
                                    className="w-full text-left px-4 py-3 border-b border-border/30 last:border-0 hover:bg-accent/10 transition-colors flex justify-between items-center group/item"
                                  >
                                    <span className="font-bold text-sm text-text-primary group-hover/item:text-accent transition-colors">{dbEx.name}</span>
                                    {dbEx.muscle_group && (
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary bg-background px-2 py-1 rounded-md border border-border/50">{dbEx.muscle_group}</span>
                                    )}
                                  </button>
                                ))}
                                {dbExercises.filter(dbEx => dbEx.name.toLowerCase().includes(ex.name.toLowerCase())).length === 0 && (
                                  <div className="px-4 py-4 text-center text-sm text-text-secondary">
                                    Nenhum exercício encontrado. <br/> Será salvo como novo.
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        {activeWorkout.exercises.length > 1 && (
                          <button type="button" onClick={() => handleRemoveExercise(activeWorkout.id, ex.id)} className="text-text-secondary/50 hover:text-red-500 transition-colors shrink-0">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-4 pl-9 relative z-0">
                        <div className="flex items-center bg-background border border-border/50 rounded-lg overflow-hidden focus-within:border-accent/50 transition-colors">
                          <input type="number" required value={ex.sets} onChange={(e) => updateExercise(activeWorkout.id, ex.id, 'sets', e.target.value)} className="w-12 py-2 text-center bg-transparent focus:outline-none text-sm font-bold" />
                          <span className="text-text-secondary/50 text-xs">✕</span>
                          <input type="text" required value={ex.reps} onChange={(e) => updateExercise(activeWorkout.id, ex.id, 'reps', e.target.value)} placeholder="10" className="w-16 py-2 text-center bg-transparent focus:outline-none text-sm font-bold" />
                        </div>
                        
                        <select
                          value={ex.technique} onChange={(e) => updateExercise(activeWorkout.id, ex.id, 'technique', e.target.value)}
                          className="flex-1 py-2 px-3 bg-background border border-border/50 rounded-lg text-sm text-text-secondary focus:text-text-primary focus:border-accent/50 outline-none appearance-none font-medium"
                        >
                          {TECHNIQUES.map(tech => <option key={tech} value={tech}>{tech}</option>)}
                        </select>
                      </div>

                      <div className="mt-3 pl-9 relative z-0">
                        <input
                          type="text"
                          value={ex.notes || ''}
                          onChange={(e) => updateExercise(activeWorkout.id, ex.id, 'notes', e.target.value)}
                          placeholder="Instruções extras (Ex: 10 + 10s isometria + 10)"
                          className="w-full px-4 py-2 bg-background/50 border border-border/50 rounded-lg text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent/50 outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button type="button" onClick={() => handleAddExercise(activeWorkout.id)} className="w-full py-4 rounded-2xl border-2 border-dashed border-border/50 text-text-secondary font-bold hover:border-accent/50 hover:text-accent hover:bg-accent/5 transition-all flex items-center justify-center gap-2">
                <Plus className="w-5 h-5" /> Adicionar Exercício
              </button>
            </div>
          )}
        </form>
      </main>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-xl border-t border-border/30 z-40">
        <div className="max-w-3xl mx-auto">
          <button onClick={handleSubmit} disabled={loading} className="w-full py-4 bg-accent text-background rounded-2xl font-bold text-lg flex justify-center items-center gap-2 hover:brightness-110 shadow-[0_0_30px_rgba(var(--theme-accent-rgb),0.2)] disabled:opacity-70 transition-all">
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Finalizar e Salvar'}
          </button>
        </div>
      </div>
    </div>
  )
}