import React, { useEffect, useState } from 'react'
import { CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react'
import authHeroImg from '../assets/auth-hero.svg'
import snapshotDashboard from '../assets/snapshot-dashboard.svg'
import snapshotAnalytics from '../assets/snapshot-analytics.svg'
import snapshotCalendar from '../assets/snapshot-calendar.svg'
import snapshotPasswords from '../assets/snapshot-passwords.svg'

interface AuthLayoutProps {
  subtitle: string
  step: 'request' | 'verify'
  children: React.ReactNode
  footer: React.ReactNode
}

const SLIDES = [
  {
    src: authHeroImg,
    alt: 'ClearTrack productivity workspace overview',
    label: 'Workspace Overview',
    headline: 'Plan your day, track deep work, and stay effortlessly organized.',
  },
  {
    src: snapshotDashboard,
    alt: 'ClearTrack Dashboard snapshot with tasks and progress',
    label: 'Task Dashboard',
    headline: 'Prioritize tasks, track progress, and run built-in focus timers.',
  },
  {
    src: snapshotAnalytics,
    alt: 'ClearTrack Analytics snapshot with KPIs and charts',
    label: 'Productivity Analytics',
    headline: 'Measure completion rates, priority balance, and weekly focus time.',
  },
  {
    src: snapshotCalendar,
    alt: 'ClearTrack Calendar snapshot with date notes and month goals',
    label: 'Calendar & Goals',
    headline: 'Schedule daily notes and align every month with clear goals.',
  },
  {
    src: snapshotPasswords,
    alt: 'ClearTrack Password Vault snapshot with stored credentials',
    label: 'Password Vault',
    headline: 'Keep your workspace credentials encrypted and one click away.',
  },
]

const AuthLayout: React.FC<AuthLayoutProps> = ({
  subtitle,
  step,
  children,
  footer,
}) => {
  const [activeSlide, setActiveSlide] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length)
    }, 2500)
    return () => clearInterval(timer)
  }, [])

  const currentSlide = SLIDES[activeSlide]

  return (
    <main className="min-h-screen bg-[#F9FAFB] text-slate-900 flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-200/70 overflow-hidden">
        {/* Left Visual Showcase Panel with Automatic Horizontal Slider */}
        <div className="relative hidden lg:flex flex-col justify-between p-10 bg-slate-50 border-r border-slate-200 overflow-hidden min-h-[640px]">
          {/* Horizontal Sliding Track */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
            <div
              className="flex h-full w-full transition-transform duration-700 ease-out"
              style={{ transform: `translateX(-${activeSlide * 100}%)` }}
            >
              {SLIDES.map((slide) => (
                <div key={slide.label} className="w-full h-full shrink-0 relative">
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/30 to-white/75 pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-lg font-bold text-white shadow-md shadow-blue-500/25">
                C
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900">ClearTrack</span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold shadow-2xs">
              <Sparkles size={12} />
              <span>{currentSlide.label}</span>
            </div>
          </div>

          <div className="relative z-10 space-y-5 mt-auto">
            <h2 className="text-2xl font-bold leading-snug text-slate-900 transition-opacity duration-500">
              {currentSlide.headline}
            </h2>

            <div className="space-y-2.5 text-xs text-slate-600 font-medium">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                <span>Smart task lists with built-in focus timers &amp; analytics</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={15} className="text-blue-600 shrink-0" />
                <span>Passwordless OTP sign-in &amp; encrypted credential vault</span>
              </div>
            </div>

            {/* Slide Indicator Dots */}
            <div className="flex items-center gap-2 pt-1">
              {SLIDES.map((slide, idx) => (
                <button
                  key={slide.label}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Show ${slide.label} preview`}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === activeSlide
                      ? 'w-7 bg-blue-600'
                      : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10 md:p-12 flex flex-col justify-center bg-white">
          <div className="text-center mb-8">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-600 flex items-center justify-center text-xl font-bold text-white shadow-md shadow-blue-500/25 lg:hidden">
              C
            </div>

            <h1 className="mt-4 lg:mt-0 text-3xl font-bold text-slate-900">ClearTrack</h1>

            <p className="mt-2 text-slate-500 text-sm">{subtitle}</p>
          </div>

          <div className="flex items-center justify-center mb-8">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                step === 'request'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-emerald-600 text-white shadow-xs'
              }`}
            >
              1
            </div>

            <div className="w-12 h-px bg-slate-200" />

            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                step === 'verify'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-400 border border-slate-200'
              }`}
            >
              2
            </div>
          </div>

          {children}

          <div className="mt-6 text-center text-xs text-slate-500">{footer}</div>
        </div>
      </div>
    </main>
  )
}

export default AuthLayout
