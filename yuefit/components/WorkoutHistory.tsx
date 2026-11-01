import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { Activity, Calendar, Clock, Dumbbell, TrendingUp, TrendingDown, Minus, ChevronDown, AlignLeft } from 'lucide-react'

const getDuration = (start: string, end: string) => {
  const diff = new Date(end).getTime() - new Date(start).getTime()
  return Math.max(1, Math.floor(diff / 60000))
}

const getProgression = (current: any, previous: any) => {
  if (!previous) return null
  if (current.weight > previous.weight) return 'up'
  if (current.weight < previous.weight) return 'down'
  if (current.reps > previous.reps) return 'up'
  if (current.reps < previous.reps) return 'down'
  return 'same'
}

const ProgressionIcon = ({ status }: { status: 'up' | 'down' | 'same' | null }) => {
  if (!status) return <div className="w-4 h-4 opacity-0" />
  if (status === 'up') return <TrendingUp className="w-4 h-4 text-green-500 drop-shadow-[0_0_8px_rgba(34,197,94,0.4)]" />
  if (status === 'down') return <TrendingDown className="w-4 h-4 text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.4)]" />
  return <Minus className="w-4 h-4 text-text-primary" />
}

export default async function WorkoutHistory({ userId, limit }: { userId: string, limit?: number }) {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  )

  // 1. Busca quem é o parceiro
  const { data: userData } = await supabase.from('users').select('partner_id').eq('id', userId).single()
  const partnerId = userData?.partner_id

  // 2. Cria a regra: Buscar sessões minhas OU sessões do meu parceiro
  const orQuery = partnerId ? `user_id.eq.${userId},user_id.eq.${partnerId}` : `user_id.eq.${userId}`

  let query = supabase
    .from('workout_sessions')
    .select(`
      id, user_id, started_at, completed_at,
      workouts ( 
        name,
        workout_exercises ( exercise_id, notes )
      ),
      workout_logs (
        id, weight, reps, is_partner, set_number, exercise_id,
        exercises ( name )
      )
    `)
    .or(orQuery)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })

  const { data: rawSessions } = await query

  // 3. Filtra: Exibe minhas sessões, ou sessões do parceiro onde EU fui registrado (is_partner = true)
  const sessions = rawSessions?.filter(s => 
    s.user_id === userId || (s.user_id === partnerId && s.workout_logs.some((l: any) => l.is_partner))
  ).slice(0, limit || undefined) || []

  // 4. Lógica Inteligente para comparar o histórico
  const getPreviousLog = (currentIndex: number, exerciseId: string, setNumber: number, searchingForPartnerLog: boolean) => {
    for (let i = currentIndex + 1; i < sessions.length; i++) {
      const pastSession = sessions[i]
      const match = pastSession.workout_logs.find((log: any) => {
        if (log.exercise_id !== exerciseId || log.set_number !== setNumber) return false
        
        // Identifica de quem é este log com base em quem iniciou o treino
        const isMyLog = pastSession.user_id === userId ? !log.is_partner : log.is_partner
        return searchingForPartnerLog ? !isMyLog : isMyLog
      })
      if (match) return match
    }
    return null
  }

  if (sessions.length === 0) {
    return (
      <div className="text-center py-10 px-6 bg-surface/50 border border-border/50 rounded-2xl animate-fade-in-up">
        <Activity className="w-10 h-10 text-border mx-auto mb-3" />
        <p className="text-base font-bold text-text-primary mb-1">Sem histórico</p>
        <p className="text-xs text-text-secondary">Seus relatórios aparecerão aqui após concluir um treino.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {sessions.map((session, sessionIndex) => {
        const duration = getDuration(session.started_at, session.completed_at)
        const isLatest = sessionIndex === 0
        
        const workoutData: any = Array.isArray(session.workouts) ? session.workouts[0] : session.workouts
        const workoutExercises = workoutData?.workout_exercises || []

        const exercisesMap = new Map()
        
        session.workout_logs.forEach((log: any) => {
          const exName = log.exercises?.name || 'Desconhecido'
          if (!exercisesMap.has(exName)) {
            const exerciseInfo = workoutExercises.find((we: any) => we.exercise_id === log.exercise_id)
            exercisesMap.set(exName, { 
              exerciseId: log.exercise_id, 
              notes: exerciseInfo?.notes || null,
              sets: {} 
            })
          }
          
          const exData = exercisesMap.get(exName)
          if (!exData.sets[log.set_number]) {
            exData.sets[log.set_number] = { set_number: log.set_number, personal: null, partner: null }
          }

          // A MÁGICA ACONTECE AQUI: Determina se o log é seu ou da dupla, cruzando o dono da sessão!
          const isMyLog = session.user_id === userId ? !log.is_partner : log.is_partner

          if (isMyLog) {
            exData.sets[log.set_number].personal = log
          } else {
            exData.sets[log.set_number].partner = log
          }
        })

        return (
          <div key={session.id} className="bg-background border border-border/50 rounded-3xl shadow-sm overflow-hidden animate-fade-in-up">
            {isLatest && !limit && ( 
              <div className="bg-accent/10 text-accent text-xs font-bold uppercase tracking-wider text-center py-2.5 border-b border-accent/20 rounded-t-3xl">
                Último Treino Realizado
              </div>
            )}
            
            <div className="p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-heading font-extrabold text-text-primary mb-2">
                    {workoutData?.name || 'Treino Livre'}
                  </h2>
                  <div className="flex flex-wrap gap-2 text-xs font-medium text-text-secondary">
                    <span className="flex items-center gap-1.5 bg-surface px-2.5 py-1 rounded-lg border border-border/50">
                      <Calendar className="w-3.5 h-3.5 text-accent" /> 
                      {new Date(session.started_at).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })}
                    </span>
                    <span className="flex items-center gap-1.5 bg-surface px-2.5 py-1 rounded-lg border border-border/50">
                      <Clock className="w-3.5 h-3.5 text-accent" /> {duration} min
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {Array.from(exercisesMap.entries()).map(([exerciseName, data], exIndex) => {
                  const setsArray = Object.values(data.sets).sort((a: any, b: any) => a.set_number - b.set_number)

                  return (
                    <details key={exIndex} className="group bg-surface/50 rounded-xl border border-border/50 overflow-hidden">
                      <summary className="p-4 cursor-pointer list-none flex justify-between items-center hover:bg-surface-hover/50 transition-colors [&::-webkit-details-marker]:hidden select-none">
                        <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
                          <Dumbbell className="w-4 h-4 text-accent/70" /> {exerciseName}
                        </h4>
                        <div className="p-1.5 bg-background/50 rounded-lg border border-border/50 text-text-secondary/60 group-open:bg-accent/10 group-open:text-accent group-open:border-accent/30 transition-colors">
                          <ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform duration-300" />
                        </div>
                      </summary>
                      
                      <div className="border-t border-border/30">
                        {data.notes && (
                          <div className="px-4 py-3 bg-surface-hover/30 border-b border-border/30 text-xs text-text-secondary flex items-start gap-2">
                            <AlignLeft className="w-4 h-4 shrink-0 mt-0.5 text-accent/50" /> 
                            <span className="italic leading-relaxed">{data.notes}</span>
                          </div>
                        )}

                        <div className="p-3 bg-background/30 space-y-2">
                          {setsArray.map((set: any, i: number) => {
                            const prevPersonal = set.personal ? getPreviousLog(sessionIndex, data.exerciseId, set.set_number, false) : null
                            const prevPartner = set.partner ? getPreviousLog(sessionIndex, data.exerciseId, set.set_number, true) : null
                            
                            const progPersonal = getProgression(set.personal, prevPersonal)
                            const progPartner = getProgression(set.partner, prevPartner)

                            return (
                              <div key={i} className="flex flex-col sm:flex-row justify-between items-stretch text-sm bg-surface p-2.5 rounded-lg border border-border/50 gap-2 sm:gap-0">
                                
                                <div className="flex items-center justify-center sm:justify-start w-full sm:w-16 shrink-0 border-b sm:border-b-0 sm:border-r border-border/50 pb-2 sm:pb-0 mb-1 sm:mb-0">
                                  <span className="font-mono text-[10px] uppercase font-bold text-text-secondary">{set.set_number}º Série</span>
                                </div>

                                <div className="flex-1 flex justify-around items-center divide-x divide-border/50">
                                  {set.personal && (
                                    <div className="flex-1 flex flex-col items-center px-2">
                                      <span className="text-[9px] uppercase font-bold text-text-secondary mb-1 tracking-widest">Você</span>
                                      <span className="flex items-center gap-1">
                                        <ProgressionIcon status={progPersonal} />
                                        <span className="font-bold text-text-primary text-sm">
                                          {set.personal.weight}kg <span className="text-[10px] text-text-secondary mx-0.5">✕</span> {set.personal.reps}
                                        </span>
                                      </span>
                                    </div>
                                  )}

                                  {set.partner && (
                                    <div className="flex-1 flex flex-col items-center px-2">
                                      <span className="text-[9px] uppercase font-bold text-accent/70 mb-1 tracking-widest">Dupla</span>
                                      <span className="flex items-center gap-1">
                                        <ProgressionIcon status={progPartner} />
                                        <span className="font-bold text-accent text-sm">
                                          {set.partner.weight}kg <span className="text-[10px] text-accent/50 mx-0.5">✕</span> {set.partner.reps}
                                        </span>
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </details>
                  )
                })}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}