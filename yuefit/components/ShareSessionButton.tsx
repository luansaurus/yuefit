'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { createBrowserClient } from '@supabase/ssr'
import { toPng } from 'html-to-image'
import { Share2, Download, X, Loader2, Flame, Clock, Dumbbell, Layers, Users, Sparkles, Moon } from 'lucide-react'
import DumbbellLoader from '@/components/DumbbellLoader'

type SessionSummary = {
  workoutName: string
  dateLabel: string
  durationMin: number
  totalSets: number
  totalExercises: number
  isDuo: boolean
}

export default function ShareSessionButton({
  sessionId,
  userId,
}: {
  sessionId: string
  userId?: string
}) {
  const [showModal, setShowModal] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [stickerMode, setStickerMode] = useState(false)
  const [summary, setSummary] = useState<SessionSummary | null>(null)

  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const handleOpen = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setShowModal(true)
    if (summary) return

    setLoading(true)

    let currentUserId = userId
    if (!currentUserId) {
      const { data: authData } = await supabase.auth.getUser()
      currentUserId = authData.user?.id
    }

    const { data, error } = await supabase
      .from('workout_sessions')
      .select(`
        id, user_id, custom_name, started_at, completed_at,
        workouts ( name ),
        workout_logs ( is_partner, exercise_id )
      `)
      .eq('id', sessionId)
      .single()

    if (!error && data) {
      const workoutObj: any = Array.isArray(data.workouts) ? data.workouts[0] : data.workouts
      const diffMs = new Date(data.completed_at).getTime() - new Date(data.started_at).getTime()
      const durationMin = Math.max(1, Math.floor(diffMs / 60000))

      const allLogs = data.workout_logs || []
      const hasPartnerLogs = allLogs.some((l: any) => l.is_partner)

      const myLogs = currentUserId
        ? allLogs.filter((log: any) =>
            data.user_id === currentUserId ? !log.is_partner : log.is_partner
          )
        : allLogs

      const uniqueExercises = new Set(myLogs.map((l: any) => l.exercise_id))

      setSummary({
        workoutName: data.custom_name || workoutObj?.name || 'Treino Livre',
        dateLabel: new Date(data.started_at).toLocaleDateString('pt-BR', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
        }),
        durationMin,
        totalSets: myLogs.length,
        totalExercises: uniqueExercises.size,
        isDuo: hasPartnerLogs,
      })
    }
    setLoading(false)
  }

  const generatePng = async () => {
    if (!cardRef.current) return null
    return await toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 3,
      backgroundColor: stickerMode ? undefined : '#09090b',
    })
  }

  const handleDownload = async () => {
    if (!summary) return
    setExporting(true)
    try {
      const dataUrl = await generatePng()
      if (!dataUrl) return

      const link = document.createElement('a')
      const safeName = summary.workoutName.toLowerCase().replace(/[^a-z0-9]+/gi, '-')
      link.download = `yuefit-${safeName}${stickerMode ? '-sticker' : ''}.png`
      link.href = dataUrl
      link.click()
    } catch {
      alert('Não foi possível gerar a imagem.')
    } finally {
      setExporting(false)
    }
  }

  const handleNativeShare = async () => {
    if (!summary) return
    setExporting(true)
    try {
      const dataUrl = await generatePng()
      if (!dataUrl) return

      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const file = new File([blob], `yuefit-treino.png`, { type: 'image/png' })

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Treino Concluído: ${summary.workoutName}`,
          text: `Treino pago! ${summary.totalExercises} exercícios e ${summary.totalSets} séries em ${summary.durationMin} min.`,
          files: [file],
        })
      } else {
        await handleDownload()
      }
    } catch {
      // Cancelado pelo usuário
    } finally {
      setExporting(false)
    }
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={() => setShowModal(false)}
    >
      <div
        className="bg-surface border border-border/60 rounded-3xl max-w-sm w-full flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra Superior */}
        <div className="p-4 border-b border-border/50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStickerMode(false)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                !stickerMode
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Card
            </button>
            <button
              type="button"
              onClick={() => setStickerMode(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                stickerMode
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Sticker
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowModal(false)}
            className="p-2 text-text-secondary hover:text-text-primary rounded-xl hover:bg-surface-hover transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview Compacto */}
        <div
          className={`p-5 flex items-center justify-center ${
            stickerMode
              ? 'bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:16px_16px] bg-zinc-950'
              : 'bg-background/60'
          }`}
        >
          {loading ? (
            <DumbbellLoader text="Gerando card..." />
          ) : summary ? (
            <div
              ref={cardRef}
              className={`w-full rounded-[1.75rem] p-5 relative overflow-hidden ${
                stickerMode
                  ? 'bg-transparent text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]'
                  : 'bg-[#09090b] text-white border border-zinc-800 shadow-2xl'
              }`}
            >
              {!stickerMode && (
                <div className="absolute -top-16 -right-16 w-44 h-44 bg-accent/20 rounded-full blur-3xl pointer-events-none" />
              )}

              <div className="relative z-10 flex flex-col gap-4">
                {/* Topo */}
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                    <Flame className="w-3.5 h-3.5 fill-current" /> Treino Pago
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    {summary.dateLabel}
                  </span>
                </div>

                {/* Título */}
                <div>
                  <h2 className="text-xl font-heading font-black tracking-tight leading-snug text-white">
                    {summary.workoutName}
                  </h2>
                  {summary.isDuo && (
                    <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-accent/15 text-accent border border-accent/30">
                      <Users className="w-2.5 h-2.5" /> Em Dupla
                    </span>
                  )}
                </div>

                {/* 3 Métricas (Tempo, Exercícios, Séries) */}
                <div className="grid grid-cols-3 gap-2">
                  <div
                    className={`p-3 rounded-xl text-center ${
                      stickerMode
                        ? 'bg-black/45 backdrop-blur-sm border border-white/15'
                        : 'bg-zinc-900/80 border border-zinc-800'
                    }`}
                  >
                    <Clock className="w-4 h-4 text-accent mx-auto mb-1.5" />
                    <p className="text-lg font-heading font-black leading-none">{summary.durationMin}m</p>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 mt-1">
                      Tempo
                    </p>
                  </div>

                  <div
                    className={`p-3 rounded-xl text-center ${
                      stickerMode
                        ? 'bg-black/45 backdrop-blur-sm border border-white/15'
                        : 'bg-zinc-900/80 border border-zinc-800'
                    }`}
                  >
                    <Dumbbell className="w-4 h-4 text-accent mx-auto mb-1.5" />
                    <p className="text-lg font-heading font-black leading-none">{summary.totalExercises}</p>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 mt-1">
                      Exercícios
                    </p>
                  </div>

                  <div
                    className={`p-3 rounded-xl text-center ${
                      stickerMode
                        ? 'bg-black/45 backdrop-blur-sm border border-white/15'
                        : 'bg-zinc-900/80 border border-zinc-800'
                    }`}
                  >
                    <Layers className="w-4 h-4 text-accent mx-auto mb-1.5" />
                    <p className="text-lg font-heading font-black leading-none">{summary.totalSets}</p>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 mt-1">
                      Séries
                    </p>
                  </div>
                </div>

                {/* Rodapé */}
                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-xs font-heading font-black tracking-widest uppercase text-white">
                    YUE<span className="text-accent">FIT</span>
                  </span>
                  <span className="text-[10px] font-medium text-zinc-400">
                    Resumo do Treino
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-text-secondary">Não foi possível carregar o resumo.</p>
          )}
        </div>

        {/* Ações */}
        <div className="p-4 border-t border-border/50 flex gap-3 shrink-0 bg-surface">
          <button
            type="button"
            onClick={handleDownload}
            disabled={loading || exporting || !summary}
            className="flex-1 py-3 px-4 bg-background border border-border rounded-xl font-bold text-sm text-text-primary hover:bg-surface-hover active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Baixar
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            disabled={loading || exporting || !summary}
            className="flex-1 py-3 px-4 bg-accent text-[#09090b] rounded-xl font-black text-sm hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-neon disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
            Compartilhar
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="flex items-center justify-center p-1.5 sm:p-2 text-text-secondary/50 hover:text-accent hover:bg-accent/10 rounded-lg transition-all active:scale-95"
        title="Compartilhar Card do Treino"
      >
        <Share2 className="w-4 h-4" />
      </button>

      {showModal && mounted && createPortal(modalContent, document.body)}
    </>
  )
}