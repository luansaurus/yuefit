import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import Link from 'next/link'
import { Play, Plus, Activity, Dumbbell, ArrowRight, Flame, Sparkles } from 'lucide-react'
import Header from '@/components/Header'
import WorkoutCalendar from '@/components/WorkoutCalendar'
import LandingPage from '@/components/LandingPage'

export const instant = false

export default async function Dashboard() {
  await connection()
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return <LandingPage />
  }

  // 1. Busca dados do usuário E do Parceiro
  const { data: userData } = await supabase.from('users').select('name, partner_id').eq('id', user.id).single()
  const userName = userData?.name || user.user_metadata?.name || 'Atleta'
  const firstName = userName.split(' ')[0]
  const partnerId = userData?.partner_id

  const { data: latestRoutine } = await supabase
    .from('routines')
    .select('id, name, workouts(count)')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  // 2. Busca UNIFICADA (Traz os seus treinos e os iniciados pela dupla)
  const orQuery = partnerId ? `user_id.eq.${user.id},user_id.eq.${partnerId}` : `user_id.eq.${user.id}`
  
  const { data: allRawSessions } = await supabase
    .from('workout_sessions')
    .select(`
      id, user_id, custom_name, started_at, completed_at,
      workouts ( name ),
      workout_logs ( id, is_partner )
    `)
    .or(orQuery)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })

  // 3. Filtra e injeta o custom_name no fallback de workouts para o WorkoutCalendar exibir certinho
  const validSessions = (allRawSessions?.filter(s => 
    s.user_id === user.id || (s.user_id === partnerId && s.workout_logs.some((l: any) => l.is_partner))
  ) || []).map((s: any) => ({
    ...s,
    workouts: s.workouts || (s.custom_name ? { name: s.custom_name } : null),
  }))

  const sessionsCount = validSessions.length
  const recentSessions = validSessions.slice(0, 50)

  const { data: ongoingSession } = await supabase
    .from('workout_sessions')
    .select('workout_id')
    .eq('user_id', user.id)
    .not('workout_id', 'is', null)
    .is('completed_at', null)
    .maybeSingle()

  const hasOngoingWorkout = !!ongoingSession
  const targetHref = hasOngoingWorkout ? `/workout/${ongoingSession.workout_id}` : '/workout/start'
  const buttonText = hasOngoingWorkout ? 'CONTINUAR TREINO' : 'INICIAR TREINO'

  return (
    <div className="min-h-screen pb-24 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-accent/10 blur-[120px] rounded-full pointer-events-none z-0 mix-blend-screen" />
      <div className="absolute top-[20%] right-[-10%] w-[30%] h-[30%] bg-accent/5 blur-[100px] rounded-full pointer-events-none z-0 mix-blend-screen" />
      
      <div className="relative z-10">
        <Header />

        <main className="max-w-3xl mx-auto px-6 mt-8">
          
          <div className="mb-8 animate-fade-in-up">
            <p className="text-text-secondary text-xs font-bold uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
              <Flame className="w-4 h-4 text-accent" /> Hora de treinar!
            </p>
            <h1 className="text-5xl font-heading font-extrabold tracking-tight text-gradient pb-1">
              E aí, {firstName}.
            </h1>
          </div>

          {latestRoutine ? (
            <div className="space-y-6">
              
              <div className="relative group animate-fade-in-up delay-100">
                <div className="absolute -inset-0.5 bg-gradient-to-b from-accent/40 to-transparent rounded-[2rem] blur-xl opacity-40 group-hover:opacity-70 transition duration-700"></div>
                
                <div className="relative glass-card p-8 rounded-[2rem] overflow-hidden border-t-accent/30 transition-transform duration-500 hover:scale-[1.01]">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
                  
                  <div className="relative z-10 flex flex-col items-center text-center">
                    <p className="text-accent/80 text-xs font-bold uppercase tracking-widest mb-3 bg-accent/10 px-3 py-1 rounded-full border border-accent/20 inline-flex items-center gap-2">
                      <Activity className="w-3.5 h-3.5" /> Ficha Ativa
                    </p>
                    <h2 className="text-3xl sm:text-4xl font-heading font-bold text-text-primary mb-8">{latestRoutine.name}</h2>
                    
                    <Link 
                      href={targetHref}
                      className="w-full py-5 bg-accent text-[#09090b] rounded-2xl font-black text-xl flex justify-center items-center gap-3 shadow-neon hover:brightness-110 hover:shadow-[0_0_40px_-5px_rgba(var(--theme-accent-rgb),0.6)] transition-all duration-300"
                    >
                      <Play className="w-6 h-6 fill-current" />
                      {buttonText}
                    </Link>

                    <Link
                      href="/workout/free"
                      className="w-full mt-3 py-3 bg-surface/60 border border-border/60 text-text-secondary hover:text-accent hover:border-accent/40 rounded-xl font-bold text-sm flex justify-center items-center gap-2 transition-all active:scale-[0.98]"
                    >
                      <Sparkles className="w-4 h-4 text-accent" /> Registrar Treino Livre
                    </Link>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in-up delay-150 mb-10">
                <WorkoutCalendar sessions={recentSessions} title="Consistência" />

                <div className="grid grid-cols-2 md:grid-cols-1 gap-4">
                  <Link href="/routines" className="glass p-5 rounded-2xl flex flex-col justify-between group cursor-pointer hover:border-accent/40 transition-all hover:shadow-neon h-full">
                    <div className="w-10 h-10 rounded-full bg-surface-hover flex items-center justify-center mb-4 border border-border">
                      <Dumbbell className="w-5 h-5 text-text-secondary" />
                    </div>
                    <div>
                      <p className="text-3xl font-heading font-bold text-text-primary">
                        {Array.isArray(latestRoutine.workouts) ? latestRoutine.workouts[0]?.count : 0}
                      </p>
                      <p className="text-[10px] text-text-secondary font-bold uppercase tracking-widest mt-1">Treinos na Ficha</p>
                    </div>
                  </Link>
                  
                  <Link href="/history" className="glass p-5 rounded-2xl flex flex-col justify-between group cursor-pointer hover:border-accent/40 transition-all hover:shadow-neon h-full">
                    <div className="w-10 h-10 rounded-full bg-surface-hover flex items-center justify-center mb-4 border border-border group-hover:bg-accent/10 group-hover:border-accent/20 transition-colors">
                      <ArrowRight className="w-5 h-5 text-text-secondary group-hover:text-accent transform group-hover:translate-x-1 transition-all" />
                    </div>
                    <div>
                      <p className="text-3xl font-heading font-bold text-text-primary">{sessionsCount}</p>
                      <p className="text-[10px] text-text-secondary font-bold uppercase tracking-widest mt-1">Sessões Feitas</p>
                    </div>
                  </Link>
                </div>
              </div>
              
            </div>
          ) : (
            <div className="text-center py-20 px-6 glass rounded-[2rem] animate-fade-in-up delay-100">
              <div className="w-20 h-20 rounded-full bg-surface-hover mx-auto flex items-center justify-center mb-6 border border-border">
                <Activity className="w-10 h-10 text-text-secondary" />
              </div>
              <h2 className="text-2xl font-heading font-bold text-text-primary mb-2">Sem ficha ativa</h2>
              <p className="text-text-secondary mb-8 max-w-sm mx-auto">Monte seu primeiro pacote de treinos ou registre um treino livre agora mesmo.</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link 
                  href="/routines/new"
                  className="inline-flex items-center justify-center gap-2 bg-accent text-[#09090b] px-8 py-4 rounded-2xl font-bold hover:brightness-110 transition-all shadow-neon"
                >
                  <Plus className="w-5 h-5" />
                  Criar Ficha de Treino
                </Link>
                <Link
                  href="/workout/free"
                  className="inline-flex items-center justify-center gap-2 bg-surface border border-border text-text-primary px-8 py-4 rounded-2xl font-bold hover:border-accent/50 transition-all"
                >
                  <Sparkles className="w-4 h-4 text-accent" />
                  Treino Livre
                </Link>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}