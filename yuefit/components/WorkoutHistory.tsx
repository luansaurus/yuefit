import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { Activity, Dumbbell, TrendingUp, TrendingDown, Minus, ChevronDown, AlignLeft, Pencil, HeartPulse } from 'lucide-react'
import DeleteSessionButton from '@/components/DeleteSessionButton'
import ShareSessionButton from '@/components/ShareSessionButton'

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

  const { data: userData } = await supabase.from('users').select('partner_id').eq('id', userId).single()
  const partnerId = userData?.partner_id
  const orQuery = partnerId ? `user_id.eq.${userId},user_id.eq.${partnerId}` : `user_id.eq.${userId}`

  const { data: rawSessions } = await supabase
    .from('workout_sessions')
    .select(`
      id, user_id, custom_name, cardio_type, cardio_minutes, photo_path, started_at, completed_at,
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

  const sessions = rawSessions?.filter(s => 
    s.user_id === userId || (s.user_id === partnerId && s.workout_logs.some((l: any) => l.is_partner))
  ).slice(0, limit || undefined) || []

  // Gera URLs assinadas em lote para as sessões que possuem foto privada
  const signedUrlsMap: Record<string, string> = {}
  const photoPaths = sessions
    .map((s: any) => s.photo_path)
    .filter((p: any): p is string => Boolean(p))

  if (photoPaths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from('workout-photos')
      .createSignedUrls(photoPaths, 3600)

    if (signedList) {
      signedList.forEach((item) => {
        if (item.path && item.signedUrl) {
          signedUrlsMap[item.path] = item.signedUrl
        }
      })
    }
  }

  const getPreviousLog = (currentIndex: number, exerciseId: string, setNumber: number, searchingForPartnerLog: boolean) => {
    for (let i = currentIndex + 1; i < sessions.length; i++) {
      const pastSession = sessions[i]
      const match = pastSession.workout_logs.find((log: any) => {
        if (log.exercise_id !== exerciseId || log.set_number !== setNumber) return false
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
    <div className="space-y-2">
      {sessions.map((session: any, sessionIndex: number) => {
        const isLatest = sessionIndex === 0
        const workoutData: any = Array.isArray(session.workouts) ? session.workouts[0] : session.workouts
        const workoutExercises = workoutData?.workout_exercises || []
        const sessionTitle = session.custom_name || workoutData?.name || 'Treino Livre'
        const signedPhotoUrl = session.photo_path ? signedUrlsMap[session.photo_path] : null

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

          const isMyLog = session.user_id === userId ? !log.is_partner : log.is_partner
          if (isMyLog) {
            exData.sets[log.set_number].personal = log
          } else {
            exData.sets[log.set_number].partner = log
          }
        })

        return (
          <details 
            key={session.id} 
            className="group bg-surface/50 border border-border/50 rounded-xl shadow-sm animate-fade-in-up transition-all [&_summary::-webkit-details-marker]:hidden"
          >
            <summary className="flex items-center justify-between p-3 sm:p-4 cursor-pointer hover:bg-surface-hover/60 transition-colors select-none outline-none">
              <div className="flex items-center gap-3 truncate">
                <div className="w-1 h-5 bg-accent/80 rounded-full shrink-0"></div>
                <span className="text-[11px] sm:text-xs font-mono font-medium text-text-secondary shrink-0">
                  {new Date(session.started_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                </span>
                <h2 className="text-sm sm:text-base font-bold text-text-primary truncate">
                  {sessionTitle}
                </h2>
                {isLatest && !limit && (
                  <span className="hidden sm:inline-block bg-accent/10 text-accent text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border border-accent/20 shrink-0">
                    Último
                  </span>
                )}
              </div>
              
              <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-3">
                <ShareSessionButton sessionId={session.id} userId={userId} />
                <Link 
                  href={`/workout/${session.id}/edit`}
                  className="flex items-center justify-center p-1.5 sm:p-2 text-text-secondary/50 hover:text-accent hover:bg-accent/10 rounded-lg transition-all active:scale-95"
                  title="Editar Treino"
                >
                  <Pencil className="w-4 h-4" />
                </Link>
                
                <DeleteSessionButton sessionId={session.id} />
                
                <div className="p-1 sm:p-1.5 text-text-secondary/60 group-open:text-accent group-open:bg-accent/10 rounded-lg transition-colors">
                  <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 group-open:rotate-180 transition-transform duration-300" />
                </div>
              </div>
            </summary>
            
            <div className="p-3 sm:p-4 bg-background/50 border-t border-border/30 space-y-3 rounded-b-xl">
              {session.cardio_type && session.cardio_minutes && (
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-accent/10 border border-accent/20 text-accent">
                  <span className="text-xs font-bold flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 shrink-0" />
                    Cardio: {session.cardio_type}
                  </span>
                  <span className="text-xs font-mono font-bold">
                    {session.cardio_minutes} min
                  </span>
                </div>
              )}

              {signedPhotoUrl && (
                <div className="rounded-xl overflow-hidden border border-border/50 bg-black/40 max-w-xs mx-auto">
                  <img
                    src={signedPhotoUrl}
                    alt={`Registro do treino ${sessionTitle}`}
                    className="w-full h-56 object-cover"
                  />
                </div>
              )}

              {exercisesMap.size === 0 ? (
                <p className="text-xs text-text-secondary text-center py-3">
                  Atividade livre registrada sem séries específicas.
                </p>
              ) : (
                Array.from(exercisesMap.entries()).map(([exerciseName, data], exIndex) => {
                  const setsArray = Object.values(data.sets).sort((a: any, b: any) => a.set_number - b.set_number)

                  return (
                    <div key={exIndex} className="bg-surface/80 rounded-lg border border-border/50 overflow-hidden shadow-sm">
                      <div className="p-3 flex justify-between items-center bg-background/30 border-b border-border/30">
                        <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
                          <Dumbbell className="w-3.5 h-3.5 text-accent/70" /> {exerciseName}
                        </h4>
                      </div>
                      
                      {data.notes && (
                        <div className="px-3 py-2 bg-surface-hover/30 border-b border-border/30 text-xs text-text-secondary flex items-start gap-2">
                          <AlignLeft className="w-3.5 h-3.5 shrink-0 mt-0.5 text-accent/50" /> 
                          <span className="italic leading-relaxed">{data.notes}</span>
                        </div>
                      )}

                      <div className="p-2 sm:p-3 space-y-1.5">
                        {setsArray.map((set: any, i: number) => {
                          const prevPersonal = set.personal ? getPreviousLog(sessionIndex, data.exerciseId, set.set_number, false) : null
                          const prevPartner = set.partner ? getPreviousLog(sessionIndex, data.exerciseId, set.set_number, true) : null
                          
                          const progPersonal = getProgression(set.personal, prevPersonal)
                          const progPartner = getProgression(set.partner, prevPartner)

                          return (
                            <div key={i} className="flex flex-col sm:flex-row justify-between items-stretch text-sm bg-background p-2 rounded-md border border-border/50 gap-2 sm:gap-0">
                              <div className="flex items-center justify-center sm:justify-start w-full sm:w-16 shrink-0 border-b sm:border-b-0 sm:border-r border-border/50 pb-1 sm:pb-0 mb-1 sm:mb-0">
                                <span className="font-mono text-[10px] uppercase font-bold text-text-secondary">{set.set_number}º Set</span>
                              </div>

                              <div className="flex-1 flex justify-around items-center divide-x divide-border/50">
                                {set.personal && (
                                  <div className="flex-1 flex flex-col items-center px-2">
                                    <span className="text-[9px] uppercase font-bold text-text-secondary mb-0.5 tracking-widest">Você</span>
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
                                    <span className="text-[9px] uppercase font-bold text-accent/70 mb-0.5 tracking-widest">Dupla</span>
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
                  )
                })
              )}
            </div>
          </details>
        )
      })}
    </div>
  )
}