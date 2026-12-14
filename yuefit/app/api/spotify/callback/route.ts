import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const spotifyError = request.nextUrl.searchParams.get('error')
  const origin = request.nextUrl.origin

  if (spotifyError) {
    console.error('[Spotify Callback] Erro retornado pelo Spotify:', spotifyError)
    return NextResponse.redirect(`${origin}/?spotify=error&reason=${spotifyError}`)
  }

  if (!code) {
    console.error('[Spotify Callback] Sem code na URL')
    return NextResponse.redirect(`${origin}/?spotify=error&reason=no_code`)
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    console.error('[Spotify Callback] Usuário não logado em:', origin)
    return NextResponse.redirect(`${origin}/login?spotify=not_logged_in`)
  }

  const basic = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString('base64')

  const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.SPOTIFY_REDIRECT_URI!,
    }),
  })

  if (!tokenRes.ok) {
    const errText = await tokenRes.text()
    console.error('[Spotify Callback] Falha no tokenRes:', tokenRes.status, errText)
    return NextResponse.redirect(`${origin}/?spotify=error&reason=token_exchange`)
  }

  const data = await tokenRes.json()
  const expiresAt = new Date(Date.now() + data.expires_in * 1000).toISOString()

  const { error: dbError } = await supabase.from('spotify_tokens').upsert({
    user_id: user.id,
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: expiresAt,
    updated_at: new Date().toISOString(),
  })

  if (dbError) {
    console.error('[Spotify Callback] Erro no upsert do Supabase:', dbError)
    return NextResponse.redirect(`${origin}/?spotify=error&reason=db_error`)
  }

  return NextResponse.redirect(`${origin}/?spotify=connected`)
}