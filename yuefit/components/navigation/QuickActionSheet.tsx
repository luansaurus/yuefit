'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Dumbbell, FolderPlus, Scale, Timer, X } from 'lucide-react'
import { useSpotify } from '@/contexts/SpotifyContext'
import SpotifyIcon from '@/components/spotify/SpotifyIcon'

type QuickActionSheetProps = {
  isOpen: boolean
  onClose: () => void
  onOpenWeightModal: () => void
  onOpenTimerModal: () => void
}

const LINK_ACTIONS = [
  {
    href: '/workout/free',
    title: 'Treino Livre',
    description: 'Registrar sessão avulsa sem ficha',
    icon: Dumbbell,
    iconBg: 'bg-accent text-[#030407]',
  },
  {
    href: '/routines/new',
    title: 'Nova Ficha',
    description: 'Criar manualmente ou importar com IA',
    icon: FolderPlus,
    iconBg: 'bg-secondary text-white',
  },
]

export default function QuickActionSheet({
  isOpen,
  onClose,
  onOpenWeightModal,
  onOpenTimerModal,
}: QuickActionSheetProps) {
  const { connected, track, setPanelOpen } = useSpotify()
const hasMiniBar = connected && Boolean(track)

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleOpenSpotify = () => {
    onClose()
    setPanelOpen(true)
  }

  return (
    <div
      className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center md:px-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Menu de ações rápidas"
    >
      <div
  className={`w-full md:max-w-sm max-h-[85vh] overflow-y-auto rounded-t-[2rem] md:rounded-[2rem] bg-surface border-t md:border border-white/10 p-4 md:pb-4 space-y-2 shadow-2xl animate-fade-in-up ${
    hasMiniBar
      ? 'pb-[calc(10.5rem+env(safe-area-inset-bottom))]'
      : 'pb-[calc(6.5rem+env(safe-area-inset-bottom))]'
  }`}
  onClick={(e) => e.stopPropagation()}
>
        {/* Handle do Bottom Panel no mobile */}
        <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-1 md:hidden" />

        <div className="px-2 pt-1 pb-1.5 flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary">
            Ação rápida
          </p>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
            aria-label="Fechar ações rápidas"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {LINK_ACTIONS.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.href}
              href={action.href}
              onClick={onClose}
              className="group flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-hover/70 hover:bg-surface-hover border border-border hover:border-white/15 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${action.iconBg}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-heading font-bold text-text-primary truncate">
                    {action.title}
                  </p>
                  <p className="text-[11px] text-text-secondary truncate">
                    {action.description}
                  </p>
                </div>
              </div>

              <ArrowUpRight className="w-4 h-4 text-text-secondary group-hover:text-accent transition-colors shrink-0" />
            </Link>
          )
        })}

        <button
          type="button"
          onClick={handleOpenSpotify}
          className="w-full text-left group flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-hover/70 hover:bg-surface-hover border border-border hover:border-white/15 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#1DB954]/15 text-[#1DB954] flex items-center justify-center shrink-0">
              <SpotifyIcon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-heading font-bold text-text-primary truncate">
                Spotify
              </p>
              <p className="text-[11px] text-text-secondary truncate">
                {connected ? 'Controlar música atual' : 'Conectar sua conta'}
              </p>
            </div>
          </div>

          <ArrowUpRight className="w-4 h-4 text-text-secondary group-hover:text-[#1DB954] transition-colors shrink-0" />
        </button>

        <button
          type="button"
          onClick={onOpenTimerModal}
          className="w-full text-left group flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-hover/70 hover:bg-surface-hover border border-border hover:border-white/15 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/10 text-accent flex items-center justify-center shrink-0">
              <Timer className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-heading font-bold text-text-primary truncate">
                Timer / Cronômetro
              </p>
              <p className="text-[11px] text-text-secondary truncate">
                Contagem regressiva ou progressiva
              </p>
            </div>
          </div>

          <ArrowUpRight className="w-4 h-4 text-text-secondary group-hover:text-accent transition-colors shrink-0" />
        </button>

        <button
          type="button"
          onClick={onOpenWeightModal}
          className="w-full text-left group flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-hover/70 hover:bg-surface-hover border border-border hover:border-white/15 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/10 text-accent flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-heading font-bold text-text-primary truncate">
                Registrar Peso
              </p>
              <p className="text-[11px] text-text-secondary truncate">
                Lançar peso atual sem sair da tela
              </p>
            </div>
          </div>

          <ArrowUpRight className="w-4 h-4 text-text-secondary group-hover:text-accent transition-colors shrink-0" />
        </button>
      </div>
    </div>
  )
}