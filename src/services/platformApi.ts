export interface UserProfile {
  id: string;
  name: string;
  email: string;
  bio: string;
  organization: string;
  themePreference: 'obsidian' | 'midnight' | 'deep-slate';
  createdAt: string;
}

export interface WorkspaceFolder {
  id: string;
  name: string;
  kind: 'files' | 'notes';
  createdAt: string;
}

export interface WorkspaceFile {
  id: string;
  folderId: string | null;
  projectId: string | null;
  name: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  isBookmarked: boolean;
  createdAt: string;
  lastOpenedAt: string | null;
}

export interface ProjectLink {
  id: string;
  projectId: string;
  title: string;
  url: string;
  source: string;
  notes: string;
  isBookmarked: boolean;
  createdAt: string;
}

export interface ResearchProject {
  id: string;
  title: string;
  description: string;
  topic: string;
  isBookmarked: boolean;
  createdAt: string;
  updatedAt: string;
  links: ProjectLink[];
  fileCount: number;
  noteCount: number;
}

export interface WorkspaceNote {
  id: string;
  folderId: string | null;
  projectId: string | null;
  title: string;
  contentHtml: string;
  contentText: string;
  isBookmarked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityItem {
  id: string;
  action: string;
  entityType: string;
  entityTitle: string;
  createdAt: string;
}

export interface DashboardData {
  storageUsedBytes: number;
  storageQuotaBytes: number;
  counts: {
    files: number;
    projects: number;
    notes: number;
    savedLinks: number;
  };
  recentProjects: ResearchProject[];
  recentFiles: WorkspaceFile[];
  recentNotes: WorkspaceNote[];
  bookmarkedFiles: WorkspaceFile[];
  bookmarkedLinks: Array<{
    id: string;
    project_id: string;
    title: string;
    url: string;
    source: string;
    created_at: string;
    project_title: string;
  }>;
  activity: ActivityItem[];
}

export interface AiStatus {
  configured: boolean;
  provider: 'gemini' | 'openai' | null;
  model: string | null;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

// Auth
export const authApi = {
  me: () => apiFetch<{ user: UserProfile | null }>('/api/auth/me'),
  signup: (payload: { name: string; email: string; password: string }) =>
    apiFetch<{ user: UserProfile }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    apiFetch<{ user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  updateProfile: (payload: Partial<Pick<UserProfile, 'name' | 'bio' | 'organization' | 'themePreference'>>) =>
    apiFetch<{ user: UserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    apiFetch<{ ok: boolean }>('/api/auth/password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

// Dashboard
export const dashboardApi = {
  get: () => apiFetch<DashboardData>('/api/dashboard'),
};

// Folders
export const foldersApi = {
  list: (kind?: 'files' | 'notes') =>
    apiFetch<{ folders: WorkspaceFolder[] }>(
      kind ? `/api/folders?kind=${kind}` : '/api/folders'
    ),
  create: (name: string, kind: 'files' | 'notes') =>
    apiFetch<{ folder: WorkspaceFolder }>('/api/folders', {
      method: 'POST',
      body: JSON.stringify({ name, kind }),
    }),
  remove: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/folders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

// Files
export const filesApi = {
  list: () =>
    apiFetch<{
      files: WorkspaceFile[];
      storageUsedBytes: number;
      storageQuotaBytes: number;
      maxFileSizeBytes: number;
    }>('/api/files'),

  uploadWithProgress: (
    file: File,
    options: {
      folderId?: string | null;
      projectId?: string | null;
      onProgress?: (percent: number) => void;
    } = {}
  ): Promise<WorkspaceFile> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/files/upload', true);
      xhr.withCredentials = true;
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
      if (options.folderId) xhr.setRequestHeader('X-Folder-Id', options.folderId);
      if (options.projectId) xhr.setRequestHeader('X-Project-Id', options.projectId);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && options.onProgress) {
          options.onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };

      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText || '{}') as {
            file?: WorkspaceFile;
            error?: string;
          };
          if (xhr.status >= 200 && xhr.status < 300 && parsed.file) {
            options.onProgress?.(100);
            resolve(parsed.file);
          } else {
            reject(new Error(parsed.error || `Upload failed (${xhr.status})`));
          }
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      };

      xhr.onerror = () => reject(new Error('Network error during file upload.'));
      xhr.send(file);
    });
  },

  update: (
    id: string,
    payload: {
      name?: string;
      folderId?: string | null;
      projectId?: string | null;
      isBookmarked?: boolean;
    }
  ) =>
    apiFetch<{ file: WorkspaceFile }>(`/api/files/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/files/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getInlineUrl: (id: string) => `/api/files/${encodeURIComponent(id)}/content`,
  getDownloadUrl: (id: string) =>
    `/api/files/${encodeURIComponent(id)}/content?download=1`,
};

// Projects
export const projectsApi = {
  list: () => apiFetch<{ projects: ResearchProject[] }>('/api/projects'),
  create: (payload: { title: string; description: string; topic: string }) =>
    apiFetch<{ project: ResearchProject }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (
    id: string,
    payload: Partial<Pick<ResearchProject, 'title' | 'description' | 'topic' | 'isBookmarked'>>
  ) =>
    apiFetch<{ project: ResearchProject }>(
      `/api/projects/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),
  remove: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  addLink: (
    projectId: string,
    payload: { title: string; url: string; source?: string; notes?: string; isBookmarked?: boolean }
  ) =>
    apiFetch<{ project: ResearchProject }>(
      `/api/projects/${encodeURIComponent(projectId)}/links`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  toggleLinkBookmark: (projectId: string, linkId: string, isBookmarked: boolean) =>
    apiFetch<{ project: ResearchProject }>(
      `/api/projects/${encodeURIComponent(projectId)}/links/${encodeURIComponent(linkId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isBookmarked }),
      }
    ),
  removeLink: (projectId: string, linkId: string) =>
    apiFetch<{ project: ResearchProject | null }>(
      `/api/projects/${encodeURIComponent(projectId)}/links/${encodeURIComponent(linkId)}`,
      { method: 'DELETE' }
    ),
};

// Notes
export const notesApi = {
  list: () => apiFetch<{ notes: WorkspaceNote[] }>('/api/notes'),
  create: (payload: {
    title: string;
    contentHtml?: string;
    contentText?: string;
    folderId?: string | null;
    projectId?: string | null;
  }) =>
    apiFetch<{ note: WorkspaceNote }>('/api/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (
    id: string,
    payload: Partial<
      Pick<
        WorkspaceNote,
        'title' | 'contentHtml' | 'contentText' | 'folderId' | 'projectId' | 'isBookmarked'
      >
    >
  ) =>
    apiFetch<{ note: WorkspaceNote }>(`/api/notes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/notes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

// AI Assistant
export const aiApi = {
  status: () => apiFetch<AiStatus>('/api/ai/status'),
  chat: (payload: {
    message: string;
    mode?: string;
    fileIds?: string[];
    noteIds?: string[];
    projectId?: string | null;
    extractedContexts?: Array<{ fileId: string; text: string }>;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  }) =>
    apiFetch<{
      configured: boolean;
      provider: string;
      model: string;
      reply: string;
    }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

// Utility formatting & client-side file export helpers
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function triggerBlobDownload(
  content: string | Blob,
  filename: string,
  mimeType = 'text/plain;charset=utf-8'
) {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
