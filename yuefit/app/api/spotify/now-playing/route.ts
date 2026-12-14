import { NextResponse } from 'next/server'
import { getSpotifyAccessToken } from '@/lib/spotify'

export async function GET() {
  const { token } = await getSpotifyAccessToken()

  if (!token) {
    return NextResponse.json({ connected: false, isPlaying: false, track: null })
  }

  const res = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })

  if (res.status === 204 || res.status > 400) {
    return NextResponse.json({ connected: true, isPlaying: false, track: null })
  }

  const data = await res.json()
  if (!data?.item) {
    return NextResponse.json({ connected: true, isPlaying: false, track: null })
  }

  return NextResponse.json({
    connected: true,
    isPlaying: Boolean(data.is_playing),
    track: {
      name: data.item.name as string,
      artist: (data.item.artists || []).map((a: { name: string }) => a.name).join(', '),
      albumArt: data.item.album?.images?.[1]?.url || data.item.album?.images?.[0]?.url || '',
      progressMs: data.progress_ms ?? 0,
      durationMs: data.item.duration_ms ?? 0,
    },
  })
}