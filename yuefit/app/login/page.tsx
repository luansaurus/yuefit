import AuthForm from '@/components/AuthForm'
import { Suspense } from 'react'
import { Dumbbell } from 'lucide-react'

// Um fallback simples enquanto a URL é lida
function FormFallback() {
  return (
    <div className="w-full max-w-md p-8 bg-surface rounded-2xl border border-border flex justify-center py-20">
      <Dumbbell className="w-8 h-8 text-accent animate-pulse" />
    </div>
  )
}

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <Suspense fallback={<FormFallback />}>
        <AuthForm />
      </Suspense>
    </main>
  )
}