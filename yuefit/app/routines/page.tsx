import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import RoutineActions from '@/components/RoutineActions'
import { Plus, FolderOpen, Calendar, ChevronDown, AlignLeft } from 'lucide-react'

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

  const { data: userData } = await supabase.from('users').select('partner_id').eq('id', user.id).single()

  let query = supabase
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
          notes,
          technique,
          exercises (name)
        )
      )
    `)
    .order('created_at', { ascending: false })

  if (userData?.partner_id) {
    query = query.or(`user_id.eq.${user.id},user_id.eq.${userData.partner_id}`)
  } else {
    query = query.eq('user_id', user.id)
  }

  const { data: routines } = await query

  return (
    <div className="min-h-screen pb-24 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      <div className="absolute top-[10%] right-[-10%] w-[50%] h-[50%] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0 mix-blend-screen" />
      <div className="absolute bottom-[20%] left-[-10%] w-[30%] h-[30%] bg-accent/5 blur-[100px] rounded-full pointer-events-none z-0 mix-blend-screen" />

      <div className="relative z-10">
        <Header />

        <main className="max-w-3xl mx-auto px-6 mt-8">
          
          <div className="flex justify-between items-end mb-8 animate-fade-in-up">
            <div>
              <h1 className="text-3xl font-heading font-extrabold text-gradient tracking-wide">Minhas Fichas</h1>
              <p className="text-sm text-text-secondary mt-1">Gerencie os pacotes da dupla</p>
            </div>
            <Link 
              href="/routines/new"
              className="group flex items-center gap-2 bg-accent/10 text-accent border border-accent/20 px-5 py-2.5 rounded-full font-bold text-sm hover:bg-accent hover:text-[#09090b] transition-all shadow-neon"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Nova Ficha</span>
            </Link>
          </div>

          <div className="space-y-6 animate-fade-in-up delay-100">
            {routines && routines.length > 0 ? (
              routines.map((routine, index) => {
                const isLatest = index === 0 
                
                return (
                  <div key={routine.id} className="group glass rounded-[2rem] overflow-hidden hover:border-accent/40 transition-all duration-300">
                    
                    <div className="p-6 border-b border-border/30 flex justify-between items-start relative bg-surface-hover/20">
                      {isLatest && (
                        <div className="absolute top-0 right-0 bg-accent text-[#09090b] text-[10px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-bl-2xl z-10 shadow-neon">
                          Ficha Ativa
                        </div>
                      )}
                      
                      <div className="flex items-center gap-4">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${isLatest ? 'bg-accent/10 border-accent/30 text-accent' : 'bg-surface border-border text-text-secondary'}`}>
                          <FolderOpen className="w-6 h-6" />
                        </div>
                        <div>
                          <h2 className="text-2xl font-heading font-bold text-text-primary">{routine.name}</h2>
                          <p className="text-xs text-text-secondary mt-1 font-medium">
                            Criada em {new Date(routine.created_at).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </div>

                      <RoutineActions routineId={routine.id} />
                    </div>

                    <div className="p-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {routine.workouts?.map(workout => (
                          <details key={workout.id} className="group bg-surface/50 p-4 rounded-2xl border border-border/50 [&_summary::-webkit-details-marker]:hidden hover:border-accent/30 transition-colors cursor-pointer">
                            <summary className="flex justify-between items-center list-none">
                              <div>
                                <span className="font-bold text-sm text-text-primary block group-open:text-accent transition-colors">{workout.name}</span>
                                <span className="text-xs text-text-secondary flex items-center gap-1 mt-1.5">
                                  <Calendar className="w-3 h-3" />
                                  {workout.target_days && workout.target_days.length > 0 
                                    ? workout.target_days.map((d: number) => DAYS_MAP[d]).join(', ') 
                                    : 'Livre'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
                                <span className="bg-surface-hover px-2 py-1 rounded-md border border-border/50">
                                  {workout.workout_exercises?.length || 0} ex
                                </span>
                                <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
                              </div>
                            </summary>
                            
                            <div className="mt-4 pt-4 border-t border-border/30 space-y-3">
                              {workout.workout_exercises
                                ?.sort((a: any, b: any) => a.sort_order - b.sort_order)
                                .map((we: any, i: number) => (
                                  <div key={i} className="flex flex-col text-xs bg-background/50 p-2.5 rounded-xl border border-border/30">
                                    <div className="flex justify-between items-center">
                                      <span className="text-text-primary font-bold truncate pr-2 flex items-center gap-2">
                                        <span className="text-text-secondary/50 font-mono">{i + 1}.</span>
                                        {we.exercises?.name}
                                        {/* TAG DA TÉCNICA AQUI */}
                                        {we.technique && (
                                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-accent/20 text-accent border border-accent/20 whitespace-nowrap">
                                            {we.technique}
                                          </span>
                                        )}
                                      </span>
                                      <span className="text-accent font-medium shrink-0">
                                        {we.target_sets}x {we.target_reps}
                                      </span>
                                    </div>
                                    {we.notes && (
                                      <div className="mt-2 text-text-secondary/80 flex items-start gap-1.5 pl-5">
                                        <AlignLeft className="w-3 h-3 mt-0.5 shrink-0 text-accent/50" />
                                        <span className="italic leading-relaxed">{we.notes}</span>
                                      </div>
                                    )}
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
              <div className="text-center py-20 px-6 glass rounded-[2rem]">
                <div className="w-20 h-20 rounded-full bg-surface-hover mx-auto flex items-center justify-center mb-6 border border-border">
                  <FolderOpen className="w-10 h-10 text-text-secondary" />
                </div>
                <p className="text-2xl font-heading font-bold text-text-primary mb-2">Biblioteca Vazia</p>
                <p className="text-sm text-text-secondary mb-8">Crie sua primeira ficha de treino para a dupla.</p>
                <Link 
                  href="/routines/new"
                  className="inline-flex items-center gap-2 bg-accent text-[#09090b] px-8 py-4 rounded-2xl font-bold hover:brightness-110 transition-all shadow-neon"
                >
                  <Plus className="w-5 h-5" />
                  Criar Nova Ficha
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}