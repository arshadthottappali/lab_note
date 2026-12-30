'use client';

import { useMemo, useRef, useState } from 'react';

// Curated DESIGN.md scientific palette (warm copper, spectroscopy teal, botanical emerald, warm ochre — zero purple)
const PROJ_COLORS = ['var(--accent-copper)', 'var(--accent-teal)', 'var(--success)', 'var(--warning)'];

export function extractOutgoingNotes(note, notes) {
  if (!note || !Array.isArray(notes)) return [];
  const found = [];
  const seen = new Set([note.id]);
  const body = String(note.body || '');
  const regex = /\[\[([^\]]+)\]\]/g;
  let m;
  while ((m = regex.exec(body)) !== null) {
    const token = m[1].trim().toLowerCase();
    if (!token) continue;
    const target = notes.find(
      x =>
        !seen.has(x.id) &&
        ((x.title || '').trim().toLowerCase() === token ||
          x.id.toLowerCase() === token ||
          ((x.title || '').trim().length >= 4 &&
            ((x.title || '').trim().toLowerCase().includes(token) ||
              token.includes((x.title || '').trim().toLowerCase()))))
    );
    if (target) {
      seen.add(target.id);
      found.push(target);
    }
  }
  return found;
}

export function extractBacklinkNotes(note, notes) {
  if (!note || !Array.isArray(notes)) return [];
  return notes.filter(x => x.id !== note.id && extractOutgoingNotes(x, notes).some(t => t.id === note.id));
}

function detectSharedConcepts(notes, projectBrains) {
  const rules = [
    { id: 'c:thermal', label: '#Thermal Ordering', re: /°c|degc|\banneal|ramp|heated|baked|liquid-crystalline|cooling|hotplate/i },
    { id: 'c:traps', label: '#Trap & Polaron States', re: /trap|leak|barrier|polaron|vibronic|exciton|pinhole|frenkel|spano/i },
    { id: 'c:thinfilm', label: '#Thin-Film / Spin-Cast', re: /film|\bnm\b|quartz|spin|sol-gel|pad|amorphous|rpm/i },
    { id: 'c:elec', label: '#Keithley / LCR', re: /keithley|lcr|capacitance|k\s*=\s*18|dielectric|dark current/i },
    { id: 'c:optics', label: '#UV-Vis / Pump-Probe', re: /uv-vis|uvvis|pump-probe|optics|532\s*nm|absorption/i },
    { id: 'c:xrd', label: '#Shared XRD / Phase', re: /\bxrd\b|phase|crystal|grain|crack/i }
  ];
  const results = [];
  rules.forEach(rule => {
    const matchedNotes = [];
    const matchedProjs = new Set();
    notes.forEach(n => {
      const isBlank = !String(n.title || '').trim() && !String(n.body || '').trim() && !(n.pts && n.pts.length);
      if (isBlank && notes.length > 1) return;
      const brain = projectBrains?.[n.topic] || {};
      const blob = [n.title, n.body, n.file, ...(n.tags || []), brain.goal, ...(brain.papers || [])].join(' ');
      if (rule.re.test(blob)) {
        matchedNotes.push(n);
        if (n.topic) matchedProjs.add(n.topic);
      }
    });
    if (matchedNotes.length >= 2 || matchedProjs.size >= 2) {
      results.push({
        id: rule.id,
        label: rule.label,
        noteIds: matchedNotes.map(n => n.id),
        projs: Array.from(matchedProjs),
        isCrossBridge: matchedProjs.size >= 2
      });
    }
  });
  return results;
}

export default function BrainGraphView({
  notes,
  projectBrains,
  projects,
  activeNoteId,
  areBrainsLinked,
  onToggleBrainsLinked,
  onLinkTwoNotes,
  onJumpToNote,
  onEditBrain,
  onCreateProject,
  onSpawnCrossBrainPlan
}) {
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const [positions, setPositions] = useState({});
  const [graphAgentOpen, setGraphAgentOpen] = useState(false);
  const [agentMode, setAgentMode] = useState(null);
  const [agentInput, setAgentInput] = useState('');
  const [customSynthLabel, setCustomSynthLabel] = useState('');
  const svgRef = useRef(null);
  const dragRef = useRef(null);

  const concepts = useMemo(() => detectSharedConcepts(notes, projectBrains), [notes, projectBrains]);

  const graphData = useMemo(() => {
    const W = 840, H = 370;
    const projColorMap = {};
    projects.forEach((p, idx) => {
      projColorMap[p] = PROJ_COLORS[idx % PROJ_COLORS.length];
    });

    const nodeList = [];
    const edgeList = [];

    projects.forEach((p, idx) => {
      const id = 'p:' + p;
      const defX = projects.length === 1 ? W / 2 : 190 + idx * ((W - 380) / Math.max(1, projects.length - 1));
      const defY = projects.length <= 2 ? 182 : idx % 2 === 0 ? 160 : 210;
      const pos = positions[id] || { x: defX, y: defY };
      const brain = projectBrains?.[p] || { papers: [] };
      nodeList.push({
        id,
        kind: 'project',
        label: p,
        proj: p,
        color: projColorMap[p],
        r: 21,
        x: pos.x,
        y: pos.y,
        sub: `${notes.filter(n => n.topic === p).length} notes · ${(brain.papers || []).length} papers`
      });
    });

    for (let i = 0; i < projects.length; i++) {
      for (let j = i + 1; j < projects.length; j++) {
        if (areBrainsLinked(projects[i], projects[j])) {
          edgeList.push({ from: 'p:' + projects[i], to: 'p:' + projects[j], kind: 'brain-bridge' });
        }
      }
    }

    projects.forEach((p, pIdx) => {
      const hub = nodeList.find(x => x.id === 'p:' + p);
      const pNotes = notes.filter(n => (n.topic || 'My Research') === p);
      pNotes.forEach((n, nIdx) => {
        const id = 'n:' + n.id;
        const baseAngle =
          projects.length === 1
            ? -Math.PI / 2 + nIdx * ((2 * Math.PI) / Math.max(1, pNotes.length))
            : pIdx === 0
              ? Math.PI * 0.68 + nIdx * 0.56
              : -Math.PI * 0.32 + nIdx * 0.58;
        const dist = 92 + (nIdx % 2) * 18;
        const defX = Math.max(58, Math.min(W - 58, hub.x + Math.cos(baseAngle) * dist));
        const defY = Math.max(44, Math.min(H - 42, hub.y + Math.sin(baseAngle) * dist));
        const pos = positions[id] || { x: defX, y: defY };
        const rawTitle = (n.title || 'Untitled Note').trim();
        nodeList.push({
          id,
          kind: 'note',
          noteId: n.id,
          proj: p,
          label: rawTitle.length > 25 ? rawTitle.slice(0, 24) + '…' : rawTitle,
          fullTitle: rawTitle,
          color: n.failed ? 'var(--warning)' : projColorMap[p],
          isActive: n.id === activeNoteId,
          r: 12,
          x: pos.x,
          y: pos.y,
          sub: `${p} · ${n.shortSub || n.dateLabel}`
        });
        edgeList.push({ from: 'p:' + p, to: id, kind: 'belongs' });
      });
    });

    const wlSeen = new Set();
    notes.forEach(n => {
      extractOutgoingNotes(n, notes).forEach(target => {
        const key = [n.id, target.id].sort().join('--');
        if (wlSeen.has(key)) return;
        wlSeen.add(key);
        edgeList.push({
          from: 'n:' + n.id,
          to: 'n:' + target.id,
          kind: 'wikilink',
          isCross: n.topic !== target.topic
        });
      });
    });

    if (filter === 'all' || filter === 'bridges') {
      concepts.forEach((c, cIdx) => {
        const defX = W / 2 + (cIdx % 2 === 0 ? -1 : 1) * (c.isCrossBridge ? 24 : 72);
        const defY = 58 + cIdx * Math.min(62, (H - 110) / Math.max(1, concepts.length));
        const pos = positions[c.id] || { x: defX, y: Math.min(H - 40, defY) };
        nodeList.push({
          id: c.id,
          kind: 'concept',
          label: c.label,
          isCrossBridge: c.isCrossBridge,
          projs: c.projs,
          noteIds: c.noteIds,
          color: c.isCrossBridge ? 'var(--success)' : 'var(--muted)',
          r: c.isCrossBridge ? 9.5 : 8,
          x: pos.x,
          y: pos.y,
          sub: c.isCrossBridge ? `Cross-project bridge (${c.projs.join(' ⇄ ')})` : `Shared across ${c.noteIds.length} notes`
        });
        c.noteIds.forEach(nid => {
          if (nodeList.some(nd => nd.id === 'n:' + nid)) {
            edgeList.push({ from: c.id, to: 'n:' + nid, kind: 'concept', isCross: c.isCrossBridge });
          }
        });
      });
    }

    if (filter === 'all') {
      projects.forEach((p, pIdx) => {
        const hub = nodeList.find(x => x.id === 'p:' + p);
        const papers = (projectBrains?.[p]?.papers || []).slice(0, 3);
        papers.forEach((paper, idx) => {
          const id = `lit:${p}:${idx}`;
          const shortCite = paper.split('—')[0].trim().slice(0, 20);
          const ang = (pIdx === 0 ? -Math.PI * 0.78 : -Math.PI * 0.22) + (idx - 1) * 0.44;
          const defX = Math.max(54, Math.min(W - 54, hub.x + Math.cos(ang) * 114));
          const defY = Math.max(34, Math.min(H - 34, hub.y + Math.sin(ang) * 104));
          const pos = positions[id] || { x: defX, y: defY };
          nodeList.push({
            id,
            kind: 'paper',
            label: '📄 ' + shortCite,
            fullPaper: paper,
            proj: p,
            color: projColorMap[p],
            r: 7.5,
            x: pos.x,
            y: pos.y,
            sub: `${p} benchmark paper`
          });
          edgeList.push({ from: 'p:' + p, to: id, kind: 'paper' });
        });
      });
    }

    return { nodes: nodeList, edges: edgeList };
  }, [notes, projectBrains, projects, activeNoteId, filter, positions, concepts, areBrainsLinked]);

  const nodeMap = useMemo(() => {
    const m = {};
    graphData.nodes.forEach(n => {
      m[n.id] = n;
    });
    return m;
  }, [graphData.nodes]);

  const hoverNeighbors = useMemo(() => {
    if (!hoverId) return null;
    const s = new Set([hoverId]);
    graphData.edges.forEach(e => {
      if (e.from === hoverId) s.add(e.to);
      if (e.to === hoverId) s.add(e.from);
    });
    return s;
  }, [hoverId, graphData.edges]);

  function clientToSvg(ev) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 420, y: 185 };
    return {
      x: ((ev.clientX - rect.left) / (rect.width || 1)) * 840,
      y: ((ev.clientY - rect.top) / (rect.height || 1)) * 370
    };
  }

  function handlePointerDown(ev, node) {
    ev.preventDefault();
    const pt = clientToSvg(ev);
    dragRef.current = {
      id: node.id,
      node,
      startX: pt.x,
      startY: pt.y,
      origX: node.x,
      origY: node.y,
      moved: false
    };
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
  }

  function handlePointerMove(ev, node) {
    const st = dragRef.current;
    if (!st || st.id !== node.id) return;
    const pt = clientToSvg(ev);
    const dx = pt.x - st.startX;
    const dy = pt.y - st.startY;
    if (Math.hypot(dx, dy) > 4) st.moved = true;
    const nx = Math.max(40, Math.min(800, st.origX + dx));
    const ny = Math.max(28, Math.min(340, st.origY + dy));
    setPositions(prev => ({ ...prev, [node.id]: { x: nx, y: ny } }));
  }

  function handlePointerUp(ev, node) {
    const st = dragRef.current;
    if (!st || st.id !== node.id) return;
    ev.currentTarget.releasePointerCapture?.(ev.pointerId);
    dragRef.current = null;

    if (!st.moved) {
      setSelectedId(node.id);
      return;
    }

    const curPos = positions[node.id] || { x: node.x, y: node.y };
    const dropTarget = graphData.nodes.find(
      other =>
        other.id !== node.id &&
        other.kind === node.kind &&
        Math.hypot(other.x - curPos.x, other.y - curPos.y) < (node.kind === 'project' ? 42 : 30)
    );
    if (dropTarget) {
      setPositions(prev => ({ ...prev, [node.id]: { x: st.origX, y: st.origY } }));
      if (node.kind === 'project') {
        onToggleBrainsLinked(node.proj, dropTarget.proj);
      } else if (node.kind === 'note') {
        onLinkTwoNotes(node.noteId, dropTarget.noteId);
      }
    }
  }

  const selectedNode = graphData.nodes.find(n => n.id === selectedId) || null;
  const crossCount = graphData.edges.filter(e => e.kind === 'brain-bridge' || e.isCross).length;

  const projectPairs = [];
  for (let i = 0; i < projects.length && projectPairs.length < 3; i++) {
    for (let j = i + 1; j < projects.length && projectPairs.length < 3; j++) {
      projectPairs.push([projects[i], projects[j]]);
    }
  }

  const unlinkedNotePair = useMemo(() => {
    for (let i = 0; i < notes.length; i++) {
      for (let j = i + 1; j < notes.length; j++) {
        const a = notes[i], b = notes[j];
        if (
          !extractOutgoingNotes(a, notes).some(x => x.id === b.id) &&
          !extractOutgoingNotes(b, notes).some(x => x.id === a.id)
        ) {
          return [a, b];
        }
      }
    }
    return null;
  }, [notes]);

  function handleGraphAsk() {
    const raw = agentInput.trim();
    if (!raw) {
      setAgentMode('bridges');
      return;
    }
    const low = raw.toLowerCase();
    setAgentInput('');
    if (low.includes('link') || low.includes('[[')) setAgentMode('autolink');
    else if (low.includes('connect') || low.includes('bridge') || low.includes('across')) setAgentMode('bridges');
    else {
      setCustomSynthLabel(raw);
      setAgentMode('synthesize');
    }
  }

  return (
    <section id="view-graph" className="sheet">
      <div className="section-head">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <div className="chips-strip">
            {[
              ['all', 'All Connections'],
              ['bridges', 'Shared Setups & Concepts'],
              ['core', 'Brains & Notes Only']
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                aria-pressed={filter === k}
                className="chip"
                onClick={() => setFilter(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
          <span className="eyebrow-mono" style={{ marginLeft: 4 }}>
            {projects.length} Brain{projects.length > 1 ? 's' : ''} · {notes.length} Note{notes.length > 1 ? 's' : ''} · {crossCount} Cross-Link{crossCount === 1 ? '' : 's'}
          </span>
        </div>

        <div className="chips-strip">
          {projects.length < 2 ? (
            <button type="button" className="chip" onClick={onCreateProject}>
              + Add 2nd Project to Connect
            </button>
          ) : (
            projectPairs.map(([a, b]) => {
              const linked = areBrainsLinked(a, b);
              return (
                <button
                  key={`${a}--${b}`}
                  type="button"
                  aria-pressed={linked}
                  className="chip"
                  onClick={() => onToggleBrainsLinked(a, b)}
                >
                  {linked ? '🔗 Connected: ' : '+ Bridge: '}
                  {a} ⇄ {b}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="graph-canvas-wrap">
        <svg
          ref={svgRef}
          id="brain-graph-svg"
          viewBox="0 0 840 370"
          className="brain-graph-svg"
          role="img"
          aria-label="Obsidian-style Research Brain Knowledge Graph"
        >
          <g>
            {graphData.edges.map((e, idx) => {
              const a = nodeMap[e.from];
              const b = nodeMap[e.to];
              if (!a || !b) return null;
              let stroke = 'var(--border)';
              let width = 1.35;
              let dash = undefined;
              if (e.kind === 'brain-bridge') {
                stroke = 'var(--accent-copper)';
                width = 2.8;
              } else if (e.kind === 'wikilink') {
                stroke = e.isCross ? 'var(--accent-teal)' : 'var(--accent-copper)';
                width = 2.1;
              } else if (e.kind === 'concept') {
                stroke = e.isCross ? 'var(--accent-teal)' : 'var(--muted)';
                width = e.isCross ? 1.6 : 1.1;
                dash = '4 3';
              } else if (e.kind === 'paper') {
                stroke = 'var(--border-strong)';
                width = 1.1;
                dash = '2 3';
              }
              const dimmed = hoverNeighbors && e.from !== hoverId && e.to !== hoverId;
              return (
                <line
                  key={idx}
                  className={`g-edge ${dimmed ? 'g-dim' : ''}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={stroke}
                  strokeWidth={width}
                  strokeDasharray={dash}
                />
              );
            })}
          </g>
          <g>
            {graphData.nodes.map(n => {
              const isSel = selectedId === n.id;
              const dimmed = hoverNeighbors && !hoverNeighbors.has(n.id);
              const fill =
                n.kind === 'project'
                  ? n.color
                  : n.kind === 'concept'
                    ? n.isCrossBridge
                      ? 'var(--success-soft)'
                      : 'var(--soft)'
                    : 'var(--card)';
              const strokeW = n.kind === 'project' ? 3 : isSel || n.isActive ? 2.6 : 1.8;
              const fontSize = n.kind === 'project' ? 12.5 : n.kind === 'note' ? 11.5 : 10.8;
              const fontWeight = n.kind === 'project' ? 680 : n.kind === 'note' ? 580 : 500;
              return (
                <g
                  key={n.id}
                  className={`g-node ${dimmed ? 'g-dim' : ''}`}
                  transform={`translate(${n.x.toFixed(1)}, ${n.y.toFixed(1)})`}
                  onMouseEnter={() => {
                    if (!dragRef.current) setHoverId(n.id);
                  }}
                  onMouseLeave={() => {
                    if (!dragRef.current) setHoverId(null);
                  }}
                  onDoubleClick={() => {
                    if (n.kind === 'note') onJumpToNote(n.noteId);
                  }}
                  onPointerDown={ev => handlePointerDown(ev, n)}
                  onPointerMove={ev => handlePointerMove(ev, n)}
                  onPointerUp={ev => handlePointerUp(ev, n)}
                >
                  {(n.kind === 'project' || isSel || n.isActive) && (
                    <circle r={n.r + 5} fill="none" stroke={n.color} strokeOpacity="0.28" strokeWidth="2" />
                  )}
                  <circle r={n.r} fill={fill} stroke={n.color} strokeWidth={strokeW} />
                  {n.kind === 'project' && (
                    <text y="4" textAnchor="middle" fontSize="11.5" fill="#fff" fontWeight="700">
                      🧠
                    </text>
                  )}
                  <text y={n.r + 14} textAnchor="middle" fontSize={fontSize} fontWeight={fontWeight} fill="var(--fg)">
                    {n.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div id="graph-inspector" className="graph-inspector">
        {!selectedNode ? (
          <span style={{ color: 'var(--muted)' }}>
            Drag any node to rearrange · Drag one <strong>Project Brain</strong> (or <strong>Note</strong>) onto another to connect across projects.
          </span>
        ) : selectedNode.kind === 'note' ? (
          <>
            <div>
              <strong>Note:</strong> {selectedNode.fullTitle}{' '}
              <span style={{ color: 'var(--muted)' }}>({selectedNode.sub})</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {selectedNode.noteId !== activeNoteId && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => onLinkTwoNotes(activeNoteId, selectedNode.noteId)}
                >
                  + [[Link]] to Active Note
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => onJumpToNote(selectedNode.noteId)}>
                Open Note →
              </button>
            </div>
          </>
        ) : selectedNode.kind === 'project' ? (
          <>
            <div>
              <strong>🧠 {selectedNode.proj} Brain:</strong>{' '}
              {projectBrains?.[selectedNode.proj]?.goal || selectedNode.sub}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {projects
                .filter(p => p !== selectedNode.proj)
                .map(other => (
                  <button
                    key={other}
                    type="button"
                    className="btn"
                    onClick={() => onToggleBrainsLinked(selectedNode.proj, other)}
                  >
                    {areBrainsLinked(selectedNode.proj, other) ? `🔗 Unlink ${other}` : `🔗 Connect ${other}`}
                  </button>
                ))}
              <button type="button" className="btn btn-primary" onClick={() => onEditBrain(selectedNode.proj)}>
                Edit 🧠 Brain
              </button>
            </div>
          </>
        ) : selectedNode.kind === 'concept' ? (
          <>
            <div>
              <strong>{selectedNode.label}:</strong> {selectedNode.sub}
            </div>
            {selectedNode.noteIds?.length >= 2 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onLinkTwoNotes(selectedNode.noteIds[0], selectedNode.noteIds[1])}
              >
                + [[Link]] Shared Notes
              </button>
            )}
          </>
        ) : (
          <div>
            <strong>Paper ({selectedNode.proj} Brain):</strong> {selectedNode.fullPaper}
          </div>
        )}
      </div>

      {!graphAgentOpen && !agentMode ? (
        <div
          style={{
            padding: '10px 20px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap'
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--subtle)' }}>
            Drag one note or project node onto another to connect them
          </span>
          <button
            type="button"
            id="btn-toggle-graph-agent"
            className="co-researcher-pill"
            onClick={() => setGraphAgentOpen(true)}
          >
            <span>✨ Cross-Brain Synthesis</span>
          </button>
        </div>
      ) : (
        <div className="dock">
          {agentMode && (
            <div className="agent-answer soft-primary">
              {agentMode === 'bridges' ? (
                projects.length >= 2 ? (
                  <>
                    <div>
                      <strong>
                        🔗 Cross-Project Bridge ({projects[0]} ⇄ {projects[1]}):
                      </strong>{' '}
                      Shared via{' '}
                      <strong>
                        {concepts.filter(c => c.isCrossBridge).map(c => c.label).join(' & ') ||
                          'thin-film thermal & structural ordering'}
                      </strong>
                      . Connect both Project Brains so insights synthesize across folders?
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {!areBrainsLinked(projects[0], projects[1]) && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => onToggleBrainsLinked(projects[0], projects[1])}
                        >
                          🔗 Connect {projects[0]} ⇄ {projects[1]}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          const nA = notes.find(n => n.topic === projects[0]);
                          const nB = notes.find(n => n.topic === projects[1]);
                          if (nA && nB) onLinkTwoNotes(nA.id, nB.id);
                        }}
                      >
                        + Insert Cross-Project [[Wiki-Link]]
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div>Create a second project folder to bridge concepts across two Project Brains.</div>
                    <div>
                      <button type="button" className="btn btn-primary" onClick={onCreateProject}>
                        + Create 2nd Project
                      </button>
                    </div>
                  </>
                )
              ) : agentMode === 'autolink' ? (
                unlinkedNotePair ? (
                  <>
                    <div>
                      <strong>🕸️ Suggested Connection:</strong> Link{' '}
                      <strong>&ldquo;{unlinkedNotePair[0].title || unlinkedNotePair[0].topic}&rdquo;</strong> →{' '}
                      <code>[[{unlinkedNotePair[1].title || unlinkedNotePair[1].topic}]]</code>?
                    </div>
                    <div>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {
                          onLinkTwoNotes(unlinkedNotePair[0].id, unlinkedNotePair[1].id);
                          setAgentMode(null);
                        }}
                      >
                        Insert [[Wiki-Link]] ✓
                      </button>
                    </div>
                  </>
                ) : (
                  <div>All notes in your workspace already have connected [[wiki-link]] paths ✓</div>
                )
              ) : (
                <>
                  <div>
                    <strong>
                      ✨ Cross-Brain Hypothesis ({customSynthLabel || projects.slice(0, 2).join(' + ')}):
                    </strong>{' '}
                    Test controlled 2 °C/min slow-cooling ramps across connected film batches to correlate trap
                    suppression with optical/structural ordering.
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onSpawnCrossBrainPlan(customSynthLabel)}
                    >
                      Create Connected Plan Note →
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          <div className="row-between">
            <div className="chips-strip">
              {[
                ['bridges', 'Find Cross-Project Bridges'],
                ['autolink', 'Link Related Notes'],
                ['synthesize', 'Cross-Brain Hypothesis']
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={agentMode === k}
                  className="chip"
                  onClick={() => setAgentMode(agentMode === k ? null : k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="text-btn"
              onClick={() => {
                setAgentMode(null);
                setGraphAgentOpen(false);
              }}
            >
              Hide ✕
            </button>
          </div>

          <div className="dock-input-row">
            <label htmlFor="graph-agent-input" className="sr-only">
              Ask Brain Graph Agent
            </label>
            <input
              id="graph-agent-input"
              type="text"
              className="dock-input"
              placeholder="Ask Brain Agent: 'What connects my projects?' or 'Link related notes'..."
              value={agentInput}
              onChange={e => setAgentInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleGraphAsk();
              }}
            />
            <button id="btn-graph-ask" type="button" className="btn btn-primary pill" onClick={handleGraphAsk}>
              Ask
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
