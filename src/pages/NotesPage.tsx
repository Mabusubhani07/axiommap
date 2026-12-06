import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  Check,
  Download,
  Folder,
  FolderPlus,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  NotebookPen,
  Plus,
  Printer,
  Quote,
  Search,
  Trash2,
  Underline,
} from 'lucide-react';
import {
  foldersApi,
  notesApi,
  projectsApi,
  triggerBlobDownload,
  type ResearchProject,
  type WorkspaceFolder,
  type WorkspaceNote,
} from '../services/platformApi';
import { BlurReveal } from '../components/motion/BlurReveal';
import { usePageMeta } from '../hooks/usePageMeta';

export default function NotesPage() {
  usePageMeta(
    'Notes — AxiomMap',
    'Create, format, autosave, search, organize into folders, link to projects, and export research notes as TXT or PDF.'
  );

  const [notes, setNotes] = useState<WorkspaceNote[]>([]);
  const [folders, setFolders] = useState<WorkspaceFolder[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeFolderId, setActiveFolderId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');

  // Active editor draft + autosave state
  const [draftTitle, setDraftTitle] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [noteRes, folderRes, projectRes] = await Promise.all([
        notesApi.list(),
        foldersApi.list('notes'),
        projectsApi.list(),
      ]);
      setNotes(noteRes.notes);
      setFolders(folderRes.folders);
      setProjects(projectRes.projects);
      if (noteRes.notes[0]) {
        setSelectedNoteId(noteRes.notes[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId]
  );

  // Sync editor DOM when switching selected note
  useEffect(() => {
    if (!activeNote) {
      setDraftTitle('');
      if (editorRef.current) editorRef.current.innerHTML = '';
      return;
    }
    setDraftTitle(activeNote.title);
    if (editorRef.current && editorRef.current.innerHTML !== activeNote.contentHtml) {
      editorRef.current.innerHTML = activeNote.contentHtml || '';
    }
    setSaveStatus('idle');
  }, [activeNote?.id]);

  const scheduleAutosave = (
    noteId: string,
    title: string,
    html: string,
    text: string
  ) => {
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    setSaveStatus('saving');
    autosaveTimerRef.current = window.setTimeout(async () => {
      try {
        const { note: updated } = await notesApi.update(noteId, {
          title,
          contentHtml: html,
          contentText: text,
        });
        setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
        setSaveStatus('saved');
      } catch {
        setSaveStatus('idle');
      }
    }, 550);
  };

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, []);

  const handleCreateNote = async () => {
    try {
      const folderId =
        activeFolderId !== 'all' && activeFolderId !== 'unfiled'
          ? activeFolderId
          : null;
      const { note } = await notesApi.create({
        title: 'Untitled Research Note',
        contentHtml: '<p>Start writing your research notes here...</p>',
        contentText: 'Start writing your research notes here...',
        folderId,
      });
      setNotes((prev) => [note, ...prev]);
      setSelectedNoteId(note.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create note.');
    }
  };

  const handleCreateFolder = async () => {
    const clean = newFolderName.trim();
    if (!clean) return;
    try {
      const { folder } = await foldersApi.create(clean, 'notes');
      setFolders((prev) =>
        [...prev, folder].sort((a, b) => a.name.localeCompare(b.name))
      );
      setNewFolderName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create folder.');
    }
  };

  const execFormat = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (activeNote && editorRef.current) {
      scheduleAutosave(
        activeNote.id,
        draftTitle,
        editorRef.current.innerHTML,
        editorRef.current.innerText
      );
    }
  };

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL (https://...)');
    if (url && /^https?:\/\//i.test(url.trim())) {
      execFormat('createLink', url.trim());
    }
  };

  const handleExportTxt = () => {
    if (!activeNote) return;
    const text = `${draftTitle}\n${'='.repeat(draftTitle.length)}\n\n${
      editorRef.current?.innerText ?? activeNote.contentText
    }`;
    const safe = draftTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    triggerBlobDownload(text, `${safe || 'note'}.txt`, 'text/plain;charset=utf-8');
  };

  const handleExportPrintablePdf = () => {
    if (!activeNote) return;
    const html = editorRef.current?.innerHTML ?? activeNote.contentHtml;
    const printWin = window.open('', '_blank', 'width=840,height=920');
    if (!printWin) return;
    printWin.document.write(`<!doctype html>
<html>
<head>
  <title>${draftTitle.replace(/</g, '&lt;')}</title>
  <style>
    body { font-family: Georgia, serif; max-width: 720px; margin: 48px auto; color: #111; line-height: 1.65; }
    h1 { font-size: 28px; border-bottom: 1px solid #ddd; padding-bottom: 12px; }
    blockquote { border-left: 3px solid #2563eb; margin-left: 0; padding-left: 16px; color: #444; }
    a { color: #2563eb; }
    .meta { font-family: system-ui, sans-serif; font-size: 12px; color: #666; margin-bottom: 24px; }
  </style>
</head>
<body>
  <h1>${draftTitle.replace(/</g, '&lt;')}</h1>
  <div class="meta">Exported from AxiomMap · ${new Date().toLocaleString()}</div>
  <div>${html}</div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
    printWin.document.close();
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await notesApi.remove(confirmDeleteId);
      const remaining = notes.filter((n) => n.id !== confirmDeleteId);
      setNotes(remaining);
      setSelectedNoteId(remaining[0]?.id ?? null);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete note.');
    }
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (activeFolderId === 'unfiled' && n.folderId !== null) return false;
      if (
        activeFolderId !== 'all' &&
        activeFolderId !== 'unfiled' &&
        n.folderId !== activeFolderId
      ) {
        return false;
      }
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.contentText.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [notes, activeFolderId, searchQuery]);

  return (
    <div className="bg-black text-white pt-28 sm:pt-32 pb-24 px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        <BlurReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-sky-300/80 text-xs uppercase tracking-widest mb-3">
              Knowledge Organization
            </p>
            <h1
              className="text-4xl sm:text-6xl text-white tracking-tight"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Research <em className="italic text-white/65">Notes</em>
            </h1>
            <p className="text-white/55 text-sm sm:text-base mt-2 max-w-2xl">
              Write rich formatted notes with automatic cloud persistence,
              folder organization, project linking, and TXT / PDF export.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleCreateNote()}
            className="bg-white text-black rounded-full px-6 py-2.5 text-xs sm:text-sm font-medium hover:bg-white/90 transition-colors inline-flex items-center gap-2 w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>New Note</span>
          </button>
        </BlurReveal>

        {error && (
          <div className="rounded-2xl bg-rose-500/10 border border-rose-400/30 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="liquid-glass rounded-3xl p-14 flex items-center justify-center gap-3 text-white/60">
            <Loader2 className="w-5 h-5 animate-spin text-sky-300" />
            <span className="text-sm">Loading notes...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Folders + Notes List Sidebar */}
            <aside className="lg:col-span-4 space-y-4">
              {/* Folders Box */}
              <div className="liquid-glass rounded-3xl p-4 bg-white/[0.015] space-y-3">
                <div className="flex items-center justify-between text-xs uppercase tracking-widest text-white/45">
                  <span>Note Folders</span>
                  <Folder className="w-3.5 h-3.5 text-sky-300" />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveFolderId('all')}
                    className={`px-3 py-1 rounded-full text-xs ${
                      activeFolderId === 'all'
                        ? 'bg-sky-500/20 text-white border border-sky-400/40'
                        : 'bg-white/[0.04] text-white/65 hover:text-white'
                    }`}
                  >
                    All ({notes.length})
                  </button>
                  {folders.map((folder) => (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setActiveFolderId(folder.id)}
                      className={`px-3 py-1 rounded-full text-xs ${
                        activeFolderId === folder.id
                          ? 'bg-sky-500/20 text-white border border-sky-400/40'
                          : 'bg-white/[0.04] text-white/65 hover:text-white'
                      }`}
                    >
                      {folder.name}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleCreateFolder();
                    }}
                    placeholder="New folder..."
                    className="flex-1 min-w-0 rounded-xl bg-black/70 border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-white/35 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCreateFolder()}
                    aria-label="Create notes folder"
                    className="liquid-glass rounded-xl p-2 text-sky-300"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Search Notes */}
              <div className="relative">
                <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notes..."
                  className="w-full rounded-full bg-white/[0.03] border border-white/15 pl-10 pr-4 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                />
              </div>

              {/* Notes List */}
              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {filteredNotes.length === 0 ? (
                  <div className="liquid-glass rounded-3xl p-8 text-center space-y-2">
                    <NotebookPen className="w-6 h-6 text-white/25 mx-auto" />
                    <p className="text-xs text-white/60">
                      No notes yet. Click “New Note” to begin writing.
                    </p>
                  </div>
                ) : (
                  filteredNotes.map((note) => {
                    const isSelected = note.id === selectedNoteId;
                    return (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() => setSelectedNoteId(note.id)}
                        className={`w-full text-left rounded-2xl p-4 transition-all border ${
                          isSelected
                            ? 'bg-sky-500/15 border-sky-400/45 text-white'
                            : 'liquid-glass border-white/10 bg-white/[0.015] text-white/80 hover:bg-white/[0.03]'
                        }`}
                      >
                        <p className="text-sm font-medium truncate">
                          {note.title}
                        </p>
                        <p className="text-xs text-white/50 line-clamp-2 mt-1">
                          {note.contentText || 'Empty note'}
                        </p>
                        <p className="text-[10px] text-white/35 mt-2">
                          Updated {new Date(note.updatedAt).toLocaleDateString()}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Rich-Text Editor */}
            <div className="lg:col-span-8">
              {!activeNote ? (
                <div className="liquid-glass rounded-3xl p-14 text-center bg-white/[0.015] space-y-4">
                  <NotebookPen className="w-8 h-8 text-white/25 mx-auto" />
                  <p className="text-sm text-white/70">
                    Select a note or create a new one to open the rich-text
                    editor.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCreateNote()}
                    className="bg-white text-black rounded-full px-6 py-2 text-xs font-medium"
                  >
                    Create First Note
                  </button>
                </div>
              ) : (
                <div className="liquid-glass rounded-3xl p-5 sm:p-7 bg-[#050811]/90 border border-white/10 space-y-5">
                  {/* Title + Autosave Indicator + Export Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftTitle(val);
                        scheduleAutosave(
                          activeNote.id,
                          val,
                          editorRef.current?.innerHTML ?? activeNote.contentHtml,
                          editorRef.current?.innerText ?? activeNote.contentText
                        );
                      }}
                      placeholder="Note title..."
                      className="text-xl sm:text-2xl text-white font-medium bg-transparent focus:outline-none flex-1 min-w-0"
                    />

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className="text-[11px] text-white/45 inline-flex items-center gap-1 mr-1">
                        {saveStatus === 'saving' ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin text-sky-300" />
                            <span>Saving...</span>
                          </>
                        ) : saveStatus === 'saved' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-300" />
                            <span>Autosaved</span>
                          </>
                        ) : (
                          <span>Autosave on</span>
                        )}
                      </span>

                      <button
                        type="button"
                        onClick={handleExportTxt}
                        className="liquid-glass rounded-full px-3 py-1.5 text-xs text-white/80 hover:text-white inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-sky-300" />
                        <span>TXT</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleExportPrintablePdf}
                        className="liquid-glass rounded-full px-3 py-1.5 text-xs text-white/80 hover:text-white inline-flex items-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5 text-sky-300" />
                        <span>PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeNote.id)}
                        aria-label="Delete note"
                        className="liquid-glass rounded-full p-2 text-white/55 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Folder & Project Connections */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      aria-label="Note folder"
                      value={activeNote.folderId ?? ''}
                      onChange={async (e) => {
                        const { note } = await notesApi.update(activeNote.id, {
                          folderId: e.target.value || null,
                        });
                        setNotes((prev) =>
                          prev.map((n) => (n.id === note.id ? note : n))
                        );
                      }}
                      className="rounded-full bg-black/75 border border-white/15 px-3.5 py-1.5 text-white/80"
                    >
                      <option value="">Folder: Unfiled</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          Folder: {f.name}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Connected research project"
                      value={activeNote.projectId ?? ''}
                      onChange={async (e) => {
                        const { note } = await notesApi.update(activeNote.id, {
                          projectId: e.target.value || null,
                        });
                        setNotes((prev) =>
                          prev.map((n) => (n.id === note.id ? note : n))
                        );
                      }}
                      className="rounded-full bg-black/75 border border-white/15 px-3.5 py-1.5 text-white/80"
                    >
                      <option value="">Project: None</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          Project: {p.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Rich-Text Formatting Toolbar */}
                  <div className="flex flex-wrap items-center gap-1 p-2 rounded-2xl bg-white/[0.03] border border-white/10">
                    <button
                      type="button"
                      onClick={() => execFormat('formatBlock', '<h2>')}
                      title="Heading"
                      className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10"
                    >
                      <Heading2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execFormat('bold')}
                      title="Bold"
                      className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10"
                    >
                      <Bold className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execFormat('italic')}
                      title="Italic"
                      className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10"
                    >
                      <Italic className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execFormat('underline')}
                      title="Underline"
                      className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10"
                    >
                      <Underline className="w-4 h-4" />
                    </button>
                    <div className="w-px h-5 bg-white/15 mx-1" />
                    <button
                      type="button"
                      onClick={() => execFormat('insertUnorderedList')}
                      title="Bullet list"
                      className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10"
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execFormat('insertOrderedList')}
                      title="Numbered list"
                      className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10"
                    >
                      <ListOrdered className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execFormat('formatBlock', '<blockquote>')}
                      title="Quote"
                      className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10"
                    >
                      <Quote className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleInsertLink}
                      title="Insert link"
                      className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10"
                    >
                      <LinkIcon className="w-4 h-4" />
                    </button>
                  </div>

                  {/* ContentEditable Rich Surface */}
                  <div
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={() => {
                      if (!editorRef.current) return;
                      scheduleAutosave(
                        activeNote.id,
                        draftTitle,
                        editorRef.current.innerHTML,
                        editorRef.current.innerText
                      );
                    }}
                    className="min-h-[340px] rounded-2xl bg-black/60 border border-white/10 p-5 text-sm sm:text-base text-white/85 leading-relaxed focus:outline-none focus:border-sky-400/50 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-white [&_h2]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-2 [&_blockquote]:border-sky-400 [&_blockquote]:pl-4 [&_blockquote]:text-white/65 [&_a]:text-sky-300 [&_a]:underline"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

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
              Delete this note permanently?
            </h3>
            <p className="text-sm text-white/60">
              This action cannot be undone.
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
                onClick={() => void handleConfirmDelete()}
                className="bg-rose-500 text-white rounded-full px-5 py-2 text-xs font-medium hover:bg-rose-400"
              >
                Delete Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
