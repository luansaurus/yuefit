'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Dumbbell,
  Users,
  TrendingUp,
  Flame,
  Share2,
  Printer,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Globe,
} from 'lucide-react'
import Logo from './Logo'

type Lang = 'pt' | 'en'

const CONTENT = {
  pt: {
    login: 'Entrar',
    ctaHeader: 'Começar Grátis',
    badge: 'Sem planilhas. Só treino.',
    heroTitleStart: 'Registre seus treinos, evolua suas cargas e ',
    heroTitleAccent: 'mantenha a consistência.',
    heroSubtitle:
      'Monte suas fichas, treine sozinho ou em dupla, acompanhe sua progressão real e compartilhe o resumo do dia em segundos.',
    heroPrimaryCta: 'Criar minha conta',
    heroSecondaryCta: 'Ver recursos',
    previewBadge: 'Treino Pago',
    previewDate: 'Hoje • 18:30',
    previewTitle: 'Treino A — Peito & Tríceps',
    previewDuo: 'Em Dupla',
    previewTime: 'Tempo',
    previewExercises: 'Exercícios',
    previewSets: 'Séries',
    featuresTitle: 'Tudo o que você precisa no dia a dia',
    featuresSubtitle:
      'Rápido para usar entre uma série e outra, completo para acompanhar sua evolução.',
    features: [
      {
        icon: Users,
        title: 'Treino em Dupla',
        description:
          'Registre suas séries e as do seu parceiro na mesma tela, com histórico espelhado automaticamente.',
      },
      {
        icon: TrendingUp,
        title: 'Progressão de Carga',
        description:
          'Veja na hora se você subiu peso ou repetições em relação ao último treino, sem precisar anotar no bloco de notas.',
      },
      {
        icon: Flame,
        title: 'Calendário de Consistência',
        description:
          'Acompanhe sua sequência mensal de treinos e visualize rapidamente o que foi feito em cada dia.',
      },
      {
        icon: Share2,
        title: 'Card Estilo Strava & Stories',
        description:
          'Gere um card escuro ou sticker transparente com tempo, exercícios e séries para postar depois do treino pago.',
      },
      {
        icon: Printer,
        title: 'Fichas Compartilháveis',
        description:
          'Exporte sua rotina inteira em PNG para mandar no WhatsApp ou no modo impressão com espaço para anotar cargas.',
      },
      {
        icon: Dumbbell,
        title: 'Feito para a Academia',
        description:
          'Interface dark-mode mobile-first, reordenação rápida de exercícios e salvamento automático a cada série.',
      },
    ],
    finalTitle: 'Pronto para o próximo treino?',
    finalSubtitle:
      'Crie sua conta em segundos, monte sua ficha e comece a registrar suas cargas hoje.',
    perks: ['100% gratuito', 'Funciona no celular e PC', 'Temas personalizáveis'],
    finalCta: 'Acessar o YueFit',
    footerTagline: 'Feito para quem leva o treino a sério.',
  },
  en: {
    login: 'Log in',
    ctaHeader: 'Get Started',
    badge: 'No spreadsheets. Just training.',
    heroTitleStart: 'Track your workouts, overload your lifts, and ',
    heroTitleAccent: 'stay consistent.',
    heroSubtitle:
      'Build custom routines, train solo or with a partner, track real progression, and share your workout summary in seconds.',
    heroPrimaryCta: 'Create my account',
    heroSecondaryCta: 'See features',
    previewBadge: 'Workout Done',
    previewDate: 'Today • 6:30 PM',
    previewTitle: 'Workout A — Chest & Triceps',
    previewDuo: 'Duo Mode',
    previewTime: 'Time',
    previewExercises: 'Exercises',
    previewSets: 'Sets',
    featuresTitle: 'Everything you need on the gym floor',
    featuresSubtitle:
      'Fast to log between sets, complete enough to track your long-term progress.',
    features: [
      {
        icon: Users,
        title: 'Duo Mode',
        description:
          'Log your sets and your training partner’s on the same screen, with automatically mirrored workout history.',
      },
      {
        icon: TrendingUp,
        title: 'Progressive Overload',
        description:
          'See instantly if you increased weight or reps compared to your last session—no more messy notes apps.',
      },
      {
        icon: Flame,
        title: 'Consistency Calendar',
        description:
          'Keep track of your monthly workout streak and quickly inspect what you trained on any day.',
      },
      {
        icon: Share2,
        title: 'Strava-Style Cards & Stickers',
        description:
          'Generate a dark card or transparent Stories sticker with duration, exercises, and sets right after finishing.',
      },
      {
        icon: Printer,
        title: 'Shareable & Printable Sheets',
        description:
          'Export your full routine as a PNG to share with friends, or switch to print mode with blank weight columns.',
      },
      {
        icon: Dumbbell,
        title: 'Built for the Gym',
        description:
          'Mobile-first dark interface, quick exercise reordering, and automatic saving after every single set.',
      },
    ],
    finalTitle: 'Ready for your next session?',
    finalSubtitle:
      'Create your account in seconds, set up your routine, and start logging your lifts today.',
    perks: ['100% free', 'Works on mobile & desktop', 'Customizable themes'],
    finalCta: 'Open YueFit',
    footerTagline: 'Built for people who take training seriously.',
  },
}

export default function LandingPage() {
  const [lang, setLang] = useState<Lang>('pt')
  const t = CONTENT[lang]

  return (
    <div className="min-h-screen bg-background text-text-primary relative overflow-hidden selection:bg-accent/30 selection:text-accent">
      {/* Glow de fundo */}
      <div className="fixed top-[-15%] left-1/2 -translate-x-1/2 w-[700px] h-[360px] bg-accent/10 blur-[130px] rounded-full pointer-events-none z-0" />

      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-5xl mx-auto px-5 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <Logo className="w-9 h-9 group-hover:scale-105 transition-transform duration-300" />
            <span className="font-heading font-extrabold text-xl tracking-wide">
              <span className="text-text-primary">Yue</span>
              <span className="text-accent">Fit</span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setLang(lang === 'pt' ? 'en' : 'pt')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface border border-border/60 text-xs font-bold text-text-secondary hover:text-text-primary hover:border-accent/40 active:scale-95 transition-all"
              title={lang === 'pt' ? 'Switch to English' : 'Mudar para Português'}
            >
              <Globe className="w-3.5 h-3.5 text-accent" />
              <span>{lang === 'pt' ? 'EN' : 'PT'}</span>
            </button>

            <Link
              href="/login"
              className="px-3 sm:px-4 py-2 text-sm font-bold text-text-secondary hover:text-text-primary transition-colors"
            >
              {t.login}
            </Link>
            <Link
              href="/login"
              className="px-3.5 sm:px-4 py-2 bg-accent text-[#09090b] rounded-xl text-sm font-black hover:brightness-110 active:scale-95 transition-all shadow-neon"
            >
              {t.ctaHeader}
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-5">
        {/* Hero */}
        <section className="pt-16 pb-14 sm:pt-24 sm:pb-20 text-center flex flex-col items-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.18em] bg-accent/10 text-accent border border-accent/20 mb-6">
            <Flame className="w-3.5 h-3.5 fill-current" /> {t.badge}
          </span>

          <h1 className="text-4xl sm:text-6xl font-heading font-black tracking-tight leading-[1.08] max-w-3xl">
            {t.heroTitleStart}
            <span className="text-accent">{t.heroTitleAccent}</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-text-secondary max-w-xl leading-relaxed">
            {t.heroSubtitle}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <Link
              href="/login"
              className="w-full sm:w-auto px-8 py-4 bg-accent text-[#09090b] rounded-2xl font-black text-base flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all shadow-neon"
            >
              {t.heroPrimaryCta} <ArrowRight className="w-5 h-5" />
            </Link>
            <a
              href="#recursos"
              className="w-full sm:w-auto px-8 py-4 bg-surface border border-border/60 text-text-primary rounded-2xl font-bold text-base hover:bg-surface-hover active:scale-[0.98] transition-all"
            >
              {t.heroSecondaryCta}
            </a>
          </div>

          {/* Preview visual do Card de Treino */}
          <div className="mt-14 w-full max-w-sm">
            <div className="bg-[#09090b] border border-border/60 rounded-[2rem] p-5 text-left shadow-2xl relative overflow-hidden">
              <div className="absolute -top-16 -right-16 w-40 h-40 bg-accent/20 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                    <Flame className="w-3.5 h-3.5 fill-current" /> {t.previewBadge}
                  </span>
                  <span className="text-[11px] font-bold uppercase text-text-secondary">
                    {t.previewDate}
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-heading font-black text-white">
                    {t.previewTitle}
                  </h3>
                  <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-accent/15 text-accent border border-accent/30">
                    <Users className="w-2.5 h-2.5" /> {t.previewDuo}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded-xl bg-surface/80 border border-border/50 text-center">
                    <Clock className="w-4 h-4 text-accent mx-auto mb-1" />
                    <p className="text-base font-heading font-black">52m</p>
                    <p className="text-[9px] font-bold uppercase text-text-secondary">
                      {t.previewTime}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface/80 border border-border/50 text-center">
                    <Dumbbell className="w-4 h-4 text-accent mx-auto mb-1" />
                    <p className="text-base font-heading font-black">6</p>
                    <p className="text-[9px] font-bold uppercase text-text-secondary">
                      {t.previewExercises}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface/80 border border-border/50 text-center">
                    <Layers className="w-4 h-4 text-accent mx-auto mb-1" />
                    <p className="text-base font-heading font-black">24</p>
                    <p className="text-[9px] font-bold uppercase text-text-secondary">
                      {t.previewSets}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Grid de Recursos */}
        <section id="recursos" className="py-14 border-t border-border/40">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-heading font-extrabold">
              {t.featuresTitle}
            </h2>
            <p className="text-sm sm:text-base text-text-secondary mt-2">
              {t.featuresSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {t.features.map((feat, i) => {
              const Icon = feat.icon
              return (
                <div
                  key={i}
                  className="bg-surface/50 border border-border/50 rounded-2xl p-5 hover:border-accent/40 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 text-accent flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading font-bold text-base text-text-primary mb-1.5">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* CTA Final */}
        <section className="py-14">
          <div className="glass rounded-[2rem] border border-accent/20 p-8 sm:p-12 text-center relative overflow-hidden">
            <h2 className="text-2xl sm:text-3xl font-heading font-black mb-3">
              {t.finalTitle}
            </h2>
            <p className="text-sm sm:text-base text-text-secondary max-w-md mx-auto mb-6">
              {t.finalSubtitle}
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-xs font-semibold text-text-secondary mb-8">
              {t.perks.map((perk, idx) => (
                <span key={idx} className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-accent" /> {perk}
                </span>
              ))}
            </div>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-8 py-4 bg-accent text-[#09090b] rounded-2xl font-black text-base hover:brightness-110 active:scale-[0.98] transition-all shadow-neon"
            >
              {t.finalCta} <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 py-8">
        <div className="max-w-5xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-center gap-2 text-xs text-text-secondary">
          <div className="flex items-center gap-1.5">
            <Logo className="w-5 h-5" />
            <span className="font-heading font-extrabold text-sm tracking-wide">
              <span className="text-text-primary">Yue</span>
              <span className="text-accent">Fit</span>
            </span>
          </div>
          <span className="hidden sm:inline">•</span>
          <p>{t.footerTagline}</p>
        </div>
      </footer>
    </div>
  )
}