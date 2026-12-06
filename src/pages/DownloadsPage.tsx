import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Loader2,
  NotebookPen,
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
import { BlurReveal } from '../components/motion/BlurReveal';
import { usePageMeta } from '../hooks/usePageMeta';

function toCsvCell(val: unknown): string {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export default function DownloadsPage() {
  usePageMeta(
    'Downloads & Export Center — AxiomMap',
    'Download original uploaded files, export research collections, notes, and workspace reports in CSV, JSON, TXT, or printable PDF.'
  );

  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [notes, setNotes] = useState<WorkspaceNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([filesApi.list(), projectsApi.list(), notesApi.list()])
      .then(([f, p, n]) => {
        setFiles(f.files);
        setProjects(p.projects);
        setNotes(n.notes);
      })
      .finally(() => setLoading(false));
  }, []);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 4000);
  };

  const exportProjectsJson = () => {
    triggerBlobDownload(
      JSON.stringify({ exportedAt: new Date().toISOString(), projects }, null, 2),
      'axiommap-research-collections.json',
      'application/json'
    );
    notify('Exported research collections as JSON.');
  };

  const exportProjectsCsv = () => {
    const header = ['Project Title', 'Topic', 'Description', 'Files', 'Notes', 'Saved Links', 'Updated At'];
    const rows = projects.map((p) => [
      p.title,
      p.topic,
      p.description,
      p.fileCount,
      p.noteCount,
      p.links.length,
      p.updatedAt,
    ]);
    const csv = [header, ...rows].map((r) => r.map(toCsvCell).join(',')).join('\n');
    triggerBlobDownload(csv, 'axiommap-research-collections.csv', 'text/csv;charset=utf-8');
    notify('Exported research collections as CSV.');
  };

  const exportNotesJson = () => {
    triggerBlobDownload(
      JSON.stringify({ exportedAt: new Date().toISOString(), notes }, null, 2),
      'axiommap-notes.json',
      'application/json'
    );
    notify('Exported all notes as JSON.');
  };

  const exportNotesTxt = () => {
    const combined = notes
      .map(
        (n) =>
          `# ${n.title}\nUpdated: ${new Date(n.updatedAt).toLocaleString()}\n\n${n.contentText}\n\n---\n`
      )
      .join('\n');
    triggerBlobDownload(
      combined || 'No notes available to export.',
      'axiommap-notes-bundle.txt',
      'text/plain;charset=utf-8'
    );
    notify('Exported all notes as TXT.');
  };

  const exportFullReportMarkdown = () => {
    const md = [
      `# AxiomMap Research Workspace Report`,
      `Generated: ${new Date().toLocaleString()}`,
      ``,
      `## Summary`,
      `- Uploaded Documents: ${files.length}`,
      `- Research Projects: ${projects.length}`,
      `- Notes: ${notes.length}`,
      ``,
      `## Research Projects`,
      ...projects.map(
        (p) =>
          `### ${p.title} (${p.topic})\n${p.description || 'No description'}\n- Links: ${p.links
            .map((l) => `[${l.title}](${l.url})`)
            .join(', ') || 'None'}\n`
      ),
      ``,
      `## Notes`,
      ...notes.map((n) => `### ${n.title}\n${n.contentText}\n`),
    ].join('\n');
    triggerBlobDownload(md, 'axiommap-workspace-report.md', 'text/markdown;charset=utf-8');
    notify('Downloaded generated workspace report (Markdown).');
  };

  return (
    <div className="bg-black text-white pt-28 sm:pt-32 pb-24 px-6">
      <div className="max-w-7xl mx-auto space-y-10">
        <BlurReveal>
          <p className="text-sky-300/80 text-xs uppercase tracking-widest mb-3">
            Download &amp; Export Center
          </p>
          <h1
            className="text-4xl sm:text-6xl text-white tracking-tight"
            style={{ fontFamily: "'Instrument Serif', serif" }}
          >
            Downloads &amp; <em className="italic text-white/65">Exports</em>
          </h1>
          <p className="text-white/55 text-sm sm:text-base mt-2 max-w-2xl">
            Download original uploaded files in their exact original formats, or
            export your notes, research collections, and generated workspace
            reports as CSV, JSON, TXT, or Markdown.
          </p>
        </BlurReveal>

        {feedback && (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {loading ? (
          <div className="liquid-glass rounded-3xl p-14 flex items-center justify-center gap-3 text-white/60">
            <Loader2 className="w-5 h-5 animate-spin text-sky-300" />
            <span className="text-sm">Preparing export center...</span>
          </div>
        ) : (
          <>
            {/* Export Bundles */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="liquid-glass rounded-3xl p-6 bg-white/[0.015] flex flex-col justify-between space-y-6">
                <div>
                  <FolderKanban className="w-6 h-6 text-sky-300 mb-4" />
                  <h2 className="text-xl text-white font-medium mb-1">
                    Research Collections
                  </h2>
                  <p className="text-xs text-white/55 leading-relaxed">
                    Export all {projects.length} projects, descriptions, topics,
                    and saved research links.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportProjectsJson}
                    className="bg-white text-black rounded-full px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={exportProjectsCsv}
                    className="liquid-glass rounded-full px-4 py-2 text-xs text-white inline-flex items-center gap-1.5"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-sky-300" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              <div className="liquid-glass rounded-3xl p-6 bg-white/[0.015] flex flex-col justify-between space-y-6">
                <div>
                  <NotebookPen className="w-6 h-6 text-sky-300 mb-4" />
                  <h2 className="text-xl text-white font-medium mb-1">
                    Notes Archive
                  </h2>
                  <p className="text-xs text-white/55 leading-relaxed">
                    Export all {notes.length} workspace notes as plain text or
                    structured JSON.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportNotesTxt}
                    className="bg-white text-black rounded-full px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Export TXT</span>
                  </button>
                  <button
                    type="button"
                    onClick={exportNotesJson}
                    className="liquid-glass rounded-full px-4 py-2 text-xs text-white inline-flex items-center gap-1.5"
                  >
                    <FileJson className="w-3.5 h-3.5 text-sky-300" />
                    <span>Export JSON</span>
                  </button>
                </div>
              </div>

              <div className="liquid-glass rounded-3xl p-6 bg-white/[0.015] flex flex-col justify-between space-y-6">
                <div>
                  <Download className="w-6 h-6 text-sky-300 mb-4" />
                  <h2 className="text-xl text-white font-medium mb-1">
                    Generated Workspace Report
                  </h2>
                  <p className="text-xs text-white/55 leading-relaxed">
                    Download a consolidated Markdown report covering your
                    projects, links, files, and notes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportFullReportMarkdown}
                  className="bg-white text-black rounded-full px-5 py-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 w-fit"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Report (.md)</span>
                </button>
              </div>
            </div>

            {/* Download-Ready Original Uploaded Files */}
            <div className="liquid-glass rounded-3xl p-6 sm:p-8 bg-white/[0.015] space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl text-white font-medium">
                    Original Uploaded Files ({files.length})
                  </h2>
                  <p className="text-xs text-white/50 mt-0.5">
                    Every file downloads with its original format and filename
                    preserved.
                  </p>
                </div>
              </div>

              {files.length === 0 ? (
                <p className="text-sm text-white/50 py-6 text-center">
                  No uploaded files yet. Upload documents in My Files to see
                  them here.
                </p>
              ) : (
                <div className="divide-y divide-white/10">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm text-white font-medium truncate">
                          {file.name}
                        </p>
                        <p className="text-xs text-white/45">
                          .{file.extension.toUpperCase()} ·{' '}
                          {formatBytes(file.sizeBytes)} · Uploaded{' '}
                          {new Date(file.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <a
                        href={filesApi.getDownloadUrl(file.id)}
                        download={file.name}
                        onClick={() => notify(`Downloading ${file.name}...`)}
                        className="liquid-glass rounded-full px-4 py-2 text-xs text-white hover:bg-white hover:text-black transition-colors inline-flex items-center gap-1.5 w-fit shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Original</span>
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
