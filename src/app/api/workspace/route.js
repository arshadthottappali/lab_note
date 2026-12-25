import { connection } from 'next/server';
import { loadWorkspace, resetWorkspace, saveWorkspace } from '@/lib/db';

function getServerAiStatus() {
  if (process.env.GEMINI_API_KEY) return { enabled: true, provider: 'Gemini (Server)' };
  if (process.env.OPENAI_API_KEY) return { enabled: true, provider: 'OpenAI (Server)' };
  return { enabled: false, provider: null };
}

export async function GET() {
  await connection();
  const workspace = await loadWorkspace();
  return Response.json({
    workspace,
    serverAi: getServerAiStatus()
  });
}

export async function PUT(request) {
  const body = await request.json();
  if (!body || !body.workspace) {
    return Response.json({ error: 'Missing workspace payload' }, { status: 400 });
  }
  const saved = await saveWorkspace(body.workspace);
  return Response.json({ workspace: saved, serverAi: getServerAiStatus() });
}

export async function POST(request) {
  const body = await request.json();
  if (body?.action === 'reset') {
    const ws = await resetWorkspace(body.mode === 'empty' ? 'empty' : 'sample');
    return Response.json({ workspace: ws, serverAi: getServerAiStatus() });
  }
  return Response.json({ error: 'Unknown action' }, { status: 400 });
}
