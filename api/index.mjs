import crypto from 'node:crypto';
import path from 'node:path';
import { del, get, put } from '@vercel/blob';

const SESSION_COOKIE = 'axiommap_session';
// Vercel Functions enforce a 4.5 MB request body ceiling; keep a clean 4 MB upload guard on serverless
const MAX_SERVERLESS_FILE_BYTES = 4 * 1024 * 1024;
const USER_STORAGE_QUOTA_BYTES = 500 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Map([
  ['pdf', 'application/pdf'],
  ['doc', 'application/msword'],
  [
    'docx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  ['ppt', 'application/vnd.ms-powerpoint'],
  [
    'pptx',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ],
  ['xls', 'application/vnd.ms-excel'],
  [
    'xlsx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ],
  ['txt', 'text/plain; charset=utf-8'],
  ['csv', 'text/csv; charset=utf-8'],
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
]);

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET || process.env.BLOB_READ_WRITE_TOKEN;
  if (!secret) {
    throw new Error('Server SESSION_SECRET is not configured.');
  }
  return secret;
}

function emailKey(email) {
  return crypto
    .createHash('sha256')
    .update(email.trim().toLowerCase())
    .digest('hex');
}

function userBlobPath(email) {
  return `axiommap/users/${emailKey(email)}.json`;
}

function workspaceBlobPath(userId) {
  return `axiommap/workspaces/${userId}.json`;
}

async function readJsonBlob(pathname) {
  const result = await get(pathname, { access: 'private', useCache: false });
  if (!result || result.statusCode !== 200) return null;
  return await new Response(result.stream).json();
}

async function writeJsonBlob(pathname, value) {
  await put(pathname, JSON.stringify(value), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });
}

function emptyWorkspace() {
  return {
    folders: [],
    projects: [],
    files: [],
    notes: [],
    activity: [],
  };
}

async function getWorkspace(userId) {
  const data = await readJsonBlob(workspaceBlobPath(userId));
  return data ? { ...emptyWorkspace(), ...data } : emptyWorkspace();
}

async function saveWorkspace(userId, workspace) {
  await writeJsonBlob(workspaceBlobPath(userId), workspace);
}

function pushActivity(workspace, action, entityType, entityTitle) {
  workspace.activity.unshift({
    id: crypto.randomUUID(),
    action,
    entityType,
    entityTitle,
    createdAt: new Date().toISOString(),
  });
  if (workspace.activity.length > 40) {
    workspace.activity = workspace.activity.slice(0, 40);
  }
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password, salt, storedHash) {
  const computed = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

function signSessionToken(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed?.uid || !parsed?.email || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(request) {
  const header = request.headers.get('cookie') || '';
  const map = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    map[key] = val;
  }
  return map;
}

function makeSessionCookie(userRecord) {
  const maxAge = 14 * 24 * 60 * 60;
  const token = signSessionToken({
    uid: userRecord.id,
    email: userRecord.email,
    exp: Date.now() + maxAge * 1000,
  });
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function makeClearCookie() {
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

function safeUserProfile(record) {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    bio: record.bio || '',
    organization: record.organization || '',
    themePreference: record.themePreference || 'obsidian',
    createdAt: record.createdAt,
  };
}

async function getAuthenticatedUser(request) {
  const cookies = parseCookies(request);
  const session = verifySessionToken(cookies[SESSION_COOKIE]);
  if (!session) return null;
  const record = await readJsonBlob(userBlobPath(session.email));
  if (!record || record.id !== session.uid) return null;
  return record;
}

function sanitizeFilename(name) {
  const base = path
    .basename(String(name || 'untitled'))
    .replace(/[\r\n<>:"/\\|?*]+/g, '_');
  return base.trim() || 'untitled';
}

function computeStorageUsed(workspace) {
  return workspace.files.reduce((sum, f) => sum + Number(f.sizeBytes || 0), 0);
}

function enrichProject(project, workspace) {
  const fileCount = workspace.files.filter((f) => f.projectId === project.id).length;
  const noteCount = workspace.notes.filter((n) => n.projectId === project.id).length;
  return { ...project, fileCount, noteCount };
}

function getAiStatus() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return {
      configured: true,
      provider: 'gemini',
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    };
  }
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) {
    return {
      configured: true,
      provider: 'openai',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    };
  }
  return { configured: false, provider: null, model: null };
}

async function runAiChat({ message, mode, contextBlock, history = [] }) {
  const status = getAiStatus();
  if (!status.configured) {
    return {
      configured: false,
      error:
        'No server-side AI API key is configured. Add GEMINI_API_KEY or OPENAI_API_KEY in Vercel Environment Variables and redeploy.',
    };
  }

  const systemPrompt = [
    'You are the AxiomMap Research Assistant.',
    'Help the user analyze their uploaded documents, research projects, and notes clearly and accurately.',
    'Never fabricate citations, document quotes, or facts not present in the provided context.',
    mode ? `Requested task mode: ${mode}.` : '',
    contextBlock ? `\n--- USER WORKSPACE CONTEXT ---\n${contextBlock}\n--- END CONTEXT ---` : '',
  ]
    .filter(Boolean)
    .join('\n');

  if (status.provider === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY.trim();
    const contents = [
      ...history.slice(-8).map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(item.content || '') }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        status.model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.35, maxOutputTokens: 2048 },
        }),
      }
    );
    if (!res.ok) {
      throw new Error(`Gemini API error (${res.status})`);
    }
    const payload = await res.json();
    const reply =
      payload?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join('\n') || '';
    return { configured: true, provider: 'gemini', model: status.model, reply };
  }

  const apiKey = process.env.OPENAI_API_KEY.trim();
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: status.model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...history.slice(-8).map((item) => ({
          role: item.role === 'assistant' ? 'assistant' : 'user',
          content: String(item.content || ''),
        })),
        { role: 'user', content: message },
      ],
      temperature: 0.35,
    }),
  });
  if (!res.ok) {
    throw new Error(`OpenAI API error (${res.status})`);
  }
  const payload = await res.json();
  const reply = payload?.choices?.[0]?.message?.content?.trim() || '';
  return { configured: true, provider: 'openai', model: status.model, reply };
}

function resolveApiPath(urlObj) {
  const rawPath = urlObj.pathname;
  if (rawPath !== '/api/index' && rawPath.startsWith('/api/')) {
    return rawPath;
  }
  const forwarded = urlObj.searchParams.get('__path');
  if (forwarded) {
    return `/api/${forwarded.replace(/^\/+/, '')}`;
  }
  return rawPath;
}

async function handleRequest(request) {
  try {
    const urlObj = new URL(request.url);
    const pathname = resolveApiPath(urlObj);
    const method = request.method.toUpperCase();

    if (pathname === '/api/health' && method === 'GET') {
      return jsonResponse({
        ok: true,
        storage: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
        ai: getAiStatus(),
      });
    }

    // AUTH ROUTES
    if (pathname === '/api/auth/signup' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (name.length < 2) {
        return jsonResponse(
          { error: 'Please enter your full name (at least 2 characters).' },
          400
        );
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
      }
      if (password.length < 8) {
        return jsonResponse(
          { error: 'Password must be at least 8 characters long.' },
          400
        );
      }

      const existing = await readJsonBlob(userBlobPath(email));
      if (existing) {
        return jsonResponse(
          { error: 'An account with this email already exists.' },
          409
        );
      }

      const userId = crypto.randomUUID();
      const salt = crypto.randomBytes(16).toString('hex');
      const now = new Date().toISOString();
      const userRecord = {
        id: userId,
        name,
        email,
        salt,
        passwordHash: hashPassword(password, salt),
        bio: '',
        organization: '',
        themePreference: 'obsidian',
        createdAt: now,
      };

      const workspace = emptyWorkspace();
      pushActivity(workspace, 'Created account', 'account', name);

      await Promise.all([
        writeJsonBlob(userBlobPath(email), userRecord),
        saveWorkspace(userId, workspace),
      ]);

      return jsonResponse(
        { user: safeUserProfile(userRecord) },
        201,
        { 'Set-Cookie': makeSessionCookie(userRecord) }
      );
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      const userRecord = await readJsonBlob(userBlobPath(email));
      if (
        !userRecord ||
        !verifyPassword(password, userRecord.salt, userRecord.passwordHash)
      ) {
        return jsonResponse({ error: 'Invalid email or password.' }, 401);
      }

      return jsonResponse(
        { user: safeUserProfile(userRecord) },
        200,
        { 'Set-Cookie': makeSessionCookie(userRecord) }
      );
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      return jsonResponse({ ok: true }, 200, { 'Set-Cookie': makeClearCookie() });
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const userRecord = await getAuthenticatedUser(request);
      return jsonResponse({
        user: userRecord ? safeUserProfile(userRecord) : null,
      });
    }

    // AUTH GUARD FOR ALL PRIVATE ROUTES
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return jsonResponse(
        { error: 'Please sign in to access your private workspace.' },
        401
      );
    }

    // PROFILE & PASSWORD
    if (pathname === '/api/auth/profile' && method === 'PATCH') {
      const body = await request.json().catch(() => ({}));
      const name = String(body.name ?? user.name).trim();
      if (name.length < 2) {
        return jsonResponse({ error: 'Name must be at least 2 characters.' }, 400);
      }
      const updatedUser = {
        ...user,
        name,
        bio: String(body.bio ?? user.bio).trim().slice(0, 400),
        organization: String(body.organization ?? user.organization)
          .trim()
          .slice(0, 120),
        themePreference: ['obsidian', 'midnight', 'deep-slate'].includes(
          body.themePreference
        )
          ? body.themePreference
          : user.themePreference || 'obsidian',
      };
      await writeJsonBlob(userBlobPath(user.email), updatedUser);

      const ws = await getWorkspace(user.id);
      pushActivity(ws, 'Updated profile settings', 'account', name);
      await saveWorkspace(user.id, ws);

      return jsonResponse({ user: safeUserProfile(updatedUser) });
    }

    if (pathname === '/api/auth/password' && method === 'PATCH') {
      const body = await request.json().catch(() => ({}));
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 8) {
        return jsonResponse(
          { error: 'New password must be at least 8 characters.' },
          400
        );
      }
      if (!verifyPassword(currentPassword, user.salt, user.passwordHash)) {
        return jsonResponse({ error: 'Current password is incorrect.' }, 400);
      }
      const newSalt = crypto.randomBytes(16).toString('hex');
      const updatedUser = {
        ...user,
        salt: newSalt,
        passwordHash: hashPassword(newPassword, newSalt),
      };
      await writeJsonBlob(userBlobPath(user.email), updatedUser);
      return jsonResponse({ ok: true });
    }

    // DASHBOARD
    if (pathname === '/api/dashboard' && method === 'GET') {
      const ws = await getWorkspace(user.id);
      const storageUsedBytes = computeStorageUsed(ws);
      const recentProjects = [...ws.projects]
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 4)
        .map((p) => enrichProject(p, ws));
      const recentFiles = [...ws.files]
        .sort(
          (a, b) =>
            new Date(b.lastOpenedAt || b.createdAt) -
            new Date(a.lastOpenedAt || a.createdAt)
        )
        .slice(0, 5);
      const recentNotes = [...ws.notes]
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 4);
      const bookmarkedFiles = ws.files.filter((f) => f.isBookmarked).slice(0, 5);
      const bookmarkedLinks = ws.projects
        .flatMap((p) =>
          (p.links || [])
            .filter((l) => l.isBookmarked)
            .map((l) => ({
              id: l.id,
              project_id: p.id,
              title: l.title,
              url: l.url,
              source: l.source,
              created_at: l.createdAt,
              project_title: p.title,
            }))
        )
        .slice(0, 6);
      const savedLinksCount = ws.projects.reduce(
        (sum, p) => sum + (p.links?.length || 0),
        0
      );

      return jsonResponse({
        storageUsedBytes,
        storageQuotaBytes: USER_STORAGE_QUOTA_BYTES,
        counts: {
          files: ws.files.length,
          projects: ws.projects.length,
          notes: ws.notes.length,
          savedLinks: savedLinksCount,
        },
        recentProjects,
        recentFiles,
        recentNotes,
        bookmarkedFiles,
        bookmarkedLinks,
        activity: ws.activity.slice(0, 10),
      });
    }

    // FOLDERS
    if (pathname === '/api/folders' && method === 'GET') {
      const ws = await getWorkspace(user.id);
      const kind = urlObj.searchParams.get('kind');
      const folders = kind
        ? ws.folders.filter((f) => f.kind === kind)
        : ws.folders;
      return jsonResponse({
        folders: [...folders].sort((a, b) => a.name.localeCompare(b.name)),
      });
    }

    if (pathname === '/api/folders' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const name = String(body.name || '').trim().slice(0, 80);
      const kind = body.kind === 'notes' ? 'notes' : 'files';
      if (!name) return jsonResponse({ error: 'Folder name is required.' }, 400);

      const ws = await getWorkspace(user.id);
      const folder = {
        id: crypto.randomUUID(),
        name,
        kind,
        createdAt: new Date().toISOString(),
      };
      ws.folders.push(folder);
      pushActivity(ws, `Created ${kind} folder`, 'folder', name);
      await saveWorkspace(user.id, ws);
      return jsonResponse({ folder }, 201);
    }

    const folderMatch = pathname.match(/^\/api\/folders\/([^/]+)$/);
    if (folderMatch && method === 'DELETE') {
      const folderId = decodeURIComponent(folderMatch[1]);
      const ws = await getWorkspace(user.id);
      const existing = ws.folders.find((f) => f.id === folderId);
      if (!existing) return jsonResponse({ error: 'Folder not found.' }, 404);
      ws.folders = ws.folders.filter((f) => f.id !== folderId);
      ws.files = ws.files.map((f) =>
        f.folderId === folderId ? { ...f, folderId: null } : f
      );
      ws.notes = ws.notes.map((n) =>
        n.folderId === folderId ? { ...n, folderId: null } : n
      );
      pushActivity(ws, 'Deleted folder', 'folder', existing.name);
      await saveWorkspace(user.id, ws);
      return jsonResponse({ ok: true });
    }

    // FILES
    if (pathname === '/api/files' && method === 'GET') {
      const ws = await getWorkspace(user.id);
      return jsonResponse({
        files: ws.files,
        storageUsedBytes: computeStorageUsed(ws),
        storageQuotaBytes: USER_STORAGE_QUOTA_BYTES,
        maxFileSizeBytes: MAX_SERVERLESS_FILE_BYTES,
      });
    }

    if (pathname === '/api/files/upload' && method === 'POST') {
      const rawName = request.headers.get('x-file-name');
      const originalName = sanitizeFilename(
        rawName ? decodeURIComponent(rawName) : 'upload.txt'
      );
      const ext = path.extname(originalName).replace(/^\./, '').toLowerCase();

      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return jsonResponse(
          {
            error: `Unsupported file format (.${ext || 'unknown'}). Allowed: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, CSV, PNG, JPG.`,
          },
          400
        );
      }

      const arrayBuf = await request.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      if (buffer.length === 0) {
        return jsonResponse({ error: 'Cannot upload an empty file.' }, 400);
      }
      if (buffer.length > MAX_SERVERLESS_FILE_BYTES) {
        return jsonResponse(
          {
            error:
              'File exceeds the 4 MB serverless upload limit on Vercel Hobby. Please upload files up to 4 MB.',
          },
          413
        );
      }

      const ws = await getWorkspace(user.id);
      if (computeStorageUsed(ws) + buffer.length > USER_STORAGE_QUOTA_BYTES) {
        return jsonResponse(
          { error: 'Upload would exceed your 500 MB private storage quota.' },
          413
        );
      }

      const folderId = request.headers.get('x-folder-id')?.trim() || null;
      const projectId = request.headers.get('x-project-id')?.trim() || null;
      const fileId = crypto.randomUUID();
      const mimeType =
        ALLOWED_EXTENSIONS.get(ext) || 'application/octet-stream';
      const blobPathname = `axiommap/uploads/${user.id}/${fileId}.${ext}`;

      const uploaded = await put(blobPathname, buffer, {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: mimeType,
      });

      const fileRecord = {
        id: fileId,
        folderId,
        projectId,
        name: originalName,
        mimeType,
        extension: ext,
        sizeBytes: buffer.length,
        isBookmarked: false,
        createdAt: new Date().toISOString(),
        lastOpenedAt: null,
        blobPathname: uploaded.pathname,
        blobUrl: uploaded.url,
      };

      ws.files.unshift(fileRecord);
      pushActivity(ws, 'Uploaded file', 'file', originalName);
      await saveWorkspace(user.id, ws);

      const { blobPathname: _bp, blobUrl: _bu, ...clientFile } = fileRecord;
      return jsonResponse({ file: clientFile }, 201);
    }

    const fileContentMatch = pathname.match(/^\/api\/files\/([^/]+)\/content$/);
    if (fileContentMatch && method === 'GET') {
      const fileId = decodeURIComponent(fileContentMatch[1]);
      const ws = await getWorkspace(user.id);
      const record = ws.files.find((f) => f.id === fileId);
      if (!record || !record.blobPathname) {
        return jsonResponse({ error: 'File not found.' }, 404);
      }

      const blobResult = await get(record.blobPathname, {
        access: 'private',
        useCache: false,
      });
      if (!blobResult || blobResult.statusCode !== 200) {
        return jsonResponse({ error: 'File binary not found in storage.' }, 404);
      }

      record.lastOpenedAt = new Date().toISOString();
      await saveWorkspace(user.id, ws);

      const isDownload = urlObj.searchParams.get('download') === '1';
      const disposition = isDownload ? 'attachment' : 'inline';
      const encodedName = encodeURIComponent(record.name);

      return new Response(blobResult.stream, {
        status: 200,
        headers: {
          'Content-Type': record.mimeType,
          'Content-Disposition': `${disposition}; filename="${record.name.replace(/"/g, '')}"; filename*=UTF-8''${encodedName}`,
          'Cache-Control': 'private, no-store',
        },
      });
    }

    const fileMatch = pathname.match(/^\/api\/files\/([^/]+)$/);
    if (fileMatch && method === 'PATCH') {
      const fileId = decodeURIComponent(fileMatch[1]);
      const ws = await getWorkspace(user.id);
      const record = ws.files.find((f) => f.id === fileId);
      if (!record) return jsonResponse({ error: 'File not found.' }, 404);

      const body = await request.json().catch(() => ({}));
      if (typeof body.name === 'string' && body.name.trim()) {
        const cleaned = sanitizeFilename(body.name);
        const nextName = cleaned.toLowerCase().endsWith(`.${record.extension}`)
          ? cleaned
          : `${cleaned}.${record.extension}`;
        if (nextName !== record.name) {
          record.name = nextName;
          pushActivity(ws, 'Renamed file', 'file', nextName);
        }
      }
      if ('folderId' in body) record.folderId = body.folderId || null;
      if ('projectId' in body) record.projectId = body.projectId || null;
      if (typeof body.isBookmarked === 'boolean') {
        record.isBookmarked = body.isBookmarked;
      }

      await saveWorkspace(user.id, ws);
      const { blobPathname: _bp, blobUrl: _bu, ...clientFile } = record;
      return jsonResponse({ file: clientFile });
    }

    if (fileMatch && method === 'DELETE') {
      const fileId = decodeURIComponent(fileMatch[1]);
      const ws = await getWorkspace(user.id);
      const record = ws.files.find((f) => f.id === fileId);
      if (!record) return jsonResponse({ error: 'File not found.' }, 404);

      if (record.blobUrl || record.blobPathname) {
        try {
          await del(record.blobUrl || record.blobPathname);
        } catch (err) {
          console.error('[AxiomMap Blob Delete Warning]', err);
        }
      }

      ws.files = ws.files.filter((f) => f.id !== fileId);
      pushActivity(ws, 'Deleted file', 'file', record.name);
      await saveWorkspace(user.id, ws);
      return jsonResponse({ ok: true });
    }

    // PROJECTS
    if (pathname === '/api/projects' && method === 'GET') {
      const ws = await getWorkspace(user.id);
      return jsonResponse({
        projects: ws.projects.map((p) => enrichProject(p, ws)),
      });
    }

    if (pathname === '/api/projects' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const title = String(body.title || '').trim().slice(0, 140);
      if (!title) return jsonResponse({ error: 'Project title is required.' }, 400);

      const ws = await getWorkspace(user.id);
      const now = new Date().toISOString();
      const project = {
        id: crypto.randomUUID(),
        title,
        description: String(body.description || '').trim().slice(0, 2000),
        topic: String(body.topic || 'General Research').trim().slice(0, 80),
        isBookmarked: false,
        createdAt: now,
        updatedAt: now,
        links: [],
      };
      ws.projects.unshift(project);
      pushActivity(ws, 'Created research project', 'project', title);
      await saveWorkspace(user.id, ws);
      return jsonResponse({ project: enrichProject(project, ws) }, 201);
    }

    const projectLinkAddMatch = pathname.match(/^\/api\/projects\/([^/]+)\/links$/);
    if (projectLinkAddMatch && method === 'POST') {
      const projectId = decodeURIComponent(projectLinkAddMatch[1]);
      const ws = await getWorkspace(user.id);
      const project = ws.projects.find((p) => p.id === projectId);
      if (!project) return jsonResponse({ error: 'Project not found.' }, 404);

      const body = await request.json().catch(() => ({}));
      const title = String(body.title || '').trim().slice(0, 200);
      const url = String(body.url || '').trim();
      if (!title || !/^https?:\/\//i.test(url)) {
        return jsonResponse(
          { error: 'Please provide a title and valid http(s) URL.' },
          400
        );
      }

      const now = new Date().toISOString();
      project.links = project.links || [];
      project.links.unshift({
        id: crypto.randomUUID(),
        projectId,
        title,
        url,
        source: String(body.source || 'Web').trim().slice(0, 60),
        notes: String(body.notes || '').trim().slice(0, 600),
        isBookmarked: Boolean(body.isBookmarked),
        createdAt: now,
      });
      project.updatedAt = now;
      pushActivity(ws, 'Saved research link', 'link', title);
      await saveWorkspace(user.id, ws);
      return jsonResponse({ project: enrichProject(project, ws) }, 201);
    }

    const projectLinkItemMatch = pathname.match(
      /^\/api\/projects\/([^/]+)\/links\/([^/]+)$/
    );
    if (projectLinkItemMatch && method === 'PATCH') {
      const projectId = decodeURIComponent(projectLinkItemMatch[1]);
      const linkId = decodeURIComponent(projectLinkItemMatch[2]);
      const ws = await getWorkspace(user.id);
      const project = ws.projects.find((p) => p.id === projectId);
      if (!project) return jsonResponse({ error: 'Project not found.' }, 404);
      const link = (project.links || []).find((l) => l.id === linkId);
      if (!link) return jsonResponse({ error: 'Link not found.' }, 404);

      const body = await request.json().catch(() => ({}));
      if (typeof body.isBookmarked === 'boolean') {
        link.isBookmarked = body.isBookmarked;
      }
      await saveWorkspace(user.id, ws);
      return jsonResponse({ project: enrichProject(project, ws) });
    }

    if (projectLinkItemMatch && method === 'DELETE') {
      const projectId = decodeURIComponent(projectLinkItemMatch[1]);
      const linkId = decodeURIComponent(projectLinkItemMatch[2]);
      const ws = await getWorkspace(user.id);
      const project = ws.projects.find((p) => p.id === projectId);
      if (!project) return jsonResponse({ error: 'Project not found.' }, 404);
      project.links = (project.links || []).filter((l) => l.id !== linkId);
      await saveWorkspace(user.id, ws);
      return jsonResponse({ project: enrichProject(project, ws) });
    }

    const projectMatch = pathname.match(/^\/api\/projects\/([^/]+)$/);
    if (projectMatch && method === 'PATCH') {
      const projectId = decodeURIComponent(projectMatch[1]);
      const ws = await getWorkspace(user.id);
      const project = ws.projects.find((p) => p.id === projectId);
      if (!project) return jsonResponse({ error: 'Project not found.' }, 404);

      const body = await request.json().catch(() => ({}));
      if (typeof body.title === 'string' && body.title.trim()) {
        project.title = body.title.trim().slice(0, 140);
      }
      if (typeof body.description === 'string') {
        project.description = body.description.trim().slice(0, 2000);
      }
      if (typeof body.topic === 'string' && body.topic.trim()) {
        project.topic = body.topic.trim().slice(0, 80);
      }
      if (typeof body.isBookmarked === 'boolean') {
        project.isBookmarked = body.isBookmarked;
      }
      project.updatedAt = new Date().toISOString();
      await saveWorkspace(user.id, ws);
      return jsonResponse({ project: enrichProject(project, ws) });
    }

    if (projectMatch && method === 'DELETE') {
      const projectId = decodeURIComponent(projectMatch[1]);
      const ws = await getWorkspace(user.id);
      const existing = ws.projects.find((p) => p.id === projectId);
      if (!existing) return jsonResponse({ error: 'Project not found.' }, 404);
      ws.projects = ws.projects.filter((p) => p.id !== projectId);
      ws.files = ws.files.map((f) =>
        f.projectId === projectId ? { ...f, projectId: null } : f
      );
      ws.notes = ws.notes.map((n) =>
        n.projectId === projectId ? { ...n, projectId: null } : n
      );
      pushActivity(ws, 'Deleted project', 'project', existing.title);
      await saveWorkspace(user.id, ws);
      return jsonResponse({ ok: true });
    }

    // NOTES
    if (pathname === '/api/notes' && method === 'GET') {
      const ws = await getWorkspace(user.id);
      return jsonResponse({ notes: ws.notes });
    }

    if (pathname === '/api/notes' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const ws = await getWorkspace(user.id);
      const now = new Date().toISOString();
      const note = {
        id: crypto.randomUUID(),
        folderId: body.folderId || null,
        projectId: body.projectId || null,
        title:
          String(body.title || 'Untitled Note').trim().slice(0, 160) ||
          'Untitled Note',
        contentHtml: String(body.contentHtml || ''),
        contentText: String(body.contentText || ''),
        isBookmarked: false,
        createdAt: now,
        updatedAt: now,
      };
      ws.notes.unshift(note);
      pushActivity(ws, 'Created note', 'note', note.title);
      await saveWorkspace(user.id, ws);
      return jsonResponse({ note }, 201);
    }

    const noteMatch = pathname.match(/^\/api\/notes\/([^/]+)$/);
    if (noteMatch && method === 'PATCH') {
      const noteId = decodeURIComponent(noteMatch[1]);
      const ws = await getWorkspace(user.id);
      const note = ws.notes.find((n) => n.id === noteId);
      if (!note) return jsonResponse({ error: 'Note not found.' }, 404);

      const body = await request.json().catch(() => ({}));
      if (typeof body.title === 'string') {
        note.title = body.title.trim().slice(0, 160) || 'Untitled Note';
      }
      if (typeof body.contentHtml === 'string') note.contentHtml = body.contentHtml;
      if (typeof body.contentText === 'string') note.contentText = body.contentText;
      if ('folderId' in body) note.folderId = body.folderId || null;
      if ('projectId' in body) note.projectId = body.projectId || null;
      if (typeof body.isBookmarked === 'boolean') {
        note.isBookmarked = body.isBookmarked;
      }
      note.updatedAt = new Date().toISOString();
      await saveWorkspace(user.id, ws);
      return jsonResponse({ note });
    }

    if (noteMatch && method === 'DELETE') {
      const noteId = decodeURIComponent(noteMatch[1]);
      const ws = await getWorkspace(user.id);
      const existing = ws.notes.find((n) => n.id === noteId);
      if (!existing) return jsonResponse({ error: 'Note not found.' }, 404);
      ws.notes = ws.notes.filter((n) => n.id !== noteId);
      pushActivity(ws, 'Deleted note', 'note', existing.title);
      await saveWorkspace(user.id, ws);
      return jsonResponse({ ok: true });
    }

    // AI ASSISTANT
    if (pathname === '/api/ai/status' && method === 'GET') {
      return jsonResponse(getAiStatus());
    }

    if (pathname === '/api/ai/chat' && method === 'POST') {
      const status = getAiStatus();
      if (!status.configured) {
        return jsonResponse(
          {
            configured: false,
            error:
              'AI Research Assistant requires GEMINI_API_KEY or OPENAI_API_KEY configured in Vercel Environment Variables.',
          },
          503
        );
      }

      const body = await request.json().catch(() => ({}));
      const message = String(body.message || '').trim();
      if (!message) {
        return jsonResponse({ error: 'Please enter a prompt.' }, 400);
      }

      const ws = await getWorkspace(user.id);
      const contextParts = [];

      const fileIds = Array.isArray(body.fileIds) ? body.fileIds.slice(0, 5) : [];
      for (const fileId of fileIds) {
        const f = ws.files.find((item) => item.id === String(fileId));
        if (f && ['txt', 'csv'].includes(f.extension) && f.blobPathname) {
          const blobRes = await get(f.blobPathname, {
            access: 'private',
            useCache: false,
          });
          if (blobRes && blobRes.statusCode === 200) {
            const text = (await new Response(blobRes.stream).text()).slice(0, 12000);
            contextParts.push(`[Uploaded File: ${f.name}]\n${text}`);
          }
        }
      }

      const extracted = Array.isArray(body.extractedContexts)
        ? body.extractedContexts.slice(0, 5)
        : [];
      for (const item of extracted) {
        const owned = ws.files.find((f) => f.id === String(item?.fileId));
        if (owned && item?.text) {
          contextParts.push(
            `[Uploaded Document: ${owned.name}]\n${String(item.text).slice(0, 12000)}`
          );
        }
      }

      if (body.projectId) {
        const proj = ws.projects.find((p) => p.id === String(body.projectId));
        if (proj) {
          const projNotes = ws.notes.filter((n) => n.projectId === proj.id);
          contextParts.push(
            `[Research Project: ${proj.title} (${proj.topic})]\n${proj.description}\nLinks: ${(proj.links || [])
              .map((l) => `${l.title} (${l.url})`)
              .join('; ')}\nNotes:\n${projNotes
              .map((n) => `## ${n.title}\n${n.contentText.slice(0, 2000)}`)
              .join('\n')}`
          );
        }
      }

      const noteIds = Array.isArray(body.noteIds) ? body.noteIds.slice(0, 5) : [];
      for (const noteId of noteIds) {
        const note = ws.notes.find((n) => n.id === String(noteId));
        if (note) {
          contextParts.push(
            `[Workspace Note: ${note.title}]\n${note.contentText.slice(0, 4000)}`
          );
        }
      }

      const aiResult = await runAiChat({
        message,
        mode: typeof body.mode === 'string' ? body.mode : undefined,
        contextBlock: contextParts.join('\n\n'),
        history: Array.isArray(body.history) ? body.history : [],
      });

      pushActivity(ws, 'Used AI Research Assistant', 'ai', message.slice(0, 60));
      await saveWorkspace(user.id, ws);
      return jsonResponse(aiResult);
    }

    return jsonResponse({ error: 'API route not found.' }, 404);
  } catch (error) {
    console.error('[AxiomMap Vercel API Error]', error);
    return jsonResponse(
      {
        error:
          error instanceof Error ? error.message : 'Internal server error.',
      },
      500
    );
  }
}

export async function GET(request) {
  return handleRequest(request);
}
export async function POST(request) {
  return handleRequest(request);
}
export async function PATCH(request) {
  return handleRequest(request);
}
export async function PUT(request) {
  return handleRequest(request);
}
export async function DELETE(request) {
  return handleRequest(request);
}
