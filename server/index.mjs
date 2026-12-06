import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, recordActivity, STORAGE_DIR } from './db.mjs';
import {
  getAiProviderStatus,
  loadServerEnv,
  runRealAiAssistant,
} from './ai.mjs';

loadServerEnv();

const PORT = Number(process.env.API_PORT || 3001);
const SESSION_COOKIE = 'axiommap_session';
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB per file
const USER_STORAGE_QUOTA_BYTES = 500 * 1024 * 1024; // 500 MB per user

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

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const map = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = decodeURIComponent(part.slice(idx + 1).trim());
    map[key] = value;
  }
  return map;
}

function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request payload too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON request body.'));
      }
    });
    req.on('error', reject);
  });
}

function readBinaryBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('FILE_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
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

function getAuthenticatedUser(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.bio, u.organization, u.theme_preference, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    bio: row.bio || '',
    organization: row.organization || '',
    themePreference: row.theme_preference || 'obsidian',
    createdAt: row.created_at,
    sessionToken: token,
  };
}

function createSessionCookie(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  db.prepare(
    `INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)`
  ).run(token, userId, now.toISOString(), expires.toISOString());

  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${14 * 24 * 60 * 60}`;
}

function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

function getUserStorageUsed(userId) {
  const row = db
    .prepare('SELECT COALESCE(SUM(size_bytes), 0) AS used FROM files WHERE user_id = ?')
    .get(userId);
  return Number(row?.used || 0);
}

function sanitizeFilename(name) {
  const base = path.basename(String(name || 'untitled')).replace(/[\r\n<>:"/\\|?*]+/g, '_');
  return base.trim() || 'untitled';
}

function serializeFile(row) {
  return {
    id: row.id,
    folderId: row.folder_id || null,
    projectId: row.project_id || null,
    name: row.original_name,
    mimeType: row.mime_type,
    extension: row.extension,
    sizeBytes: Number(row.size_bytes),
    isBookmarked: Boolean(row.is_bookmarked),
    createdAt: row.created_at,
    lastOpenedAt: row.last_opened_at || null,
  };
}

function serializeNote(row) {
  return {
    id: row.id,
    folderId: row.folder_id || null,
    projectId: row.project_id || null,
    title: row.title,
    contentHtml: row.content_html || '',
    contentText: row.content_text || '',
    isBookmarked: Boolean(row.is_bookmarked),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function serializeProject(row) {
  const links = db
    .prepare(
      `SELECT id, project_id, title, url, source, notes, is_bookmarked, created_at
       FROM project_links WHERE project_id = ? AND user_id = ? ORDER BY created_at DESC`
    )
    .all(row.id, row.user_id)
    .map((l) => ({
      id: l.id,
      projectId: l.project_id,
      title: l.title,
      url: l.url,
      source: l.source || 'Web',
      notes: l.notes || '',
      isBookmarked: Boolean(l.is_bookmarked),
      createdAt: l.created_at,
    }));

  const fileCount =
    db
      .prepare('SELECT COUNT(*) AS c FROM files WHERE project_id = ? AND user_id = ?')
      .get(row.id, row.user_id)?.c || 0;
  const noteCount =
    db
      .prepare('SELECT COUNT(*) AS c FROM notes WHERE project_id = ? AND user_id = ?')
      .get(row.id, row.user_id)?.c || 0;

  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    topic: row.topic || 'General Research',
    isBookmarked: Boolean(row.is_bookmarked),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    links,
    fileCount: Number(fileCount),
    noteCount: Number(noteCount),
  };
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;
    const method = (req.method || 'GET').toUpperCase();

    // Health check
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, { ok: true, ai: getAiProviderStatus() });
    }

    // AUTH ROUTES
    if (pathname === '/api/auth/signup' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (name.length < 2) {
        return sendJson(res, 400, { error: 'Please enter your full name (at least 2 characters).' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJson(res, 400, { error: 'Please enter a valid email address.' });
      }
      if (password.length < 8) {
        return sendJson(res, 400, { error: 'Password must be at least 8 characters long.' });
      }

      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        return sendJson(res, 409, { error: 'An account with this email already exists.' });
      }

      const userId = crypto.randomUUID();
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPassword(password, salt);
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO users (id, name, email, password_hash, salt, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(userId, name, email, passwordHash, salt, now);

      recordActivity(userId, 'Created account', 'account', name);

      const cookie = createSessionCookie(userId);
      return sendJson(
        res,
        201,
        {
          user: {
            id: userId,
            name,
            email,
            bio: '',
            organization: '',
            themePreference: 'obsidian',
            createdAt: now,
          },
        },
        { 'Set-Cookie': cookie }
      );
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (!userRow || !verifyPassword(password, userRow.salt, userRow.password_hash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }

      const cookie = createSessionCookie(userRow.id);
      return sendJson(
        res,
        200,
        {
          user: {
            id: userRow.id,
            name: userRow.name,
            email: userRow.email,
            bio: userRow.bio || '',
            organization: userRow.organization || '',
            themePreference: userRow.theme_preference || 'obsidian',
            createdAt: userRow.created_at,
          },
        },
        { 'Set-Cookie': cookie }
      );
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      const cookies = parseCookies(req);
      if (cookies[SESSION_COOKIE]) {
        db.prepare('DELETE FROM sessions WHERE token = ?').run(cookies[SESSION_COOKIE]);
      }
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const user = getAuthenticatedUser(req);
      if (!user) return sendJson(res, 200, { user: null });
      const { sessionToken: _ignored, ...safeUser } = user;
      return sendJson(res, 200, { user: safeUser });
    }

    // All remaining /api routes require authentication
    const user = getAuthenticatedUser(req);
    if (!user) {
      return sendJson(res, 401, { error: 'Please sign in to access your private workspace.' });
    }

    // PROFILE & ACCOUNT SETTINGS
    if (pathname === '/api/auth/profile' && method === 'PATCH') {
      const body = await readJsonBody(req);
      const name = String(body.name ?? user.name).trim();
      const bio = String(body.bio ?? user.bio).trim().slice(0, 400);
      const organization = String(body.organization ?? user.organization).trim().slice(0, 120);
      const theme = ['obsidian', 'midnight', 'deep-slate'].includes(body.themePreference)
        ? body.themePreference
        : user.themePreference;

      if (name.length < 2) {
        return sendJson(res, 400, { error: 'Name must be at least 2 characters.' });
      }

      db.prepare(
        `UPDATE users SET name = ?, bio = ?, organization = ?, theme_preference = ? WHERE id = ?`
      ).run(name, bio, organization, theme, user.id);

      recordActivity(user.id, 'Updated profile settings', 'account', name);

      return sendJson(res, 200, {
        user: {
          id: user.id,
          name,
          email: user.email,
          bio,
          organization,
          themePreference: theme,
          createdAt: user.createdAt,
        },
      });
    }

    if (pathname === '/api/auth/password' && method === 'PATCH') {
      const body = await readJsonBody(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 8) {
        return sendJson(res, 400, { error: 'New password must be at least 8 characters.' });
      }
      const userRow = db.prepare('SELECT salt, password_hash FROM users WHERE id = ?').get(user.id);
      if (!verifyPassword(currentPassword, userRow.salt, userRow.password_hash)) {
        return sendJson(res, 400, { error: 'Current password is incorrect.' });
      }
      const newSalt = crypto.randomBytes(16).toString('hex');
      const newHash = hashPassword(newPassword, newSalt);
      db.prepare('UPDATE users SET salt = ?, password_hash = ? WHERE id = ?').run(
        newSalt,
        newHash,
        user.id
      );
      recordActivity(user.id, 'Changed account password', 'account', user.email);
      return sendJson(res, 200, { ok: true });
    }

    // DASHBOARD SUMMARY
    if (pathname === '/api/dashboard' && method === 'GET') {
      const storageUsedBytes = getUserStorageUsed(user.id);
      const recentProjects = db
        .prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC LIMIT 4')
        .all(user.id)
        .map(serializeProject);
      const recentFiles = db
        .prepare(
          `SELECT * FROM files WHERE user_id = ?
           ORDER BY COALESCE(last_opened_at, created_at) DESC LIMIT 5`
        )
        .all(user.id)
        .map(serializeFile);
      const recentNotes = db
        .prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 4')
        .all(user.id)
        .map(serializeNote);
      const bookmarkedFiles = db
        .prepare('SELECT * FROM files WHERE user_id = ? AND is_bookmarked = 1 ORDER BY created_at DESC LIMIT 5')
        .all(user.id)
        .map(serializeFile);
      const bookmarkedLinks = db
        .prepare(
          `SELECT l.id, l.project_id, l.title, l.url, l.source, l.created_at, p.title AS project_title
           FROM project_links l
           JOIN projects p ON p.id = l.project_id
           WHERE l.user_id = ? AND l.is_bookmarked = 1
           ORDER BY l.created_at DESC LIMIT 6`
        )
        .all(user.id);
      const activity = db
        .prepare('SELECT * FROM activity_log WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
        .all(user.id)
        .map((a) => ({
          id: a.id,
          action: a.action,
          entityType: a.entity_type,
          entityTitle: a.entity_title,
          createdAt: a.created_at,
        }));

      const counts = {
        files: Number(db.prepare('SELECT COUNT(*) AS c FROM files WHERE user_id = ?').get(user.id)?.c || 0),
        projects: Number(db.prepare('SELECT COUNT(*) AS c FROM projects WHERE user_id = ?').get(user.id)?.c || 0),
        notes: Number(db.prepare('SELECT COUNT(*) AS c FROM notes WHERE user_id = ?').get(user.id)?.c || 0),
        savedLinks: Number(db.prepare('SELECT COUNT(*) AS c FROM project_links WHERE user_id = ?').get(user.id)?.c || 0),
      };

      return sendJson(res, 200, {
        storageUsedBytes,
        storageQuotaBytes: USER_STORAGE_QUOTA_BYTES,
        counts,
        recentProjects,
        recentFiles,
        recentNotes,
        bookmarkedFiles,
        bookmarkedLinks,
        activity,
      });
    }

    // FOLDERS
    if (pathname === '/api/folders' && method === 'GET') {
      const kind = urlObj.searchParams.get('kind');
      const rows = kind
        ? db
            .prepare('SELECT * FROM folders WHERE user_id = ? AND kind = ? ORDER BY name ASC')
            .all(user.id, kind)
        : db.prepare('SELECT * FROM folders WHERE user_id = ? ORDER BY name ASC').all(user.id);

      return sendJson(res, 200, {
        folders: rows.map((f) => ({
          id: f.id,
          name: f.name,
          kind: f.kind,
          createdAt: f.created_at,
        })),
      });
    }

    if (pathname === '/api/folders' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim().slice(0, 80);
      const kind = body.kind === 'notes' ? 'notes' : 'files';
      if (!name) return sendJson(res, 400, { error: 'Folder name is required.' });
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      db.prepare(
        'INSERT INTO folders (id, user_id, name, kind, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(id, user.id, name, kind, now);
      recordActivity(user.id, `Created ${kind} folder`, 'folder', name);
      return sendJson(res, 201, { folder: { id, name, kind, createdAt: now } });
    }

    const folderMatch = pathname.match(/^\/api\/folders\/([^/]+)$/);
    if (folderMatch && method === 'DELETE') {
      const folderId = decodeURIComponent(folderMatch[1]);
      const existing = db
        .prepare('SELECT * FROM folders WHERE id = ? AND user_id = ?')
        .get(folderId, user.id);
      if (!existing) return sendJson(res, 404, { error: 'Folder not found.' });
      db.prepare('DELETE FROM folders WHERE id = ? AND user_id = ?').run(folderId, user.id);
      recordActivity(user.id, 'Deleted folder', 'folder', existing.name);
      return sendJson(res, 200, { ok: true });
    }

    // FILES
    if (pathname === '/api/files' && method === 'GET') {
      const rows = db
        .prepare('SELECT * FROM files WHERE user_id = ? ORDER BY created_at DESC')
        .all(user.id);
      return sendJson(res, 200, {
        files: rows.map(serializeFile),
        storageUsedBytes: getUserStorageUsed(user.id),
        storageQuotaBytes: USER_STORAGE_QUOTA_BYTES,
        maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
      });
    }

    if (pathname === '/api/files/upload' && method === 'POST') {
      const rawNameHeader = req.headers['x-file-name'];
      const originalName = sanitizeFilename(
        rawNameHeader ? decodeURIComponent(String(rawNameHeader)) : 'upload.txt'
      );
      const ext = path.extname(originalName).replace(/^\./, '').toLowerCase();

      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return sendJson(res, 400, {
          error: `Unsupported file format (.${ext || 'unknown'}). Supported: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, CSV, PNG, JPG.`,
        });
      }

      const contentLength = Number(req.headers['content-length'] || 0);
      if (contentLength > MAX_FILE_SIZE_BYTES) {
        return sendJson(res, 413, {
          error: `File exceeds the 25 MB per-file size limit.`,
        });
      }

      const currentUsed = getUserStorageUsed(user.id);
      if (currentUsed + contentLength > USER_STORAGE_QUOTA_BYTES) {
        return sendJson(res, 413, {
          error: 'Upload would exceed your 500 MB private storage quota.',
        });
      }

      let buffer;
      try {
        buffer = await readBinaryBody(req, MAX_FILE_SIZE_BYTES);
      } catch (err) {
        if (err.message === 'FILE_TOO_LARGE') {
          return sendJson(res, 413, { error: 'File exceeds the 25 MB per-file size limit.' });
        }
        throw err;
      }

      if (buffer.length === 0) {
        return sendJson(res, 400, { error: 'Cannot upload an empty file (0 bytes).' });
      }

      if (currentUsed + buffer.length > USER_STORAGE_QUOTA_BYTES) {
        return sendJson(res, 413, {
          error: 'Upload would exceed your 500 MB private storage quota.',
        });
      }

      const folderId = req.headers['x-folder-id']
        ? String(req.headers['x-folder-id']).trim() || null
        : null;
      const projectId = req.headers['x-project-id']
        ? String(req.headers['x-project-id']).trim() || null
        : null;

      // Verify ownership of folder & project if provided
      if (folderId) {
        const ownedFolder = db
          .prepare('SELECT id FROM folders WHERE id = ? AND user_id = ?')
          .get(folderId, user.id);
        if (!ownedFolder) return sendJson(res, 400, { error: 'Invalid folder selected.' });
      }
      if (projectId) {
        const ownedProject = db
          .prepare('SELECT id FROM projects WHERE id = ? AND user_id = ?')
          .get(projectId, user.id);
        if (!ownedProject) return sendJson(res, 400, { error: 'Invalid project selected.' });
      }

      const fileId = crypto.randomUUID();
      const storedName = `${fileId}.${ext}`;
      const userDir = path.join(STORAGE_DIR, user.id);
      fs.mkdirSync(userDir, { recursive: true });
      fs.writeFileSync(path.join(userDir, storedName), buffer);

      const mimeType = ALLOWED_EXTENSIONS.get(ext) || 'application/octet-stream';
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO files (id, user_id, folder_id, project_id, original_name, stored_name, mime_type, extension, size_bytes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        fileId,
        user.id,
        folderId,
        projectId,
        originalName,
        storedName,
        mimeType,
        ext,
        buffer.length,
        now
      );

      recordActivity(user.id, 'Uploaded file', 'file', originalName);

      const savedRow = db.prepare('SELECT * FROM files WHERE id = ?').get(fileId);
      return sendJson(res, 201, { file: serializeFile(savedRow) });
    }

    const fileContentMatch = pathname.match(/^\/api\/files\/([^/]+)\/content$/);
    if (fileContentMatch && method === 'GET') {
      const fileId = decodeURIComponent(fileContentMatch[1]);
      const row = db
        .prepare('SELECT * FROM files WHERE id = ? AND user_id = ?')
        .get(fileId, user.id);
      if (!row) return sendJson(res, 404, { error: 'File not found.' });

      const diskPath = path.join(STORAGE_DIR, user.id, row.stored_name);
      if (!fs.existsSync(diskPath)) {
        return sendJson(res, 404, { error: 'File binary is missing from storage.' });
      }

      db.prepare('UPDATE files SET last_opened_at = ? WHERE id = ?').run(
        new Date().toISOString(),
        row.id
      );

      const isDownload = urlObj.searchParams.get('download') === '1';
      const disposition = isDownload ? 'attachment' : 'inline';
      const encodedName = encodeURIComponent(row.original_name);

      res.writeHead(200, {
        'Content-Type': row.mime_type,
        'Content-Length': String(row.size_bytes),
        'Content-Disposition': `${disposition}; filename="${row.original_name.replace(/"/g, '')}"; filename*=UTF-8''${encodedName}`,
        'Cache-Control': 'private, max-age=60',
      });
      fs.createReadStream(diskPath).pipe(res);
      return;
    }

    const fileMatch = pathname.match(/^\/api\/files\/([^/]+)$/);
    if (fileMatch && method === 'PATCH') {
      const fileId = decodeURIComponent(fileMatch[1]);
      const existing = db
        .prepare('SELECT * FROM files WHERE id = ? AND user_id = ?')
        .get(fileId, user.id);
      if (!existing) return sendJson(res, 404, { error: 'File not found.' });

      const body = await readJsonBody(req);
      let nextName = existing.original_name;
      if (typeof body.name === 'string' && body.name.trim()) {
        const cleaned = sanitizeFilename(body.name);
        // Preserve original file extension if user omitted it
        nextName = cleaned.toLowerCase().endsWith(`.${existing.extension}`)
          ? cleaned
          : `${cleaned}.${existing.extension}`;
      }

      const nextFolderId =
        'folderId' in body ? body.folderId || null : existing.folder_id;
      const nextProjectId =
        'projectId' in body ? body.projectId || null : existing.project_id;
      const nextBookmarked =
        typeof body.isBookmarked === 'boolean'
          ? body.isBookmarked
            ? 1
            : 0
          : existing.is_bookmarked;

      db.prepare(
        `UPDATE files SET original_name = ?, folder_id = ?, project_id = ?, is_bookmarked = ? WHERE id = ? AND user_id = ?`
      ).run(nextName, nextFolderId, nextProjectId, nextBookmarked, fileId, user.id);

      if (nextName !== existing.original_name) {
        recordActivity(user.id, 'Renamed file', 'file', nextName);
      }

      const updated = db.prepare('SELECT * FROM files WHERE id = ?').get(fileId);
      return sendJson(res, 200, { file: serializeFile(updated) });
    }

    if (fileMatch && method === 'DELETE') {
      const fileId = decodeURIComponent(fileMatch[1]);
      const existing = db
        .prepare('SELECT * FROM files WHERE id = ? AND user_id = ?')
        .get(fileId, user.id);
      if (!existing) return sendJson(res, 404, { error: 'File not found.' });

      const diskPath = path.join(STORAGE_DIR, user.id, existing.stored_name);
      if (fs.existsSync(diskPath)) {
        fs.unlinkSync(diskPath);
      }

      db.prepare('DELETE FROM files WHERE id = ? AND user_id = ?').run(fileId, user.id);
      recordActivity(user.id, 'Deleted file', 'file', existing.original_name);
      return sendJson(res, 200, { ok: true });
    }

    // RESEARCH PROJECTS
    if (pathname === '/api/projects' && method === 'GET') {
      const rows = db
        .prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC')
        .all(user.id);
      return sendJson(res, 200, { projects: rows.map(serializeProject) });
    }

    if (pathname === '/api/projects' && method === 'POST') {
      const body = await readJsonBody(req);
      const title = String(body.title || '').trim().slice(0, 140);
      const description = String(body.description || '').trim().slice(0, 2000);
      const topic = String(body.topic || 'General Research').trim().slice(0, 80);

      if (!title) return sendJson(res, 400, { error: 'Project title is required.' });

      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO projects (id, user_id, title, description, topic, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(id, user.id, title, description, topic, now, now);

      recordActivity(user.id, 'Created research project', 'project', title);
      const created = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
      return sendJson(res, 201, { project: serializeProject(created) });
    }

    const projectLinkAddMatch = pathname.match(/^\/api\/projects\/([^/]+)\/links$/);
    if (projectLinkAddMatch && method === 'POST') {
      const projectId = decodeURIComponent(projectLinkAddMatch[1]);
      const project = db
        .prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
        .get(projectId, user.id);
      if (!project) return sendJson(res, 404, { error: 'Project not found.' });

      const body = await readJsonBody(req);
      const title = String(body.title || '').trim().slice(0, 200);
      const url = String(body.url || '').trim();
      const source = String(body.source || 'Web').trim().slice(0, 60);
      const notes = String(body.notes || '').trim().slice(0, 600);

      if (!title || !/^https?:\/\//i.test(url)) {
        return sendJson(res, 400, { error: 'Please provide a title and valid http(s) URL.' });
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO project_links (id, project_id, user_id, title, url, source, notes, is_bookmarked, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, projectId, user.id, title, url, source, notes, body.isBookmarked ? 1 : 0, now);

      db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').run(now, projectId);
      recordActivity(user.id, 'Saved research link', 'link', title);

      const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
      return sendJson(res, 201, { project: serializeProject(updated) });
    }

    const projectLinkItemMatch = pathname.match(/^\/api\/projects\/([^/]+)\/links\/([^/]+)$/);
    if (projectLinkItemMatch && method === 'PATCH') {
      const projectId = decodeURIComponent(projectLinkItemMatch[1]);
      const linkId = decodeURIComponent(projectLinkItemMatch[2]);
      const body = await readJsonBody(req);
      const existing = db
        .prepare('SELECT * FROM project_links WHERE id = ? AND project_id = ? AND user_id = ?')
        .get(linkId, projectId, user.id);
      if (!existing) return sendJson(res, 404, { error: 'Link not found.' });

      const nextBookmarked =
        typeof body.isBookmarked === 'boolean'
          ? body.isBookmarked
            ? 1
            : 0
          : existing.is_bookmarked;
      db.prepare('UPDATE project_links SET is_bookmarked = ? WHERE id = ? AND user_id = ?').run(
        nextBookmarked,
        linkId,
        user.id
      );
      const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
      return sendJson(res, 200, { project: serializeProject(updated) });
    }

    if (projectLinkItemMatch && method === 'DELETE') {
      const projectId = decodeURIComponent(projectLinkItemMatch[1]);
      const linkId = decodeURIComponent(projectLinkItemMatch[2]);
      db.prepare('DELETE FROM project_links WHERE id = ? AND project_id = ? AND user_id = ?').run(
        linkId,
        projectId,
        user.id
      );
      const updated = db.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?').get(projectId, user.id);
      return sendJson(res, 200, { project: updated ? serializeProject(updated) : null });
    }

    const projectMatch = pathname.match(/^\/api\/projects\/([^/]+)$/);
    if (projectMatch && method === 'PATCH') {
      const projectId = decodeURIComponent(projectMatch[1]);
      const existing = db
        .prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
        .get(projectId, user.id);
      if (!existing) return sendJson(res, 404, { error: 'Project not found.' });

      const body = await readJsonBody(req);
      const title = String(body.title ?? existing.title).trim().slice(0, 140) || existing.title;
      const description = String(body.description ?? existing.description).trim().slice(0, 2000);
      const topic = String(body.topic ?? existing.topic).trim().slice(0, 80) || existing.topic;
      const isBookmarked =
        typeof body.isBookmarked === 'boolean'
          ? body.isBookmarked
            ? 1
            : 0
          : existing.is_bookmarked;
      const now = new Date().toISOString();

      db.prepare(
        `UPDATE projects SET title = ?, description = ?, topic = ?, is_bookmarked = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`
      ).run(title, description, topic, isBookmarked, now, projectId, user.id);

      const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
      return sendJson(res, 200, { project: serializeProject(updated) });
    }

    if (projectMatch && method === 'DELETE') {
      const projectId = decodeURIComponent(projectMatch[1]);
      const existing = db
        .prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
        .get(projectId, user.id);
      if (!existing) return sendJson(res, 404, { error: 'Project not found.' });
      db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').run(projectId, user.id);
      recordActivity(user.id, 'Deleted project', 'project', existing.title);
      return sendJson(res, 200, { ok: true });
    }

    // NOTES
    if (pathname === '/api/notes' && method === 'GET') {
      const rows = db
        .prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC')
        .all(user.id);
      return sendJson(res, 200, { notes: rows.map(serializeNote) });
    }

    if (pathname === '/api/notes' && method === 'POST') {
      const body = await readJsonBody(req);
      const title = String(body.title || 'Untitled Note').trim().slice(0, 160) || 'Untitled Note';
      const contentHtml = String(body.contentHtml || '');
      const contentText = String(body.contentText || '');
      const folderId = body.folderId || null;
      const projectId = body.projectId || null;
      const id = crypto.randomUUID();
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO notes (id, user_id, folder_id, project_id, title, content_html, content_text, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, user.id, folderId, projectId, title, contentHtml, contentText, now, now);

      recordActivity(user.id, 'Created note', 'note', title);
      const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
      return sendJson(res, 201, { note: serializeNote(row) });
    }

    const noteMatch = pathname.match(/^\/api\/notes\/([^/]+)$/);
    if (noteMatch && method === 'PATCH') {
      const noteId = decodeURIComponent(noteMatch[1]);
      const existing = db
        .prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?')
        .get(noteId, user.id);
      if (!existing) return sendJson(res, 404, { error: 'Note not found.' });

      const body = await readJsonBody(req);
      const title =
        typeof body.title === 'string' ? body.title.trim().slice(0, 160) || 'Untitled Note' : existing.title;
      const contentHtml =
        typeof body.contentHtml === 'string' ? body.contentHtml : existing.content_html;
      const contentText =
        typeof body.contentText === 'string' ? body.contentText : existing.content_text;
      const folderId = 'folderId' in body ? body.folderId || null : existing.folder_id;
      const projectId = 'projectId' in body ? body.projectId || null : existing.project_id;
      const isBookmarked =
        typeof body.isBookmarked === 'boolean'
          ? body.isBookmarked
            ? 1
            : 0
          : existing.is_bookmarked;
      const now = new Date().toISOString();

      db.prepare(
        `UPDATE notes SET title = ?, content_html = ?, content_text = ?, folder_id = ?, project_id = ?, is_bookmarked = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`
      ).run(title, contentHtml, contentText, folderId, projectId, isBookmarked, now, noteId, user.id);

      const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(noteId);
      return sendJson(res, 200, { note: serializeNote(row) });
    }

    if (noteMatch && method === 'DELETE') {
      const noteId = decodeURIComponent(noteMatch[1]);
      const existing = db
        .prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?')
        .get(noteId, user.id);
      if (!existing) return sendJson(res, 404, { error: 'Note not found.' });
      db.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').run(noteId, user.id);
      recordActivity(user.id, 'Deleted note', 'note', existing.title);
      return sendJson(res, 200, { ok: true });
    }

    // AI ASSISTANT (Real server-side provider integration; transparent setup state if unconfigured)
    if (pathname === '/api/ai/status' && method === 'GET') {
      return sendJson(res, 200, getAiProviderStatus());
    }

    if (pathname === '/api/ai/chat' && method === 'POST') {
      const status = getAiProviderStatus();
      if (!status.configured) {
        return sendJson(res, 503, {
          configured: false,
          error:
            'AI Research Assistant requires GEMINI_API_KEY or OPENAI_API_KEY configured on the server (.env).',
        });
      }

      const body = await readJsonBody(req, 4 * 1024 * 1024);
      const message = String(body.message || '').trim();
      if (!message) {
        return sendJson(res, 400, { error: 'Please enter a question or prompt.' });
      }

      const contextParts = [];

      // Attach server-read text files owned by this user
      const fileIds = Array.isArray(body.fileIds) ? body.fileIds.slice(0, 6) : [];
      for (const fileId of fileIds) {
        const fileRow = db
          .prepare('SELECT * FROM files WHERE id = ? AND user_id = ?')
          .get(String(fileId), user.id);
        if (!fileRow) continue;
        if (['txt', 'csv'].includes(fileRow.extension)) {
          const diskPath = path.join(STORAGE_DIR, user.id, fileRow.stored_name);
          if (fs.existsSync(diskPath)) {
            const text = fs.readFileSync(diskPath, 'utf8').slice(0, 14000);
            contextParts.push(`[Uploaded File: ${fileRow.original_name}]\n${text}`);
          }
        }
      }

      // Attach client-extracted PDF text if provided for files owned by user
      const extracted = Array.isArray(body.extractedContexts)
        ? body.extractedContexts.slice(0, 6)
        : [];
      for (const item of extracted) {
        if (!item?.fileId || !item?.text) continue;
        const owned = db
          .prepare('SELECT original_name FROM files WHERE id = ? AND user_id = ?')
          .get(String(item.fileId), user.id);
        if (!owned) continue;
        contextParts.push(
          `[Uploaded Document: ${owned.original_name}]\n${String(item.text).slice(0, 14000)}`
        );
      }

      // Attach selected project details & linked notes if requested
      if (body.projectId) {
        const proj = db
          .prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
          .get(String(body.projectId), user.id);
        if (proj) {
          const serialized = serializeProject(proj);
          const projNotes = db
            .prepare('SELECT title, content_text FROM notes WHERE project_id = ? AND user_id = ? LIMIT 8')
            .all(proj.id, user.id);
          contextParts.push(
            `[Research Project: ${serialized.title} (${serialized.topic})]\nDescription: ${serialized.description}\nSaved Links:\n${serialized.links
              .map((l) => `- ${l.title} (${l.url})`)
              .join('\n')}\nProject Notes:\n${projNotes
              .map((n) => `## ${n.title}\n${String(n.content_text || '').slice(0, 2000)}`)
              .join('\n\n')}`
          );
        }
      }

      // Optional: include selected note IDs
      const noteIds = Array.isArray(body.noteIds) ? body.noteIds.slice(0, 5) : [];
      for (const noteId of noteIds) {
        const noteRow = db
          .prepare('SELECT title, content_text FROM notes WHERE id = ? AND user_id = ?')
          .get(String(noteId), user.id);
        if (noteRow) {
          contextParts.push(
            `[Workspace Note: ${noteRow.title}]\n${String(noteRow.content_text || '').slice(0, 5000)}`
          );
        }
      }

      const aiResult = await runRealAiAssistant({
        message,
        mode: typeof body.mode === 'string' ? body.mode : undefined,
        contextBlock: contextParts.join('\n\n'),
        history: Array.isArray(body.history) ? body.history : [],
      });

      recordActivity(user.id, 'Used AI Research Assistant', 'ai', message.slice(0, 60));
      return sendJson(res, 200, aiResult);
    }

    return sendJson(res, 404, { error: 'API route not found.' });
  } catch (error) {
    console.error('[AxiomMap API Error]', error);
    return sendJson(res, 500, {
      error: error instanceof Error ? error.message : 'Internal server error.',
    });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[AxiomMap API] Listening on http://127.0.0.1:${PORT}`);
});
