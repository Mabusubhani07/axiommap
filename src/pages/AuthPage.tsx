import { type FormEvent, useState } from 'react';
import {
  ArrowRight,
  Loader2,
  Lock,
  Mail,
  Network,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { HeroNetworkCanvas } from '../components/visuals/HeroNetworkCanvas';
import { BlurReveal } from '../components/motion/BlurReveal';
import { usePageMeta } from '../hooks/usePageMeta';

export default function AuthPage() {
  usePageMeta(
    'Sign In — AxiomMap',
    'Sign in or create an account to enter AxiomMap — your private AI-powered research and knowledge workspace.'
  );

  const { login, signup } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        await signup(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden flex flex-col justify-between px-6 py-10">
      {/* Subtle Animated Network Canvas Background */}
      <HeroNetworkCanvas />

      {/* Top Minimal Brand Lockup (No Navigation Links Exposed) */}
      <header className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5 text-white">
          <Network className="w-6 h-6 text-white" />
          <span className="font-semibold text-lg tracking-tight">AxiomMap</span>
        </div>
        <span className="liquid-glass rounded-full px-3.5 py-1.5 text-[11px] uppercase tracking-widest text-sky-300/90 inline-flex items-center gap-1.5">
          <Lock className="w-3 h-3" />
          <span>Members Only</span>
        </span>
      </header>

      {/* Centered Auth Gate Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-10">
        <div className="w-full max-w-md">
          <BlurReveal>
            <div className="liquid-glass rounded-3xl p-7 sm:p-9 bg-[#050811]/90 border border-white/15 space-y-6 shadow-2xl">
              <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl liquid-glass text-sky-300 mb-1">
                  <Network className="w-6 h-6" />
                </div>
                <h1
                  className="text-4xl sm:text-5xl text-white tracking-tight"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  {mode === 'login' ? 'Sign in to AxiomMap' : 'Join AxiomMap'}
                </h1>
                <p className="text-xs sm:text-sm text-white/60 leading-relaxed">
                  Sign up or sign in to access the AxiomMap platform, research
                  engine, private file vault, projects, and notes.
                </p>
              </div>

              {/* Mode Switch */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-white/[0.04] border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`rounded-full py-2 text-xs font-medium transition-colors ${
                    mode === 'login'
                      ? 'bg-white text-black'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className={`rounded-full py-2 text-xs font-medium transition-colors ${
                    mode === 'signup'
                      ? 'bg-white text-black'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-name"
                      className="block text-[11px] uppercase tracking-widest text-white/45"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        minLength={2}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full rounded-2xl bg-black/75 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block text-[11px] uppercase tracking-widest text-white/45"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-2xl bg-black/75 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-[11px] uppercase tracking-widest text-white/45"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === 'signup'
                          ? 'Minimum 8 characters'
                          : 'Enter your password'
                      }
                      className="w-full rounded-2xl bg-black/75 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                    />
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-xs text-rose-200 bg-rose-500/10 border border-rose-400/30 rounded-2xl px-3.5 py-2.5"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-white text-black rounded-full py-3 text-sm font-medium hover:bg-white/90 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>
                        {mode === 'login' ? 'Sign In' : 'Create Account'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-4 border-t border-white/10 flex items-center gap-2 text-[11px] text-white/45">
                <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0" />
                <span>
                  Protected private platform. Every account has isolated
                  storage, projects, files, and notes.
                </span>
              </div>
            </div>
          </BlurReveal>
        </div>
      </main>

      <footer className="relative z-10 text-center text-xs text-white/35">
        © 2026 AxiomMap. Private Access Only.
      </footer>
    </div>
  );
}
