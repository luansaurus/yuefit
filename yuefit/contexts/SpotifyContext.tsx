'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'

export type SpotifyTrack = {
  name: string
  artist: string
  albumArt: string
  progressMs: number
  durationMs: number
}

type SpotifyContextValue = {
  connected: boolean
  isPlaying: boolean
  track: SpotifyTrack | null
  panelOpen: boolean
  setPanelOpen: (open: boolean) => void
  control: (action: 'play' | 'pause' | 'next' | 'previous') => Promise<void>
  refresh: () => Promise<void>
  disconnect: () => Promise<void>
}

const SpotifyContext = createContext<SpotifyContextValue | null>(null)

export function SpotifyProvider({ children }: { children: React.ReactNode }) {
  const [connected, setConnected] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [track, setTrack] = useState<SpotifyTrack | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/spotify/now-playing', { cache: 'no-store' })
      if (!res.ok) return
      const data = await res.json()
      setConnected(Boolean(data.connected))
      setIsPlaying(Boolean(data.isPlaying))
      setTrack(data.track ?? null)
    } catch {
      // Silencioso em caso de oscilação de rede na academia
    }
  }, [])

  useEffect(() => {
    refresh()

    const handleReturn = () => {
      if (document.visibilityState === 'visible') {
        refresh()
      }
    }

    const id = setInterval(handleReturn, 5000)
    document.addEventListener('visibilitychange', handleReturn)
    window.addEventListener('focus', refresh)

    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', handleReturn)
      window.removeEventListener('focus', refresh)
    }
  }, [refresh])

  // Garante dados frescos sempre que o modal for aberto
  useEffect(() => {
    if (panelOpen) refresh()
  }, [panelOpen, refresh])

  const control = useCallback(
    async (action: 'play' | 'pause' | 'next' | 'previous') => {
      if (action === 'play') setIsPlaying(true)
      if (action === 'pause') setIsPlaying(false)

      await fetch('/api/spotify/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })

      setTimeout(refresh, 450)
    },
    [refresh]
  )

  const disconnect = useCallback(async () => {
    await fetch('/api/spotify/disconnect', { method: 'POST' })
    setConnected(false)
    setIsPlaying(false)
    setTrack(null)
    setPanelOpen(false)
  }, [])

  return (
    <SpotifyContext.Provider
      value={{
        connected,
        isPlaying,
        track,
        panelOpen,
        setPanelOpen,
        control,
        refresh,
        disconnect,
      }}
    >
      {children}
    </SpotifyContext.Provider>
  )
}

export function useSpotify() {
  const ctx = useContext(SpotifyContext)
  if (!ctx) throw new Error('useSpotify must be used inside SpotifyProvider')
  return ctx
}