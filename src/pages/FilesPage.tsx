import {
  type DragEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderPlus,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  filesApi,
  foldersApi,
  formatBytes,
  projectsApi,
  type ResearchProject,
  type WorkspaceFile,
  type WorkspaceFolder,
} from '../services/platformApi';
import { DocumentViewerModal } from '../components/files/DocumentViewerModal';
import { BlurReveal } from '../components/motion/BlurReveal';
import { usePageMeta } from '../hooks/usePageMeta';

const ACCEPTED_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.xls',
  '.xlsx',
  '.txt',
  '.csv',
  '.png',
  '.jpg',
  '.jpeg',
];

const MAX_SIZE_BYTES = 25 * 1024 * 1024;

interface UploadJob {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

type SortKey = 'date' | 'name' | 'type' | 'size';

export default function FilesPage() {
  usePageMeta(
    'My Files — AxiomMap',
    'Upload, organize into folders, preview PDFs and documents, rename, search, and download your private research files.'
  );

  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [folders, setFolders] = useState<WorkspaceFolder[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [storageUsed, setStorageUsed] = useState(0);
  const [storageQuota, setStorageQuota] = useState(500 * 1024 * 1024);
  const [maxFileSizeBytes, setMaxFileSizeBytes] = useState(MAX_SIZE_BYTES);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  // Filters & sorting
  const [activeFolderId, setActiveFolderId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('date');

  // Upload state
  const [isDragging, setIsDragging] = useState(false);
  const [uploadJobs, setUploadJobs] = useState<UploadJob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Folder creation
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  // Rename / Delete / Viewer modals
  const [viewingFile, setViewingFile] = useState<WorkspaceFile | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteFile, setConfirmDeleteFile] =
    useState<WorkspaceFile | null>(null);

  const loadWorkspaceFiles = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    try {
      const [fileRes, folderRes, projectRes] = await Promise.all([
        filesApi.list(),
        foldersApi.list('files'),
        projectsApi.list(),
      ]);
      setFiles(fileRes.files);
      setStorageUsed(fileRes.storageUsedBytes);
      setStorageQuota(fileRes.storageQuotaBytes);
      if (fileRes.maxFileSizeBytes) {
        setMaxFileSizeBytes(fileRes.maxFileSizeBytes);
      }
      setFolders(folderRes.folders);
      setProjects(projectRes.projects);
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Unable to load files.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceFiles();
  }, [loadWorkspaceFiles]);

  const handleUploadFiles = async (selected: FileList | File[]) => {
    const fileArray = Array.from(selected);
    if (fileArray.length === 0) return;

    const targetFolder =
      activeFolderId !== 'all' && activeFolderId !== 'unfiled'
        ? activeFolderId
        : null;

    for (const file of fileArray) {
      const jobId = crypto.randomUUID();
      const ext = '.' + (file.name.split('.').pop()?.toLowerCase() ?? '');

      if (!ACCEPTED_EXTENSIONS.includes(ext)) {
        setUploadJobs((prev) => [
          {
            id: jobId,
            name: file.name,
            progress: 0,
            status: 'error',
            error: `Unsupported format (${ext}). Allowed: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, CSV, PNG, JPG.`,
          },
          ...prev,
        ]);
        continue;
      }

      if (file.size > maxFileSizeBytes) {
        setUploadJobs((prev) => [
          {
            id: jobId,
            name: file.name,
            progress: 0,
            status: 'error',
            error: `Exceeds the ${formatBytes(maxFileSizeBytes)} per-file size limit.`,
          },
          ...prev,
        ]);
        continue;
      }

      setUploadJobs((prev) => [
        { id: jobId, name: file.name, progress: 0, status: 'uploading' },
        ...prev,
      ]);

      try {
        const uploaded = await filesApi.uploadWithProgress(file, {
          folderId: targetFolder,
          onProgress: (percent) => {
            setUploadJobs((prev) =>
              prev.map((j) => (j.id === jobId ? { ...j, progress: percent } : j))
            );
          },
        });

        setUploadJobs((prev) =>
          prev.map((j) =>
            j.id === jobId ? { ...j, progress: 100, status: 'done' } : j
          )
        );
        setFiles((prev) => [uploaded, ...prev]);
        setStorageUsed((prev) => prev + uploaded.sizeBytes);
      } catch (err) {
        setUploadJobs((prev) =>
          prev.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  status: 'error',
                  error:
                    err instanceof Error ? err.message : 'Upload failed.',
                }
              : j
          )
        );
      }
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files?.length) {
      void handleUploadFiles(event.dataTransfer.files);
    }
  };

  const handleCreateFolder = async () => {
    const clean = newFolderName.trim();
    if (!clean) return;
    setCreatingFolder(true);
    try {
      const { folder } = await foldersApi.create(clean, 'files');
      setFolders((prev) =>
        [...prev, folder].sort((a, b) => a.name.localeCompare(b.name))
      );
      setNewFolderName('');
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not create folder.'
      );
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    try {
      await foldersApi.remove(folderId);
      setFolders((prev) => prev.filter((f) => f.id !== folderId));
      setFiles((prev) =>
        prev.map((f) => (f.folderId === folderId ? { ...f, folderId: null } : f))
      );
      if (activeFolderId === folderId) setActiveFolderId('all');
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not delete folder.'
      );
    }
  };

  const handleRenameSubmit = async (fileId: string) => {
    if (!renameDraft.trim()) {
      setRenamingId(null);
      return;
    }
    try {
      const { file: updated } = await filesApi.update(fileId, {
        name: renameDraft.trim(),
      });
      setFiles((prev) => prev.map((f) => (f.id === fileId ? updated : f)));
      setRenamingId(null);
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not rename file.'
      );
    }
  };

  const handleMoveFolder = async (fileId: string, folderId: string | null) => {
    try {
      const { file: updated } = await filesApi.update(fileId, { folderId });
      setFiles((prev) => prev.map((f) => (f.id === fileId ? updated : f)));
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not move file.'
      );
    }
  };

  const handleAssignProject = async (
    fileId: string,
    projectId: string | null
  ) => {
    try {
      const { file: updated } = await filesApi.update(fileId, { projectId });
      setFiles((prev) => prev.map((f) => (f.id === fileId ? updated : f)));
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not link project.'
      );
    }
  };

  const handleToggleBookmark = async (file: WorkspaceFile) => {
    try {
      const { file: updated } = await filesApi.update(file.id, {
        isBookmarked: !file.isBookmarked,
      });
      setFiles((prev) => prev.map((f) => (f.id === file.id ? updated : f)));
    } catch {
      // ignore
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteFile) return;
    try {
      await filesApi.remove(confirmDeleteFile.id);
      setFiles((prev) => prev.filter((f) => f.id !== confirmDeleteFile.id));
      setStorageUsed((prev) =>
        Math.max(0, prev - confirmDeleteFile.sizeBytes)
      );
      setConfirmDeleteFile(null);
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not delete file.'
      );
    }
  };

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = files.filter((f) => {
      if (activeFolderId === 'unfiled' && f.folderId !== null) return false;
      if (
        activeFolderId !== 'all' &&
        activeFolderId !== 'unfiled' &&
        f.folderId !== activeFolderId
      ) {
        return false;
      }
      if (q && !f.name.toLowerCase().includes(q)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'type') return a.extension.localeCompare(b.extension);
      if (sortBy === 'size') return b.sizeBytes - a.sizeBytes;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [files, activeFolderId, searchQuery, sortBy]);

  const storagePercent = Math.min(
    100,
    Math.round((storageUsed / Math.max(1, storageQuota)) * 100)
  );

  const renderFileIcon = (ext: string) => {
    if (['png', 'jpg', 'jpeg'].includes(ext))
      return <ImageIcon className="w-4 h-4 text-cyan-300" />;
    if (['csv', 'xls', 'xlsx'].includes(ext))
      return <FileSpreadsheet className="w-4 h-4 text-emerald-300" />;
    return <FileText className="w-4 h-4 text-sky-300" />;
  };

  return (
    <div className="bg-black text-white pt-28 sm:pt-32 pb-24 px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <BlurReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-sky-300/80 text-xs uppercase tracking-widest mb-3">
              Private File Storage
            </p>
            <h1
              className="text-4xl sm:text-6xl text-white tracking-tight"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              My <em className="italic text-white/65">Files</em>
            </h1>
            <p className="text-white/55 text-sm sm:text-base mt-2 max-w-2xl">
              Upload research papers, datasets, slides, and images. Organize
              into folders, preview supported documents natively, and download
              original files anytime.
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-4 bg-white/[0.02] min-w-[230px]">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-white/55">Storage Used</span>
              <span className="text-white font-medium">
                {formatBytes(storageUsed)} / {formatBytes(storageQuota)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-300 transition-all"
                style={{ width: `${Math.max(storageUsed > 0 ? 2 : 0, storagePercent)}%` }}
              />
            </div>
          </div>
        </BlurReveal>

        {/* Drag-and-Drop Upload Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-3xl border-2 border-dashed p-7 sm:p-10 text-center transition-all ${
            isDragging
              ? 'border-sky-400 bg-sky-500/10'
              : 'border-white/15 bg-white/[0.015] hover:border-white/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS.join(',')}
            onChange={(e) => {
              if (e.target.files) {
                void handleUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
            className="hidden"
          />

          <div className="w-12 h-12 rounded-2xl liquid-glass text-sky-300 flex items-center justify-center mx-auto mb-4">
            <UploadCloud className="w-6 h-6" />
          </div>
          <h2 className="text-lg text-white font-medium">
            Drag &amp; drop files here, or browse your device
          </h2>
          <p className="text-xs sm:text-sm text-white/50 mt-1.5 max-w-xl mx-auto">
            Supports PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, CSV, PNG, and
            JPG · Multiple files supported · Up to {formatBytes(maxFileSizeBytes)} per file
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-5 bg-white text-black rounded-full px-6 py-2.5 text-xs sm:text-sm font-medium hover:bg-white/90 transition-colors"
          >
            Select Files to Upload
          </button>
        </div>

        {/* Upload Progress Queue */}
        {uploadJobs.length > 0 && (
          <div className="liquid-glass rounded-3xl p-5 bg-white/[0.02] space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-widest text-white/50">
                Upload Activity
              </p>
              <button
                type="button"
                onClick={() => setUploadJobs([])}
                className="text-xs text-white/45 hover:text-white"
              >
                Clear
              </button>
            </div>
            <div className="space-y-2.5">
              {uploadJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-2xl bg-black/50 border border-white/10 px-4 py-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-white truncate font-medium">
                      {job.name}
                    </span>
                    <span
                      className={
                        job.status === 'error'
                          ? 'text-rose-300'
                          : job.status === 'done'
                            ? 'text-emerald-300'
                            : 'text-sky-300'
                      }
                    >
                      {job.status === 'error'
                        ? 'Failed'
                        : job.status === 'done'
                          ? 'Uploaded'
                          : `${job.progress}%`}
                    </span>
                  </div>
                  {job.status === 'error' ? (
                    <p className="text-[11px] text-rose-300/90">{job.error}</p>
                  ) : (
                    <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-all"
                        style={{ width: `${job.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {pageError && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-500/10 border border-rose-400/30 px-4 py-3 text-xs text-rose-200 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{pageError}</span>
          </div>
        )}

        {/* Folders + File List Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Folders Sidebar */}
          <aside className="lg:col-span-3 liquid-glass rounded-3xl p-5 bg-white/[0.015] space-y-5 h-fit">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-white/45">
                Folders
              </span>
              <Folder className="w-4 h-4 text-sky-300" />
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveFolderId('all')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                  activeFolderId === 'all'
                    ? 'bg-sky-500/20 text-white border border-sky-400/35'
                    : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span>All Files</span>
                <span className="text-white/40">{files.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveFolderId('unfiled')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                  activeFolderId === 'unfiled'
                    ? 'bg-sky-500/20 text-white border border-sky-400/35'
                    : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span>Unfiled</span>
                <span className="text-white/40">
                  {files.filter((f) => !f.folderId).length}
                </span>
              </button>

              {folders.map((folder) => {
                const count = files.filter(
                  (f) => f.folderId === folder.id
                ).length;
                return (
                  <div
                    key={folder.id}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors group ${
                      activeFolderId === folder.id
                        ? 'bg-sky-500/20 text-white border border-sky-400/35'
                        : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveFolderId(folder.id)}
                      className="flex-1 text-left truncate"
                    >
                      {folder.name}
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-white/40">{count}</span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteFolder(folder.id)}
                        aria-label={`Delete folder ${folder.name}`}
                        className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-rose-300 transition-opacity"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleCreateFolder();
                  }}
                  placeholder="New folder name..."
                  className="flex-1 min-w-0 rounded-xl bg-black/70 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                />
                <button
                  type="button"
                  disabled={creatingFolder || !newFolderName.trim()}
                  onClick={() => void handleCreateFolder()}
                  aria-label="Create folder"
                  className="liquid-glass rounded-xl p-2 text-sky-300 hover:bg-white/10 disabled:opacity-40"
                >
                  <FolderPlus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </aside>

          {/* Main File Browser */}
          <div className="lg:col-span-9 space-y-4">
            {/* Search & Sort Controls */}
            <div className="liquid-glass rounded-2xl p-3.5 bg-white/[0.015] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search uploaded files by name..."
                  className="w-full rounded-full bg-black/70 border border-white/10 pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                />
              </div>

              <select
                aria-label="Sort files"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="rounded-full bg-black/80 border border-white/15 px-4 py-2 text-xs text-white focus:outline-none focus:border-sky-400/60"
              >
                <option value="date">Sort: Upload Date</option>
                <option value="name">Sort: Name (A–Z)</option>
                <option value="type">Sort: File Type</option>
                <option value="size">Sort: Size</option>
              </select>
            </div>

            {loading ? (
              <div className="liquid-glass rounded-3xl p-12 flex items-center justify-center gap-3 text-white/60">
                <Loader2 className="w-5 h-5 animate-spin text-sky-300" />
                <span className="text-sm">Loading your files...</span>
              </div>
            ) : filteredFiles.length === 0 ? (
              <div className="liquid-glass rounded-3xl p-12 text-center bg-white/[0.015] space-y-3">
                <FileText className="w-8 h-8 text-white/25 mx-auto" />
                <p className="text-white/80 text-sm sm:text-base font-medium">
                  {files.length === 0
                    ? 'No files uploaded yet'
                    : 'No files match your current folder or search'}
                </p>
                <p className="text-white/45 text-xs">
                  Drag and drop PDFs, documents, spreadsheets, or images above to
                  store them in your private AxiomMap library.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredFiles.map((file) => {
                  const isRenaming = renamingId === file.id;
                  return (
                    <div
                      key={file.id}
                      className="liquid-glass rounded-2xl p-4 bg-white/[0.015] hover:bg-white/[0.03] transition-colors flex flex-col gap-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="liquid-glass rounded-xl p-2.5 shrink-0">
                            {renderFileIcon(file.extension)}
                          </div>

                          <div className="min-w-0 flex-1">
                            {isRenaming ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={renameDraft}
                                  onChange={(e) =>
                                    setRenameDraft(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter')
                                      void handleRenameSubmit(file.id);
                                    if (e.key === 'Escape') setRenamingId(null);
                                  }}
                                  autoFocus
                                  className="rounded-xl bg-black border border-sky-400/50 px-3 py-1 text-xs sm:text-sm text-white w-full max-w-xs focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleRenameSubmit(file.id)
                                  }
                                  aria-label="Save new name"
                                  className="p-1.5 rounded-lg bg-sky-500/25 text-sky-200 hover:bg-sky-500/40"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRenamingId(null)}
                                  aria-label="Cancel rename"
                                  className="p-1.5 rounded-lg bg-white/5 text-white/60 hover:text-white"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setViewingFile(file)}
                                className="text-left text-sm sm:text-base text-white hover:text-sky-200 font-medium truncate block max-w-full transition-colors"
                              >
                                {file.name}
                              </button>
                            )}

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/45 mt-0.5">
                              <span className="uppercase">
                                {file.extension}
                              </span>
                              <span>· {formatBytes(file.sizeBytes)}</span>
                              <span>
                                · Uploaded{' '}
                                {new Date(file.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleToggleBookmark(file)}
                            aria-label="Bookmark file"
                            className={`liquid-glass rounded-full p-2 transition-colors ${
                              file.isBookmarked
                                ? 'text-sky-300 bg-sky-500/15'
                                : 'text-white/55 hover:text-white'
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setViewingFile(file)}
                            className="liquid-glass rounded-full px-3 py-1.5 text-xs text-white hover:bg-white/10 inline-flex items-center gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5 text-sky-300" />
                            <span>View</span>
                          </button>

                          <a
                            href={filesApi.getDownloadUrl(file.id)}
                            download={file.name}
                            className="liquid-glass rounded-full p-2 text-white/75 hover:text-white hover:bg-white/10"
                            aria-label={`Download ${file.name}`}
                            title="Download original file"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>

                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(file.id);
                              setRenameDraft(file.name);
                            }}
                            className="liquid-glass rounded-full p-2 text-white/70 hover:text-white hover:bg-white/10"
                            aria-label={`Rename ${file.name}`}
                            title="Rename file"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteFile(file)}
                            className="liquid-glass rounded-full p-2 text-white/60 hover:text-rose-300 hover:bg-rose-500/10"
                            aria-label={`Delete ${file.name}`}
                            title="Delete file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Folder & Project Assignment Selectors */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/5 text-[11px]">
                        <select
                          aria-label={`Folder for ${file.name}`}
                          value={file.folderId ?? ''}
                          onChange={(e) =>
                            void handleMoveFolder(
                              file.id,
                              e.target.value || null
                            )
                          }
                          className="rounded-full bg-black/70 border border-white/10 px-3 py-1 text-white/70 focus:outline-none focus:border-sky-400/50"
                        >
                          <option value="">Folder: Unfiled</option>
                          {folders.map((folder) => (
                            <option key={folder.id} value={folder.id}>
                              Folder: {folder.name}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={`Project for ${file.name}`}
                          value={file.projectId ?? ''}
                          onChange={(e) =>
                            void handleAssignProject(
                              file.id,
                              e.target.value || null
                            )
                          }
                          className="rounded-full bg-black/70 border border-white/10 px-3 py-1 text-white/70 focus:outline-none focus:border-sky-400/50"
                        >
                          <option value="">Project: None</option>
                          {projects.map((proj) => (
                            <option key={proj.id} value={proj.id}>
                              Project: {proj.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Integrated Document Viewer */}
      <DocumentViewerModal
        file={viewingFile}
        onClose={() => setViewingFile(null)}
      />

      {/* Delete Confirmation Modal */}
      {confirmDeleteFile && (
        <div
          onClick={() => setConfirmDeleteFile(null)}
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            className="w-full max-w-md liquid-glass rounded-3xl p-6 bg-[#070b14] border border-white/15 space-y-5"
          >
            <h3 className="text-lg text-white font-medium">
              Delete file permanently?
            </h3>
            <p className="text-sm text-white/60 leading-relaxed">
              Are you sure you want to delete{' '}
              <strong className="text-white">{confirmDeleteFile.name}</strong>?
              This removes the uploaded document from your private storage and
              cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteFile(null)}
                className="liquid-glass rounded-full px-5 py-2 text-xs text-white/80 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="bg-rose-500 text-white rounded-full px-5 py-2 text-xs font-medium hover:bg-rose-400 transition-colors"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
