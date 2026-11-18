'use client'

import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Flame, Snowflake, SunMedium, Dumbbell, Calendar as CalendarIcon, Clock, ChevronDown } from 'lucide-react'
import ShareSessionButton from '@/components/ShareSessionButton'

const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate()
const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay()
const formatDateStr = (date: Date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function WorkoutCalendar({ sessions, title = "Consistência" }: { sessions: any[], title?: string }) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<string | null>(formatDateStr(new Date()))
  
  // Estado para controlar a expansão no mobile vs desktop
  const [isOpen, setIsOpen] = useState(true)

  useEffect(() => {
    // Ao montar, verifica se é mobile (tela < 768px) para fechar por padrão
    if (window.innerWidth < 768) setIsOpen(false)
  }, [])

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfMonth(year, month)

  const todayStr = formatDateStr(new Date())

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const days = []
  for (let i = 0; i < firstDay; i++) days.push(null)
  for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i))

  const selectedSessions = selectedDate 
    ? sessions.filter(s => s.started_at.startsWith(selectedDate) && s.completed_at)
    : []

  return (
    <details 
      className="group bg-surface/50 border border-border/50 rounded-[1.5rem] sm:rounded-[2rem] shadow-sm overflow-hidden transition-all duration-300" 
      open={isOpen}
      onClick={(e) => {
        e.preventDefault()
        setIsOpen(!isOpen)
      }}
    >
      
      {/* CABEÇALHO WIDGET */}
      <summary className="p-4 cursor-pointer list-none flex justify-between items-center hover:bg-surface-hover/50 transition-colors [&::-webkit-details-marker]:hidden select-none border-b border-transparent group-open:border-border/30">
        <h2 className="text-base sm:text-lg font-heading font-bold text-text-primary flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-accent" />
          {title}
        </h2>
        
        {/* Controle do Mês (Visível Apenas Quando Aberto) */}
        {isOpen && (
          <div className="flex items-center gap-1 bg-surface-hover/50 rounded-lg p-1 border border-border/50" onClick={(e) => e.stopPropagation()}>
            <button onClick={prevMonth} className="p-1 hover:text-accent text-text-secondary transition-colors">
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-primary w-12 text-center">
              {currentDate.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
            </span>
            <button onClick={nextMonth} className="p-1 hover:text-accent text-text-secondary transition-colors">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Setinha de Colapsar */}
        <div className="p-1.5 bg-background/50 rounded-lg border border-border/50 text-text-secondary/60 group-open:bg-accent/10 group-open:text-accent group-open:border-accent/30 transition-colors ml-2">
          <ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform duration-300" />
        </div>
      </summary>

      {/* CORPO DO CALENDÁRIO */}
      {isOpen && (
        <div className="flex-1 flex flex-col p-4 bg-background/30 cursor-default" onClick={(e) => e.stopPropagation()}>
          {/* Cabeçalho dos Dias da Semana */}
          <div className="grid grid-cols-7 gap-1 mb-2 text-center">
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((day, i) => (
              <span key={i} className="text-[9px] font-bold text-text-secondary/70 uppercase tracking-wider">
                {day}
              </span>
            ))}
          </div>

          {/* Grid de Dias */}
          <div className="grid grid-cols-7 gap-1 flex-1 content-start">
            {days.map((date, i) => {
              if (!date) return <div key={`empty-${i}`} className="aspect-square" />

              const dateStr = formatDateStr(date)
              const isToday = dateStr === todayStr
              const isSelected = dateStr === selectedDate
              const isFuture = date > new Date()
              const isWeekend = date.getDay() === 0 || date.getDay() === 6

              const daySessions = sessions.filter(s => s.started_at.startsWith(dateStr) && s.completed_at)
              const hasTrained = daySessions.length > 0

              let StatusIcon = <div className="w-3 h-3" />
              
              if (hasTrained) {
                StatusIcon = <Flame className="w-3 h-3 text-orange-500 fill-orange-500/20 drop-shadow-[0_0_5px_rgba(249,115,22,0.5)] animate-pulse" />
              } else if (!isFuture) {
                if (isWeekend) {
                  StatusIcon = <SunMedium className="w-3 h-3 text-yellow-500/80" />
                } else {
                  StatusIcon = <Snowflake className="w-3 h-3 text-blue-400/60" />
                }
              }

              return (
                <button
                  key={i}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`
                    aspect-square w-full max-w-[36px] mx-auto flex flex-col items-center justify-center rounded-lg transition-all duration-300
                    ${isSelected ? 'bg-accent text-[#09090b] shadow-neon scale-110 z-10' : 'bg-surface hover:bg-surface-hover border border-border/30 text-text-secondary'}
                    ${isToday && !isSelected ? 'border-accent/50' : ''}
                  `}
                >
                  <span className={`text-[10px] font-bold leading-none ${isSelected ? 'text-[#09090b]' : isToday ? 'text-accent' : ''}`}>
                    {date.getDate()}
                  </span>
                  <div className="mt-1 flex items-center justify-center">
                    {StatusIcon}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Detalhes do Dia Selecionado */}
          <div className={`mt-4 transition-all duration-300 ${selectedDate ? 'opacity-100 h-auto' : 'opacity-0 h-0 overflow-hidden'}`}>
            <div className="pt-4 border-t border-border/50">
              {selectedSessions.length > 0 ? (
                <div className="space-y-2">
                  {selectedSessions.map(session => (
                    <div key={session.id} className="bg-surface-hover/30 rounded-lg p-2.5 border border-border/50 flex items-center justify-between">
                      <div>
                        <h5 className="text-xs font-bold text-text-primary flex items-center gap-1.5">
                          <Dumbbell className="w-3 h-3 text-text-secondary" /> 
                          {(session.workouts as any)?.name || 'Treino Livre'}
                        </h5>
                        <span className="text-[9px] text-text-secondary flex items-center gap-1 mt-1 uppercase tracking-wider">
                          <Clock className="w-2.5 h-2.5" /> {new Date(session.completed_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <ShareSessionButton sessionId={session.id} />
                      <span className="text-[10px] font-bold bg-accent/10 text-accent px-1.5 py-0.5 rounded border border-accent/20">
                        {session.workout_logs?.length || 0} Sets
                      </span>
                      
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-3 bg-surface-hover/20 rounded-lg border border-border/50 border-dashed">
                  <p className="text-[10px] uppercase font-bold tracking-widest text-text-secondary">Descanso / Sem Treino</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </details>
  )
}