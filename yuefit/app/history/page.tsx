import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Activity, Calendar, Clock, Dumbbell, Trophy, Users } from 'lucide-react'
import Header from '@/components/Header'

export const instant = false

export default async function HistoryPage() {
  await connection()
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) redirect('/login')

  // Busca todas as sessões concluídas ordenadas da mais recente para a mais antiga
  const { data: sessions } = await supabase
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

  const getDuration = (start: string, end: string) => {
    const diff = new Date(end).getTime() - new Date(start).getTime()
    return Math.max(1, Math.floor(diff / 60000))
  }

  return (
    <div className="min-h-screen pb-24 bg-background relative selection:bg-accent/30 selection:text-accent">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0" />
      
      <Header />

      <main className="max-w-3xl mx-auto px-6 mt-8 relative z-10">
        
        {/* Cabeçalho */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/" className="p-2 text-text-secondary hover:text-accent transition-colors bg-surface border border-border/50 rounded-xl">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-heading font-bold text-text-primary">Relatório de Treinos</h1>
            <p className="text-sm text-text-secondary">Seu histórico completo de desempenho</p>
          </div>
        </div>

        <div className="space-y-6">
          {sessions && sessions.length > 0 ? (
            sessions.map((session, index) => {
              const duration = getDuration(session.started_at, session.completed_at)
              
              // Calcula o Volume Total (Peso x Repetições) apenas do usuário principal
              const totalVolume = session.workout_logs
                .filter((log: any) => !log.is_partner)
                .reduce((acc: number, log: any) => acc + (log.weight * log.reps), 0)

              // Agrupa para exibir no relatório
              const logsByExercise = session.workout_logs.reduce((acc: any, log: any) => {
                const exName = log.exercises?.name || 'Desconhecido'
                if (!acc[exName]) acc[exName] = []
                acc[exName].push(log)
                return acc
              }, {})

              const isLatest = index === 0

              return (
                <div key={session.id} className="bg-surface/80 backdrop-blur-md border border-border/50 rounded-3xl overflow-hidden shadow-lg">
                  {/* Banner de Destaque para o último treino */}
                  {isLatest && (
                    <div className="bg-accent/10 text-accent text-xs font-bold uppercase tracking-wider text-center py-2 border-b border-accent/20">
                      Último Treino Realizado
                    </div>
                  )}
                  
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <h2 className="text-xl font-heading font-bold text-text-primary mb-2">
                          {(session.workouts as any)?.name || 'Treino Livre'}
                        </h2>
                        <div className="flex flex-wrap gap-3 text-sm font-medium text-text-secondary">
                          <span className="flex items-center gap-1.5 bg-background px-3 py-1.5 rounded-lg border border-border">
                            <Calendar className="w-4 h-4 text-accent" /> 
                            {new Date(session.started_at).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })}
                          </span>
                          <span className="flex items-center gap-1.5 bg-background px-3 py-1.5 rounded-lg border border-border">
                            <Clock className="w-4 h-4 text-accent" /> {duration} min
                          </span>
                        </div>
                      </div>
                      
                      {/* Badge de Volume Total */}
                      <div className="text-right">
                        <span className="block text-[10px] uppercase font-bold text-text-secondary tracking-widest mb-1">Volume Total</span>
                        <span className="flex items-center justify-end gap-1.5 text-lg font-bold text-accent">
                          <Trophy className="w-5 h-5" />
                          {totalVolume.toLocaleString('pt-BR')} kg
                        </span>
                      </div>
                    </div>

                    {/* Detalhamento dos Exercícios */}
                    <div className="space-y-4">
                      {Object.entries(logsByExercise).map(([exerciseName, logs]: [string, any], exIndex) => (
                        <div key={exIndex} className="bg-background rounded-xl p-4 border border-border/30">
                          <h4 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
                            <Dumbbell className="w-4 h-4 text-text-secondary" /> {exerciseName}
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {logs.sort((a: any, b: any) => a.set_number - b.set_number).map((log: any, i: number) => (
                              <div key={i} className="flex justify-between items-center text-sm bg-surface p-2.5 rounded-lg border border-border/50">
                                <span className="text-text-secondary flex items-center gap-2">
                                  <span className="font-mono text-xs opacity-70">{log.set_number}º</span>
                                  {log.is_partner && <span title="Dupla"><Users className="w-3.5 h-3.5 text-accent" /></span>}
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

                  </div>
                </div>
              )
            })
          ) : (
            <div className="text-center py-20 px-6 bg-surface/50 border border-border/50 rounded-3xl">
              <Activity className="w-12 h-12 text-border mx-auto mb-4" />
              <p className="text-lg font-bold text-text-primary mb-2">Sem histórico</p>
              <p className="text-sm text-text-secondary">Seus relatórios aparecerão aqui após concluir o primeiro treino.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}