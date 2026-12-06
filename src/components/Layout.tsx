import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { GlobalResearchSearch } from './research/GlobalResearchSearch';
import { InAppSearchResults } from './research/InAppSearchResults';
import {
  searchAxiomMapInApp,
  type SearchScope,
  type UnifiedSearchResponse,
} from '../services/researchSearchService';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { pathname } = useLocation();
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [modalQuery, setModalQuery] = useState('');
  const [modalScope, setModalScope] = useState<SearchScope>('all');
  const [modalResponse, setModalResponse] =
    useState<UnifiedSearchResponse | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchModalOpen((prev) => !prev);
      } else if (event.key === 'Escape') {
        setSearchModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const runModalSearch = useCallback(async (q: string, scope: SearchScope) => {
    const clean = q.trim();
    if (!clean) return;

    setModalQuery(clean);
    setModalScope(scope);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setModalLoading(true);
    try {
      const data = await searchAxiomMapInApp(clean, scope, controller.signal);
      if (!controller.signal.aborted) {
        setModalResponse(data);
      }
    } finally {
      if (!controller.signal.aborted) {
        setModalLoading(false);
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <Navbar onOpenSearch={() => setSearchModalOpen(true)} />

      <main className="flex-1">{children}</main>

      <Footer />

      {/* Global In-App Quick Research Search Modal */}
      <AnimatePresence>
        {searchModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSearchModalOpen(false)}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-start justify-center px-4 pt-16 sm:pt-20 pb-10 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              onClick={(event) => event.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Global Research Search"
              className="w-full max-w-4xl liquid-glass rounded-3xl p-5 sm:p-7 bg-[#050811]/95 border border-white/10 space-y-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-sky-300/80">
                    Global Research Search
                  </p>
                  <h2 className="text-xl sm:text-2xl text-white tracking-tight mt-0.5">
                    Search &amp; read results inside AxiomMap
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchModalOpen(false)}
                  aria-label="Close search dialog"
                  className="liquid-glass rounded-full p-2.5 text-white/75 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <GlobalResearchSearch
                query={modalQuery}
                onQueryChange={setModalQuery}
                selectedScope={modalScope}
                onScopeChange={setModalScope}
                onSearchSubmit={(q, scope) => void runModalSearch(q, scope)}
                onNavigateToExplore={() => setSearchModalOpen(false)}
                compact
              />

              {(modalLoading || modalResponse) && (
                <InAppSearchResults
                  query={modalQuery}
                  scope={modalScope}
                  response={modalResponse}
                  loading={modalLoading}
                  onSelectTopic={(topic) => void runModalSearch(topic, 'all')}
                  compact
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
