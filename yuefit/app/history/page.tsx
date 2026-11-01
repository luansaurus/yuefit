import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import Header from '@/components/Header'
import WorkoutHistory from '@/components/WorkoutHistory'

export const instant = false

export default async function HistoryPage() {
  await connection()
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() } } }
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) redirect('/login')

  return (
    <div className="min-h-screen pb-24 bg-background relative selection:bg-accent/30 selection:text-accent">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0" />
      <Header />

      <main className="max-w-3xl mx-auto px-6 mt-8 relative z-10">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/" className="p-2 text-text-secondary hover:text-accent transition-colors bg-surface border border-border/50 rounded-xl shadow-sm">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-heading font-bold text-text-primary">Relatório de Treinos</h1>
            <p className="text-sm text-text-secondary">Seu histórico completo de desempenho</p>
          </div>
        </div>

        <WorkoutHistory userId={user.id} />
      </main>
    </div>
  )
}