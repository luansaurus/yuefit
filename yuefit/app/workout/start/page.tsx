import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Play, Calendar, Dumbbell, Users, Activity } from 'lucide-react'

export const instant = false

const DAYS_MAP = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export default async function WorkoutSelectorPage() {
  await connection()

  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) redirect('/login')

  // Pega o parceiro (para aplicar regras de RLS e saber se tem dupla)
  const { data: userData } = await supabase.from('users').select('partner_id').eq('id', user.id).single()

  // Calcula o dia da semana atual no Brasil
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }))
  const todayDayOfWeek = now.getDay() 

  // Busca a Ficha (Routine) mais recente
  const { data: latestRoutine } = await supabase
    .from('routines')
    .select(`
      id,
      name,
      workouts (
        id,
        name,
        target_days,
        is_duo,
        workout_exercises (count)
      )
    `)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (!latestRoutine) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <Activity className="w-16 h-16 text-text-secondary mb-4 opacity-50" />
        <h1 className="text-2xl font-bold text-text-primary mb-2">Nenhuma Ficha Ativa</h1>
        <p className="text-text-secondary mb-8">Você precisa de uma rotina para começar a treinar.</p>
        <Link href="/routines/new" className="bg-accent text-background px-8 py-4 rounded-2xl font-bold">
          Criar Minha Primeira Ficha
        </Link>
      </div>
    )
  }

  // Separa o treino recomendado de hoje dos outros treinos
  const todayWorkouts = latestRoutine.workouts?.filter(w => w.target_days && w.target_days.includes(todayDayOfWeek)) || []
  const otherWorkouts = latestRoutine.workouts?.filter(w => !w.target_days || !w.target_days.includes(todayDayOfWeek)) || []

  return (
    <div className="min-h-screen pb-24 bg-background relative selection:bg-accent/30 selection:text-accent">
      {/* Glow de Fundo */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0" />

      {/* Header Foco */}
      <header className="border-b border-border/50 bg-background/60 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-text-secondary hover:text-accent transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span className="font-bold text-sm">Dashboard</span>
          </Link>
          <h1 className="font-heading font-bold text-lg text-text-primary tracking-wide uppercase">Iniciar Treino</h1>
          <div className="w-16"></div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 mt-8 relative z-10 space-y-10">
        
        {/* Cabeçalho da Ficha */}
        <div className="text-center">
          <p className="text-sm font-bold text-accent uppercase tracking-widest mb-1">Ficha Atual</p>
          <h2 className="text-3xl font-heading font-bold text-text-primary">{latestRoutine.name}</h2>
          <p className="text-sm text-text-secondary mt-2">Hoje é {DAYS_MAP[todayDayOfWeek]}. Escolha seu treino.</p>
        </div>

        {/* SEÇÃO 1: Treinos Recomendados para Hoje */}
        <section>
          <h3 className="text-lg font-heading font-bold text-text-primary mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-accent" /> Recomendado para Hoje
          </h3>
          
          {todayWorkouts.length > 0 ? (
            <div className="flex flex-col gap-4">
              {todayWorkouts.map(workout => (
                <Link 
                  key={workout.id} 
                  href={`/workout/${workout.id}`}
                  className="group block bg-surface/80 backdrop-blur-md border-2 border-accent/50 p-6 rounded-3xl shadow-[0_0_20px_rgba(var(--theme-accent-rgb),0.1)] hover:shadow-[0_0_30px_rgba(var(--theme-accent-rgb),0.2)] hover:-translate-y-1 transition-all relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none group-hover:bg-accent/20 transition-colors" />
                  
                  <div className="flex justify-between items-center relative z-10">
                    <div>
                      <h4 className="text-2xl font-bold text-text-primary mb-1">{workout.name}</h4>
                      <div className="flex items-center gap-3 text-sm text-text-secondary font-medium">
                        <span className="flex items-center gap-1">
                          <Dumbbell className="w-4 h-4" /> {workout.workout_exercises[0]?.count || 0} exercícios
                        </span>
                        {workout.is_duo && (
                          <span className="flex items-center gap-1 text-accent bg-accent/10 px-2 py-0.5 rounded-md">
                            <Users className="w-3 h-3" /> Modo Dupla
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="w-14 h-14 rounded-full bg-accent text-background flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                      <Play className="w-6 h-6 fill-current ml-1" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="bg-surface/50 p-6 rounded-3xl border border-border/50 border-dashed text-center backdrop-blur-sm">
              <p className="text-text-primary font-bold">Nenhum treino agendado para hoje.</p>
              <p className="text-sm text-text-secondary mt-1">Dia de descanso ou escolha outro treino abaixo.</p>
            </div>
          )}
        </section>

        {/* SEÇÃO 2: Outros Treinos da Ficha (Pular a Cerca) */}
        {otherWorkouts.length > 0 && (
          <section>
            <h3 className="text-lg font-heading font-bold text-text-secondary mb-4 flex items-center gap-2">
              <Dumbbell className="w-5 h-5" /> Fugindo da Rotina?
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {otherWorkouts.map(workout => (
                <Link 
                  key={workout.id} 
                  href={`/workout/${workout.id}`}
                  className="group bg-surface border border-border/50 p-5 rounded-2xl flex justify-between items-center hover:border-accent/50 transition-colors"
                >
                  <div>
                    <h4 className="font-bold text-text-primary group-hover:text-accent transition-colors">{workout.name}</h4>
                    <p className="text-xs text-text-secondary mt-1 flex items-center gap-2">
                      {workout.target_days && workout.target_days.length > 0 
                        ? workout.target_days.map((d: number) => DAYS_MAP[d].slice(0, 3)).join(', ') 
                        : 'Livre'}
                      {workout.is_duo && <Users className="w-3 h-3 text-accent" />}
                    </p>
                  </div>
                  <div className="text-text-secondary group-hover:text-accent transition-colors">
                    <Play className="w-6 h-6" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

      </main>
    </div>
  )
}