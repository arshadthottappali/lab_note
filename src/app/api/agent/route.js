import { buildBrainstormPlan, inferSetupFromText } from '@/lib/seedData';

export async function POST(request) {
  const body = await request.json();
  const question = String(body?.question || '').trim();
  const note = body?.note || null;
  const projectBrain = body?.projectBrain || null;
  const connectedBrains = Array.isArray(body?.connectedBrains) ? body.connectedBrains : [];

  const clientKey = (request.headers.get('x-ai-key') || '').trim();
  const clientProvider = (request.headers.get('x-ai-provider') || '').trim();

  const geminiKey = process.env.GEMINI_API_KEY || (clientProvider !== 'openai' ? clientKey : '');
  const openaiKey = process.env.OPENAI_API_KEY || (clientProvider === 'openai' ? clientKey : '');

  if (!question) {
    return Response.json({ error: 'Missing question' }, { status: 400 });
  }

  if (geminiKey || openaiKey) {
    const noteCtx = note && (note.title || note.body || (note.pts && note.pts.length))
      ? `\nActive note (${note.topic || 'My Research'}): Title="${note.title || ''}", Tags="${(note.tags || []).join(', ')}", Points=${(note.pts || []).length}, Body="${String(note.body || '').slice(0, 700)}"`
      : '\nActive note is currently blank.';

    const brainCtx = projectBrain && (projectBrain.goal || (projectBrain.papers && projectBrain.papers.length))
      ? `\nActive Project Brain — ONLY reference if relevant to the user's question: Goal="${projectBrain.goal || ''}", Papers="${(projectBrain.papers || []).slice(0, 3).join(' | ')}"`
      : '';

    const crossCtx = connectedBrains.length
      ? `\nConnected Obsidian Project Brains: ${connectedBrains.map(cb => `${cb.name} (Goal: ${cb.goal || 'n/a'})`).join('; ')}`
      : '';

    const sysPrompt =
      'You are a rigorous, practical experimental lab co-researcher inside an Electronic Lab Notebook. ' +
      'CRITICAL RULE: Never make unasked assumptions (for example, do NOT inject pump-probe, specific oxides, or unrelated devices unless the user explicitly asked about them). ' +
      'When asked how to perform a technique or plan an experiment, respond concisely in plain text with: ' +
      '1) Step-by-step bench protocol (3-4 crisp bullets), ' +
      '2) Concrete tunable parameters & typical lab ranges (3-5 bullets explaining what each controls), ' +
      '3) A 3-run single-variable starting matrix, and ' +
      '4) Final line starting with "Recommended setup: <exact device name>". Keep total response under 190 words.';

    const userPrompt = `Researcher question: ${question}${noteCtx}${brainCtx}${crossCtx}`;

    try {
      let text = '';
      let providerUsed = '';
      if (openaiKey && (!process.env.GEMINI_API_KEY || clientProvider === 'openai')) {
        providerUsed = process.env.OPENAI_API_KEY ? 'OpenAI (Server)' : 'OpenAI';
        const resp = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${openaiKey}` },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            temperature: 0.3,
            max_tokens: 650,
            messages: [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: userPrompt }
            ]
          })
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data?.error?.message || `HTTP ${resp.status}`);
        text = data?.choices?.[0]?.message?.content || '';
      } else {
        providerUsed = process.env.GEMINI_API_KEY ? 'Gemini (Server)' : 'Gemini';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 650 }
          })
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data?.error?.message || `HTTP ${resp.status}`);
        text = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
      }

      const setupMatch = text.match(/Recommended setup:\s*([^\n.]+)/i);
      const setup = setupMatch ? setupMatch[1].trim() : inferSetupFromText(`${question} ${text}`);
      return Response.json({
        source: 'live-llm',
        provider: providerUsed,
        text: text.trim(),
        setup
      });
    } catch (err) {
      return Response.json({
        source: 'error',
        error: String(err.message || err),
        fallbackPlan: buildBrainstormPlan(question)
      }, { status: 200 });
    }
  }

  // Deterministic, assumption-free server KB fallback when no server/client API key is configured
  const plan = buildBrainstormPlan(question);
  return Response.json({
    source: 'server-kb',
    provider: 'Built-in Lab KB',
    plan,
    setup: plan.setup1
  });
}
