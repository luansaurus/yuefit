import { NextResponse, type NextRequest } from 'next/server'
import { getSpotifyAccessToken } from '@/lib/spotify'

export async function POST(request: NextRequest) {
  const { token } = await getSpotifyAccessToken()
  if (!token) {
    return NextResponse.json({ error: 'Not connected' }, { status: 401 })
  }

  const { action } = (await request.json()) as {
    action: 'play' | 'pause' | 'next' | 'previous'
  }

  const endpoints: Record<string, { url: string; method: 'PUT' | 'POST' }> = {
    play: { url: 'https://api.spotify.com/v1/me/player/play', method: 'PUT' },
    pause: { url: 'https://api.spotify.com/v1/me/player/pause', method: 'PUT' },
    next: { url: 'https://api.spotify.com/v1/me/player/next', method: 'POST' },
    previous: { url: 'https://api.spotify.com/v1/me/player/previous', method: 'POST' },
  }

  const target = endpoints[action]
  if (!target) {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  }

  const res = await fetch(target.url, {
    method: target.method,
    headers: { Authorization: `Bearer ${token}` },
  })

  if (res.status === 403) {
    return NextResponse.json({ error: 'Spotify Premium required' }, { status: 403 })
  }

  return NextResponse.json({ ok: res.ok })
}