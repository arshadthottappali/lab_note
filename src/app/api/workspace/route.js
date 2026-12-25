import { connection } from 'next/server';
import { loadWorkspace, resetWorkspace, saveWorkspace } from '@/lib/db';

export async function GET() {
  await connection();
  const workspace = await loadWorkspace();
  return Response.json({
    workspace,
    aiMode: 'user-byok'
  });
}

export async function PUT(request) {
  const body = await request.json();
  if (!body || !body.workspace) {
    return Response.json({ error: 'Missing workspace payload' }, { status: 400 });
  }
  const saved = await saveWorkspace(body.workspace);
  return Response.json({ workspace: saved, aiMode: 'user-byok' });
}

export async function POST(request) {
  const body = await request.json();
  if (body?.action === 'reset') {
    const ws = await resetWorkspace(body.mode === 'empty' ? 'empty' : 'sample');
    return Response.json({ workspace: ws, aiMode: 'user-byok' });
  }
  return Response.json({ error: 'Unknown action' }, { status: 400 });
}
