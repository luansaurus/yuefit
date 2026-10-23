import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  
  const code = searchParams.get('code')
  // Captura a rota de destino (agora codificada corretamente)
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch (error) {
              // O middleware gerencia isso em algumas versões, podemos ignorar aqui
            }
          },
        },
      }
    )
    
    // É esta função que efetivamente valida o e-mail no banco do Supabase
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      // Redireciona com a mensagem de sucesso
      return NextResponse.redirect(`${origin}${next}`)
    } else {
      console.error('Erro na validação do Supabase:', error.message)
    }
  }

  // Se o código for inválido ou ausente
  return NextResponse.redirect(`${origin}/login?error=invalid_code`)
}