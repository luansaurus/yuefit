import { createClient } from '@/lib/supabase/server'

const TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token'

export const SPOTIFY_SCOPES = [
  'user-read-currently-playing',
  'user-read-playback-state',
  'user-modify-playback-state',
].join(' ')

export async function getSpotifyAccessToken() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { token: null, userId: null }

  const { data: row } = await supabase
    .from('spotify_tokens')
    .select('access_token, refresh_token, expires_at')
    .eq('user_id', user.id)
    .single()

  if (!row) return { token: null, userId: user.id }

  const expiresAt = new Date(row.expires_at).getTime()
  const isExpired = Date.now() >= expiresAt - 60_000

  if (!isExpired) {
    return { token: row.access_token, userId: user.id }
  }

  // Renova o token automaticamente
  const basic = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString('base64')

  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: row.refresh_token,
    }),
  })

  if (!res.ok) return { token: null, userId: user.id }

  const refreshed = await res.json()
  const newExpiresAt = new Date(Date.now() + refreshed.expires_in * 1000).toISOString()

  await supabase
    .from('spotify_tokens')
    .update({
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token ?? row.refresh_token,
      expires_at: newExpiresAt,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id)

  return { token: refreshed.access_token as string, userId: user.id }
}