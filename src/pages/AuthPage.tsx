import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Lock, Mail, Network, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BlurReveal } from '../components/motion/BlurReveal';
import { usePageMeta } from '../hooks/usePageMeta';

export default function AuthPage({ embedded = false }: { embedded?: boolean }) {
  usePageMeta(
    'Sign In — AxiomMap',
    'Sign in or create your private AxiomMap research workspace for persistent files, projects, notes, and AI research tools.'
  );

  const navigate = useNavigate();
  const { login, signup } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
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
      if (!embedded) {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white pt-28 sm:pt-36 pb-24 px-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.2)_0%,_rgba(14,165,233,0.05)_45%,_transparent_75%)] pointer-events-none" />

      <div className="relative z-10 max-w-md mx-auto">
        <BlurReveal>
          <div className="liquid-glass rounded-3xl p-7 sm:p-9 bg-[#050811]/90 border border-white/10 space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl liquid-glass text-sky-300 mb-2">
                <Network className="w-6 h-6" />
              </div>
              <h1
                className="text-4xl text-white tracking-tight"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                {mode === 'login' ? 'Welcome back' : 'Create your workspace'}
              </h1>
              <p className="text-xs sm:text-sm text-white/55">
                {embedded
                  ? 'Sign in or create an account to access your private files, projects, and notes.'
                  : 'Private per-user storage with encrypted sessions and persistent research collections.'}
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
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-2xl bg-black/70 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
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
                    className="w-full rounded-2xl bg-black/70 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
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
                    className="w-full rounded-2xl bg-black/70 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                  />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs text-sky-300 bg-sky-500/10 border border-sky-400/25 rounded-2xl px-3.5 py-2.5"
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
                      {mode === 'login' ? 'Sign In to Workspace' : 'Create Account'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-white/10 flex items-center gap-2 text-[11px] text-white/45">
              <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0" />
              <span>
                Private per-user workspace. Uploaded files, projects, and notes
                are isolated strictly to your account.
              </span>
            </div>
          </div>
        </BlurReveal>
      </div>
    </div>
  );
}
