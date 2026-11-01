import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Header from '@/components/Header'
import { User, Activity, TrendingUp, Scale } from 'lucide-react'
import AddMeasurementButton from '@/components/AddMeasurementButton'
import ThemePicker from '@/components/ThemePicker'
import WeightChart from '@/components/WeightChart'
import InviteCard from '@/components/InviteCard'
import WorkoutCalendar from '@/components/WorkoutCalendar'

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

  // 1. Busca Usuário e Parceiro
  const { data: userData } = await supabase.from('users').select('*').eq('id', user.id).single()
  const partnerId = userData?.partner_id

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

  // 2. Busca UNIFICADA de Sessões (Suas e da Dupla)
  const orQuery = partnerId ? `user_id.eq.${user.id},user_id.eq.${partnerId}` : `user_id.eq.${user.id}`
  
  const { data: allRawSessions } = await supabase
    .from('workout_sessions')
    .select(`
      id, user_id, started_at, completed_at,
      workouts ( name ),
      workout_logs ( id, is_partner )
    `)
    .or(orQuery)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })

  // 3. Filtra apenas treinos válidos para você
  const validSessions = allRawSessions?.filter(s => 
    s.user_id === user.id || (s.user_id === partnerId && s.workout_logs.some((l: any) => l.is_partner))
  ) || []

  const workoutsCount = validSessions.length
  const recentSessions = validSessions.slice(0, 50)

  const userName = userData?.name || user.user_metadata?.name || 'Atleta'
  const memberSince = new Date(userData?.created_at || user.created_at).toLocaleDateString('pt-BR', { year: 'numeric', month: 'long' })

  return (
    <div className="min-h-screen pb-20 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      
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
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8 animate-fade-in-up delay-100">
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
                {workoutsCount}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10 animate-fade-in-up delay-150">
            <div className="h-full">
              <WorkoutCalendar sessions={recentSessions} title="Frequência e histórico de treinos" />
            </div>

            <div className="h-full">
              <div className="glass p-6 rounded-[2rem] border border-border/50 shadow-sm h-full flex flex-col">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-accent" />
                    Evolução Física
                  </h3>
                  <AddMeasurementButton userId={user.id} />
                </div>
                <div className="flex-1 min-h-[200px] w-full mt-2">
                  <WeightChart data={chartData} />
                </div>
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