import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bookmark,
  Bot,
  Download,
  FileText,
  FolderKanban,
  HardDrive,
  Loader2,
  NotebookPen,
  Search,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  dashboardApi,
  formatBytes,
  type DashboardData,
  type WorkspaceFile,
} from '../services/platformApi';
import { DocumentViewerModal } from '../components/files/DocumentViewerModal';
import { BlurReveal } from '../components/motion/BlurReveal';
import { TiltCard } from '../components/motion/TiltCard';
import { usePageMeta } from '../hooks/usePageMeta';

export default function DashboardPage() {
  usePageMeta(
    'Dashboard — AxiomMap',
    'Your private AxiomMap research workspace overview: recent projects, documents, notes, storage usage, and activity.'
  );

  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewingFile, setViewingFile] = useState<WorkspaceFile | null>(null);

  useEffect(() => {
    let active = true;
    dashboardApi
      .get()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active)
          setError(
            err instanceof Error ? err.message : 'Unable to load dashboard.'
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const storagePercent = data
    ? Math.min(
        100,
        Math.round(
          (data.storageUsedBytes / Math.max(1, data.storageQuotaBytes)) * 100
        )
      )
    : 0;

  return (
    <div className="bg-black text-white pt-28 sm:pt-32 pb-24 px-6">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Welcome Header + Quick Shortcuts */}
        <BlurReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-sky-300/80 text-xs uppercase tracking-widest mb-3">
              Private Workspace Dashboard
            </p>
            <h1
              className="text-4xl sm:text-6xl text-white tracking-tight"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Welcome back,{' '}
              <em className="italic text-white/70">
                {user?.name.split(' ')[0] ?? 'Researcher'}
              </em>
            </h1>
            <p className="text-white/55 text-sm sm:text-base mt-2 max-w-xl">
              Manage your uploaded documents, organize research projects, write
              connected notes, and discover live scholarly sources.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/files"
              className="bg-white text-black rounded-full px-5 py-2.5 text-xs sm:text-sm font-medium hover:bg-white/90 transition-colors inline-flex items-center gap-2"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload Files</span>
            </Link>
            <Link
              to="/explore"
              className="liquid-glass rounded-full px-5 py-2.5 text-xs sm:text-sm text-white hover:bg-white/5 transition-colors inline-flex items-center gap-2"
            >
              <Search className="w-4 h-4 text-sky-300" />
              <span>Research Search</span>
            </Link>
            <Link
              to="/assistant"
              className="liquid-glass rounded-full px-5 py-2.5 text-xs sm:text-sm text-white hover:bg-white/5 transition-colors inline-flex items-center gap-2"
            >
              <Bot className="w-4 h-4 text-sky-300" />
              <span>AI Assistant</span>
            </Link>
          </div>
        </BlurReveal>

        {loading ? (
          <div className="liquid-glass rounded-3xl p-16 flex items-center justify-center gap-3 text-white/60">
            <Loader2 className="w-5 h-5 animate-spin text-sky-300" />
            <span className="text-sm">Loading your workspace...</span>
          </div>
        ) : error || !data ? (
          <div className="liquid-glass rounded-3xl p-10 text-center text-sm text-sky-300">
            {error ?? 'Dashboard data unavailable.'}
          </div>
        ) : (
          <>
            {/* Top Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <TiltCard maxTilt={4} className="group">
                <Link
                  to="/projects"
                  className="liquid-glass rounded-3xl p-6 bg-white/[0.015] hover:bg-white/[0.03] transition-colors flex flex-col justify-between h-full"
                >
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs uppercase tracking-widest text-white/45">
                      Projects
                    </span>
                    <FolderKanban className="w-4 h-4 text-sky-300" />
                  </div>
                  <p className="text-3xl text-white font-semibold">
                    {data.counts.projects}
                  </p>
                  <p className="text-xs text-white/45 mt-1">
                    {data.counts.savedLinks} saved research links
                  </p>
                </Link>
              </TiltCard>

              <TiltCard maxTilt={4} className="group">
                <Link
                  to="/files"
                  className="liquid-glass rounded-3xl p-6 bg-white/[0.015] hover:bg-white/[0.03] transition-colors flex flex-col justify-between h-full"
                >
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs uppercase tracking-widest text-white/45">
                      Documents
                    </span>
                    <FileText className="w-4 h-4 text-sky-300" />
                  </div>
                  <p className="text-3xl text-white font-semibold">
                    {data.counts.files}
                  </p>
                  <p className="text-xs text-white/45 mt-1">
                    Private uploaded files
                  </p>
                </Link>
              </TiltCard>

              <TiltCard maxTilt={4} className="group">
                <Link
                  to="/notes"
                  className="liquid-glass rounded-3xl p-6 bg-white/[0.015] hover:bg-white/[0.03] transition-colors flex flex-col justify-between h-full"
                >
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs uppercase tracking-widest text-white/45">
                      Notes
                    </span>
                    <NotebookPen className="w-4 h-4 text-sky-300" />
                  </div>
                  <p className="text-3xl text-white font-semibold">
                    {data.counts.notes}
                  </p>
                  <p className="text-xs text-white/45 mt-1">
                    Autosaved knowledge notes
                  </p>
                </Link>
              </TiltCard>

              <TiltCard maxTilt={4} className="group">
                <Link
                  to="/settings"
                  className="liquid-glass rounded-3xl p-6 bg-white/[0.015] hover:bg-white/[0.03] transition-colors flex flex-col justify-between h-full"
                >
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs uppercase tracking-widest text-white/45">
                      Storage
                    </span>
                    <HardDrive className="w-4 h-4 text-sky-300" />
                  </div>
                  <p className="text-2xl text-white font-semibold">
                    {formatBytes(data.storageUsedBytes)}
                  </p>
                  <div className="mt-2 space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-sky-300 rounded-full"
                        style={{
                          width: `${Math.max(data.storageUsedBytes > 0 ? 3 : 0, storagePercent)}%`,
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-white/45">
                      of {formatBytes(data.storageQuotaBytes)} quota
                    </p>
                  </div>
                </Link>
              </TiltCard>
            </div>

            {/* Main Grid: Recent Projects + Recent Documents + Recent Notes */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Recent Projects */}
              <div className="lg:col-span-6 liquid-glass rounded-3xl p-6 bg-white/[0.015] space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg text-white font-medium">
                    Recent Projects
                  </h2>
                  <Link
                    to="/projects"
                    className="text-xs text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
                  >
                    <span>Manage</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {data.recentProjects.length === 0 ? (
                  <div className="rounded-2xl bg-black/40 border border-white/10 p-6 text-center space-y-2">
                    <p className="text-sm text-white/70">No projects yet</p>
                    <Link
                      to="/projects"
                      className="inline-block text-xs text-sky-300 hover:underline"
                    >
                      Create your first research project →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.recentProjects.map((proj) => (
                      <Link
                        key={proj.id}
                        to="/projects"
                        className="block rounded-2xl bg-black/45 border border-white/10 hover:border-sky-400/35 p-4 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-sm text-white font-medium truncate">
                            {proj.title}
                          </span>
                          <span className="text-[10px] uppercase tracking-widest text-sky-300/80 shrink-0">
                            {proj.topic}
                          </span>
                        </div>
                        <p className="text-xs text-white/50 line-clamp-1">
                          {proj.description || 'No description added.'}
                        </p>
                        <p className="text-[11px] text-white/35 mt-2">
                          {proj.fileCount} files · {proj.noteCount} notes ·{' '}
                          {proj.links.length} links
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Documents */}
              <div className="lg:col-span-6 liquid-glass rounded-3xl p-6 bg-white/[0.015] space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg text-white font-medium">
                    Recent Documents
                  </h2>
                  <Link
                    to="/files"
                    className="text-xs text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
                  >
                    <span>All Files</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {data.recentFiles.length === 0 ? (
                  <div className="rounded-2xl bg-black/40 border border-white/10 p-6 text-center space-y-2">
                    <p className="text-sm text-white/70">No files uploaded yet</p>
                    <Link
                      to="/files"
                      className="inline-block text-xs text-sky-300 hover:underline"
                    >
                      Upload your first PDF or document →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {data.recentFiles.map((file) => (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => setViewingFile(file)}
                        className="w-full text-left rounded-2xl bg-black/45 border border-white/10 hover:border-sky-400/35 px-4 py-3 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText className="w-4 h-4 text-sky-300 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm text-white truncate">
                              {file.name}
                            </p>
                            <p className="text-[11px] text-white/45">
                              {file.extension.toUpperCase()} ·{' '}
                              {formatBytes(file.sizeBytes)}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] text-sky-300 shrink-0">
                          Open
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Notes */}
              <div className="lg:col-span-4 liquid-glass rounded-3xl p-6 bg-white/[0.015] space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg text-white font-medium">
                    Recent Notes
                  </h2>
                  <Link
                    to="/notes"
                    className="text-xs text-sky-300 hover:text-sky-200"
                  >
                    Open Notes
                  </Link>
                </div>

                {data.recentNotes.length === 0 ? (
                  <p className="text-xs text-white/45 py-4">
                    No notes yet. Create structured notes linked to your
                    research projects.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.recentNotes.map((note) => (
                      <Link
                        key={note.id}
                        to="/notes"
                        className="block rounded-2xl bg-black/45 border border-white/10 hover:border-white/25 p-3.5 transition-colors"
                      >
                        <p className="text-sm text-white font-medium truncate">
                          {note.title}
                        </p>
                        <p className="text-xs text-white/50 line-clamp-2 mt-1">
                          {note.contentText || 'Empty note'}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Saved / Bookmarked Resources */}
              <div className="lg:col-span-4 liquid-glass rounded-3xl p-6 bg-white/[0.015] space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg text-white font-medium inline-flex items-center gap-2">
                    <Bookmark className="w-4 h-4 text-sky-300" />
                    <span>Saved Resources</span>
                  </h2>
                  <Link
                    to="/downloads"
                    className="text-xs text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exports</span>
                  </Link>
                </div>

                {data.bookmarkedFiles.length === 0 &&
                data.bookmarkedLinks.length === 0 ? (
                  <p className="text-xs text-white/45 py-4">
                    Bookmark files or research links to pin them here for quick
                    access.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.bookmarkedFiles.map((file) => (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => setViewingFile(file)}
                        className="w-full text-left rounded-2xl bg-black/45 border border-white/10 px-3.5 py-2.5 text-xs text-white/85 hover:text-white truncate block"
                      >
                        📄 {file.name}
                      </button>
                    ))}
                    {data.bookmarkedLinks.map((link) => (
                      <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-2xl bg-black/45 border border-white/10 px-3.5 py-2.5 text-xs text-sky-200 hover:text-white truncate"
                      >
                        🔗 {link.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Activity Overview */}
              <div className="lg:col-span-4 liquid-glass rounded-3xl p-6 bg-white/[0.015] space-y-5">
                <h2 className="text-lg text-white font-medium inline-flex items-center gap-2">
                  <Activity className="w-4 h-4 text-sky-300" />
                  <span>Activity Overview</span>
                </h2>

                {data.activity.length === 0 ? (
                  <p className="text-xs text-white/45 py-4">
                    Your workspace activity will appear here as you upload
                    files, create projects, and take notes.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.activity.slice(0, 6).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start gap-2.5 text-xs"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-1.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-white/85 truncate">
                            {item.action}:{' '}
                            <span className="text-white/60">
                              {item.entityTitle}
                            </span>
                          </p>
                          <p className="text-[10px] text-white/35">
                            {new Date(item.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <DocumentViewerModal
        file={viewingFile}
        onClose={() => setViewingFile(null)}
      />
    </div>
  );
}
