import { evaluateCurveFits } from '@/lib/science';

export async function POST(request) {
  const body = await request.json();
  const pts = Array.isArray(body?.pts) ? body.pts : [];
  const meta = body?.meta || null;
  const model = body?.model || 'pf';
  const result = evaluateCurveFits(pts, meta, model);
  return Response.json(result);
}
