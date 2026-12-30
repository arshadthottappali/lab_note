// Private Multi-Device Supabase Cloud Vault + `jj`-Style Operation & Revision Undo Engine
// Zero external dependencies — speaks standard PostgREST directly from the researcher's browser.

export const CLOUD_CFG_STORAGE_KEY = 'ln_supabase_cfg_v1';
export const LOCAL_REVISIONS_KEY = 'ln_vault_revisions_v1';
export const MAX_LOCAL_REVISIONS = 25;

export const CLOUD_VAULT_SQL_SETUP = `-- Paste into Supabase -> SQL Editor -> Run (10 seconds)
create table if not exists public.lab_vaults (
  vault_key text primary key,
  workspace jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.lab_vault_revisions (
  id text primary key,
  vault_key text not null,
  actor text not null default 'human',
  op_label text not null,
  note_id text not null default '',
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lab_vault_rev_key
  on public.lab_vault_revisions (vault_key, created_at desc);

alter table public.lab_vaults enable row level security;
alter table public.lab_vault_revisions enable row level security;

drop policy if exists "Vault key access" on public.lab_vaults;
create policy "Vault key access" on public.lab_vaults
  for all using (true) with check (length(vault_key) >= 16);

drop policy if exists "Vault revisions access" on public.lab_vault_revisions;
create policy "Vault revisions access" on public.lab_vault_revisions
  for all using (true) with check (length(vault_key) >= 16);`;

export function generateVaultSecretKey() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(14);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    return `vlt_${hex}`;
  }
  return `vlt_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export function normalizeSupabaseUrl(raw) {
  return String(raw || '')
    .trim()
    .replace(/\/+$/, '');
}

export function isCloudConfigComplete(cfg) {
  if (!cfg) return false;
  const u = normalizeSupabaseUrl(cfg.url);
  const k = String(cfg.anonKey || '').trim();
  const v = String(cfg.vaultKey || '').trim();
  return Boolean(u.startsWith('https://') && k.length >= 20 && v.length >= 16);
}

export function loadCloudVaultConfig() {
  const envUrl =
    typeof process !== 'undefined' ? normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL || '') : '';
  const envKey = typeof process !== 'undefined' ? String(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim() : '';

  try {
    const raw = localStorage.getItem(CLOUD_CFG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        url: normalizeSupabaseUrl(parsed?.url || envUrl),
        anonKey: String(parsed?.anonKey || envKey).trim(),
        vaultKey: String(parsed?.vaultKey || '').trim(),
        enabled: Boolean(parsed?.enabled)
      };
    }
  } catch (_) {}

  return {
    url: envUrl,
    anonKey: envKey,
    vaultKey: '',
    enabled: false
  };
}

export function saveCloudVaultConfig(cfg) {
  const clean = {
    url: normalizeSupabaseUrl(cfg?.url),
    anonKey: String(cfg?.anonKey || '').trim(),
    vaultKey: String(cfg?.vaultKey || '').trim(),
    enabled: Boolean(cfg?.enabled)
  };
  try {
    localStorage.setItem(CLOUD_CFG_STORAGE_KEY, JSON.stringify(clean));
  } catch (_) {}
  return clean;
}

// End-to-end client-only `#pair=...` hash link (fragments are NEVER sent over HTTP to Vercel server logs)
export function buildDevicePairingUrl(origin, cfg) {
  if (!isCloudConfigComplete(cfg)) return '';
  const payload = JSON.stringify({
    u: normalizeSupabaseUrl(cfg.url),
    k: String(cfg.anonKey).trim(),
    v: String(cfg.vaultKey).trim()
  });
  const b64 = btoa(encodeURIComponent(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${origin}/#pair=${b64}`;
}

export function parseDevicePairingHash(hashString) {
  const h = String(hashString || '');
  const m = h.match(/[#&]pair=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    let b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const json = decodeURIComponent(atob(b64));
    const parsed = JSON.parse(json);
    const candidate = {
      url: normalizeSupabaseUrl(parsed?.u),
      anonKey: String(parsed?.k || '').trim(),
      vaultKey: String(parsed?.v || '').trim(),
      enabled: true
    };
    return isCloudConfigComplete(candidate) ? candidate : null;
  } catch (_) {
    return null;
  }
}

function buildHeaders(anonKey, extra = {}) {
  return {
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`,
    'Content-Type': 'application/json',
    ...extra
  };
}

export async function pullWorkspaceFromSupabase(cfg) {
  if (!isCloudConfigComplete(cfg)) throw new Error('Incomplete Supabase Cloud Vault config');
  const endpoint = `${normalizeSupabaseUrl(cfg.url)}/rest/v1/lab_vaults?vault_key=eq.${encodeURIComponent(
    cfg.vaultKey
  )}&select=workspace,updated_at&limit=1`;
  const resp = await fetch(endpoint, {
    method: 'GET',
    headers: buildHeaders(cfg.anonKey),
    cache: 'no-store'
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(
      resp.status === 404 || errText.includes('lab_vaults')
        ? 'Table public.lab_vaults not found — run the 1-click SQL setup in Supabase SQL Editor first.'
        : `Supabase HTTP ${resp.status}: ${errText.slice(0, 140)}`
    );
  }
  const rows = await resp.json();
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return {
    workspace: rows[0]?.workspace || null,
    updatedAt: rows[0]?.updated_at || rows[0]?.workspace?.updatedAt || ''
  };
}

export async function pushWorkspaceToSupabase(cfg, workspace) {
  if (!isCloudConfigComplete(cfg)) throw new Error('Incomplete Supabase Cloud Vault config');
  const nowIso = new Date().toISOString();
  const stamped = { ...workspace, updatedAt: workspace?.updatedAt || nowIso };
  const endpoint = `${normalizeSupabaseUrl(cfg.url)}/rest/v1/lab_vaults?on_conflict=vault_key`;
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: buildHeaders(cfg.anonKey, {
      Prefer: 'resolution=merge-duplicates,return=minimal'
    }),
    body: JSON.stringify([
      {
        vault_key: cfg.vaultKey,
        workspace: stamped,
        updated_at: stamped.updatedAt
      }
    ])
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(
      errText.includes('lab_vaults')
        ? 'Table public.lab_vaults missing — paste the SQL setup into Supabase SQL Editor.'
        : `Supabase HTTP ${resp.status}: ${errText.slice(0, 140)}`
    );
  }
  return stamped;
}

// `jj`-Style Operation & Revision Undo History
export function loadLocalRevisions() {
  try {
    const raw = localStorage.getItem(LOCAL_REVISIONS_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) return list;
    }
  } catch (_) {}
  return [];
}

export function recordLocalRevision({ actor = 'human', label, noteId = '', beforeWorkspace }) {
  if (!beforeWorkspace || !Array.isArray(beforeWorkspace.notes)) return loadLocalRevisions();
  const entry = {
    id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    actor, // 'agent' | 'human'
    opLabel: label || 'Workspace update',
    noteId,
    createdAt: new Date().toISOString(),
    snapshot: JSON.parse(JSON.stringify(beforeWorkspace))
  };
  const existing = loadLocalRevisions();
  const next = [entry, ...existing].slice(0, MAX_LOCAL_REVISIONS);
  try {
    localStorage.setItem(LOCAL_REVISIONS_KEY, JSON.stringify(next));
  } catch (_) {}
  return { entry, list: next };
}

export async function pushRevisionToSupabase(cfg, entry) {
  if (!isCloudConfigComplete(cfg) || !cfg.enabled || !entry) return;
  try {
    const endpoint = `${normalizeSupabaseUrl(cfg.url)}/rest/v1/lab_vault_revisions?on_conflict=id`;
    await fetch(endpoint, {
      method: 'POST',
      headers: buildHeaders(cfg.anonKey, {
        Prefer: 'resolution=merge-duplicates,return=minimal'
      }),
      body: JSON.stringify([
        {
          id: entry.id,
          vault_key: cfg.vaultKey,
          actor: entry.actor || 'human',
          op_label: entry.opLabel || 'Update',
          note_id: entry.noteId || '',
          snapshot: entry.snapshot,
          created_at: entry.createdAt
        }
      ])
    });
  } catch (_) {
    // Revisions table is optional enhancement; local revisions always persist
  }
}

export async function pullRevisionsFromSupabase(cfg) {
  if (!isCloudConfigComplete(cfg) || !cfg.enabled) return null;
  try {
    const endpoint = `${normalizeSupabaseUrl(cfg.url)}/rest/v1/lab_vault_revisions?vault_key=eq.${encodeURIComponent(
      cfg.vaultKey
    )}&select=id,actor,op_label,note_id,snapshot,created_at&order=created_at.desc&limit=20`;
    const resp = await fetch(endpoint, {
      method: 'GET',
      headers: buildHeaders(cfg.anonKey),
      cache: 'no-store'
    });
    if (!resp.ok) return null;
    const rows = await resp.json();
    if (!Array.isArray(rows)) return null;
    return rows.map(r => ({
      id: r.id,
      actor: r.actor || 'human',
      opLabel: r.op_label || 'Update',
      noteId: r.note_id || '',
      createdAt: r.created_at,
      snapshot: r.snapshot
    }));
  } catch (_) {
    return null;
  }
}
