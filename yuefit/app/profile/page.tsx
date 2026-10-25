import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Header from '@/components/Header'
import { User, Activity, TrendingUp, Scale, Dumbbell, Clock, Calendar, ChevronDown, Users } from 'lucide-react'
import AddMeasurementButton from '@/components/AddMeasurementButton'
import ThemePicker from '@/components/ThemePicker'
import WeightChart from '@/components/WeightChart'
import InviteCard from '@/components/InviteCard'

export const instant = false

export default async function ProfilePage() {
  await connection()
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) redirect('/login')

  const { data: userData } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  const { data: latestMeasurement } = await supabase
    .from('user_measurements')
    .select('*')
    .eq('user_id', user.id)
    .order('recorded_at', { ascending: false })
    .limit(1)
    .single()

  const { data: allMeasurements } = await supabase
    .from('user_measurements')
    .select('weight_kg, recorded_at')
    .eq('user_id', user.id)
    .order('recorded_at', { ascending: true })

  const chartData = allMeasurements?.map((m) => ({
    date: new Date(m.recorded_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
    weight: Number(m.weight_kg)
  })) || [] 

  const { count: workoutsCount } = await supabase
    .from('workout_sessions')
    .select('*', { count: 'exact', head: true })
    .not('completed_at', 'is', null)

  const { data: recentSessions } = await supabase
    .from('workout_sessions')
    .select(`
      id,
      started_at,
      completed_at,
      workouts ( name ),
      workout_logs (
        weight, reps, is_partner, set_number,
        exercises ( name )
      )
    `)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })
    .limit(10)

  const userName = userData?.name || user.user_metadata?.name || 'Atleta'
  const memberSince = new Date(userData?.created_at || user.created_at).toLocaleDateString('pt-BR', { year: 'numeric', month: 'long' })

  const getDuration = (start: string, end: string) => {
    const diff = new Date(end).getTime() - new Date(start).getTime()
    return Math.max(1, Math.floor(diff / 60000)) 
  }

  return (
    <div className="min-h-screen pb-20 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      
      {/* Luzes de Fundo (Aura Neon) */}
      <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/10 blur-[120px] rounded-full pointer-events-none z-0 mix-blend-screen" />
      <div className="absolute bottom-[20%] left-[-10%] w-[30%] h-[30%] bg-accent/5 blur-[100px] rounded-full pointer-events-none z-0 mix-blend-screen" />

      <div className="relative z-10">
        <Header />

        <main className="max-w-3xl mx-auto px-6 mt-8">
          <div className="glass p-6 rounded-[2rem] flex items-center gap-6 mb-6 animate-fade-in-up">
            <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center border-2 border-accent/30 shrink-0">
              <User className="text-accent w-10 h-10" />
            </div>
            <div className="overflow-hidden">
              <h1 className="text-2xl font-heading font-extrabold text-gradient truncate">{userName}</h1>
              <p className="text-text-secondary text-sm">Membro desde {memberSince}</p>
              <p className="text-text-secondary/70 text-xs mt-1 truncate">{user.email}</p>
            </div>
          </div>

          <div className="mb-8 animate-fade-in-up delay-100">
            <InviteCard 
              inviteToken={userData?.invite_token} 
              hasPartner={!!userData?.partner_id} 
            />
          </div>

          <h2 className="text-xl font-heading font-bold text-text-primary mb-4 animate-fade-in-up delay-100">Visão Geral</h2>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-10 animate-fade-in-up delay-100">
            <div className="glass p-5 rounded-2xl flex flex-col gap-2">
              <div className="flex items-center gap-2 text-text-secondary">
                <Scale className="w-5 h-5 text-accent" />
                <span className="text-xs font-bold uppercase tracking-wider">Peso Atual</span>
              </div>
              <span className="text-2xl font-bold text-text-primary">
                {latestMeasurement ? `${latestMeasurement.weight_kg} kg` : '--'}
              </span>
            </div>

            <div className="glass p-5 rounded-2xl flex flex-col gap-2">
              <div className="flex items-center gap-2 text-text-secondary">
                <Activity className="w-5 h-5 text-accent" />
                <span className="text-xs font-bold uppercase tracking-wider">Treinos Feitos</span>
              </div>
              <span className="text-2xl font-bold text-text-primary">
                {workoutsCount || 0}
              </span>
            </div>
          </div>

          <div className="space-y-6 mb-10 animate-fade-in-up delay-200">
            <div className="glass p-6 rounded-[2rem]">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-accent" />
                  Evolução Física
                </h3>
                <AddMeasurementButton userId={user.id} />
              </div>
              <div className="h-52 w-full mt-6">
                <WeightChart data={chartData} />
              </div>
            </div>
            
            <div className="glass p-6 rounded-[2rem]">
              <h3 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-6">
                <Dumbbell className="w-5 h-5 text-accent" />
                Histórico de Treinos
              </h3>
              
              <div className="space-y-4">
                {recentSessions && recentSessions.length > 0 ? (
                  recentSessions.map(session => {
                    const duration = session.completed_at ? getDuration(session.started_at, session.completed_at) : 0
                    
                    const logsByExercise = session.workout_logs.reduce((acc: any, log: any) => {
                      const exName = log.exercises?.name || 'Desconhecido'
                      if (!acc[exName]) acc[exName] = []
                      acc[exName].push(log)
                      return acc
                    }, {})

                    return (
                      <details key={session.id} className="group bg-surface/50 p-4 rounded-xl border border-border/50 [&_summary::-webkit-details-marker]:hidden hover:border-accent/30 transition-colors">
                        <summary className="flex justify-between items-center cursor-pointer list-none">
                          <div>
                            <span className="font-bold text-text-primary block group-open:text-accent transition-colors">
                              {(session.workouts as any)?.name || (Array.isArray(session.workouts) ? session.workouts[0]?.name : 'Treino Livre')}
                            </span>
                            <span className="text-xs text-text-secondary flex items-center gap-3 mt-1.5">
                              <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(session.started_at).toLocaleDateString('pt-BR')}</span>
                              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {duration} min</span>
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-text-secondary bg-surface px-2 py-1 rounded-md border border-border/50">
                              {session.workout_logs.length} séries
                            </span>
                            <ChevronDown className="w-4 h-4 text-text-secondary transition-transform group-open:rotate-180" />
                          </div>
                        </summary>
                        
                        <div className="mt-4 pt-4 border-t border-border/30 space-y-4">
                          {Object.entries(logsByExercise).map(([exerciseName, logs]: [string, any], index) => (
                            <div key={index} className="space-y-2">
                              <h4 className="text-xs font-bold text-accent uppercase tracking-wider">{exerciseName}</h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {logs.sort((a: any, b: any) => a.set_number - b.set_number).map((log: any, i: number) => (
                                  <div key={i} className="flex justify-between items-center text-sm bg-surface p-2 rounded-lg border border-border/30">
                                    <span className="text-text-secondary flex items-center gap-2">
                                      <span className="text-text-secondary/50 font-mono text-xs">{log.set_number}º</span>
                                      {log.is_partner && (
                                        <span title="Série da Dupla">
                                          <Users className="w-3 h-3 text-accent" />
                                        </span>
                                      )}
                                    </span>
                                    <span className="text-text-primary font-bold">
                                      {log.weight}kg <span className="text-text-secondary font-normal text-xs mx-1">✕</span> {log.reps}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </details>
                    )
                  })
                ) : (
                  <div className="text-center py-8 text-text-secondary text-sm">
                    Nenhum treino concluído ainda.
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="animate-fade-in-up delay-300">
            <ThemePicker />
          </div>
        </main>
      </div>
    </div>
  )
}