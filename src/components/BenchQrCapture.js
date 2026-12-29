'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { formatLocalISODate, formatNoteTimestamp } from '@/lib/seedData';

export default function BenchQrCapture({ instrumentId }) {
  const [instName, setInstName] = useState(instrumentId);
  const [projects, setProjects] = useState(['Polymer Spectroscopy']);
  const [topic, setTopic] = useState('Polymer Spectroscopy');
  const [quickNote, setQuickNote] = useState('');
  const [fileObj, setFileObj] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [isPersonalVault, setIsPersonalVault] = useState(true);

  useEffect(() => {
    let usedPersonal = false;
    try {
      const mode = localStorage.getItem('ln_app_mode') || 'personal';
      const rawPersonal = localStorage.getItem('ln_personal_vault_v1');
      if (mode === 'personal' && rawPersonal) {
        const pws = JSON.parse(rawPersonal);
        if (pws && Array.isArray(pws.notes)) {
          usedPersonal = true;
          setIsPersonalVault(true);
          const found = (pws.instruments || []).find(i => i.id === instrumentId);
          if (found) setInstName(found.name);
          const pSet = new Set([
            ...Object.keys(pws.projectBrains || {}),
            ...(pws.notes || []).map(n => n.topic).filter(Boolean)
          ]);
          const list = Array.from(pSet);
          if (list.length) {
            setProjects(list);
            setTopic(list[0]);
          }
        }
      }
    } catch (_) {}

    if (!usedPersonal) {
      setIsPersonalVault(false);
      fetch('/api/workspace')
        .then(r => r.json())
        .then(data => {
          const ws = data?.workspace;
          if (!ws) return;
          const found = (ws.instruments || []).find(i => i.id === instrumentId);
          if (found) setInstName(found.name);
          const pSet = new Set([
            ...Object.keys(ws.projectBrains || {}),
            ...(ws.notes || []).map(n => n.topic).filter(Boolean)
          ]);
          const list = Array.from(pSet);
          if (list.length) {
            setProjects(list);
            setTopic(list[0]);
          }
        })
        .catch(() => {});
    }
  }, [instrumentId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const form = new FormData();
      // Only let server mutate shared demo workspace when NOT in personal browser vault
      if (!isPersonalVault) form.append('instrumentId', instrumentId);
      form.append('topic', topic);
      form.append('quickNote', quickNote);
      if (fileObj) form.append('file', fileObj);

      const resp = await fetch('/api/ingest', { method: 'POST', body: form });
      const data = await resp.json();

      if (isPersonalVault && data?.ok) {
        const now = new Date();
        const todayISO = formatLocalISODate(now);
        const parsed = data.parsed || { pts: [], xLabel: 'X', yLabel: 'Signal', extractedTags: [] };
        const bestKey = data.fitResult?.bestModel?.key || 'linear';
        const cleanStem = fileObj?.name
          ? fileObj.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')
          : `${instName} bench log`;

        const newNote = {
          id: 'n-qr-' + Date.now(),
          dateLabel: `${formatNoteTimestamp(now)} (QR)`,
          shortSub: parsed.pts?.length >= 2 ? `${parsed.pts.length} pts (QR)` : 'QR bench note',
          topic,
          privateNote: true,
          failed: false,
          kind: 'custom',
          fitType: bestKey,
          file: fileObj?.name || '',
          sha256: data.archive?.sha256 || '',
          customMeta: parsed.pts?.length >= 2 ? { isCustom: true, xLabel: parsed.xLabel, yLabel: parsed.yLabel } : null,
          title: cleanStem,
          tags: [
            instName,
            ...(parsed.extractedTags || []),
            ...(parsed.pts?.length >= 2 ? [`${parsed.pts.length} pts`] : ['Bench QR'])
          ],
          body: quickNote.trim() || `Captured via ${instName} bench QR sticker.`,
          pts: parsed.pts || []
        };

        try {
          const rawPersonal = localStorage.getItem('ln_personal_vault_v1');
          if (rawPersonal) {
            const pws = JSON.parse(rawPersonal);
            pws.notes = [newNote, ...(pws.notes || [])];
            const firstWord = instName.split(' ')[0].toLowerCase();
            pws.calEvents = (pws.calEvents || []).map(ev =>
              ev.dateISO === todayISO && String(ev.equip || '').toLowerCase().includes(firstWord)
                ? { ...ev, status: 'Logged via QR ✓', tone: 'soft-success' }
                : ev
            );
            pws.updatedAt = now.toISOString();
            localStorage.setItem('ln_personal_vault_v1', JSON.stringify(pws));
          }
        } catch (_) {}

        setResult({ ...data, note: newNote });
      } else {
        setResult(data);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', padding: '28px 16px' }}>
      <div className="wrap-narrow">
        <div className="row-between" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="logo">L</div>
            <div>
              <div className="eyebrow-mono">
                BENCH QR CAPTURE · {isPersonalVault ? 'MY LAB VAULT' : 'DEMO SANDBOX'}
              </div>
              <h1 className="serif-heading" style={{ fontSize: 20 }}>
                {instName}
              </h1>
            </div>
          </div>
          <Link href="/" className="btn">
            ← Lab Notebook
          </Link>
        </div>

        <section className="sheet" style={{ padding: 20, gap: 15 }}>
          {result?.ok ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="soft-success" style={{ padding: 12, borderRadius: 10, fontSize: 13 }}>
                <strong>✓ Logged into &ldquo;{result.note?.topic}&rdquo;</strong>
                <div style={{ marginTop: 4, color: 'var(--muted)', fontSize: 12 }}>
                  Note: <strong>{result.note?.title}</strong>
                  {result.archive?.sha256 ? (
                    <> · Raw SHA-256: <code>{result.archive.sha256.slice(0, 12)}…</code></>
                  ) : null}
                  {result.fitResult?.bestModel ? (
                    <> · Auto-fit: {result.fitResult.bestModel.name} ({(result.fitResult.bestModel.r2 * 100).toFixed(1)}%)</>
                  ) : null}
                </div>
              </div>
              <div className="row-between">
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setResult(null);
                    setFileObj(null);
                    setQuickNote('');
                  }}
                >
                  Log Another Run
                </button>
                <Link href="/" className="btn btn-primary">
                  Open in Lab Notebook →
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label htmlFor="qr-project-select" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  1. Project Folder
                </label>
                <select
                  id="qr-project-select"
                  className="select"
                  style={{ width: '100%' }}
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                >
                  {projects.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="qr-file-input" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  2. Raw Sweep / Spectrum File <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(.csv, .txt, .xy, .dat, .tsv — optional)</span>
                </label>
                <input
                  id="qr-file-input"
                  type="file"
                  accept=".csv,.txt,.xy,.dat,.tsv"
                  className="input"
                  style={{ width: '100%' }}
                  onChange={e => setFileObj(e.target.files?.[0] || null)}
                />
              </div>

              <div>
                <label htmlFor="qr-note-input" style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  3. Quick Bench Conditions / Observation
                </label>
                <textarea
                  id="qr-note-input"
                  rows={3}
                  className="textarea"
                  style={{ width: '100%' }}
                  placeholder={`e.g. ${instName}: 2000 rpm, 45 s, 10 mg/mL in chlorobenzene, uniform film`}
                  value={quickNote}
                  onChange={e => setQuickNote(e.target.value)}
                />
              </div>

              <div className="row-between" style={{ paddingTop: 6, borderTop: '1px solid var(--line)' }}>
                <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  Immutable SHA-256 raw checksum computed automatically
                </span>
                <button id="btn-qr-submit" type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Uploading…' : 'Send to My Notebook ✓'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
