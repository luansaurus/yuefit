'use client'

import { useEffect } from 'react'
import {
    ExternalLink,
  LogOut,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react'
import { useSpotify } from '@/contexts/SpotifyContext'
import SpotifyIcon from './SpotifyIcon'

export default function SpotifyPanel() {
  const {
    connected,
    isPlaying,
    track,
    panelOpen,
    setPanelOpen,
    control,
    disconnect,
  } = useSpotify()

  useEffect(() => {
    if (!panelOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [panelOpen, setPanelOpen])

  if (!panelOpen) return null

  const progressPct =
    track && track.durationMs > 0
      ? Math.min(100, Math.round((track.progressMs / track.durationMs) * 100))
      : 0

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center"
      onClick={() => setPanelOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Player Spotify"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-sm rounded-t-[2rem] md:rounded-[2rem] bg-surface border-t md:border border-white/10 p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:pb-6 shadow-2xl animate-fade-in-up space-y-5"
      >
        {/* Handle do Bottom Panel */}
        <div className="w-10 h-1 rounded-full bg-white/15 mx-auto md:hidden" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SpotifyIcon/>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary">
              Spotify
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            aria-label="Fechar"
            className="p-1.5 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!connected ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#1DB954]/15 text-[#1DB954] flex items-center justify-center mx-auto">
              <Music2 className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-lg text-text-primary">
                Conectar Spotify
              </h3>
              <p className="text-xs text-text-secondary mt-1 max-w-xs mx-auto">
                Veja o que está tocando e controle suas músicas sem sair do treino.
              </p>
            </div>
            <a
              href="/api/spotify/login"
              className="w-full py-3.5 px-5 rounded-full bg-[#1DB954] text-[#030407] font-black text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <Music2 className="w-4 h-4" />
              Conectar conta Spotify
            </a>
          </div>
        ) : !track ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#1DB954]/15 text-[#1DB954] flex items-center justify-center mx-auto">
              <SpotifyIcon className="w-6 h-6" />
            </div>

            <div>
              <p className="text-sm font-bold text-text-primary">
                Nenhuma música tocando agora
              </p>
              <p className="text-xs text-text-secondary mt-1">
                Abra o Spotify, dê play e controle tudo por aqui.
              </p>
            </div>

            <a
              href="https://open.spotify.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-5 rounded-full bg-[#1DB954] text-[#030407] font-black text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <SpotifyIcon className="w-4 h-4" />
              Abrir Spotify
              <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
            </a>

            <button
              type="button"
              onClick={disconnect}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-red-400 hover:underline cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Desconectar Spotify
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              {track.albumArt && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={track.albumArt}
                  alt=""
                  className="w-16 h-16 rounded-2xl object-cover border border-white/10 shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="font-heading font-bold text-base text-text-primary truncate">
                  {track.name}
                </p>
                <p className="text-xs text-text-secondary truncate mt-0.5">
                  {track.artist}
                </p>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1DB954] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => control('previous')}
                aria-label="Anterior"
                className="p-3 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary active:scale-95 transition-all cursor-pointer"
              >
                <SkipBack className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => control(isPlaying ? 'pause' : 'play')}
                aria-label={isPlaying ? 'Pausar' : 'Tocar'}
                className="w-14 h-14 rounded-full bg-accent text-[#030407] flex items-center justify-center hover:brightness-110 active:scale-95 shadow-neon transition-all cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6 fill-current" />
                ) : (
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => control('next')}
                aria-label="Próxima"
                className="p-3 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary active:scale-95 transition-all cursor-pointer"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>

            <div className="pt-2 border-t border-border flex justify-center">
              <button
                type="button"
                onClick={disconnect}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-text-secondary hover:text-red-400 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Desconectar conta
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}