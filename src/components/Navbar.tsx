import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, Menu, Network, Search, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  onOpenSearch: () => void;
}

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Research', to: '/explore' },
  { label: 'My Files', to: '/files' },
  { label: 'Projects', to: '/projects' },
  { label: 'Notes', to: '/notes' },
  { label: 'AI Assistant', to: '/assistant' },
  { label: 'Downloads', to: '/downloads' },
  { label: 'Settings', to: '/settings' },
];

export function Navbar({ onOpenSearch }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 py-4 pointer-events-none">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto liquid-glass rounded-full max-w-7xl mx-auto px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 bg-black/65"
      >
        {/* Left: Brand */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2 text-white shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 rounded-full pr-1"
        >
          <Network className="w-5 h-5 text-white" />
          <span className="text-white font-semibold text-base tracking-tight">
            AxiomMap
          </span>
        </Link>

        {/* Center: Complete Platform Navigation */}
        <div className="hidden xl:flex items-center gap-5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-[13px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-white'
                    : 'text-white/60 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        {/* Right: Quick Search + Auth State + Mobile Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open Global Research Search"
            className="liquid-glass rounded-full px-3 py-1.5 text-white/80 hover:text-white hover:bg-white/5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Search</span>
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                to="/settings"
                title={user.email}
                className="liquid-glass rounded-full px-3 py-1.5 text-xs text-white/90 hover:bg-white/5 inline-flex items-center gap-1.5 transition-colors max-w-[140px]"
              >
                <User className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span className="truncate">{user.name.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                aria-label="Sign out"
                title="Sign out"
                className="liquid-glass rounded-full p-2 text-white/70 hover:text-white hover:bg-white/5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="hidden sm:inline-flex items-center bg-white text-black rounded-full px-4 py-1.5 text-xs font-medium hover:bg-white/90 transition-colors"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={
              mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            aria-expanded={mobileOpen}
            className="xl:hidden liquid-glass rounded-full p-2 text-white/85 hover:text-white transition-colors"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>
      </nav>

      {/* Responsive Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto xl:hidden mt-3 max-w-7xl mx-auto liquid-glass rounded-3xl p-5 bg-black/92 border border-white/10"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-white/10 text-white'
                        : 'text-white/70 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              {user ? (
                <>
                  <span className="text-xs text-white/60 truncate">
                    Signed in as <strong className="text-white">{user.email}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="liquid-glass rounded-full px-4 py-2 text-xs text-white inline-flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="w-full bg-white text-black rounded-full px-5 py-2.5 text-sm font-medium text-center"
                >
                  Sign In / Create Account
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
