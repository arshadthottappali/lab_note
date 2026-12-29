import { connection } from 'next/server';
import { loadWorkspace, resetWorkspace, saveWorkspace } from '@/lib/db';

function resolveScope(url) {
  const { searchParams } = new URL(url);
  return searchParams.get('scope') === 'personal' ? 'personal' : 'demo';
}

export async function GET(request) {
  await connection();
  const scope = resolveScope(request.url);
  // On public Vercel without user auth, never expose a shared server file for personal mode
  if (scope === 'personal' && process.env.VERCEL) {
    return Response.json({
      workspace: null,
      isServerlessPublic: true,
      aiMode: 'user-byok'
    });
  }
  const workspace = await loadWorkspace(scope);
  return Response.json({
    workspace,
    isServerlessPublic: Boolean(process.env.VERCEL),
    aiMode: 'user-byok'
  });
}

export async function PUT(request) {
  const scope = resolveScope(request.url);
  const body = await request.json();
  if (!body || !body.workspace) {
    return Response.json({ error: 'Missing workspace payload' }, { status: 400 });
  }
  if (scope === 'personal' && process.env.VERCEL) {
    return Response.json({
      workspace: { ...body.workspace, updatedAt: new Date().toISOString() },
      isServerlessPublic: true,
      aiMode: 'user-byok'
    });
  }
  const saved = await saveWorkspace(body.workspace, scope);
  return Response.json({
    workspace: saved,
    isServerlessPublic: Boolean(process.env.VERCEL),
    aiMode: 'user-byok'
  });
}

export async function POST(request) {
  const scope = resolveScope(request.url);
  const body = await request.json();
  if (body?.action === 'reset') {
    const mode = body.mode === 'personal' ? 'personal' : body.mode === 'empty' ? 'empty' : 'sample';
    const ws = await resetWorkspace(mode, scope);
    return Response.json({
      workspace: ws,
      isServerlessPublic: Boolean(process.env.VERCEL),
      aiMode: 'user-byok'
    });
  }
  return Response.json({ error: 'Unknown action' }, { status: 400 });
}
