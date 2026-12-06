import { type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthPage from '../../pages/AuthPage';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-black flex flex-col items-center justify-center gap-3 pt-28">
        <Loader2 className="w-6 h-6 animate-spin text-sky-300" />
        <p className="text-xs text-white/50">Verifying your private session...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage embedded />;
  }

  return <>{children}</>;
}
