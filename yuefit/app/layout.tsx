import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google'
import { cookies } from 'next/headers'
import { AuthProvider } from '@/contexts/AuthContext' // <-- Importação do Contexto
import './globals.css'
import NavigationLoader from '@/components/NavigationLoader'

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-sans' })
const space = Space_Grotesk({ subsets: ['latin'], variable: '--font-heading' })


export const metadata: Metadata = {
  title: 'YueFit | Track Your Progress',
  description: 'Aplicativo de treinos e rotinas',
}

export const instant = false

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const theme = cookieStore.get('yuefit-theme')?.value || 'neon-green'

  return (
    <html lang="pt-BR" data-theme={theme} className={`${jakarta.variable} ${space.variable}`}>
      <body className="antialiased min-h-screen">
        {/* Envolvendo a aplicação com o Provedor de Autenticação */}
        <NavigationLoader />
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}