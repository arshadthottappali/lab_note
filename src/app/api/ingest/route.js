import { loadWorkspace, saveWorkspace, storeImmutableRawFile } from '@/lib/db';
import { evaluateCurveFits, parseRawMeasurementText } from '@/lib/science';

export async function POST(request) {
  const contentType = request.headers.get('content-type') || '';
  let filename = 'measurement.csv';
  let rawText = '';
  let noteId = null;
  let instrumentId = null;
  let quickNote = '';
  let topic = '';

  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData();
    const file = form.get('file');
    noteId = form.get('noteId') || null;
    instrumentId = form.get('instrumentId') || null;
    quickNote = String(form.get('quickNote') || '');
    topic = String(form.get('topic') || '');
    if (file && typeof file.text === 'function') {
      filename = file.name || filename;
      rawText = await file.text();
    }
  } else {
    const body = await request.json();
    filename = body.filename || filename;
    rawText = body.content || '';
    noteId = body.noteId || null;
    instrumentId = body.instrumentId || null;
    quickNote = String(body.quickNote || '');
    topic = String(body.topic || '');
  }

  let archive = { sha256: '', storedName: '', bytes: 0 };
  let parsed = { pts: [], xLabel: 'X', yLabel: 'Signal', extractedTags: [] };
  let fitResult = null;

  if (rawText && rawText.trim()) {
    archive = await storeImmutableRawFile(filename, rawText);
    parsed = parseRawMeasurementText(filename, rawText);
    if (parsed.pts.length >= 2) {
      fitResult = evaluateCurveFits(parsed.pts, { xLabel: parsed.xLabel, yLabel: parsed.yLabel });
    }
  }

  // If sent from a Bench QR Sticker (/qr/[instrumentId]), persist directly into the workspace!
  if (instrumentId) {
    const ws = await loadWorkspace();
    const inst = (ws.instruments || []).find(i => i.id === instrumentId);
    const instName = inst ? inst.name : instrumentId;
    const defaultTopic = topic || ws.notes?.[0]?.topic || 'My Research';
    const cleanStem = rawText ? filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') : `${instName} bench log`;

    const bestFitKey = fitResult?.bestModel?.key || 'linear';
    const newNote = {
      id: 'n-qr-' + Date.now(),
      dateLabel: 'Just now (QR)',
      shortSub: parsed.pts.length >= 2 ? `${parsed.pts.length} pts (QR)` : 'QR bench note',
      topic: defaultTopic,
      privateNote: true,
      failed: false,
      kind: 'custom',
      fitType: bestFitKey,
      file: rawText ? filename : '',
      sha256: archive.sha256,
      customMeta: parsed.pts.length >= 2 ? { isCustom: true, xLabel: parsed.xLabel, yLabel: parsed.yLabel } : null,
      title: cleanStem,
      tags: [instName, ...(parsed.extractedTags || []), ...(parsed.pts.length >= 2 ? [`${parsed.pts.length} readings`] : ['Bench QR'])],
      body: quickNote.trim() || `Captured via ${instName} bench QR sticker.`,
      pts: parsed.pts
    };

    ws.notes = [newNote, ...(ws.notes || [])];

    // Match active Today calendar booking on this instrument if present
    (ws.calDays || []).forEach(d => {
      if (!d.isToday) return;
      (d.events || []).forEach(ev => {
        if (ev.equip.toLowerCase().includes(instName.split(' ')[0].toLowerCase())) {
          ev.status = 'Logged via QR ✓';
          ev.tone = 'soft-success';
        }
      });
    });

    await saveWorkspace(ws);
    return Response.json({
      ok: true,
      note: newNote,
      archive,
      parsed,
      fitResult
    });
  }

  return Response.json({
    ok: true,
    noteId,
    filename,
    archive,
    parsed,
    fitResult
  });
}
