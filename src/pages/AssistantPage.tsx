import { type FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  FileText,
  FolderKanban,
  KeyRound,
  Loader2,
  NotebookPen,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  aiApi,
  filesApi,
  notesApi,
  projectsApi,
  type AiStatus,
  type ResearchProject,
  type WorkspaceFile,
  type WorkspaceNote,
} from '../services/platformApi';
import { extractPdfTextFromUrl } from '../services/pdfTextExtractor';
import { BlurReveal } from '../components/motion/BlurReveal';
import { usePageMeta } from '../hooks/usePageMeta';

const AI_MODES = [
  { id: 'Ask Questions', label: 'Ask About Documents' },
  { id: 'Summarize Research Paper', label: 'Summarize Paper' },
  { id: 'Extract Key Points', label: 'Extract Key Points' },
  { id: 'Explain Difficult Concept', label: 'Explain Concept' },
  { id: 'Compare Documents', label: 'Compare Documents' },
  { id: 'Generate Research Notes', label: 'Generate Notes' },
  { id: 'Find Relevant Information', label: 'Search My Collection' },
];

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  savedAsNote?: boolean;
}

export default function AssistantPage() {
  usePageMeta(
    'AI Research Assistant — AxiomMap',
    'Server-secured AI Research Assistant for summarizing uploaded documents, comparing papers, explaining concepts, and generating research notes.'
  );

  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null);
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [notes, setNotes] = useState<WorkspaceNote[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [mode, setMode] = useState(AI_MODES[0].id);
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      aiApi.status(),
      filesApi.list(),
      projectsApi.list(),
      notesApi.list(),
    ])
      .then(([statusRes, fileRes, projRes, noteRes]) => {
        setAiStatus(statusRes);
        setFiles(fileRes.files);
        setProjects(projRes.projects);
        setNotes(noteRes.notes);
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to connect to AxiomMap server.'
        );
      })
      .finally(() => setLoadingInit(false));
  }, []);

  const toggleFile = (id: string) => {
    setSelectedFileIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleNote = (id: string) => {
    setSelectedNoteIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSend = async (event: FormEvent) => {
    event.preventDefault();
    const clean = prompt.trim();
    if (!clean || !aiStatus?.configured) return;

    setError(null);
    setSending(true);
    const userTurn: ChatTurn = {
      id: crypto.randomUUID(),
      role: 'user',
      content: clean,
    };
    setMessages((prev) => [...prev, userTurn]);
    setPrompt('');

    try {
      // Extract real text client-side for any selected PDF files
      const extractedContexts: Array<{ fileId: string; text: string }> = [];
      for (const fileId of selectedFileIds) {
        const f = files.find((item) => item.id === fileId);
        if (f && f.extension.toLowerCase() === 'pdf') {
          try {
            const text = await extractPdfTextFromUrl(
              filesApi.getInlineUrl(f.id),
              12
            );
            if (text) extractedContexts.push({ fileId: f.id, text });
          } catch {
            // Skip unreadable PDF silently
          }
        }
      }

      const res = await aiApi.chat({
        message: clean,
        mode,
        fileIds: selectedFileIds,
        noteIds: selectedNoteIds,
        projectId: selectedProjectId || null,
        extractedContexts,
        history: messages.map((m) => ({ role: m.role, content: m.content })),
      });

      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', content: res.reply },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'AI request failed.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSaveAsNote = async (turn: ChatTurn) => {
    try {
      await notesApi.create({
        title: `AI Research Note · ${mode}`,
        contentText: turn.content,
        contentHtml: `<p>${turn.content
          .replace(/</g, '&lt;')
          .replace(/\n/g, '<br/>')}</p>`,
        projectId: selectedProjectId || null,
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === turn.id ? { ...m, savedAsNote: true } : m))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save note.');
    }
  };

  return (
    <div className="bg-black text-white pt-28 sm:pt-32 pb-24 px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        <BlurReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-sky-300/80 text-xs uppercase tracking-widest mb-3">
              Server-Secured AI Integration
            </p>
            <h1
              className="text-4xl sm:text-6xl text-white tracking-tight"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              AI Research <em className="italic text-white/65">Assistant</em>
            </h1>
            <p className="text-white/55 text-sm sm:text-base mt-2 max-w-2xl">
              Ask questions about your uploaded PDFs and datasets, compare
              documents, summarize findings, and turn outputs into saved notes.
            </p>
          </div>

          {aiStatus && (
            <div
              className={`rounded-full px-4 py-2 text-xs font-medium border inline-flex items-center gap-2 w-fit ${
                aiStatus.configured
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                  : 'bg-sky-500/10 border-sky-400/30 text-sky-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  aiStatus.configured ? 'bg-emerald-400' : 'bg-sky-400'
                }`}
              />
              <span>
                {aiStatus.configured
                  ? `Connected: ${aiStatus.provider?.toUpperCase()} (${aiStatus.model})`
                  : 'Setup Required · No Server API Key'}
              </span>
            </div>
          )}
        </BlurReveal>

        {loadingInit ? (
          <div className="liquid-glass rounded-3xl p-14 flex items-center justify-center gap-3 text-white/60">
            <Loader2 className="w-5 h-5 animate-spin text-sky-300" />
            <span className="text-sm">Checking AI server status...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Context Selector Sidebar */}
            <aside className="lg:col-span-4 space-y-5">
              {/* Task Mode */}
              <div className="liquid-glass rounded-3xl p-5 bg-white/[0.015] space-y-3">
                <p className="text-xs uppercase tracking-widest text-white/45">
                  Research Task Mode
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {AI_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`px-3 py-1.5 rounded-full text-xs transition-colors ${
                        mode === m.id
                          ? 'bg-sky-500/20 text-white border border-sky-400/45'
                          : 'bg-white/[0.04] text-white/65 hover:text-white border border-white/10'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Attach Uploaded Files */}
              <div className="liquid-glass rounded-3xl p-5 bg-white/[0.015] space-y-3">
                <div className="flex items-center justify-between text-xs uppercase tracking-widest text-white/45">
                  <span>Attach Documents ({selectedFileIds.length})</span>
                  <FileText className="w-3.5 h-3.5 text-sky-300" />
                </div>
                {files.length === 0 ? (
                  <p className="text-xs text-white/45">
                    Upload PDF, TXT, or CSV files in My Files to ground AI
                    answers in your documents.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {files.map((file) => {
                      const checked = selectedFileIds.includes(file.id);
                      return (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => toggleFile(file.id)}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors ${
                            checked
                              ? 'bg-sky-500/20 text-white border border-sky-400/40'
                              : 'bg-black/45 text-white/65 border border-white/10 hover:text-white'
                          }`}
                        >
                          <span className="truncate">{file.name}</span>
                          <span className="uppercase text-[10px] text-white/40 shrink-0">
                            {file.extension}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Attach Project & Notes */}
              <div className="liquid-glass rounded-3xl p-5 bg-white/[0.015] space-y-4">
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-white/45 flex items-center gap-1.5">
                    <FolderKanban className="w-3.5 h-3.5 text-sky-300" />
                    <span>Project Context</span>
                  </label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="w-full rounded-xl bg-black/75 border border-white/15 px-3 py-2 text-xs text-white"
                  >
                    <option value="">None selected</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs uppercase tracking-widest text-white/45">
                    <span>Attach Notes ({selectedNoteIds.length})</span>
                    <NotebookPen className="w-3.5 h-3.5 text-sky-300" />
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {notes.length === 0 ? (
                      <p className="text-xs text-white/40">No notes yet.</p>
                    ) : (
                      notes.map((n) => {
                        const checked = selectedNoteIds.includes(n.id);
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => toggleNote(n.id)}
                            className={`w-full text-left px-3 py-1.5 rounded-xl text-xs truncate ${
                              checked
                                ? 'bg-sky-500/20 text-white border border-sky-400/40'
                                : 'bg-black/45 text-white/65 border border-white/10'
                            }`}
                          >
                            {n.title}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </aside>

            {/* Main AI Conversation / Honest Setup Panel */}
            <div className="lg:col-span-8">
              {!aiStatus?.configured ? (
                <div className="liquid-glass rounded-3xl p-7 sm:p-10 bg-[#050811]/90 border border-white/15 space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="liquid-glass rounded-2xl p-3.5 text-sky-300 shrink-0">
                      <KeyRound className="w-6 h-6" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs uppercase tracking-widest text-sky-300/85">
                        Real AI Backend Ready · Credentials Needed
                      </p>
                      <h2 className="text-2xl sm:text-3xl text-white tracking-tight">
                        Connect your Gemini or OpenAI API key on the server
                      </h2>
                      <p className="text-sm text-white/60 leading-relaxed">
                        AxiomMap never fabricates AI responses and never exposes
                        API keys in frontend code. The server endpoint{' '}
                        <code className="text-sky-300">/api/ai/chat</code> is
                        fully wired to read your selected PDFs, TXT/CSV files,
                        projects, and notes securely on the server once a
                        provider key is set.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-black/75 border border-white/10 p-5 space-y-3 text-xs font-mono text-white/80">
                    <p className="text-white/45 font-sans text-[11px] uppercase tracking-widest">
                      1. Create or edit .env in the project root:
                    </p>
                    <pre className="overflow-x-auto text-sky-200">{`# Option A: Google Gemini
GEMINI_API_KEY=your_gemini_api_key_here

# Option B: OpenAI
OPENAI_API_KEY=your_openai_api_key_here`}</pre>
                    <p className="text-white/45 font-sans text-[11px] uppercase tracking-widest pt-2">
                      2. Restart the API server:
                    </p>
                    <pre className="text-emerald-300">npm run server</pre>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-white/65">
                    <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                      <p className="text-white font-medium mb-1">
                        Supported Once Configured
                      </p>
                      <p>
                        Document Q&amp;A, PDF paper summaries, key-point
                        extraction, multi-document comparison, and 1-click note
                        generation.
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                      <p className="text-white font-medium mb-1">
                        Private &amp; Secure
                      </p>
                      <p>
                        Keys stay strictly on the Node backend. Only documents
                        owned by your signed-in account can be attached as
                        context.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="liquid-glass rounded-3xl p-5 sm:p-7 bg-[#050811]/90 border border-white/10 flex flex-col min-h-[540px]">
                  <div className="flex-1 space-y-4 overflow-y-auto mb-5 pr-1">
                    {messages.length === 0 ? (
                      <div className="py-16 text-center space-y-3">
                        <Bot className="w-8 h-8 text-sky-300/70 mx-auto" />
                        <p className="text-sm text-white/80 font-medium">
                          Ready to analyze your research collection
                        </p>
                        <p className="text-xs text-white/50 max-w-md mx-auto">
                          Attach uploaded PDFs, notes, or a project on the left,
                          choose a task mode, and ask a question below.
                        </p>
                      </div>
                    ) : (
                      messages.map((turn) => (
                        <div
                          key={turn.id}
                          className={`rounded-2xl p-4 text-sm leading-relaxed ${
                            turn.role === 'user'
                              ? 'bg-sky-500/15 border border-sky-400/30 ml-8 text-white'
                              : 'bg-white/[0.03] border border-white/10 mr-4 text-white/85'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5 text-[11px] uppercase tracking-widest text-white/45">
                            <span>
                              {turn.role === 'user' ? 'You' : 'AxiomMap AI'}
                            </span>
                            {turn.role === 'assistant' && (
                              <button
                                type="button"
                                disabled={turn.savedAsNote}
                                onClick={() => void handleSaveAsNote(turn)}
                                className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 disabled:text-emerald-300"
                              >
                                {turn.savedAsNote ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>Saved to Notes</span>
                                  </>
                                ) : (
                                  <>
                                    <Sparkles className="w-3 h-3" />
                                    <span>Save as Note</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                          <div className="whitespace-pre-wrap">
                            {turn.content}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {error && (
                    <div className="mb-3 rounded-2xl bg-rose-500/10 border border-rose-400/30 px-4 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleSend} className="flex items-center gap-2.5">
                    <input
                      type="text"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder={`Ask AxiomMap AI (${mode})...`}
                      className="flex-1 rounded-full bg-black/75 border border-white/15 px-5 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                    />
                    <button
                      type="submit"
                      disabled={sending || !prompt.trim()}
                      className="bg-white text-black rounded-full px-6 py-3 text-sm font-medium hover:bg-white/90 disabled:opacity-50 inline-flex items-center gap-2"
                    >
                      {sending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <span>Send</span>
                          <Send className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
