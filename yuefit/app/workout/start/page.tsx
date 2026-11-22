import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Play, Calendar, Dumbbell, Users, Activity, AlignLeft, Sparkles } from 'lucide-react'

export const instant = false

const DAYS_MAP = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

const WorkoutCard = ({ workout, isToday }: { workout: any, isToday: boolean }) => (
  <Link 
    href={`/workout/${workout.id}`}
    className={`group block glass-card p-6 sm:p-8 rounded-[2rem] hover:shadow-neon hover:-translate-y-1 transition-all duration-300 relative overflow-hidden ${isToday ? 'border-t-accent/30' : 'border-t-border'}`}
  >
    <div className={`absolute top-0 right-0 w-48 h-48 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none transition-colors ${isToday ? 'bg-accent/10 group-hover:bg-accent/20' : 'bg-text-secondary/5 group-hover:bg-text-secondary/10'}`} />
    
    <div className="flex justify-between items-start relative z-10">
      <div className="flex-1">
        <h4 className="text-3xl font-heading font-bold text-text-primary mb-3">{workout.name}</h4>
        <div className="flex items-center gap-3 text-sm text-text-secondary font-bold uppercase tracking-wider text-[10px]">
          <span className="flex items-center gap-1.5 bg-surface-hover px-3 py-1.5 rounded-lg border border-border/50">
            <Dumbbell className="w-3.5 h-3.5" /> {workout.workout_exercises?.length || 0} exercícios
          </span>
          {workout.is_duo && (
            <span className="flex items-center gap-1.5 text-accent bg-accent/10 px-3 py-1.5 rounded-lg border border-accent/20">
              <Users className="w-3.5 h-3.5" /> Modo Dupla
            </span>
          )}
        </div>

        {/* PREVIEW DOS EXERCÍCIOS */}
        <div className="mt-6 pt-6 border-t border-border/50 space-y-4">
          {workout.workout_exercises
            ?.sort((a: any, b: any) => a.sort_order - b.sort_order)
            .map((we: any, idx: number) => (
            <div key={idx} className="text-sm">
              <p className="text-text-primary font-bold flex items-center flex-wrap gap-2">
                <span><span className={`${isToday ? 'text-accent' : 'text-text-secondary'} font-mono text-xs`}>{idx + 1}.</span> {we.exercises?.name}</span>
                {we.technique && (
                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider border ${isToday ? 'bg-accent/20 text-accent border-accent/20' : 'bg-surface-hover text-text-secondary border-border'}`}>
                    {we.technique}
                  </span>
                )}
              </p>
              {we.notes && (
                <p className="text-text-secondary/80 text-xs pl-5 mt-1.5 flex items-start gap-1.5">
                  <AlignLeft className={`w-3 h-3 shrink-0 mt-0.5 ${isToday ? 'text-accent/50' : 'text-text-secondary/50'}`} />
                  <span className="italic">{we.notes}</span>
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-lg ml-6 ${isToday ? 'bg-accent text-[#09090b]' : 'bg-surface border border-border text-text-secondary group-hover:border-accent group-hover:text-accent'}`}>
        <Play className="w-7 h-7 fill-current ml-1" />
      </div>
    </div>
  </Link>
)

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

  const { data: userData } = await supabase.from('users').select('partner_id').eq('id', user.id).single()

  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }))
  const todayDayOfWeek = now.getDay() 

  let routineQuery = supabase
    .from('routines')
    .select(`
      id,
      name,
      workouts (
        id,
        name,
        target_days,
        is_duo,
        workout_exercises (
          sort_order,
          notes,
          technique,
          exercises (name)
        )
      )
    `)
    .order('created_at', { ascending: false })
    .limit(1)

  if (userData?.partner_id) {
    routineQuery = routineQuery.or(`user_id.eq.${user.id},user_id.eq.${userData.partner_id}`)
  } else {
    routineQuery = routineQuery.eq('user_id', user.id)
  }

  const { data: latestRoutine } = await routineQuery.single()

  if (!latestRoutine) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <Activity className="w-16 h-16 text-text-secondary mb-4 opacity-50" />
        <h1 className="text-2xl font-bold text-text-primary mb-2">Nenhuma Ficha Ativa</h1>
        <p className="text-text-secondary mb-8">Você pode montar uma rotina ou registrar um treino livre avulso.</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/routines/new" className="bg-accent text-[#09090b] px-8 py-4 rounded-2xl font-bold shadow-neon">
            Criar Minha Primeira Ficha
          </Link>
          <Link href="/workout/free" className="bg-surface border border-border text-text-primary px-8 py-4 rounded-2xl font-bold hover:border-accent/50 transition-colors flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" /> Treino Livre
          </Link>
        </div>
      </div>
    )
  }

  const todayWorkouts = latestRoutine.workouts?.filter(w => w.target_days && w.target_days.includes(todayDayOfWeek)) || []
  const otherWorkouts = latestRoutine.workouts?.filter(w => !w.target_days || !w.target_days.includes(todayDayOfWeek)) || []

  return (
    <div className="min-h-screen pb-24 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80%] h-[400px] bg-accent/5 blur-[150px] rounded-full pointer-events-none z-0 mix-blend-screen" />

      <div className="relative z-10">
        <header className="border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
          <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 text-text-secondary hover:text-accent transition-colors">
              <ArrowLeft className="w-5 h-5" />
              <span className="font-bold text-sm">Dashboard</span>
            </Link>
            <h1 className="font-heading font-extrabold text-lg text-gradient tracking-wide uppercase">Iniciar Treino</h1>
            <div className="w-16"></div>
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-6 mt-10 space-y-10">
          
          <div className="text-center animate-fade-in-up">
            <p className="text-xs font-bold text-accent uppercase tracking-widest mb-2">Ficha Atual</p>
            <h2 className="text-4xl font-heading font-extrabold text-text-primary mb-2">{latestRoutine.name}</h2>
            <p className="text-sm text-text-secondary">Hoje é {DAYS_MAP[todayDayOfWeek]}. Escolha seu treino.</p>
          </div>

          <section className="animate-fade-in-up delay-100">
            <h3 className="text-lg font-heading font-bold text-text-primary mb-5 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-accent" /> Recomendado para Hoje
            </h3>
            
            {todayWorkouts.length > 0 ? (
              <div className="flex flex-col gap-5">
                {todayWorkouts.map(workout => (
                  <WorkoutCard key={workout.id} workout={workout} isToday={true} />
                ))}
              </div>
            ) : (
              <div className="glass p-8 rounded-[2rem] text-center border-dashed border-border">
                <p className="text-text-primary font-bold text-lg mb-1">Nenhum treino agendado para hoje.</p>
                <p className="text-sm text-text-secondary">Dia de descanso ou escolha outro treino abaixo.</p>
              </div>
            )}
          </section>

          {/* TREINO LIVRE */}
          <section className="animate-fade-in-up delay-150">
            <Link
              href="/workout/free"
              className="group block glass p-6 rounded-[2rem] border border-dashed border-accent/40 hover:border-accent hover:bg-accent/5 transition-all duration-300"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-accent mb-1">
                    <Sparkles className="w-3.5 h-3.5" /> Fora da ficha
                  </span>
                  <h4 className="text-xl font-heading font-bold text-text-primary">Registrar Treino Livre</h4>
                  <p className="text-xs text-text-secondary mt-1">
                    Caminhada, corrida, abdominais em casa ou qualquer atividade avulsa.
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-accent/10 border border-accent/20 text-accent flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                </div>
              </div>
            </Link>
          </section>

          {otherWorkouts.length > 0 && (
            <section className="animate-fade-in-up delay-200">
              <h3 className="text-lg font-heading font-bold text-text-secondary mb-5 flex items-center gap-2">
                <Dumbbell className="w-5 h-5" /> Fugindo da Rotina?
              </h3>
              
              <div className="flex flex-col gap-5">
                {otherWorkouts.map(workout => (
                  <WorkoutCard key={workout.id} workout={workout} isToday={false} />
                ))}
              </div>
            </section>
          )}

        </main>
      </div>
    </div>
  )
}