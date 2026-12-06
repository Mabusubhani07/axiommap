import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Network, Search, X } from 'lucide-react';

interface NavbarProps {
  onOpenSearch: () => void;
}

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Explore', to: '/explore' },
  { label: 'Features', to: '/features' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function Navbar({ onOpenSearch }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 py-4 sm:py-5 pointer-events-none">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto liquid-glass rounded-full max-w-6xl mx-auto px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between bg-black/55"
      >
        {/* Left: Brand + Desktop Navigation */}
        <div className="flex items-center">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 text-white shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 rounded-full pr-1"
          >
            <Network className="w-6 h-6 text-white" />
            <span className="text-white font-semibold text-lg tracking-tight">
              AxiomMap
            </span>
          </Link>

          <div className="hidden lg:flex items-center gap-7 ml-9">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-white'
                      : 'text-white/65 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>

        {/* Right: Quick Search + Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open Global Research Search"
            className="liquid-glass rounded-full px-3.5 py-2 text-white/80 hover:text-white hover:bg-white/5 text-sm font-medium inline-flex items-center gap-2 transition-colors"
          >
            <Search className="w-4 h-4" />
            <span className="hidden sm:inline">Search</span>
          </button>

          <Link
            to="/explore"
            onClick={() => setMobileOpen(false)}
            className="hidden sm:inline-flex items-center bg-white text-black rounded-full px-5 py-2 text-sm font-medium hover:bg-white/90 transition-colors"
          >
            Get Started
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden liquid-glass rounded-full p-2.5 text-white/85 hover:text-white transition-colors"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto lg:hidden mt-3 max-w-6xl mx-auto liquid-glass rounded-3xl p-5 bg-black/90"
          >
            <div className="flex flex-col space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-3 rounded-2xl text-sm font-medium transition-colors ${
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
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSearch();
                }}
                className="w-full liquid-glass rounded-full px-5 py-2.5 text-white text-sm font-medium inline-flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>Global Research Search</span>
              </button>
              <Link
                to="/explore"
                onClick={() => setMobileOpen(false)}
                className="w-full bg-white text-black rounded-full px-5 py-2.5 text-sm font-medium text-center"
              >
                Get Started
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
