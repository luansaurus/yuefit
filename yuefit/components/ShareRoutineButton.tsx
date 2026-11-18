'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { createBrowserClient } from '@supabase/ssr'
import { toPng } from 'html-to-image'
import { Share2, Download, Printer, Moon, X, Loader2, Dumbbell } from 'lucide-react'
import DumbbellLoader from '@/components/DumbbellLoader'

const DAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

type RoutineDetails = {
  name: string
  workouts: {
    id: string
    name: string
    target_days: number[]
    exercises: {
      name: string
      target_sets: number
      target_reps: string
      technique: string | null
      notes: string | null
    }[]
  }[]
}

export default function ShareRoutineButton({ routineId }: { routineId: string }) {
  const [showModal, setShowModal] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [printMode, setPrintMode] = useState(false)
  const [routine, setRoutine] = useState<RoutineDetails | null>(null)

  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const handleOpen = async () => {
    setShowModal(true)
    if (routine) return

    setLoading(true)
    const { data, error } = await supabase
      .from('routines')
      .select(`
        name,
        workouts (
          id, name, target_days, created_at,
          workout_exercises (
            target_sets, target_reps, technique, sort_order, notes,
            exercises ( name )
          )
        )
      `)
      .eq('id', routineId)
      .single()

    if (!error && data) {
      const sortedWorkouts = (data.workouts || [])
        .sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        .map((w: any) => ({
          id: w.id,
          name: w.name,
          target_days: w.target_days || [],
          exercises: (w.workout_exercises || [])
            .sort((a: any, b: any) => a.sort_order - b.sort_order)
            .map((we: any) => ({
              name: we.exercises?.name || 'Exercício',
              target_sets: we.target_sets,
              target_reps: we.target_reps,
              technique: we.technique,
              notes: we.notes,
            })),
        }))

      setRoutine({ name: data.name, workouts: sortedWorkouts })
    }
    setLoading(false)
  }

  const generatePngDataUrl = async () => {
    if (!cardRef.current) return null
    return await toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 2, // Alta resolução para leitura e impressão
      backgroundColor: printMode ? '#ffffff' : '#09090b',
    })
  }

  const handleDownload = async () => {
    if (!routine) return
    setExporting(true)
    try {
      const dataUrl = await generatePngDataUrl()
      if (!dataUrl) return

      const link = document.createElement('a')
      const safeName = routine.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-')
      link.download = `ficha-${safeName}${printMode ? '-impressao' : ''}.png`
      link.href = dataUrl
      link.click()
    } catch (err) {
      alert('Não foi possível gerar a imagem.')
    } finally {
      setExporting(false)
    }
  }

  const handleNativeShare = async () => {
    if (!routine) return
    setExporting(true)
    try {
      const dataUrl = await generatePngDataUrl()
      if (!dataUrl) return

      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const file = new File([blob], `ficha-${routine.name}.png`, { type: 'image/png' })

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Ficha: ${routine.name}`,
          text: `Confira minha ficha de treino: ${routine.name}`,
          files: [file],
        })
      } else {
        // Fallback: se o navegador (ex: PC) não suportar share de arquivo, faz download
        await handleDownload()
      }
    } catch (err) {
      // Usuário cancelou o compartilhamento nativo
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
        className="bg-surface border border-border/60 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior do Modal */}
        <div className="p-4 sm:p-5 border-b border-border/50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPrintMode(false)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                !printMode
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Card
            </button>
            <button
              type="button"
              onClick={() => setPrintMode(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                printMode
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Printer className="w-3.5 h-3.5" /> Impressão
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

        {/* Área de Preview (Scrollável) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-background/50">
          {loading ? (
            <DumbbellLoader text="Montando ficha..." />
          ) : routine ? (
            <div
              ref={cardRef}
              className={`p-6 rounded-2xl border transition-colors ${
                printMode
                  ? 'bg-white text-zinc-900 border-zinc-300'
                  : 'bg-[#09090b] text-zinc-100 border-zinc-800'
              }`}
            >
              {/* Cabeçalho da Ficha na Imagem */}
              <div
                className={`pb-4 mb-5 border-b flex items-center justify-between ${
                  printMode ? 'border-zinc-300' : 'border-zinc-800'
                }`}
              >
                <div>
                  <p
                    className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-1 ${
                      printMode ? 'text-zinc-500' : 'text-accent'
                    }`}
                  >
                    YueFit • Ficha de Treino
                  </p>
                  <h2 className="text-2xl font-heading font-extrabold leading-tight">
                    {routine.name}
                  </h2>
                </div>
                <Dumbbell
                  className={`w-8 h-8 shrink-0 ${printMode ? 'text-zinc-800' : 'text-accent'}`}
                />
              </div>

              {/* Lista de Treinos (A, B, C...) */}
              <div className="space-y-6">
                {routine.workouts.map((w) => (
                  <div key={w.id} className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={`text-base font-heading font-bold uppercase tracking-wide ${
                          printMode ? 'text-zinc-900' : 'text-accent'
                        }`}
                      >
                        {w.name}
                      </h3>
                      {w.target_days.length > 0 && (
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                            printMode
                              ? 'bg-zinc-100 text-zinc-700 border-zinc-300'
                              : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                          }`}
                        >
                          {w.target_days.map((d) => DAY_LABELS[d]).join(' • ')}
                        </span>
                      )}
                    </div>

                    {/* Tabela de Exercícios */}
                    <div
                      className={`rounded-xl border overflow-hidden ${
                        printMode ? 'border-zinc-300' : 'border-zinc-800'
                      }`}
                    >
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr
                            className={
                              printMode
                                ? 'bg-zinc-100 text-zinc-600 border-b border-zinc-300'
                                : 'bg-zinc-900/80 text-zinc-400 border-b border-zinc-800'
                            }
                          >
                            <th className="py-2 px-3 font-bold uppercase tracking-wider">Exercício</th>
                            <th className="py-2 px-3 font-bold uppercase tracking-wider text-center w-24">
                              Séries
                            </th>
                            {printMode && (
                              <th className="py-2 px-3 font-bold uppercase tracking-wider text-center w-28 border-l border-zinc-300">
                                Carga (Kg)
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody
                          className={`divide-y ${
                            printMode ? 'divide-zinc-200' : 'divide-zinc-800/80'
                          }`}
                        >
                          {w.exercises.map((ex, idx) => (
                            <tr key={idx}>
                              <td className="py-2.5 px-3">
                                <div className="font-bold text-sm leading-snug">
                                  {ex.name}
                                  {ex.technique && (
                                    <span
                                      className={`ml-2 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                                        printMode
                                          ? 'bg-zinc-100 text-zinc-700 border-zinc-300'
                                          : 'bg-accent/10 text-accent border-accent/20'
                                      }`}
                                    >
                                      {ex.technique}
                                    </span>
                                  )}
                                </div>
                                {ex.notes && (
                                  <p
                                    className={`text-[11px] italic mt-0.5 ${
                                      printMode ? 'text-zinc-500' : 'text-zinc-400'
                                    }`}
                                  >
                                    {ex.notes}
                                  </p>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono font-bold whitespace-nowrap">
                                {ex.target_sets}x {ex.target_reps}
                              </td>
                              {printMode && (
                                <td className="py-2.5 px-3 border-l border-zinc-300">
                                  <div className="h-4 border-b border-dashed border-zinc-400 w-full" />
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-center text-sm text-text-secondary py-10">
              Não foi possível carregar os dados da ficha.
            </p>
          )}
        </div>

        {/* Rodapé com Ações */}
        <div className="p-4 sm:p-5 border-t border-border/50 flex gap-3 shrink-0 bg-surface">
          <button
            type="button"
            onClick={handleDownload}
            disabled={loading || exporting || !routine}
            className="flex-1 py-3 px-4 bg-background border border-border rounded-xl font-bold text-sm text-text-primary hover:bg-surface-hover active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Baixar PNG
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            disabled={loading || exporting || !routine}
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
        className="p-2 text-text-secondary hover:text-accent transition-all active:scale-95 bg-background rounded-lg border border-border/50 shadow-sm"
        title="Compartilhar / Imprimir Ficha"
      >
        <Share2 className="w-4 h-4" />
      </button>

      {showModal && mounted && createPortal(modalContent, document.body)}
    </>
  )
}