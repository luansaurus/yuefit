'use client'

import { useState, useEffect } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter, useSearchParams } from 'next/navigation'
import { Mail, Lock, User, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

export default function AuthForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { session, isInitializing } = useAuth()
  
  const [isLogin, setIsLogin] = useState(true)
  const [isForgotPassword, setIsForgotPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  
  const [loading, setLoading] = useState(false)
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  
  // NOVO ESTADO: Controla se a tela deve sumir para dar lugar à mensagem de sucesso
  const [isRedirecting, setIsRedirecting] = useState(false)

  const [supabase] = useState(() => createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ))

  useEffect(() => {
    if (searchParams.get('confirmed') === 'true') {
      setSuccessMessage('Conta confirmada com sucesso! Você já pode fazer login.')
      setIsLogin(true) 
    }
    if (searchParams.get('error') === 'invalid_code') {
      setError('O link de confirmação é inválido ou expirou.')
    }

    const urlError = searchParams.get('error')
    if (urlError && urlError !== 'invalid_code') {
      setError(decodeURIComponent(urlError))
    }

    if (typeof window !== 'undefined' && window.location.hash.includes('error_description')) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1))
      const hashError = hashParams.get('error_description')
      
      if (hashError) {
        const cleanError = decodeURIComponent(hashError.replace(/\+/g, ' '))
        if (cleanError.includes('already registered')) {
          setError('Este e-mail já possui uma conta com senha. Faça login normalmente e depois vincule o Google.')
        } else {
          setError(cleanError)
        }
        window.history.replaceState(null, '', window.location.pathname)
      }
    }
  }, [searchParams])

  // Se o contexto avisar que já tem sessão (ex: voltou do Google), ativa a tela de sucesso
  useEffect(() => {
    if (session) {
      setIsRedirecting(true)
      window.location.href = '/'
    }
  }, [session])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccessMessage(null)

    try {
      if (isForgotPassword) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/update-password`,
        })
        if (error) throw error
        setSuccessMessage('Link de recuperação enviado! Verifique a sua caixa de entrada.')
        setLoading(false)
      } 
      else if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            throw new Error('E-mail ou senha incorretos.')
          }
          throw error
        }
        // Login manual deu certo: ativa a tela de sucesso!
        setIsRedirecting(true)
        window.location.href = '/'
      } 
      else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { 
            data: { name },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent('/login?confirmed=true')}`
          },
        })
        if (error) {
          if (error.message.includes('User already registered')) {
            throw new Error('Este e-mail já está cadastrado.')
          }
          throw error
        }
        setSuccessMessage('Cadastro realizado! Enviamos um link de confirmação para o seu e-mail.')
        setEmail('')
        setPassword('')
        setName('')
        setLoading(false)
      }
    } catch (err: any) {
      setError(err.message)
      setLoading(false)
    }
  }
  
  const handleGoogleLogin = (e: React.MouseEvent) => {
    e.preventDefault()
    setLoadingGoogle(true)
    setError(null)
    setSuccessMessage(null)
    
    supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    }).then(({ error }) => {
      if (error) {
        setError('Erro ao iniciar sessão com o Google: ' + error.message)
        setLoadingGoogle(false)
      }
    })
  }

  const toggleView = (view: 'login' | 'register' | 'forgot') => {
    setIsLogin(view === 'login')
    setIsForgotPassword(view === 'forgot')
    setError(null)
    setSuccessMessage(null)
  }

  // ==========================================
  // RENDERIZAÇÃO CONDICIONAL DAS 3 FASES
  // ==========================================

  // FASE 1: Checando cookies (evita piscar o form se o usuário já estiver logado e acessar /login)
  if (isInitializing) {
    return (
      <div className="w-full max-w-md p-12 bg-surface rounded-2xl shadow-2xl border border-border flex flex-col items-center justify-center min-h-[500px]">
        <Loader2 className="w-10 h-10 animate-spin text-accent mb-4" />
        <p className="text-text-secondary font-medium animate-pulse">Avaliando sessão...</p>
      </div>
    )
  }

  // FASE 2: Sucesso! O formulário some e dá lugar à confirmação limpa.
  if (session || isRedirecting) {
    return (
      <div className="w-full max-w-md p-12 bg-surface rounded-2xl shadow-2xl border border-border flex flex-col items-center justify-center min-h-[500px] animate-fade-in-up">
        <div className="w-20 h-20 bg-accent/10 border border-accent/20 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(var(--theme-accent-rgb),0.2)]">
          <CheckCircle2 className="w-10 h-10 text-accent" />
        </div>
        <h2 className="font-heading text-3xl font-bold text-text-primary mb-2">Tudo certo!</h2>
        <p className="text-text-secondary font-medium flex items-center gap-2 mt-2">
          <Loader2 className="w-4 h-4 animate-spin text-accent" /> Preparando seus treinos...
        </p>
      </div>
    )
  }

  // FASE 3: O Formulário Normal (se não estiver logado e não estiver inicializando)
  return (
    <div className="w-full max-w-md p-8 bg-surface rounded-2xl shadow-2xl border border-border">
      
      <div className="flex flex-col items-center mb-8">
        <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center mb-4 shadow-[0_0_15px_rgba(163,230,53,0.3)]">
          {/* COLE AQUI O CÓDIGO DO SEU SVG OFICIAL DO YUEFIT */}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-accent-foreground w-6 h-6">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
          </svg>
        </div>
        <h2 className="font-heading text-3xl font-bold text-text-primary tracking-tight text-center">
          {isForgotPassword ? 'Recuperar Senha' : isLogin ? 'Bem-vindo de volta' : 'Inicie sua jornada'}
        </h2>
        <p className="text-text-secondary text-sm mt-1 text-center">
          {isForgotPassword 
            ? 'Insira seu e-mail para receber o link de redefinição' 
            : isLogin ? 'Pronto para bater seus recordes?' : 'Crie sua conta no YueFit hoje'}
        </p>
      </div>
      
      {error && (
        <div className="mb-5 flex items-center gap-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg animate-fade-in-up">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <p className="text-red-400 text-sm font-medium">{error}</p>
        </div>
      )}

      {successMessage && (
        <div className="mb-5 flex items-center gap-3 p-3 bg-green-500/10 border border-green-500/20 rounded-lg animate-fade-in-up">
          <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
          <p className="text-green-400 text-sm font-medium">{successMessage}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {!isLogin && !isForgotPassword && (
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary" />
            <input
              type="text" required placeholder="Seu nome"
              value={name} onChange={(e) => setName(e.target.value)} disabled={loading || loadingGoogle}
              className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all disabled:opacity-50"
            />
          </div>
        )}
        
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary" />
          <input
            type="email" required placeholder="E-mail"
            value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading || loadingGoogle}
            className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all disabled:opacity-50"
          />
        </div>

        {!isForgotPassword && (
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary" />
            <input
              type="password" required placeholder="Senha"
              value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading || loadingGoogle}
              className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all disabled:opacity-50"
            />
          </div>
        )}

        {isLogin && !isForgotPassword && (
          <div className="flex justify-end -mt-2">
            <button
              type="button" onClick={() => toggleView('forgot')} disabled={loading || loadingGoogle}
              className="text-xs text-text-secondary hover:text-accent transition-colors disabled:opacity-50"
            >
              Esqueci minha senha
            </button>
          </div>
        )}

        <button
          type="submit" disabled={loading || loadingGoogle}
          className="w-full py-3 mt-2 bg-accent text-accent-foreground rounded-xl font-bold text-lg flex justify-center items-center gap-2 hover:bg-accent-hover active:scale-[0.98] disabled:opacity-80 disabled:active:scale-100 transition-all shadow-[0_0_20px_rgba(var(--theme-accent-rgb),0.15)]"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
            <>
              {isForgotPassword && 'Enviar Link'}
              {isLogin && !isForgotPassword && 'Entrar'}
              {!isLogin && !isForgotPassword && 'Começar a Treinar'}
            </>
          )}
        </button>
      </form>

      {!isForgotPassword && (
        <div className="mt-5 flex flex-col gap-5">
          <div className="flex items-center gap-4 px-2">
            <div className="flex-1 h-px bg-border"></div>
            <span className="text-[10px] text-text-secondary font-bold uppercase tracking-widest">OU</span>
            <div className="flex-1 h-px bg-border"></div>
          </div>
          
          <button 
            type="button" onClick={handleGoogleLogin} disabled={loading || loadingGoogle}
            className="w-full py-3 bg-background border border-border text-text-primary rounded-xl font-bold text-sm flex justify-center items-center gap-3 hover:bg-surface-hover transition-all disabled:opacity-80"
          >
            {loadingGoogle ? <Loader2 className="w-5 h-5 animate-spin text-accent" /> : (
              <>
                <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
                  <g transform="matrix(1, 0, 0, 1, 27.009001, -39.238998)">
                    <path fill="#4285F4" d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z"/>
                    <path fill="#34A853" d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.379 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z"/>
                    <path fill="#FBBC05" d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.724 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z"/>
                    <path fill="#EA4335" d="M -14.754 43.989 C -12.984 43.989 -11.404 44.599 -10.154 45.789 L -6.734 42.369 C -8.804 40.429 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z"/>
                  </g>
                </svg>
                Continuar com Google
              </>
            )}
          </button>
        </div>
      )}

      <div className="mt-8 text-center">
        {isForgotPassword ? (
          <button
            type="button" onClick={() => toggleView('login')} disabled={loading || loadingGoogle}
            className="text-sm text-text-secondary hover:text-accent transition-colors disabled:opacity-50"
          >
            Lembrou da senha? <span className="font-semibold underline underline-offset-4">Voltar para o Login</span>
          </button>
        ) : (
          <button
            type="button" onClick={() => toggleView(isLogin ? 'register' : 'login')} disabled={loading || loadingGoogle}
            className="text-sm text-text-secondary hover:text-accent transition-colors disabled:opacity-50"
          >
            {isLogin ? 'Ainda não tem conta? ' : 'Já tem uma conta? '}
            <span className="font-semibold underline underline-offset-4">
              {isLogin ? 'Cadastre-se' : 'Faça login'}
            </span>
          </button>
        )}
      </div>
    </div>
  )
}