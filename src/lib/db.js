// Persistent Server Storage Adapter (Atomic Disk Persistence + Immutable SHA-256 Raw Files)
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createEmptyWorkspace, createPersonalWorkspace, createSampleWorkspace } from './seedData';

function resolveDataDir() {
  if (process.env.LABNOTE_DATA_DIR) return process.env.LABNOTE_DATA_DIR;
  // On Vercel serverless, root is read-only; /tmp is writable when Supabase isn't configured yet
  if (process.env.VERCEL) return '/tmp/lab_note_data';
  return path.join(process.cwd(), 'data');
}

async function ensureDirs(scope = 'demo') {
  const dir = resolveDataDir();
  const rawDir = path.join(dir, 'raw_files');
  await fs.mkdir(/*turbopackIgnore: true*/ rawDir, { recursive: true });
  const fileName = scope === 'personal' ? 'personal_workspace.json' : 'workspace.json';
  return { dir, rawDir, wsPath: path.join(/*turbopackIgnore: true*/ dir, fileName) };
}

export async function loadWorkspace(scope = 'demo') {
  const { wsPath } = await ensureDirs(scope);
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ wsPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.notes)) return parsed;
  } catch (_) {
    // Initialize fresh workspace on first boot
  }
  const initial = scope === 'personal' ? createPersonalWorkspace() : createSampleWorkspace();
  await saveWorkspace(initial, scope);
  return initial;
}

export async function saveWorkspace(ws, scope = 'demo') {
  const { wsPath } = await ensureDirs(scope);
  const payload = {
    ...ws,
    updatedAt: new Date().toISOString()
  };
  const tmpPath = `${wsPath}.tmp`;
  await fs.writeFile(/*turbopackIgnore: true*/ tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  await fs.rename(/*turbopackIgnore: true*/ tmpPath, wsPath);
  return payload;
}

export async function resetWorkspace(mode = 'sample', scope = 'demo') {
  const fresh =
    mode === 'personal'
      ? createPersonalWorkspace()
      : mode === 'empty'
        ? createEmptyWorkspace()
        : createSampleWorkspace();
  return saveWorkspace(fresh, scope);
}

export async function storeImmutableRawFile(filename, content) {
  const { rawDir } = await ensureDirs('demo');
  const buf = Buffer.isBuffer(content) ? content : Buffer.from(String(content || ''), 'utf8');
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const safeName = String(filename || 'measurement.csv').replace(/[^a-zA-Z0-9._-]/g, '_');
  const storedName = `${sha256.slice(0, 16)}_${safeName}`;
  const fullPath = path.join(rawDir, storedName);
  try {
    await fs.access(/*turbopackIgnore: true*/ fullPath);
  } catch (_) {
    await fs.writeFile(/*turbopackIgnore: true*/ fullPath, buf, { mode: 0o444 });
  }
  return { sha256, storedName, bytes: buf.length };
}
