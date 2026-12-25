// Persistent Server Storage Adapter (Atomic Disk Persistence + Immutable SHA-256 Raw Files)
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createEmptyWorkspace, createSampleWorkspace } from './seedData';

function resolveDataDir() {
  if (process.env.LABNOTE_DATA_DIR) return process.env.LABNOTE_DATA_DIR;
  // On Vercel serverless, root is read-only; /tmp is writable when Supabase isn't configured yet
  if (process.env.VERCEL) return '/tmp/lab_note_data';
  return path.join(process.cwd(), 'data');
}

async function ensureDirs() {
  const dir = resolveDataDir();
  const rawDir = path.join(dir, 'raw_files');
  await fs.mkdir(/*turbopackIgnore: true*/ rawDir, { recursive: true });
  return { dir, rawDir, wsPath: path.join(dir, 'workspace.json') };
}

export async function loadWorkspace() {
  const { wsPath } = await ensureDirs();
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ wsPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.notes)) return parsed;
  } catch (_) {
    // Initialize fresh Sample Lab workspace on first boot
  }
  const initial = createSampleWorkspace();
  await saveWorkspace(initial);
  return initial;
}

export async function saveWorkspace(ws) {
  const { wsPath } = await ensureDirs();
  const payload = {
    ...ws,
    updatedAt: new Date().toISOString()
  };
  const tmpPath = `${wsPath}.tmp`;
  await fs.writeFile(/*turbopackIgnore: true*/ tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  await fs.rename(/*turbopackIgnore: true*/ tmpPath, wsPath);
  return payload;
}

export async function resetWorkspace(mode = 'sample') {
  const fresh = mode === 'empty' ? createEmptyWorkspace() : createSampleWorkspace();
  return saveWorkspace(fresh);
}

export async function storeImmutableRawFile(filename, content) {
  const { rawDir } = await ensureDirs();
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
