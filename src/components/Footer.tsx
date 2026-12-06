import { Link } from 'react-router-dom';
import { ArrowUpRight, Github, Linkedin, Network } from 'lucide-react';
import { XIcon } from './icons/XIcon';
import { RESEARCH_SOURCES } from '../data/researchSources';

const pageLinks = [
  { label: 'Home', to: '/' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Explore Research', to: '/explore' },
  { label: 'My Files', to: '/files' },
  { label: 'Projects', to: '/projects' },
  { label: 'Notes', to: '/notes' },
  { label: 'AI Assistant', to: '/assistant' },
  { label: 'Downloads', to: '/downloads' },
  { label: 'Features', to: '/features' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function Footer() {
  return (
    <footer className="bg-black border-t border-white/10 pt-16 pb-12 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-white"
            >
              <Network className="w-6 h-6 text-white" />
              <span className="font-semibold text-lg tracking-tight">
                AxiomMap
              </span>
            </Link>
            <p className="text-white/55 text-sm leading-relaxed max-w-xs">
              Bringing clarity to complexity. Connect ideas, explore scholarly
              sources, and build clearer visual perspective.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AxiomMap on GitHub"
                className="liquid-glass rounded-full p-3 text-white/80 hover:text-white hover:bg-white/5 transition-all"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AxiomMap on LinkedIn"
                className="liquid-glass rounded-full p-3 text-white/80 hover:text-white hover:bg-white/5 transition-all"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AxiomMap on X"
                className="liquid-glass rounded-full p-3 text-white/80 hover:text-white hover:bg-white/5 transition-all"
              >
                <XIcon className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Platform Navigation */}
          <div className="md:col-span-3">
            <p className="text-xs uppercase tracking-widest text-white/40 mb-5">
              Navigation
            </p>
            <nav
              aria-label="Footer navigation"
              className="grid grid-cols-2 gap-x-6 gap-y-2.5"
            >
              {pageLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="text-white/65 hover:text-white text-sm transition-colors w-fit"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Research Sources (In-App) */}
          <div className="md:col-span-5">
            <p className="text-xs uppercase tracking-widest text-white/40 mb-5">
              Research Across the Web
            </p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              {RESEARCH_SOURCES.map((source) => (
                <Link
                  key={source.id}
                  to={`/explore?source=${source.id}`}
                  className="inline-flex items-center gap-1.5 text-white/65 hover:text-white text-sm transition-colors group w-fit"
                >
                  <span>{source.name}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/35 group-hover:text-sky-300 transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/40">
          <p>© 2026 AxiomMap. All rights reserved.</p>
          <p className="text-white/35">
            Connected Thinking · Multi-Source Research Discovery
          </p>
        </div>
      </div>
    </footer>
  );
}
