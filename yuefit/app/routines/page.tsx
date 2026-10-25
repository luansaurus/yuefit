import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import RoutineActions from '@/components/RoutineActions'
import { Plus, FolderOpen, Calendar, Dumbbell, MoreVertical, ChevronDown } from 'lucide-react'

export const instant = false

const DAYS_MAP = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export default async function RoutinesManagementPage() {
  await connection()

  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) redirect('/login')

  const { data: routines } = await supabase
    .from('routines')
    .select(`
      id,
      name,
      created_at,
      workouts (
        id,
        name,
        target_days,
        is_duo,
        workout_exercises (
          sort_order,
          target_sets,
          target_reps,
          exercises (name)
        )
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div className="min-h-screen pb-24 bg-background relative selection:bg-accent/30 selection:text-accent">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0" />

      <Header />

      <main className="max-w-3xl mx-auto px-6 mt-8 relative z-10">
        
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-heading font-bold text-text-primary tracking-wide">Minhas Fichas</h1>
            <p className="text-sm text-text-secondary mt-1">Gerencie seus pacotes de treino</p>
          </div>
          <Link 
            href="/routines/new"
            className="group flex items-center gap-2 bg-accent/10 text-accent border border-accent/20 px-5 py-2.5 rounded-full font-bold text-sm hover:bg-accent hover:text-background transition-all"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Nova Ficha</span>
          </Link>
        </div>

        <div className="space-y-6">
          {routines && routines.length > 0 ? (
            routines.map((routine, index) => {
              const isLatest = index === 0 
              
              return (
                <div key={routine.id} className="group bg-surface/50 backdrop-blur-md border border-border/50 rounded-3xl overflow-hidden hover:border-accent/30 transition-colors">
                  
                  <div className="p-6 border-b border-border/30 flex justify-between items-start relative">
                    {isLatest && (
                      <div className="absolute top-0 right-0 bg-accent text-background text-xs font-bold px-3 py-1 rounded-bl-xl z-10">
                        Ficha Atual Ativa
                      </div>
                    )}
                    
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${isLatest ? 'bg-accent/10 border-accent/30 text-accent' : 'bg-background border-border text-text-secondary'}`}>
                        <FolderOpen className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className="text-xl font-heading font-bold text-text-primary">{routine.name}</h2>
                        <p className="text-xs text-text-secondary mt-1">
                          Criada em {new Date(routine.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>

                    <RoutineActions routineId={routine.id} />
                  </div>

                  <div className="bg-background/30 p-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {routine.workouts?.map(workout => (
                        <details key={workout.id} className="group bg-surface p-3 rounded-xl border border-border/30 [&_summary::-webkit-details-marker]:hidden">
                          <summary className="flex justify-between items-center cursor-pointer list-none">
                            <div>
                              <span className="font-bold text-sm text-text-primary block group-open:text-accent transition-colors">{workout.name}</span>
                              <span className="text-xs text-text-secondary flex items-center gap-1 mt-1">
                                <Calendar className="w-3 h-3" />
                                {workout.target_days && workout.target_days.length > 0 
                                  ? workout.target_days.map((d: number) => DAYS_MAP[d]).join(', ') 
                                  : 'Livre'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
                              <span className="bg-background px-2 py-1 rounded-md border border-border/50">
                                {workout.workout_exercises?.length || 0} ex
                              </span>
                              <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
                            </div>
                          </summary>
                          
                          <div className="mt-3 pt-3 border-t border-border/30 space-y-2">
                            {workout.workout_exercises
                              ?.sort((a: any, b: any) => a.sort_order - b.sort_order)
                              .map((we: any, i: number) => (
                                <div key={i} className="flex justify-between items-center text-xs">
                                  <span className="text-text-secondary truncate pr-2">
                                    <span className="text-text-secondary/50 mr-2">{i + 1}.</span>
                                    {we.exercises?.name}
                                  </span>
                                  <span className="text-text-primary font-medium shrink-0">
                                    {we.target_sets}x {we.target_reps}
                                  </span>
                                </div>
                            ))}
                          </div>
                        </details>
                      ))}
                    </div>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="text-center py-20 px-6 bg-surface/50 border border-border/50 rounded-3xl backdrop-blur-md">
              <FolderOpen className="w-12 h-12 text-border mx-auto mb-4" />
              <p className="text-lg font-bold text-text-primary mb-2">Sua biblioteca está vazia</p>
              <p className="text-sm text-text-secondary mb-6">Crie sua primeira ficha de treino para começar.</p>
              <Link 
                href="/routines/new"
                className="inline-flex items-center gap-2 bg-accent text-background px-6 py-3 rounded-full font-bold hover:brightness-110 transition-all shadow-[0_0_20px_rgba(var(--theme-accent-rgb),0.2)]"
              >
                <Plus className="w-5 h-5" />
                Criar Nova Ficha
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}