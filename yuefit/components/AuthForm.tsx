'use client'

import { useState, useEffect } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter, useSearchParams } from 'next/navigation'
import { Mail, Lock, User, Dumbbell, Loader2 } from 'lucide-react'

export default function AuthForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const [isLogin, setIsLogin] = useState(true)
  const [isForgotPassword, setIsForgotPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Captura o parâmetro da URL quando o usuário volta do e-mail
  useEffect(() => {
    if (searchParams.get('confirmed') === 'true') {
      setSuccessMessage('Conta confirmada com sucesso! Você já pode fazer login.')
      setIsLogin(true) // Força a tela de login
    }
    if (searchParams.get('error') === 'invalid_code') {
      setError('O link de confirmação é inválido ou expirou.')
    }
  }, [searchParams])

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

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
      } 
      else if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        router.push('/')
        router.refresh()
      } 
      else {
        // AQUI É A MUDANÇA: Adicionamos o emailRedirectTo
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { 
            data: { name },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent('/login?confirmed=true')}`
            },
        })
        if (error) throw error
        setSuccessMessage('Cadastro realizado! Enviámos um link de confirmação para o seu e-mail.')
        setEmail('')
        setPassword('')
        setName('')
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }
  

  // Função auxiliar para resetar os estados ao trocar de tela
  const toggleView = (view: 'login' | 'register' | 'forgot') => {
    setIsLogin(view === 'login')
    setIsForgotPassword(view === 'forgot')
    setError(null)
    setSuccessMessage(null)
  }

  return (
    <div className="w-full max-w-md p-8 bg-surface rounded-2xl shadow-2xl border border-border">
      
      {/* Header do Form */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center mb-4 shadow-[0_0_15px_rgba(163,230,53,0.3)]">
          <Dumbbell className="text-accent-foreground w-6 h-6" />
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
      
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        
        {/* Campo de Nome (Apenas Cadastro) */}
        {!isLogin && !isForgotPassword && (
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary" />
            <input
              type="text"
              required
              placeholder="Seu nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
            />
          </div>
        )}
        
        {/* Campo de E-mail (Todas as telas) */}
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary" />
          <input
            type="email"
            required
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
          />
        </div>

        {/* Campo de Senha (Apenas Login e Cadastro) */}
        {!isForgotPassword && (
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary" />
            <input
              type="password"
              required
              placeholder="Senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
            />
          </div>
        )}

        {/* Link Esqueci minha senha (Apenas Login) */}
        {isLogin && !isForgotPassword && (
          <div className="flex justify-end -mt-2">
            <button
              type="button"
              onClick={() => toggleView('forgot')}
              className="text-xs text-text-secondary hover:text-accent transition-colors"
            >
              Esqueci minha senha
            </button>
          </div>
        )}

        {/* Mensagens de Feedback */}
        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-red-400 text-sm text-center font-medium">{error}</p>
          </div>
        )}

        {successMessage && (
          <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
            <p className="text-green-400 text-sm text-center font-medium">{successMessage}</p>
          </div>
        )}

        {/* Botão Principal */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 mt-2 bg-accent text-accent-foreground rounded-xl font-bold text-lg flex justify-center items-center gap-2 hover:bg-accent-hover active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 transition-all shadow-[0_0_20px_rgba(163,230,53,0.15)]"
        >
          {loading && <Loader2 className="w-5 h-5 animate-spin" />}
          {!loading && isForgotPassword && 'Enviar Link'}
          {!loading && isLogin && !isForgotPassword && 'Entrar'}
          {!loading && !isLogin && !isForgotPassword && 'Começar a Treinar'}
        </button>
      </form>

      {/* Alternância de Telas (Footer) */}
      <div className="mt-8 text-center">
        {isForgotPassword ? (
          <button
            type="button"
            onClick={() => toggleView('login')}
            className="text-sm text-text-secondary hover:text-accent transition-colors"
          >
            Lembrou da senha? <span className="font-semibold underline underline-offset-4">Voltar para o Login</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => toggleView(isLogin ? 'register' : 'login')}
            className="text-sm text-text-secondary hover:text-accent transition-colors"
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