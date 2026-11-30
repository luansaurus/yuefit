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
      {/* Header */}
      <header className="sticky top-0 z-30 h-18 bg-background/85 backdrop-blur-xl border-b border-border">
        <div className="max-w-5xl mx-auto px-5 h-full flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <Logo className="w-8 h-8 group-hover:scale-105 transition-transform duration-300" />
            <span className="font-heading font-extrabold text-xl tracking-tight">
              <span className="text-text-primary">Yue</span>
              <span className="text-accent">Fit</span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setLang(lang === 'pt' ? 'en' : 'pt')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-border text-xs font-bold text-text-secondary hover:text-text-primary hover:border-white/20 active:scale-95 transition-all cursor-pointer"
              title={lang === 'pt' ? 'Switch to English' : 'Mudar para Português'}
            >
              <Globe className="w-3.5 h-3.5 text-accent" />
              <span>{lang === 'pt' ? 'EN' : 'PT'}</span>
            </button>

            <Link
              href="/login"
              className="px-3.5 py-2 text-xs sm:text-sm font-bold text-text-secondary hover:text-text-primary transition-colors"
            >
              {t.login}
            </Link>
            <Link
              href="/login"
              className="px-4 py-2 bg-accent text-[#030407] rounded-full text-xs sm:text-sm font-black hover:brightness-110 active:scale-95 transition-all shadow-neon"
            >
              {t.ctaHeader}
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-5">
        {/* Hero */}
        <section className="pt-14 pb-14 sm:pt-20 sm:pb-20 text-center flex flex-col items-center animate-fade-in-up">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.16em] bg-secondary text-white mb-6">
            <Flame className="w-3.5 h-3.5 text-accent fill-current" />
            {t.badge}
          </span>

          <h1 className="font-display-dramatic text-4xl sm:text-6xl tracking-tight leading-[1.06] max-w-3xl text-text-primary">
            {t.heroTitleStart}
            <span className="text-accent">{t.heroTitleAccent}</span>
          </h1>

          <p className="mt-5 text-sm sm:text-lg text-text-secondary max-w-xl leading-relaxed">
            {t.heroSubtitle}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <Link
              href="/login"
              className="w-full sm:w-auto px-8 py-4 bg-accent text-[#030407] rounded-full font-black text-sm sm:text-base flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all shadow-neon"
            >
              {t.heroPrimaryCta}
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </Link>
            <a
              href="#recursos"
              className="w-full sm:w-auto px-8 py-4 bg-surface border border-border text-text-primary rounded-full font-bold text-sm sm:text-base hover:bg-surface-hover hover:border-white/15 active:scale-[0.98] transition-all"
            >
              {t.heroSecondaryCta}
            </a>
          </div>

          {/* Preview visual do Card de Treino */}
          <div className="mt-14 w-full max-w-sm">
            <div className="bg-surface border border-secondary/60 rounded-[2rem] p-5 text-left shadow-2xl relative overflow-hidden">
              <div className="absolute -top-20 -right-20 w-48 h-48 bg-secondary/25 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary text-white text-[10px] font-bold uppercase tracking-wider">
                    <Flame className="w-3 h-3 text-accent fill-current" />
                    {t.previewBadge}
                  </span>
                  <span className="text-[11px] font-semibold text-text-secondary">
                    {t.previewDate}
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-heading font-bold text-text-primary">
                    {t.previewTitle}
                  </h3>
                  <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-secondary/25 text-text-primary border border-secondary/40">
                    <Users className="w-3 h-3 text-accent" />
                    {t.previewDuo}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-2xl bg-background/75 border border-border text-center">
                    <Clock className="w-4 h-4 text-accent mx-auto mb-1" />
                    <p className="metric-numeral text-base text-text-primary">52m</p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary mt-0.5">
                      {t.previewTime}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-background/75 border border-border text-center">
                    <Dumbbell className="w-4 h-4 text-accent mx-auto mb-1" />
                    <p className="metric-numeral text-base text-text-primary">6</p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary mt-0.5">
                      {t.previewExercises}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-background/75 border border-border text-center">
                    <Layers className="w-4 h-4 text-accent mx-auto mb-1" />
                    <p className="metric-numeral text-base text-text-primary">24</p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary mt-0.5">
                      {t.previewSets}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Grid de Recursos */}
        <section id="recursos" className="py-14 border-t border-border">
          <div className="text-center mb-10">
            <h2 className="font-display-dramatic text-3xl sm:text-4xl text-text-primary">
              {t.featuresTitle}
            </h2>
            <p className="text-sm sm:text-base text-text-secondary mt-2 max-w-lg mx-auto">
              {t.featuresSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {t.features.map((feat, i) => {
              const Icon = feat.icon
              return (
                <div
                  key={i}
                  className="bg-surface border border-border rounded-3xl p-5 hover:border-secondary/60 transition-colors"
                >
                  <div className="w-11 h-11 rounded-2xl bg-secondary text-white flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-accent" />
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
          <div className="relative rounded-[2rem] bg-surface border border-secondary/60 p-8 sm:p-12 text-center overflow-hidden">
            <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-secondary/20 blur-3xl pointer-events-none" />

            <div className="relative z-10">
              <h2 className="font-display-dramatic text-3xl sm:text-4xl text-text-primary mb-3">
                {t.finalTitle}
              </h2>
              <p className="text-sm sm:text-base text-text-secondary max-w-md mx-auto mb-6">
                {t.finalSubtitle}
              </p>
              <div className="flex flex-wrap justify-center gap-4 text-xs font-semibold text-text-secondary mb-8">
                {t.perks.map((perk, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-accent" />
                    {perk}
                  </span>
                ))}
              </div>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-8 py-4 bg-accent text-[#030407] rounded-full font-black text-sm sm:text-base hover:brightness-110 active:scale-[0.98] transition-all shadow-neon"
              >
                {t.finalCta}
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-5xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-center gap-2 text-xs text-text-secondary">
          <div className="flex items-center gap-2">
            <Logo className="w-5 h-5" />
            <span className="font-heading font-extrabold text-sm tracking-tight">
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