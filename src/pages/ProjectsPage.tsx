import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  Link2,
  Loader2,
  NotebookPen,
  Plus,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  filesApi,
  formatBytes,
  notesApi,
  projectsApi,
  triggerBlobDownload,
  type ResearchProject,
  type WorkspaceFile,
  type WorkspaceNote,
} from '../services/platformApi';
import { DocumentViewerModal } from '../components/files/DocumentViewerModal';
import { BlurReveal } from '../components/motion/BlurReveal';
import { usePageMeta } from '../hooks/usePageMeta';

const TOPIC_OPTIONS = [
  'All',
  'Computer Science & AI',
  'Engineering & Systems',
  'Physics & Mathematics',
  'Life Sciences & Medicine',
  'Interdisciplinary',
  'General Research',
];

export default function ProjectsPage() {
  usePageMeta(
    'Research Projects — AxiomMap',
    'Create research projects, attach uploaded documents, save research links, connect notes, bookmark resources, and export collections.'
  );

  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [notes, setNotes] = useState<WorkspaceNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [topicFilter, setTopicFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Create project form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newTopic, setNewTopic] = useState('Computer Science & AI');

  // Add link form
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkSource, setLinkSource] = useState('IEEE Xplore');

  // Quick note form
  const [quickNoteTitle, setQuickNoteTitle] = useState('');
  const [quickNoteText, setQuickNoteText] = useState('');

  // Upload into project
  const projectUploadRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [viewingFile, setViewingFile] = useState<WorkspaceFile | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, fileRes, noteRes] = await Promise.all([
        projectsApi.list(),
        filesApi.list(),
        notesApi.list(),
      ]);
      setProjects(projRes.projects);
      setFiles(fileRes.files);
      setNotes(noteRes.notes);
      setSelectedProjectId((prev) =>
        prev && projRes.projects.some((p) => p.id === prev)
          ? prev
          : projRes.projects[0]?.id ?? null
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateProject = async (event: FormEvent) => {
    event.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const { project } = await projectsApi.create({
        title: newTitle.trim(),
        description: newDescription.trim(),
        topic: newTopic,
      });
      setProjects((prev) => [project, ...prev]);
      setSelectedProjectId(project.id);
      setNewTitle('');
      setNewDescription('');
      setShowNewForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create project.');
    }
  };

  const handleAddLink = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedProjectId || !linkTitle.trim() || !linkUrl.trim()) return;
    try {
      const { project } = await projectsApi.addLink(selectedProjectId, {
        title: linkTitle.trim(),
        url: linkUrl.trim(),
        source: linkSource,
      });
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? project : p))
      );
      setLinkTitle('');
      setLinkUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save link.');
    }
  };

  const handleUploadToProject = async (fileList: FileList) => {
    if (!selectedProjectId) return;
    setUploading(true);
    setError(null);
    try {
      for (const file of Array.from(fileList)) {
        const uploaded = await filesApi.uploadWithProgress(file, {
          projectId: selectedProjectId,
        });
        setFiles((prev) => [uploaded, ...prev]);
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddQuickNote = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedProjectId || !quickNoteTitle.trim()) return;
    try {
      const { note } = await notesApi.create({
        title: quickNoteTitle.trim(),
        contentText: quickNoteText.trim(),
        contentHtml: `<p>${quickNoteText.trim().replace(/\n/g, '<br/>')}</p>`,
        projectId: selectedProjectId,
      });
      setNotes((prev) => [note, ...prev]);
      setQuickNoteTitle('');
      setQuickNoteText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add note.');
    }
  };

  const handleDeleteProject = async () => {
    if (!confirmDeleteId) return;
    try {
      await projectsApi.remove(confirmDeleteId);
      const remaining = projects.filter((p) => p.id !== confirmDeleteId);
      setProjects(remaining);
      setSelectedProjectId(remaining[0]?.id ?? null);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete project.');
    }
  };

  const handleExportProject = (project: ResearchProject) => {
    const projectFiles = files.filter((f) => f.projectId === project.id);
    const projectNotes = notes.filter((n) => n.projectId === project.id);
    const payload = {
      exportedAt: new Date().toISOString(),
      project: {
        title: project.title,
        topic: project.topic,
        description: project.description,
      },
      links: project.links,
      files: projectFiles.map((f) => ({
        name: f.name,
        type: f.extension,
        sizeBytes: f.sizeBytes,
        uploadedAt: f.createdAt,
      })),
      notes: projectNotes.map((n) => ({
        title: n.title,
        text: n.contentText,
        updatedAt: n.updatedAt,
      })),
    };
    const safeName = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    triggerBlobDownload(
      JSON.stringify(payload, null, 2),
      `${safeName || 'axiommap-project'}.json`,
      'application/json'
    );
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (topicFilter !== 'All' && p.topic !== topicFilter) return false;
      if (!q) return true;
      const inProject =
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q);
      const inLinks = p.links.some((l) => l.title.toLowerCase().includes(q));
      return inProject || inLinks;
    });
  }, [projects, topicFilter, searchQuery]);

  const activeProject =
    projects.find((p) => p.id === selectedProjectId) ?? null;
  const activeProjectFiles = useMemo(
    () =>
      activeProject
        ? files.filter((f) => f.projectId === activeProject.id)
        : [],
    [files, activeProject]
  );
  const activeProjectNotes = useMemo(
    () =>
      activeProject
        ? notes.filter((n) => n.projectId === activeProject.id)
        : [],
    [notes, activeProject]
  );

  return (
    <div className="bg-black text-white pt-28 sm:pt-32 pb-24 px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <BlurReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-sky-300/80 text-xs uppercase tracking-widest mb-3">
              Research Workspace
            </p>
            <h1
              className="text-4xl sm:text-6xl text-white tracking-tight"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Research <em className="italic text-white/65">Projects</em>
            </h1>
            <p className="text-white/55 text-sm sm:text-base mt-2 max-w-2xl">
              Organize research by topic, attach documents, save verified links,
              connect notes, and export collections anytime.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNewForm((prev) => !prev)}
            className="bg-white text-black rounded-full px-6 py-2.5 text-xs sm:text-sm font-medium hover:bg-white/90 transition-colors inline-flex items-center gap-2 w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </button>
        </BlurReveal>

        {/* Create Project Modal/Drawer */}
        {showNewForm && (
          <form
            onSubmit={handleCreateProject}
            className="liquid-glass rounded-3xl p-6 bg-white/[0.02] border border-sky-400/25 space-y-4"
          >
            <h2 className="text-lg text-white font-medium">
              Create Research Project
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Project title (e.g., Graph Neural Networks Survey)"
                className="rounded-2xl bg-black/70 border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
              />
              <select
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                className="rounded-2xl bg-black/80 border border-white/15 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400/60"
              >
                {TOPIC_OPTIONS.filter((t) => t !== 'All').map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Project description, research goals, or scope..."
              className="w-full rounded-2xl bg-black/70 border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="bg-white text-black rounded-full px-6 py-2 text-xs sm:text-sm font-medium hover:bg-white/90"
              >
                Create Project
              </button>
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="liquid-glass rounded-full px-5 py-2 text-xs sm:text-sm text-white/75"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {error && (
          <div className="rounded-2xl bg-rose-500/10 border border-rose-400/30 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="liquid-glass rounded-2xl p-3.5 bg-white/[0.015] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved projects, topics, and links..."
              className="w-full rounded-full bg-black/70 border border-white/10 pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
            />
          </div>
          <select
            aria-label="Filter projects by topic"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="rounded-full bg-black/80 border border-white/15 px-4 py-2 text-xs text-white focus:outline-none focus:border-sky-400/60"
          >
            {TOPIC_OPTIONS.map((t) => (
              <option key={t} value={t}>
                Topic: {t}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="liquid-glass rounded-3xl p-14 flex items-center justify-center gap-3 text-white/60">
            <Loader2 className="w-5 h-5 animate-spin text-sky-300" />
            <span className="text-sm">Loading research workspace...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Project List Sidebar */}
            <aside className="lg:col-span-4 space-y-3">
              {filteredProjects.length === 0 ? (
                <div className="liquid-glass rounded-3xl p-8 text-center bg-white/[0.015] space-y-3">
                  <FolderKanban className="w-7 h-7 text-white/25 mx-auto" />
                  <p className="text-sm text-white/75">
                    {projects.length === 0
                      ? 'No research projects yet'
                      : 'No projects match your filter'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewForm(true)}
                    className="text-xs text-sky-300 hover:underline"
                  >
                    + Create your first project
                  </button>
                </div>
              ) : (
                filteredProjects.map((proj) => {
                  const isActive = proj.id === selectedProjectId;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => setSelectedProjectId(proj.id)}
                      className={`w-full text-left rounded-2xl p-4 transition-all border ${
                        isActive
                          ? 'bg-sky-500/15 border-sky-400/45 text-white'
                          : 'liquid-glass border-white/10 bg-white/[0.015] text-white/80 hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-medium truncate">
                          {proj.title}
                        </span>
                        <span className="text-[10px] uppercase tracking-widest text-sky-300/80 shrink-0">
                          {proj.topic}
                        </span>
                      </div>
                      <p className="text-xs text-white/50 line-clamp-2">
                        {proj.description || 'No description provided.'}
                      </p>
                      <p className="text-[11px] text-white/35 mt-2">
                        {proj.fileCount} files · {proj.noteCount} notes ·{' '}
                        {proj.links.length} links
                      </p>
                    </button>
                  );
                })
              )}
            </aside>

            {/* Active Project Workspace Detail */}
            <div className="lg:col-span-8">
              {!activeProject ? (
                <div className="liquid-glass rounded-3xl p-12 text-center bg-white/[0.015] text-white/55 text-sm">
                  Select or create a research project to manage linked
                  documents, research URLs, and notes.
                </div>
              ) : (
                <div className="liquid-glass rounded-3xl p-6 sm:p-8 bg-white/[0.015] space-y-8">
                  {/* Project Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-white/10">
                    <div>
                      <span className="text-[11px] uppercase tracking-widest text-sky-300/85">
                        {activeProject.topic}
                      </span>
                      <h2 className="text-2xl sm:text-3xl text-white font-medium mt-1">
                        {activeProject.title}
                      </h2>
                      {activeProject.description && (
                        <p className="text-sm text-white/60 mt-2 leading-relaxed">
                          {activeProject.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleExportProject(activeProject)}
                        className="liquid-glass rounded-full px-4 py-2 text-xs text-white hover:bg-white/10 inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-sky-300" />
                        <span>Export JSON</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeProject.id)}
                        className="liquid-glass rounded-full p-2 text-white/60 hover:text-rose-300"
                        aria-label="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Attached Documents */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm uppercase tracking-widest text-white/55 inline-flex items-center gap-2">
                        <FileText className="w-4 h-4 text-sky-300" />
                        <span>Project Documents ({activeProjectFiles.length})</span>
                      </h3>
                      <div>
                        <input
                          ref={projectUploadRef}
                          type="file"
                          multiple
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              void handleUploadToProject(e.target.files);
                              e.target.value = '';
                            }
                          }}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => projectUploadRef.current?.click()}
                          className="liquid-glass rounded-full px-4 py-1.5 text-xs text-sky-200 hover:text-white inline-flex items-center gap-1.5"
                        >
                          <UploadCloud className="w-3.5 h-3.5" />
                          <span>
                            {uploading ? 'Uploading...' : 'Upload Document'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {activeProjectFiles.length === 0 ? (
                      <p className="text-xs text-white/45 rounded-2xl bg-black/40 border border-white/10 p-4">
                        No documents linked to this project yet. Upload directly
                        above or assign existing files from My Files.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {activeProjectFiles.map((file) => (
                          <div
                            key={file.id}
                            className="rounded-2xl bg-black/45 border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm text-white truncate">
                                {file.name}
                              </p>
                              <p className="text-[11px] text-white/45">
                                {file.extension.toUpperCase()} ·{' '}
                                {formatBytes(file.sizeBytes)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setViewingFile(file)}
                              className="liquid-glass rounded-full px-3 py-1 text-xs text-white inline-flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5 text-sky-300" />
                              <span>View</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Saved Research Links */}
                  <div className="space-y-4">
                    <h3 className="text-sm uppercase tracking-widest text-white/55 inline-flex items-center gap-2">
                      <Link2 className="w-4 h-4 text-sky-300" />
                      <span>
                        Saved Research Links ({activeProject.links.length})
                      </span>
                    </h3>

                    <form
                      onSubmit={handleAddLink}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
                    >
                      <input
                        type="text"
                        required
                        value={linkTitle}
                        onChange={(e) => setLinkTitle(e.target.value)}
                        placeholder="Paper or resource title"
                        className="sm:col-span-4 rounded-xl bg-black/70 border border-white/15 px-3.5 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                      />
                      <input
                        type="url"
                        required
                        value={linkUrl}
                        onChange={(e) => setLinkUrl(e.target.value)}
                        placeholder="https://doi.org/... or official URL"
                        className="sm:col-span-4 rounded-xl bg-black/70 border border-white/15 px-3.5 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                      />
                      <select
                        value={linkSource}
                        onChange={(e) => setLinkSource(e.target.value)}
                        className="sm:col-span-2 rounded-xl bg-black/80 border border-white/15 px-2.5 py-2 text-xs text-white"
                      >
                        <option>IEEE Xplore</option>
                        <option>Google Scholar</option>
                        <option>arXiv</option>
                        <option>Crossref</option>
                        <option>PubMed</option>
                        <option>Semantic Scholar</option>
                        <option>Web</option>
                      </select>
                      <button
                        type="submit"
                        className="sm:col-span-2 bg-white text-black rounded-xl px-3 py-2 text-xs font-medium hover:bg-white/90"
                      >
                        Save Link
                      </button>
                    </form>

                    {activeProject.links.length > 0 && (
                      <div className="space-y-2">
                        {activeProject.links.map((link) => (
                          <div
                            key={link.id}
                            className="rounded-2xl bg-black/45 border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <a
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-sky-200 hover:text-white inline-flex items-center gap-1.5 truncate max-w-full"
                              >
                                <span className="truncate">{link.title}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                              <p className="text-[11px] text-white/40 truncate">
                                {link.source} · {link.url}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  const { project } =
                                    await projectsApi.toggleLinkBookmark(
                                      activeProject.id,
                                      link.id,
                                      !link.isBookmarked
                                    );
                                  setProjects((prev) =>
                                    prev.map((p) =>
                                      p.id === project.id ? project : p
                                    )
                                  );
                                }}
                                aria-label="Bookmark link"
                                className={`p-1.5 rounded-full ${
                                  link.isBookmarked
                                    ? 'text-sky-300 bg-sky-500/15'
                                    : 'text-white/45 hover:text-white'
                                }`}
                              >
                                <Bookmark className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const { project } =
                                    await projectsApi.removeLink(
                                      activeProject.id,
                                      link.id
                                    );
                                  if (project) {
                                    setProjects((prev) =>
                                      prev.map((p) =>
                                        p.id === project.id ? project : p
                                      )
                                    );
                                  }
                                }}
                                aria-label="Remove link"
                                className="p-1.5 rounded-full text-white/45 hover:text-rose-300"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Connected Notes */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm uppercase tracking-widest text-white/55 inline-flex items-center gap-2">
                        <NotebookPen className="w-4 h-4 text-sky-300" />
                        <span>Project Notes ({activeProjectNotes.length})</span>
                      </h3>
                      <Link
                        to="/notes"
                        className="text-xs text-sky-300 hover:underline"
                      >
                        Open Rich Editor →
                      </Link>
                    </div>

                    <form onSubmit={handleAddQuickNote} className="space-y-2.5">
                      <input
                        type="text"
                        required
                        value={quickNoteTitle}
                        onChange={(e) => setQuickNoteTitle(e.target.value)}
                        placeholder="Quick note heading..."
                        className="w-full rounded-xl bg-black/70 border border-white/15 px-3.5 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={quickNoteText}
                          onChange={(e) => setQuickNoteText(e.target.value)}
                          placeholder="Key takeaway or observation..."
                          className="flex-1 rounded-xl bg-black/70 border border-white/15 px-3.5 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                        />
                        <button
                          type="submit"
                          className="bg-white text-black rounded-xl px-4 py-2 text-xs font-medium hover:bg-white/90 shrink-0"
                        >
                          Add Note
                        </button>
                      </div>
                    </form>

                    {activeProjectNotes.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeProjectNotes.map((note) => (
                          <Link
                            key={note.id}
                            to="/notes"
                            className="rounded-2xl bg-black/45 border border-white/10 hover:border-white/25 p-4 transition-colors"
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
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <DocumentViewerModal
        file={viewingFile}
        onClose={() => setViewingFile(null)}
      />

      {confirmDeleteId && (
        <div
          onClick={() => setConfirmDeleteId(null)}
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md liquid-glass rounded-3xl p-6 bg-[#070b14] border border-white/15 space-y-4"
          >
            <h3 className="text-lg text-white font-medium">
              Delete this research project?
            </h3>
            <p className="text-sm text-white/60">
              Saved links inside this project will be removed. Your uploaded
              files and notes remain safely in your library.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="liquid-glass rounded-full px-5 py-2 text-xs text-white/80"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteProject()}
                className="bg-rose-500 text-white rounded-full px-5 py-2 text-xs font-medium hover:bg-rose-400"
              >
                Delete Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
