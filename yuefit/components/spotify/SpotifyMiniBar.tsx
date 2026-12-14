'use client'

import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { useSpotify } from '@/contexts/SpotifyContext'
import SpotifyIcon from './SpotifyIcon'

export default function SpotifyMiniBar() {
  const { connected, isPlaying, track, setPanelOpen, control } = useSpotify()

  if (!connected || !track) return null

  return (
    <div className="fixed bottom-[86px] inset-x-0 z-30 px-4 pointer-events-none">
      <div className="max-w-md mx-auto pointer-events-auto rounded-full bg-surface/95 backdrop-blur-xl border border-white/10 px-2.5 py-1.5 shadow-2xl flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
        >
          {track.albumArt ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={track.albumArt}
              alt=""
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/10"
            />
          ) : (
            <span className="w-8 h-8 rounded-full bg-[#1DB954]/15 text-[#1DB954] flex items-center justify-center shrink-0">
              <SpotifyIcon className="w-4 h-4" />
            </span>
          )}

          <div className="min-w-0">
            <p className="text-xs font-heading font-bold text-text-primary truncate leading-tight">
              {track.name}
            </p>
            <p className="text-[10px] text-text-secondary truncate leading-tight">
              {track.artist}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => control('previous')}
            aria-label="Música anterior"
            className="w-8 h-8 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary active:scale-95 flex items-center justify-center transition-all cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => control(isPlaying ? 'pause' : 'play')}
            aria-label={isPlaying ? 'Pausar' : 'Tocar'}
            className="w-8 h-8 rounded-full bg-accent text-[#030407] flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => control('next')}
            aria-label="Próxima música"
            className="w-8 h-8 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary active:scale-95 flex items-center justify-center transition-all cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}