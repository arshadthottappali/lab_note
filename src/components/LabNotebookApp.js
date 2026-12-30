'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BrainGraphView, { extractBacklinkNotes, extractOutgoingNotes } from './BrainGraphView';
import QrMatrixSvg from './QrMatrixSvg';
import { evaluateCurveFits } from '@/lib/science';
import {
  SAMPLE_TEMPLATES,
  buildBrainstormPlan,
  buildRealWeekDays,
  createPersonalWorkspace,
  createSampleWorkspace,
  formatLocalISODate,
  formatNoteTimestamp,
  inferSetupFromText
} from '@/lib/seedData';

const TIME_PRESETS = ['09:00', '10:30', '13:30', '15:00', '16:30'];

export default function LabNotebookApp() {
  // Dual Non-Destructive Workspaces: 'personal' (My Lab — default) vs 'demo' (Sample Demo)
  const [appMode, setAppMode] = useState('personal');
  const [personalWs, setPersonalWs] = useState(() => createPersonalWorkspace('Today'));
  const [demoWs, setDemoWs] = useState(() => createSampleWorkspace());

  const [loaded, setLoaded] = useState(false);
  const [isServerlessPublic, setIsServerlessPublic] = useState(true);
  const [syncState, setSyncState] = useState('Vault Ready ✓');

  // Real Calendar Anchor Date (deterministic initial value for Next.js 16 SSR, hydrated to real local date)
  const [todayISO, setTodayISO] = useState('2026-12-29');
  const [weekOffset, setWeekOffset] = useState(0);

  // Navigation & Theme
  const [role, setRole] = useState('researcher'); // researcher | pi | manager | guest
  const [resTab, setResTab] = useState('notes'); // notes | graph | calendar
  const [piTab, setPiTab] = useState('updates'); // updates | map
  const [theme, setTheme] = useState('light');

  // Researcher Notes & Calm Progressive-Disclosure UI state
  const [activeNoteId, setActiveNoteId] = useState('n-personal-1');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [newTagInput, setNewTagInput] = useState('');
  const [lastDeletedNote, setLastDeletedNote] = useState(null);
  const [showMath, setShowMath] = useState(false);
  const [dragOverPaper, setDragOverPaper] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [collapsedFolders, setCollapsedFolders] = useState({});
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  // Notion-style `/` Slash Command Palette state
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [slashIdx, setSlashIdx] = useState(0);
  const [slashRange, setSlashRange] = useState(null);

  // Obsidian [[Wiki-Link]] autocomplete state
  const [wikiPopoverOpen, setWikiPopoverOpen] = useState(false);
  const [wikiFilter, setWikiFilter] = useState('');
  const [wikiTriggerPos, setWikiTriggerPos] = useState(null);

  // On-Demand Co-Researcher Agent Drawer state (tucked into ✨ pill until needed)
  const [agentOpen, setAgentOpen] = useState(false);
  const [agentInput, setAgentInput] = useState('');
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentCard, setAgentCard] = useState(null);
  const [planGoal, setPlanGoal] = useState('');
  const [planParamIdx, setPlanParamIdx] = useState(0);
  const [planCustomParam, setPlanCustomParam] = useState('');
  const [planCustomSetup, setPlanCustomSetup] = useState('');

  // Demo Calendar Pivot & Collapsible Quick Scheduler state
  const [pivoted, setPivoted] = useState(false);
  const [calBackup, setCalBackup] = useState(null);
  const [calAgentOpen, setCalAgentOpen] = useState(false);
  const [calAgentInput, setCalAgentInput] = useState('');
  const [calAgentMsg, setCalAgentMsg] = useState('');

  // PI & Manager state
  const [piAskTargets, setPiAskTargets] = useState(['M. Arshad']);
  const [piAskNote, setPiAskNote] = useState('Quick 3-line check-in on today’s run & next booking');
  const [piAgentMsg, setPiAgentMsg] = useState('');
  const [selectedMapNode, setSelectedMapNode] = useState(null);
  const [dragMapFrom, setDragMapFrom] = useState(null);
  const [mapWires, setMapWires] = useState([]);
  const [newInstName, setNewInstName] = useState('');
  const [newInstSub, setNewInstSub] = useState('');

  // 100% User-Owned Browser BYOK AI key (never stored on server)
  const [localAiProvider, setLocalAiProvider] = useState('gemini');
  const [localAiKey, setLocalAiKey] = useState('');
  const [showAiKey, setShowAiKey] = useState(false);

  // Modals & Toast: 'welcome' | 'feedback' | 'brain' | 'book' | 'share' | 'qr' | 'ai' | 'setups' | 'vault'
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');
  const [confirmResetVault, setConfirmResetVault] = useState(false);

  // Project Brain Modal draft (now supports renaming & deleting folders!)
  const [brainModalMode, setBrainModalMode] = useState('edit'); // 'edit' | 'create'
  const [brainOriginalName, setBrainOriginalName] = useState('');
  const [brainNameDraft, setBrainNameDraft] = useState('');
  const [brainGoalDraft, setBrainGoalDraft] = useState('');
  const [brainPapersDraft, setBrainPapersDraft] = useState([]);
  const [brainNewPaper, setBrainNewPaper] = useState('');
  const [brainLinksDraft, setBrainLinksDraft] = useState([]);
  const [papersLoading, setPapersLoading] = useState(false);

  // Device & Slot Picker Modal draft (supports real ISO dates in My Lab + demo day keys in Sample Demo)
  const [slotEditRef, setSlotEditRef] = useState(null); // { eventId } in personal OR { dayKey, idx } in demo
  const [slotDateISO, setSlotDateISO] = useState('2026-12-29');
  const [slotDayKey, setSlotDayKey] = useState('mon');
  const [slotTime, setSlotTime] = useState('14:00');
  const [slotEquip, setSlotEquip] = useState('Spin Coater (Wet Bench)');
  const [slotCustomEquip, setSlotCustomEquip] = useState('');
  const [slotTitle, setSlotTitle] = useState('');

  // Share to PI & QR & Feedback drafts
  const [shareHeadline, setShareHeadline] = useState('');
  const [shareSummary, setShareSummary] = useState('');
  const [qrInstrument, setQrInstrument] = useState(null);
  const [fbEase, setFbEase] = useState('Very clear');
  const [fbNote, setFbNote] = useState('');

  const fileInputRef = useRef(null);
  const vaultImportRef = useRef(null);
  const noteTextareaRef = useRef(null);
  const notesAgentInputRef = useRef(null);
  const moreMenuRef = useRef(null);
  const mapStageRef = useRef(null);
  const saveTimerRef = useRef(null);
  const skipNextSaveRef = useRef(true);
  const toastTimerRef = useRef(null);

  // Active workspace lens: personalWs vs demoWs
  const ws = appMode === 'personal' ? personalWs : demoWs;
  const setWs = useCallback(
    updater => {
      if (appMode === 'personal') {
        setPersonalWs(prev => (typeof updater === 'function' ? updater(prev) : updater));
      } else {
        setDemoWs(prev => (typeof updater === 'function' ? updater(prev) : updater));
      }
    },
    [appMode]
  );

  const showToast = useCallback(msg => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 3600);
  }, []);

  // Boot: hydrate real local calendar date, theme, BYOK key, personal vault, and demo sandbox
  useEffect(() => {
    const now = new Date();
    const realToday = formatLocalISODate(now);
    const realStamp = formatNoteTimestamp(now);
    setTodayISO(realToday);
    setSlotDateISO(realToday);

    let initialMode = 'personal';
    try {
      const savedTheme = localStorage.getItem('ln_theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
      }
      const savedProv = localStorage.getItem('ln_ai_provider');
      const savedKey = localStorage.getItem('ln_ai_key');
      if (savedProv) setLocalAiProvider(savedProv);
      if (savedKey) setLocalAiKey(savedKey);

      const params = new URLSearchParams(window.location.search);
      const qRole = params.get('role');
      const qDemo = params.get('demo');
      const qView = params.get('view');
      if (qView && ['notes', 'graph', 'calendar'].includes(qView)) setResTab(qView);

      const savedMode = localStorage.getItem('ln_app_mode');
      if (qDemo === '1' || (qRole && ['pi', 'manager', 'guest'].includes(qRole))) {
        initialMode = 'demo';
      } else if (params.get('empty') === '1' || params.get('personal') === '1') {
        initialMode = 'personal';
      } else if (savedMode === 'demo' || savedMode === 'personal') {
        initialMode = savedMode;
      }

      if (qRole && ['researcher', 'pi', 'manager', 'guest'].includes(qRole)) {
        setRole(qRole);
      }

      setAppMode(initialMode);
      localStorage.setItem('ln_app_mode', initialMode);

      // Load private Personal Vault from browser localStorage
      const rawPersonal = localStorage.getItem('ln_personal_vault_v1');
      if (rawPersonal) {
        const parsedPersonal = JSON.parse(rawPersonal);
        if (parsedPersonal && Array.isArray(parsedPersonal.notes)) {
          setPersonalWs(parsedPersonal);
          if (initialMode === 'personal' && parsedPersonal.notes[0]?.id) {
            setActiveNoteId(parsedPersonal.notes[0].id);
          }
        }
      } else {
        const freshPersonal = createPersonalWorkspace(realStamp);
        freshPersonal.updatedAt = now.toISOString();
        localStorage.setItem('ln_personal_vault_v1', JSON.stringify(freshPersonal));
        setPersonalWs(freshPersonal);
        if (initialMode === 'personal') {
          setActiveNoteId(freshPersonal.notes[0].id);
        }
      }
    } catch (_) {}

    let cancelled = false;
    async function bootServer() {
      try {
        // 1. Check demo workspace & whether server is public serverless Vercel
        const demoRes = await fetch('/api/workspace?scope=demo', { cache: 'no-store' });
        const demoData = await demoRes.json();
        const serverless = Boolean(demoData?.isServerlessPublic);
        if (!cancelled) {
          setIsServerlessPublic(serverless);
          if (demoData?.workspace) {
            let chosenDemo = demoData.workspace;
            try {
              const cachedDemo = JSON.parse(localStorage.getItem('ln_ws_cache_v1') || 'null');
              if (cachedDemo?.updatedAt && (!chosenDemo.updatedAt || cachedDemo.updatedAt > chosenDemo.updatedAt)) {
                chosenDemo = cachedDemo;
              }
            } catch (_) {}
            setDemoWs(chosenDemo);
            if (initialMode === 'demo' && chosenDemo.notes?.[0]?.id) {
              setActiveNoteId(chosenDemo.notes[0].id);
            }
          }
        }

        // 2. If running locally on researcher's own machine (!serverless), also sync ./data/personal_workspace.json
        if (!serverless) {
          const pRes = await fetch('/api/workspace?scope=personal', { cache: 'no-store' });
          const pData = await pRes.json();
          if (!cancelled && pData?.workspace) {
            setPersonalWs(prev => {
              if (pData.workspace.updatedAt && pData.workspace.updatedAt > (prev.updatedAt || '')) {
                try {
                  localStorage.setItem('ln_personal_vault_v1', JSON.stringify(pData.workspace));
                } catch (_) {}
                return pData.workspace;
              }
              return prev;
            });
          }
        }
      } catch (_) {
        // Works 100% offline from browser vault
      } finally {
        if (!cancelled) {
          skipNextSaveRef.current = true;
          setLoaded(true);
          setSyncState(initialMode === 'personal' ? 'Vault Saved ✓' : 'Demo Sandbox');
        }
      }
    }
    bootServer();
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-sync on window focus (picks up mobile /qr/[instrumentId] bench uploads immediately!)
  const refreshVault = useCallback(
    async (manual = false) => {
      if (saveTimerRef.current) return;
      if (appMode === 'personal') {
        try {
          const raw = localStorage.getItem('ln_personal_vault_v1');
          if (raw) {
            const parsed = JSON.parse(raw);
            setPersonalWs(prev => {
              if (parsed?.updatedAt && parsed.updatedAt > (prev.updatedAt || '')) {
                skipNextSaveRef.current = true;
                if (manual) showToast('Synced latest My Lab QR uploads ✓');
                return parsed;
              }
              return prev;
            });
          }
        } catch (_) {}
        if (manual) setModal('vault');
        return;
      }

      try {
        const res = await fetch('/api/workspace?scope=demo', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.workspace) {
          setDemoWs(prev => {
            if (data.workspace.updatedAt && data.workspace.updatedAt > (prev.updatedAt || '')) {
              skipNextSaveRef.current = true;
              if (manual) showToast('Synced Demo workspace ✓');
              return data.workspace;
            }
            return prev;
          });
        }
      } catch (_) {}
    },
    [appMode, showToast]
  );

  useEffect(() => {
    const onFocus = () => refreshVault(false);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshVault]);

  // Auto-save Personal Vault (strictly private browser vault + local disk when !isServerlessPublic)
  useEffect(() => {
    if (!loaded) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    setSyncState('Saving…');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      saveTimerRef.current = null;
      const stamped = { ...personalWs, updatedAt: new Date().toISOString() };
      try {
        localStorage.setItem('ln_personal_vault_v1', JSON.stringify(stamped));
      } catch (_) {}

      if (!isServerlessPublic) {
        try {
          await fetch('/api/workspace?scope=personal', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ workspace: stamped })
          });
        } catch (_) {}
      }
      if (appMode === 'personal') setSyncState('Vault Saved ✓');
    }, 420);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [personalWs, loaded, isServerlessPublic, appMode]);

  // Auto-save Demo Sandbox separately so Sample Demo never touches My Lab
  useEffect(() => {
    if (!loaded || appMode !== 'demo') return;
    const timer = setTimeout(async () => {
      try {
        localStorage.setItem('ln_ws_cache_v1', JSON.stringify(demoWs));
        await fetch('/api/workspace?scope=demo', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ workspace: demoWs })
        });
      } catch (_) {}
    }, 550);
    return () => clearTimeout(timer);
  }, [demoWs, loaded, appMode]);

  // Switch between My Lab (Personal) and Sample Demo (non-destructive!)
  const handleSelectAppMode = nextMode => {
    if (nextMode === appMode) return;
    setAppMode(nextMode);
    setProjectFilter('ALL');
    setAgentCard(null);
    try {
      localStorage.setItem('ln_app_mode', nextMode);
    } catch (_) {}

    if (nextMode === 'personal') {
      setRole('researcher');
      setSyncState('Vault Saved ✓');
      if (personalWs.notes?.[0]?.id) setActiveNoteId(personalWs.notes[0].id);
      showToast('Switched to My Lab (private personal workspace) ✓');
    } else {
      setSyncState('Demo Sandbox');
      if (demoWs.notes?.[0]?.id) setActiveNoteId(demoWs.notes[0].id);
      showToast('Viewing Sample Demo (your My Lab vault stays untouched)');
    }
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('ln_theme', next);
    } catch (_) {}
  };

  // Derived Projects list & Active Note
  const projects = useMemo(() => {
    const set = new Set();
    Object.keys(ws.projectBrains || {}).forEach(k => k && set.add(k));
    (ws.notes || []).forEach(n => n.topic && set.add(n.topic));
    return Array.from(set.size ? set : ['Polymer Spectroscopy']);
  }, [ws.projectBrains, ws.notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (ws.notes || []).filter(n => {
      if (projectFilter !== 'ALL' && n.topic !== projectFilter) return false;
      if (!q) return true;
      const blob = `${n.title} ${n.body} ${n.topic} ${n.file} ${(n.tags || []).join(' ')}`.toLowerCase();
      return blob.includes(q);
    });
  }, [ws.notes, projectFilter, searchQuery]);

  const activeNote = useMemo(() => {
    const found = (ws.notes || []).find(n => n.id === activeNoteId);
    return found || filteredNotes[0] || ws.notes?.[0] || null;
  }, [ws.notes, activeNoteId, filteredNotes]);

  const activeTopic =
    activeNote?.topic || (projectFilter !== 'ALL' ? projectFilter : projects[0]) || 'Polymer Spectroscopy';
  const activeBrain = ws.projectBrains?.[activeTopic] || { goal: '', papers: [], linkedProjects: [] };

  const updateNote = useCallback(
    (noteId, patch) => {
      setWs(prev => ({
        ...prev,
        notes: (prev.notes || []).map(n =>
          n.id === noteId ? { ...n, ...(typeof patch === 'function' ? patch(n) : patch) } : n
        )
      }));
    },
    [setWs]
  );

  // Real 7-Day Live ISO Calendar Week for My Lab
  const realWeek = useMemo(
    () => buildRealWeekDays(todayISO, weekOffset, personalWs.calEvents || []),
    [todayISO, weekOffset, personalWs.calEvents]
  );

  // Curve fit computation for activeNote
  const fitEval = useMemo(() => {
    if (!activeNote || !Array.isArray(activeNote.pts) || activeNote.pts.length < 2) return null;
    const defaultMeta =
      activeNote.customMeta ||
      (activeNote.kind === 'lcr'
        ? { xLabel: 'Freq (kHz)', yLabel: 'C (pF)' }
        : { xLabel: 'Bias (V)', yLabel: 'Current (A)' });
    return evaluateCurveFits(activeNote.pts, defaultMeta, activeNote.fitType || 'pf');
  }, [activeNote]);

  // Obsidian Outgoing & Backlink Connections
  const outgoingNotes = useMemo(
    () => (activeNote ? extractOutgoingNotes(activeNote, ws.notes || []) : []),
    [activeNote, ws.notes]
  );
  const backlinkNotes = useMemo(
    () => (activeNote ? extractBacklinkNotes(activeNote, ws.notes || []) : []),
    [activeNote, ws.notes]
  );

  const areBrainsLinked = useCallback(
    (pA, pB) => {
      if (!pA || !pB || pA === pB) return false;
      const aLinks = ws.projectBrains?.[pA]?.linkedProjects || [];
      const bLinks = ws.projectBrains?.[pB]?.linkedProjects || [];
      return aLinks.includes(pB) || bLinks.includes(pA);
    },
    [ws.projectBrains]
  );

  const toggleBrainsLinked = useCallback(
    (pA, pB) => {
      if (!pA || !pB || pA === pB) return;
      setWs(prev => {
        const brains = { ...(prev.projectBrains || {}) };
        const curA = brains[pA] || { goal: '', papers: [], linkedProjects: [] };
        const curB = brains[pB] || { goal: '', papers: [], linkedProjects: [] };
        const currentlyLinked = (curA.linkedProjects || []).includes(pB) || (curB.linkedProjects || []).includes(pA);
        brains[pA] = {
          ...curA,
          linkedProjects: currentlyLinked
            ? (curA.linkedProjects || []).filter(x => x !== pB)
            : Array.from(new Set([...(curA.linkedProjects || []), pB]))
        };
        brains[pB] = {
          ...curB,
          linkedProjects: currentlyLinked
            ? (curB.linkedProjects || []).filter(x => x !== pA)
            : Array.from(new Set([...(curB.linkedProjects || []), pA]))
        };
        return { ...prev, projectBrains: brains };
      });
      showToast(`Updated Cross-Brain link: ${pA} ⇄ ${pB}`);
    },
    [setWs, showToast]
  );

  // Create a new blank note with real local date & time
  const handleCreateNote = (customPatch = {}) => {
    const folder = projectFilter !== 'ALL' ? projectFilter : activeTopic || projects[0] || 'Polymer Spectroscopy';
    const newId = 'n-' + Date.now();
    const fresh = {
      id: newId,
      dateLabel: formatNoteTimestamp(new Date()),
      shortSub: 'Ready for notes',
      topic: folder,
      privateNote: true,
      failed: false,
      kind: 'custom',
      fitType: 'exp',
      file: '',
      sha256: '',
      title: '',
      tags: [],
      body: '',
      pts: [],
      ...customPatch
    };
    setWs(prev => {
      const brains = { ...(prev.projectBrains || {}) };
      if (!brains[fresh.topic]) {
        brains[fresh.topic] = { goal: '', papers: [], linkedProjects: [] };
      }
      return {
        ...prev,
        notes: [fresh, ...(prev.notes || [])],
        projectBrains: brains
      };
    });
    setActiveNoteId(newId);
    setResTab('notes');
    return newId;
  };

  // Delete active note with 1-click Undo
  const handleDeleteActiveNote = () => {
    if (!activeNote) return;
    const deleted = activeNote;
    setLastDeletedNote(deleted);
    setWs(prev => {
      const remaining = (prev.notes || []).filter(n => n.id !== deleted.id);
      if (remaining.length === 0) {
        const replacement = {
          id: 'n-' + Date.now(),
          dateLabel: formatNoteTimestamp(new Date()),
          shortSub: 'Ready for notes',
          topic: deleted.topic || 'Polymer Spectroscopy',
          privateNote: true,
          failed: false,
          kind: 'custom',
          fitType: 'linear',
          file: '',
          sha256: '',
          title: '',
          tags: [],
          body: '',
          pts: []
        };
        setActiveNoteId(replacement.id);
        return { ...prev, notes: [replacement] };
      }
      setActiveNoteId(remaining[0].id);
      return { ...prev, notes: remaining };
    });
    showToast(`Deleted "${deleted.title?.trim() || 'Untitled note'}"`);
  };

  const handleUndoDeleteNote = () => {
    if (!lastDeletedNote) return;
    const restored = lastDeletedNote;
    setWs(prev => ({
      ...prev,
      notes: [restored, ...(prev.notes || [])]
    }));
    setActiveNoteId(restored.id);
    setLastDeletedNote(null);
    showToast('Restored deleted note ✓');
  };

  // Specimen Tag Add / Remove
  const handleAddTag = rawVal => {
    const clean = String(rawVal || '').replace(/,/g, '').trim();
    if (!clean || !activeNote) return;
    updateNote(activeNote.id, n => ({
      tags: Array.from(new Set([...(n.tags || []), clean]))
    }));
    setNewTagInput('');
  };

  const handleRemoveTag = tagToRemove => {
    if (!activeNote) return;
    updateNote(activeNote.id, n => ({
      tags: (n.tags || []).filter(t => t !== tagToRemove)
    }));
  };

  // Real Raw File Upload -> POST /api/ingest (SHA-256 backup + 6-model curve fit)
  const handleIngestFile = async file => {
    if (!file) return;
    try {
      setSyncState('Ingesting…');
      const form = new FormData();
      form.append('file', file);
      if (activeNote) form.append('noteId', activeNote.id);
      const res = await fetch('/api/ingest', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        showToast('Could not parse raw file');
        return;
      }
      const pts = data.parsed?.pts || [];
      const bestKey = data.fitResult?.bestModel?.key || 'linear';
      const stem = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      if (activeNote) {
        updateNote(activeNote.id, n => ({
          file: file.name,
          sha256: data.archive?.sha256 || '',
          kind: 'custom',
          fitType: bestKey,
          customMeta: { isCustom: true, xLabel: data.parsed?.xLabel || 'X', yLabel: data.parsed?.yLabel || 'Signal' },
          pts,
          shortSub:
            pts.length >= 2
              ? `${pts.length} pts · ${(data.fitResult?.bestModel?.r2 * 100 || 0).toFixed(0)}% fit`
              : file.name,
          title: n.title?.trim() ? n.title : stem,
          tags: Array.from(new Set([...(n.tags || []), ...(data.parsed?.extractedTags || []), `${pts.length} pts`]))
        }));
      }
      showToast(
        pts.length >= 2
          ? `Computed SHA-256 & auto-fitted ${pts.length} pts (${file.name}) ✓`
          : `Computed SHA-256 for ${file.name} ✓`
      );
    } catch (_) {
      showToast('Raw file parsing failed');
    }
  };

  const handleLoadSampleTemplate = tplKey => {
    const tpl = SAMPLE_TEMPLATES[tplKey];
    if (!tpl || !activeNote) return;
    const best = evaluateCurveFits(tpl.pts, tpl.customMeta || null);
    updateNote(activeNote.id, n => ({
      kind: tpl.kind,
      file: tpl.file,
      sha256: 'sample-template-verified-sha256',
      fitType: best?.bestModel?.key || 'pf',
      customMeta: tpl.customMeta || null,
      pts: tpl.pts,
      tags: Array.from(new Set([...(n.tags || []), ...tpl.tags])),
      shortSub: `${tpl.pts.length} pts (${tpl.file})`,
      title: n.title?.trim() ? n.title : tpl.file.replace(/\.csv$/i, '').replace(/_/g, ' ')
    }));
    setSlashOpen(false);
    setMoreMenuOpen(false);
    showToast(`Loaded ${tpl.file} curve ✓`);
  };

  // Export Single Note as Portable Obsidian Markdown (.md)
  const formatSingleNoteMarkdown = useCallback(
    note => {
      const outLinks = extractOutgoingNotes(note, ws.notes || [])
        .map(n => `[[${n.title || n.id}]]`)
        .join(', ');
      const defaultMeta =
        note.customMeta ||
        (note.kind === 'lcr'
          ? { xLabel: 'Freq (kHz)', yLabel: 'C (pF)' }
          : { xLabel: 'Bias (V)', yLabel: 'Current (A)' });
      const noteFit =
        Array.isArray(note.pts) && note.pts.length >= 2
          ? evaluateCurveFits(note.pts, defaultMeta, note.fitType || 'pf')
          : null;

      const frontmatter = [
        '---',
        `title: "${(note.title || 'Untitled Lab Note').replace(/"/g, '\\"')}"`,
        `project: "${note.topic || 'Polymer Spectroscopy'}"`,
        `date: "${note.dateLabel || ''}"`,
        `privacy: "${note.privateNote ? 'private' : 'shared-to-lab'}"`,
        `status: "${note.failed ? 'failed-pivot' : 'normal'}"`,
        note.file ? `raw_file: "${note.file}"` : null,
        note.sha256 ? `raw_sha256: "${note.sha256}"` : null,
        noteFit?.plot ? `curve_fit: "${noteFit.plot.name} (${noteFit.plot.summary})"` : null,
        `tags: [${(note.tags || []).map(t => `"${t}"`).join(', ')}]`,
        '---',
        ''
      ]
        .filter(Boolean)
        .join('\n');

      const fitSection = noteFit?.plot
        ? `\n\n## Physical Curve Fit\n- **Model:** ${noteFit.plot.name}\n- **Summary:** ${noteFit.plot.summary}\n- **Equation:** \`${noteFit.plot.equation}\`\n- **Points:** ${note.pts.length} (${note.file || 'inline'})`
        : '';
      const linksSection = outLinks ? `\n\n## Linked Lab Notes\n${outLinks}` : '';
      return `${frontmatter}# ${note.title || 'Untitled Lab Note'}\n\n${note.body || ''}${fitSection}${linksSection}\n`;
    },
    [ws.notes]
  );

  const handleExportMarkdown = () => {
    if (!activeNote) return;
    const md = formatSingleNoteMarkdown(activeNote);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug =
      (activeNote.title || 'lab-note')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'lab-note';
    a.href = url;
    a.download = `${slug}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setSlashOpen(false);
    setMoreMenuOpen(false);
    showToast(`Exported ${slug}.md ✓`);
  };

  // Vault Backup: Download Complete JSON Vault Snapshot
  const handleDownloadVaultJson = () => {
    const payload = {
      vaultFormat: 'lab-notebook-vault-v1',
      exportedAt: new Date().toISOString(),
      workspace: personalWs
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lab-notebook-vault-${todayISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded lab-notebook-vault-${todayISO}.json ✓`);
  };

  // Vault Backup: Restore from JSON Snapshot
  const handleImportVaultJson = async file => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedWs = parsed?.workspace || parsed;
      if (!importedWs || !Array.isArray(importedWs.notes)) {
        showToast('Invalid vault JSON file');
        return;
      }
      const stamped = {
        ...createPersonalWorkspace('Today'),
        ...importedWs,
        personalMode: true,
        updatedAt: new Date().toISOString()
      };
      setPersonalWs(stamped);
      setAppMode('personal');
      setProjectFilter('ALL');
      if (stamped.notes[0]?.id) setActiveNoteId(stamped.notes[0].id);
      try {
        localStorage.setItem('ln_app_mode', 'personal');
        localStorage.setItem('ln_personal_vault_v1', JSON.stringify(stamped));
      } catch (_) {}
      setModal(null);
      showToast(`Restored ${stamped.notes.length} note(s) into My Lab ✓`);
    } catch (_) {
      showToast('Could not read vault JSON backup');
    }
  };

  // Vault Backup: Export Complete Multi-Project Lab Book as Markdown (.md)
  const handleExportCompleteLabBookMd = () => {
    const pNames = Array.from(
      new Set([
        ...Object.keys(personalWs.projectBrains || {}),
        ...(personalWs.notes || []).map(n => n.topic).filter(Boolean)
      ])
    );
    const sections = [
      `# Lab Notebook — Complete Research Archive (${todayISO})`,
      `Exported notes: ${(personalWs.notes || []).length} · Projects: ${pNames.length} · Setups: ${(personalWs.instruments || []).length}`,
      ''
    ];

    pNames.forEach(proj => {
      const brain = personalWs.projectBrains?.[proj] || { goal: '', papers: [], linkedProjects: [] };
      sections.push(`---`, `## Project: ${proj}`);
      if (brain.goal) sections.push(`**Hypothesis / Goal:** ${brain.goal}`);
      if (brain.linkedProjects?.length) sections.push(`**Connected Brains:** ${brain.linkedProjects.join(', ')}`);
      if (brain.papers?.length) {
        sections.push(`**Anchor Literature:**`, ...brain.papers.map(p => `- ${p}`));
      }
      sections.push('');
      const projNotes = (personalWs.notes || []).filter(n => n.topic === proj);
      projNotes.forEach(n => {
        sections.push(formatSingleNoteMarkdown(n), '');
      });
    });

    if ((personalWs.calEvents || []).length > 0) {
      sections.push(
        `---`,
        `## Scheduled Equipment Bookings`,
        ...(personalWs.calEvents || []).map(
          ev => `- **${ev.dateISO} · ${ev.time}** — ${ev.equip}: ${ev.title} (${ev.status})`
        )
      );
    }

    const blob = new Blob([sections.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lab-notebook-complete-${todayISO}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported complete Obsidian Lab Book (.md) ✓`);
  };

  // Detect typing `[[` (Obsidian Wiki-Link) or `/` (Notion Slash Command — safe around units like mg/mL!)
  const handleBodyChange = e => {
    const val = e.target.value;
    const caret = e.target.selectionStart || 0;
    if (activeNote) {
      updateNote(activeNote.id, {
        body: val,
        shortSub: activeNote.pts?.length >= 2 ? activeNote.shortSub : val.trim().slice(0, 26) || 'Ready for notes'
      });
    }
    const before = val.slice(0, caret);
    const openMatch = before.match(/\[\[([^\][\n]{0,42})$/);
    if (openMatch) {
      setWikiTriggerPos(caret - openMatch[0].length);
      setWikiFilter(openMatch[1]);
      setWikiPopoverOpen(true);
      setSlashOpen(false);
      setSlashRange(null);
      return;
    }
    if (wikiTriggerPos !== null) {
      setWikiPopoverOpen(false);
      setWikiTriggerPos(null);
    }

    const slashMatch = before.match(/(?:^|\n|\s)\/([a-zA-Z0-9-]{0,18})$/);
    if (slashMatch) {
      const q = slashMatch[1] || '';
      const slashStart = caret - q.length - 1;
      setSlashQuery(q);
      setSlashIdx(0);
      setSlashRange({ start: slashStart, end: caret });
      setSlashOpen(true);
    } else if (slashRange !== null) {
      setSlashOpen(false);
      setSlashRange(null);
    }
  };

  const insertWikiLinkTarget = targetNote => {
    if (!activeNote || !targetNote) return;
    const label = (targetNote.title || targetNote.id).trim();
    const curBody = activeNote.body || '';
    let nextBody;
    if (wikiTriggerPos !== null && noteTextareaRef.current) {
      const caret = noteTextareaRef.current.selectionStart || curBody.length;
      nextBody = `${curBody.slice(0, wikiTriggerPos)}[[${label}]]${curBody.slice(caret)}`;
    } else {
      nextBody = curBody ? `${curBody.trimEnd()}\nRelated: [[${label}]]` : `Related: [[${label}]]`;
    }
    updateNote(activeNote.id, { body: nextBody });
    setWikiPopoverOpen(false);
    setWikiTriggerPos(null);
    setWikiFilter('');
    showToast(`Linked [[${label.slice(0, 28)}]] ✓`);
  };

  const handleLinkTwoNotes = (fromId, toId) => {
    const target = (ws.notes || []).find(n => n.id === toId);
    if (!target) return;
    const label = (target.title || target.id).trim();
    updateNote(fromId, n => {
      if ((n.body || '').includes(`[[${label}]]`)) return {};
      return { body: `${(n.body || '').trimEnd()}\nLinked: [[${label}]]`.trim() };
    });
    showToast(`Connected [[${label.slice(0, 26)}]] in Graph ✓`);
  };

  // Interactive Brainstorm Plan (custom-setup aware!)
  const liveBrainstorm = useMemo(() => {
    if (!planGoal) return null;
    return buildBrainstormPlan(planGoal, planParamIdx, planCustomParam, planCustomSetup, ws.instruments);
  }, [planGoal, planParamIdx, planCustomParam, planCustomSetup, ws.instruments]);

  // Open Interactive Calendar Device & Slot Picker (Supports Real ISO Dates in My Lab + Demo Days in Sample Demo)
  const openDeviceSlotPicker = ({
    dateISO = '',
    dayKey = 'mon',
    time = '14:00',
    equip = '',
    title = '',
    editRef = null
  } = {}) => {
    const knownNames = (ws.instruments || []).map(i => i.name);
    const preferredEquip = equip || liveBrainstorm?.setup1 || ws.instruments?.[0]?.name || 'Spin Coater (Wet Bench)';
    const matchedInst =
      knownNames.find(n => n.toLowerCase() === preferredEquip.toLowerCase()) ||
      knownNames.find(n => n.toLowerCase().includes(preferredEquip.split(' ')[0].toLowerCase()));

    setSlotEditRef(editRef);
    setSlotDateISO(dateISO || todayISO);
    setSlotDayKey(dayKey);
    setSlotTime(time);
    if (matchedInst) {
      setSlotEquip(matchedInst);
      setSlotCustomEquip('');
    } else if (preferredEquip) {
      setSlotEquip('__custom__');
      setSlotCustomEquip(preferredEquip);
    } else {
      setSlotEquip(knownNames[0] || 'Spin Coater (Wet Bench)');
      setSlotCustomEquip('');
    }
    setSlotTitle(title || activeNote?.title?.slice(0, 38) || 'Planned run');
    setModal('book');
  };

  const slotConflict = useMemo(() => {
    if (modal !== 'book') return null;
    const finalEquip = (slotEquip === '__custom__' ? slotCustomEquip : slotEquip).trim().toLowerCase();
    if (!finalEquip) return null;

    if (appMode === 'personal') {
      return (personalWs.calEvents || []).find(ev => {
        if (slotEditRef?.eventId && ev.id === slotEditRef.eventId) return false;
        return ev.dateISO === slotDateISO && ev.time === slotTime && ev.equip.trim().toLowerCase() === finalEquip;
      });
    }

    const day = (ws.calDays || []).find(d => d.key === slotDayKey);
    if (!day) return null;
    return (day.events || []).find((ev, idx) => {
      if (slotEditRef && slotEditRef.dayKey === slotDayKey && slotEditRef.idx === idx) return false;
      return ev.time === slotTime && ev.equip.trim().toLowerCase() === finalEquip;
    });
  }, [modal, slotEquip, slotCustomEquip, appMode, personalWs.calEvents, slotDateISO, ws.calDays, slotDayKey, slotTime, slotEditRef]);

  const handleConfirmSlotBooking = () => {
    const finalEquip = (slotEquip === '__custom__' ? slotCustomEquip : slotEquip).trim();
    if (!finalEquip) {
      showToast('Please select or enter a device name');
      return;
    }
    const cleanTitle = slotTitle.trim() || `${finalEquip} run`;

    setWs(prev => {
      let nextInstruments = prev.instruments || [];
      if (!nextInstruments.some(i => i.name.toLowerCase() === finalEquip.toLowerCase())) {
        nextInstruments = [
          ...nextInstruments,
          {
            id: 'i-custom-' + Date.now(),
            name: finalEquip,
            sub: 'Custom Setup',
            hours: '0 h/mo',
            online: true
          }
        ];
      }

      if (appMode === 'personal') {
        const existing = (prev.calEvents || []).filter(ev => !slotEditRef?.eventId || ev.id !== slotEditRef.eventId);
        const nextEvents = [
          ...existing,
          {
            id: slotEditRef?.eventId || 'ev-' + Date.now(),
            dateISO: slotDateISO || todayISO,
            time: slotTime || '14:00',
            title: cleanTitle,
            equip: finalEquip,
            status: 'Booked ✓',
            tone: 'soft-primary'
          }
        ];
        return { ...prev, instruments: nextInstruments, calEvents: nextEvents };
      }

      const nextDays = (prev.calDays || []).map(d => {
        let evs = [...(d.events || [])];
        if (slotEditRef && d.key === slotEditRef.dayKey) {
          evs = evs.filter((_, idx) => idx !== slotEditRef.idx);
        }
        if (d.key === slotDayKey) {
          evs.push({
            time: slotTime,
            title: cleanTitle,
            equip: finalEquip,
            status: 'Booked ✓',
            tone: 'soft-primary'
          });
          evs.sort((a, b) => a.time.localeCompare(b.time));
        }
        return { ...d, events: evs };
      });

      return { ...prev, instruments: nextInstruments, calDays: nextDays };
    });

    setModal(null);
    showToast(
      appMode === 'personal'
        ? `Booked ${finalEquip} on ${slotDateISO} at ${slotTime} ✓`
        : `Booked ${finalEquip} (${slotTime}) ✓`
    );
  };

  const handleDeleteSlotBooking = () => {
    if (!slotEditRef) return;
    if (appMode === 'personal' && slotEditRef.eventId) {
      setPersonalWs(prev => ({
        ...prev,
        calEvents: (prev.calEvents || []).filter(ev => ev.id !== slotEditRef.eventId)
      }));
    } else {
      setWs(prev => ({
        ...prev,
        calDays: (prev.calDays || []).map(d =>
          d.key === slotEditRef.dayKey
            ? { ...d, events: (d.events || []).filter((_, idx) => idx !== slotEditRef.idx) }
            : d
        )
      }));
    }
    setModal(null);
    showToast('Removed calendar booking ✓');
  };

  // Co-Researcher Agent Actions
  const runNotesAgent = async (mode, customPrompt = '') => {
    setAgentOpen(true);
    if (mode === 'fit') {
      if (!fitEval || !fitEval.plot) {
        setAgentCard({
          kind: 'text',
          tone: 'soft-warning',
          title: 'Curve-Fit Verifier — Need ≥ 2 data points',
          body: 'Drop a raw .csv / .txt / .xy file onto this note (or type /csv or /example) so I can evaluate 6 physical models (Poole–Frenkel, Exponential Decay τ, Gaussian FWHM, Power-Law SCLC, Semi-Log, Linear).'
        });
        return;
      }
      setAgentCard({
        kind: 'fit',
        tone: 'soft-success',
        title: `6-Model Fit Verified — Best: ${fitEval.bestModel.name} (${(fitEval.bestModel.r2 * 100).toFixed(1)}%)`,
        body: `Active plot (${fitEval.plot.name}): ${fitEval.plot.summary}.\nEquation: ${fitEval.plot.equation}\nRunner-up model: ${fitEval.runnerUp.name} (R² = ${(fitEval.runnerUp.r2 * 100).toFixed(1)}%).`,
        insertText: `Curve-fit check (${activeNote?.file || 'data'}): ${fitEval.plot.name} — ${fitEval.plot.summary} [${fitEval.plot.equation}].`
      });
      return;
    }

    if (mode === 'papers') {
      const linkedNames = (activeBrain.linkedProjects || []).filter(p => projects.includes(p));
      const ownPapers = activeBrain.papers || [];
      const crossPapers = linkedNames.flatMap(p =>
        (ws.projectBrains?.[p]?.papers || []).map(paper => `[🔗 ${p}] ${paper}`)
      );
      setAgentCard({
        kind: 'papers',
        tone: 'soft-primary',
        title: `Project Brain Literature — ${activeTopic}${linkedNames.length ? ` + 🔗 ${linkedNames.join(', ')}` : ' (Isolated)'}`,
        goal:
          activeBrain.goal ||
          'No project hypothesis saved yet — click 🧠 Brain to set your goal & fetch real OpenAlex DOIs.',
        papers: [...ownPapers, ...crossPapers],
        isolatedNote: linkedNames.length
          ? `Cross-Brain synthesis active with ${linkedNames.join(', ')}.`
          : 'Other project folders are isolated so unrelated papers never bleed into this note.'
      });
      return;
    }

    if (mode === 'pi-draft') {
      const headline = activeNote?.title?.trim() || `${activeTopic} progress update`;
      const fitBit = fitEval?.plot ? ` (${fitEval.plot.summary})` : '';
      const summary = `${(activeNote?.body || 'Prepared samples and logged baseline parameters.').split('\n')[0].slice(0, 140)}${fitBit}`;
      setShareHeadline(headline);
      setShareSummary(summary);
      setAgentCard({
        kind: 'pi-draft',
        tone: 'soft-primary',
        title: '3-Line Opt-In Milestone Summary',
        headline,
        summary
      });
      return;
    }

    const q = (customPrompt || agentInput || '').trim() || 'how to do spin casting';
    setPlanGoal(q);
    setPlanParamIdx(0);
    setPlanCustomParam('');
    setPlanCustomSetup('');

    const userKey = localAiKey.trim();
    if (!userKey) {
      setAgentCard({
        kind: 'plan',
        tone: 'soft-primary',
        question: q,
        llmText: '',
        llmError: '',
        llmProvider: 'Built-in Assumption-Free Lab KB'
      });
      return;
    }

    setAgentLoading(true);
    setAgentCard({
      kind: 'plan',
      tone: 'soft-primary',
      question: q,
      llmText: '',
      llmError: '',
      llmProvider: `Querying ${localAiProvider === 'openai' ? 'OpenAI' : 'Gemini'} (Your Key)…`
    });

    try {
      const linkedBrains = (activeBrain.linkedProjects || []).map(name => ({
        name,
        goal: ws.projectBrains?.[name]?.goal || ''
      }));
      const noteCtx =
        activeNote && (activeNote.title || activeNote.body || (activeNote.pts && activeNote.pts.length))
          ? `\nActive note (${activeNote.topic || 'Research'}): Title="${activeNote.title || ''}", Tags="${(activeNote.tags || []).join(', ')}", Points=${(activeNote.pts || []).length}, Body="${String(activeNote.body || '').slice(0, 650)}"`
          : '\nActive note is currently blank.';
      const brainCtx =
        activeBrain && (activeBrain.goal || (activeBrain.papers && activeBrain.papers.length))
          ? `\nActive Project Brain — ONLY reference if relevant to the user's question: Goal="${activeBrain.goal || ''}", Papers="${(activeBrain.papers || []).slice(0, 3).join(' | ')}"`
          : '';
      const crossCtx = linkedBrains.length
        ? `\nConnected Obsidian Project Brains: ${linkedBrains.map(cb => `${cb.name} (Goal: ${cb.goal || 'n/a'})`).join('; ')}`
        : '';

      const sysPrompt =
        'You are a rigorous, practical experimental lab co-researcher inside an Electronic Lab Notebook. ' +
        'CRITICAL RULE: Never make unasked assumptions (for example, do NOT inject pump-probe, specific oxides, or unrelated devices unless the user explicitly asked about them). ' +
        'When asked how to perform a technique or plan an experiment, respond concisely in plain text with: ' +
        '1) Step-by-step bench protocol (3-4 crisp bullets), ' +
        '2) Concrete tunable parameters & typical lab ranges (3-5 bullets explaining what each controls), ' +
        '3) A 3-run single-variable starting matrix, and ' +
        '4) Final line starting with "Recommended setup: <exact device name>". Keep total response under 190 words.';
      const userPrompt = `Researcher question: ${q}${noteCtx}${brainCtx}${crossCtx}`;

      let text = '';
      let providerUsed = '';
      if (localAiProvider === 'openai') {
        providerUsed = 'OpenAI (Your Key)';
        const resp = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userKey}` },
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
        providerUsed = 'Gemini 2.5 (Your Key)';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(userKey)}`;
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
      const inferredSetup = setupMatch ? setupMatch[1].trim() : inferSetupFromText(`${q} ${text}`, ws.instruments);
      if (inferredSetup) setPlanCustomSetup(inferredSetup);

      setAgentCard({
        kind: 'plan',
        tone: 'soft-primary',
        question: q,
        llmText: text.trim(),
        llmError: '',
        llmProvider: providerUsed
      });
    } catch (err) {
      setAgentCard({
        kind: 'plan',
        tone: 'soft-primary',
        question: q,
        llmText: '',
        llmError: String(err?.message || err),
        llmProvider: 'Built-in Assumption-Free Lab KB'
      });
    } finally {
      setAgentLoading(false);
    }
  };

  const handleInsertBrainstormIntoNote = () => {
    if (!liveBrainstorm || !activeNote) return;
    const protocolLines = liveBrainstorm.profile.protocol.map((s, i) => `${i + 1}. ${s}`).join('\n');
    const matrixLines = liveBrainstorm.steps.map(s => `- ${s}`).join('\n');
    const block = [
      `Goal: ${liveBrainstorm.goal}`,
      `Variable to sweep: ${liveBrainstorm.chosenParam.label} (${liveBrainstorm.chosenParam.range})`,
      `Target setup: ${liveBrainstorm.setup1}`,
      '',
      'Bench Protocol:',
      protocolLines,
      '',
      'Single-Variable Run Matrix:',
      matrixLines
    ].join('\n');

    updateNote(activeNote.id, n => ({
      title: n.title?.trim() ? n.title : liveBrainstorm.shortTitle,
      tags: Array.from(new Set([...(n.tags || []), liveBrainstorm.setup1, liveBrainstorm.chosenParam.label])),
      body: n.body?.trim() ? `${n.body.trim()}\n\n${block}` : block,
      shortSub: liveBrainstorm.chosenParam.label
    }));
    showToast('Inserted protocol & single-variable matrix into note ✓');
  };

  const handleSpawnCrossBrainPlan = (question, customTitle = '') => {
    const newId = handleCreateNote({
      topic: activeTopic,
      title: customTitle || `Cross-Brain Plan: ${projects.slice(0, 2).join(' × ')}`,
      tags: ['Cross-Brain Synthesis', ...projects.slice(0, 2)],
      body: `Cross-project question: ${question}\nLinked context: ${(ws.notes || [])
        .slice(0, 2)
        .map(n => `[[${n.title || n.id}]]`)
        .join(' · ')}`
    });
    setActiveNoteId(newId);
    runNotesAgent('plan', question);
  };

  // Open Project Brain Modal (Create OR Edit + Rename / Delete folder)
  const openBrainModal = (mode = 'edit', targetProj = activeTopic) => {
    setMoreMenuOpen(false);
    setSlashOpen(false);
    setBrainModalMode(mode);
    if (mode === 'create') {
      setBrainOriginalName('');
      setBrainNameDraft('');
      setBrainGoalDraft('');
      setBrainPapersDraft([]);
      setBrainLinksDraft([]);
    } else {
      const b = ws.projectBrains?.[targetProj] || { goal: '', papers: [], linkedProjects: [] };
      setBrainOriginalName(targetProj);
      setBrainNameDraft(targetProj);
      setBrainGoalDraft(b.goal || '');
      setBrainPapersDraft([...(b.papers || [])]);
      setBrainLinksDraft([...(b.linkedProjects || [])]);
    }
    setBrainNewPaper('');
    setModal('brain');
  };

  // Collapsible Folder Tree Toggle (Obsidian File Explorer pattern)
  const toggleFolderCollapsed = projName => {
    setCollapsedFolders(prev => ({ ...prev, [projName]: !prev[projName] }));
  };

  // Focused 8-Item Researcher Slash Command Menu (Notion Progressive Disclosure)
  const slashCommands = useMemo(
    () => [
      {
        id: 'csv',
        cmd: '/csv',
        title: 'Upload raw data & curve fit',
        desc: 'Parse .csv / .txt / .xy, SHA-256 & 6 physical models',
        keywords: 'csv txt xy data upload plot fit curve raw'
      },
      {
        id: 'plan',
        cmd: '/plan',
        title: 'Plan 1-variable matrix',
        desc: 'Step-by-step protocol & single-parameter sweep',
        keywords: 'plan protocol matrix experiment variable brainstorm'
      },
      {
        id: 'ai',
        cmd: '/ai',
        title: 'Ask Co-Researcher',
        desc: 'Protocol help, fit check, literature, or 3-line summary',
        keywords: 'ai ask gemini assistant co-researcher summary'
      },
      {
        id: 'book',
        cmd: '/book',
        title: 'Book lab setup & time slot',
        desc: 'Schedule instrument on the lab calendar',
        keywords: 'book calendar slot setup instrument device schedule'
      },
      {
        id: 'brain',
        cmd: '/brain',
        title: 'Project Brain & OpenAlex DOIs',
        desc: 'Hypothesis, anchor papers & cross-project links',
        keywords: 'brain project papers doi literature folder'
      },
      {
        id: 'link',
        cmd: '/link',
        title: 'Link another note [[Note]]',
        desc: 'Connect notes across your Knowledge Graph',
        keywords: 'link wiki backlink graph connect note'
      },
      {
        id: 'example',
        cmd: '/example',
        title: 'Load example spectroscopy curve',
        desc: 'Test 6-model exponential τ / Poole–Frenkel fitter',
        keywords: 'example sample demo decay iv curve template'
      },
      {
        id: 'export',
        cmd: '/export',
        title: 'Export note as Markdown (.md)',
        desc: 'Portable Obsidian frontmatter + fitted equation',
        keywords: 'export markdown md download save obsidian'
      }
    ],
    []
  );

  const filteredSlashCommands = useMemo(() => {
    const q = slashQuery.trim().toLowerCase();
    if (!q) return slashCommands;
    return slashCommands.filter(
      c =>
        c.id.includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.keywords.includes(q)
    );
  }, [slashCommands, slashQuery]);

  const executeSlashCommand = cmdItem => {
    if (!cmdItem) return;
    if (activeNote && slashRange && typeof slashRange.start === 'number') {
      const curBody = activeNote.body || '';
      const cleaned = `${curBody.slice(0, slashRange.start)}${curBody.slice(slashRange.end)}`;
      updateNote(activeNote.id, {
        body: cleaned,
        shortSub: activeNote.pts?.length >= 2 ? activeNote.shortSub : cleaned.trim().slice(0, 26) || 'Ready for notes'
      });
    }
    setSlashOpen(false);
    setSlashRange(null);
    setSlashQuery('');

    if (cmdItem.id === 'csv') {
      fileInputRef.current?.click();
    } else if (cmdItem.id === 'plan') {
      const seed = activeNote?.title?.trim() || agentInput.trim() || 'how to do spin casting';
      setAgentInput(seed);
      setAgentOpen(true);
      runNotesAgent('plan', seed);
      setTimeout(() => notesAgentInputRef.current?.focus(), 40);
    } else if (cmdItem.id === 'ai') {
      setAgentOpen(true);
      setTimeout(() => notesAgentInputRef.current?.focus(), 40);
    } else if (cmdItem.id === 'book') {
      openDeviceSlotPicker({ dateISO: todayISO, time: '14:00' });
    } else if (cmdItem.id === 'brain') {
      openBrainModal('edit', activeTopic);
    } else if (cmdItem.id === 'link') {
      setWikiFilter('');
      setWikiPopoverOpen(true);
    } else if (cmdItem.id === 'example') {
      handleLoadSampleTemplate(activeNote?.kind === 'decay' ? 'iv' : 'decay');
    } else if (cmdItem.id === 'export') {
      handleExportMarkdown();
    }
  };

  const handleBodyKeyDown = e => {
    if (slashOpen && filteredSlashCommands.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIdx(i => (i + 1) % filteredSlashCommands.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIdx(i => (i - 1 + filteredSlashCommands.length) % filteredSlashCommands.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        executeSlashCommand(filteredSlashCommands[slashIdx] || filteredSlashCommands[0]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setSlashOpen(false);
        setSlashRange(null);
        return;
      }
    }
    if (wikiPopoverOpen && e.key === 'Escape') {
      e.preventDefault();
      setWikiPopoverOpen(false);
      setWikiTriggerPos(null);
    }
  };

  // Global Keyboard Shortcuts (⌘\ sidebar focus, ⌘J Co-Researcher, Esc close popovers) & Click-Outside
  useEffect(() => {
    const onKeyDown = e => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        setSidebarCollapsed(v => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setAgentOpen(prev => {
          const next = !prev;
          if (next) setTimeout(() => notesAgentInputRef.current?.focus(), 40);
          return next;
        });
      } else if (e.key === 'Escape') {
        setMoreMenuOpen(false);
        setSlashOpen(false);
        setWikiPopoverOpen(false);
      }
    };
    const onMouseDown = e => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setMoreMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const handleFetchOpenAlexPapers = async () => {
    const query = `${brainNameDraft} ${brainGoalDraft}`.trim() || activeTopic;
    setPapersLoading(true);
    try {
      const res = await fetch(`/api/papers?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (Array.isArray(data?.papers) && data.papers.length) {
        setBrainPapersDraft(prev => Array.from(new Set([...prev, ...data.papers])));
        showToast(
          data.source === 'openalex'
            ? 'Fetched 3 real papers with DOIs via OpenAlex ✓'
            : 'Added 3 benchmark papers ✓'
        );
      }
    } catch (_) {
      showToast('Could not reach literature service');
    } finally {
      setPapersLoading(false);
    }
  };

  const handleSaveProjectBrain = () => {
    const name = brainNameDraft.trim();
    if (!name) {
      showToast('Enter a project folder name');
      return;
    }
    const oldName = brainModalMode === 'edit' ? brainOriginalName : '';
    const renamed = Boolean(oldName && oldName !== name);

    setWs(prev => {
      const brains = { ...(prev.projectBrains || {}) };
      if (renamed) delete brains[oldName];

      brains[name] = {
        goal: brainGoalDraft.trim(),
        papers: brainPapersDraft,
        linkedProjects: brainLinksDraft.filter(p => p !== name && p !== oldName)
      };

      // Keep linkedProjects symmetric & update renamed references across all brains
      Object.keys(brains).forEach(other => {
        if (other === name) return;
        const shouldLink = brainLinksDraft.includes(other);
        const existing = (brains[other]?.linkedProjects || []).map(x => (renamed && x === oldName ? name : x));
        brains[other] = {
          ...brains[other],
          linkedProjects: shouldLink
            ? Array.from(new Set([...existing, name]))
            : existing.filter(x => x !== name)
        };
      });

      let nextNotes = (prev.notes || []).map(n => (renamed && n.topic === oldName ? { ...n, topic: name } : n));
      let createdNoteId = null;
      if (brainModalMode === 'create' && !nextNotes.some(n => n.topic === name)) {
        createdNoteId = 'n-' + Date.now();
        nextNotes = [
          {
            id: createdNoteId,
            dateLabel: formatNoteTimestamp(new Date()),
            shortSub: 'Project kick-off',
            topic: name,
            privateNote: true,
            failed: false,
            kind: 'custom',
            fitType: 'linear',
            file: '',
            sha256: '',
            title: `${name} — Baseline & experimental setup`,
            tags: [name],
            body: brainGoalDraft.trim() ? `Project goal: ${brainGoalDraft.trim()}\n` : '',
            pts: []
          },
          ...nextNotes
        ];
      }

      let nextTopics = (prev.topics || []).map(t => (renamed && t.name === oldName ? { ...t, name } : t));
      if (!nextTopics.some(t => t.name === name)) {
        nextTopics = [...nextTopics, { id: 't-' + Date.now(), name, sub: '1 note' }];
      }

      if (createdNoteId) setActiveNoteId(createdNoteId);
      return { ...prev, projectBrains: brains, notes: nextNotes, topics: nextTopics };
    });

    setProjectFilter(name);
    setModal(null);
    showToast(renamed ? `Renamed folder to "${name}" ✓` : `Saved Project Brain: ${name} ✓`);
  };

  const handleDeleteProjectFolder = () => {
    if (!brainOriginalName || projects.length <= 1) return;
    const target = brainOriginalName;
    const fallbackProj = projects.find(p => p !== target) || 'Polymer Spectroscopy';

    setWs(prev => {
      const brains = { ...(prev.projectBrains || {}) };
      delete brains[target];
      Object.keys(brains).forEach(k => {
        brains[k] = {
          ...brains[k],
          linkedProjects: (brains[k]?.linkedProjects || []).filter(x => x !== target)
        };
      });
      const nextNotes = (prev.notes || []).map(n => (n.topic === target ? { ...n, topic: fallbackProj } : n));
      const nextTopics = (prev.topics || []).filter(t => t.name !== target);
      return { ...prev, projectBrains: brains, notes: nextNotes, topics: nextTopics };
    });

    setProjectFilter('ALL');
    setModal(null);
    showToast(`Removed folder "${target}" (notes moved to ${fallbackProj}) ✓`);
  };

  // Demo Calendar Pivot Handler
  const hasFailedExperiment = useMemo(
    () =>
      (ws.notes || []).some(n => n.failed) ||
      (appMode === 'demo' && (ws.calDays || []).some(d => (d.events || []).some(e => e.isFailed))),
    [ws.notes, ws.calDays, appMode]
  );

  const handleApplyPivot = choice => {
    setCalBackup(JSON.parse(JSON.stringify(ws.calDays || [])));
    if (choice === 'shift') {
      setWs(prev => ({
        ...prev,
        calDays: (prev.calDays || []).map(d =>
          d.shiftable
            ? {
                ...d,
                events: (d.events || []).map(ev => ({
                  ...ev,
                  time: ev.time === '14:00' ? '16:00' : ev.time === '10:00' ? '12:00' : ev.time,
                  status: 'Shifted +2h ✓'
                }))
              }
            : d
        )
      }));
      showToast('Shifted Tue/Wed downstream slots +2h ✓');
    } else if (choice === 'reprep') {
      setPivoted(true);
      openDeviceSlotPicker({
        dateISO: todayISO,
        dayKey: 'tue',
        time: '09:00',
        equip: 'Spin Coater (Wet Bench)',
        title: 'Slow-ramp re-prep after failed run'
      });
      return;
    } else {
      showToast('Kept downstream bookings unchanged');
    }
    setPivoted(true);
  };

  const handleUndoPivot = () => {
    if (calBackup) {
      setWs(prev => ({ ...prev, calDays: calBackup }));
    }
    setPivoted(false);
    setCalBackup(null);
    showToast('Restored previous schedule ✓');
  };

  // PI Visual Team Map Wire Measurement & Toggle
  const recomputeMapWires = useCallback(() => {
    if (role !== 'pi' || piTab !== 'map' || !mapStageRef.current) return;
    const stageRect = mapStageRef.current.getBoundingClientRect();
    if (!stageRect.width) return;
    const wires = [];
    (ws.links || []).forEach(lk => {
      const fromEl = mapStageRef.current.querySelector(`[data-node-id="${lk.from}"]`);
      const toEl = mapStageRef.current.querySelector(`[data-node-id="${lk.to}"]`);
      if (!fromEl || !toEl) return;
      const r1 = fromEl.getBoundingClientRect();
      const r2 = toEl.getBoundingClientRect();
      const leftFirst = r1.left <= r2.left;
      const x1 = (leftFirst ? r1.right : r1.left) - stageRect.left;
      const y1 = r1.top + r1.height / 2 - stageRect.top;
      const x2 = (leftFirst ? r2.left : r2.right) - stageRect.left;
      const y2 = r2.top + r2.height / 2 - stageRect.top;
      const dx = Math.max(40, Math.abs(x2 - x1) * 0.45);
      const d = `M ${x1} ${y1} C ${x1 + (leftFirst ? dx : -dx)} ${y1}, ${x2 - (leftFirst ? dx : -dx)} ${y2}, ${x2} ${y2}`;
      wires.push({ key: `${lk.from}->${lk.to}`, d, kind: lk.kind });
    });
    setMapWires(wires);
  }, [role, piTab, ws.links]);

  useEffect(() => {
    const t = setTimeout(recomputeMapWires, 40);
    window.addEventListener('resize', recomputeMapWires);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', recomputeMapWires);
    };
  }, [recomputeMapWires, ws.people, ws.topics, ws.instruments]);

  const toggleMapConnection = (idA, idB) => {
    if (!idA || !idB || idA === idB) return;
    const isPersonA = idA.startsWith('p-');
    const isPersonB = idB.startsWith('p-');
    if (!isPersonA && !isPersonB) {
      showToast('Connect a Person on the left to a Project or Instrument');
      return;
    }
    const from = isPersonA ? idA : idB;
    const to = isPersonA ? idB : idA;
    if (to.startsWith('p-')) return;

    setWs(prev => {
      const exists = (prev.links || []).some(l => l.from === from && l.to === to);
      const person = (prev.people || []).find(p => p.id === from);
      const kind = person?.role === 'Technician' ? 'manage' : 'use';
      const nextLinks = exists
        ? (prev.links || []).filter(l => !(l.from === from && l.to === to))
        : [...(prev.links || []), { from, to, kind }];
      return { ...prev, links: nextLinks };
    });
    setSelectedMapNode(null);
    showToast('Updated Team Map access wire ✓');
  };

  const guestAllowedInstruments = useMemo(() => {
    const wiredIds = new Set(
      (ws.links || []).filter(l => l.from === 'p-kalina' && l.to.startsWith('i-')).map(l => l.to)
    );
    return (ws.instruments || []).filter(i => wiredIds.has(i.id));
  }, [ws.links, ws.instruments]);

  // SVG Scatter + Curve-Fit Plot coordinates
  const svgPlotData = useMemo(() => {
    if (!fitEval?.plot) return null;
    const { xs, ys, preds, xName, yName, summary } = fitEval.plot;
    const W = 540,
      H = 165,
      padL = 54,
      padR = 18,
      padT = 18,
      padB = 30;
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const allY = [...ys, ...preds];
    const minY = Math.min(...allY);
    const maxY = Math.max(...allY);
    const spanX = Math.max(maxX - minX, 1e-9);
    const spanY = Math.max(maxY - minY, 1e-12);
    const sx = x => padL + ((x - minX) / spanX) * (W - padL - padR);
    const sy = y => H - padB - ((y - minY) / spanY) * (H - padT - padB);

    const pairs = xs.map((x, i) => ({ x, y: ys[i], p: preds[i] })).sort((a, b) => a.x - b.x);
    const linePath = pairs
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.x).toFixed(1)} ${sy(pt.p).toFixed(1)}`)
      .join(' ');

    return { W, H, padL, padR, padT, padB, pairs, sx, sy, linePath, xName, yName, summary };
  }, [fitEval]);

  const isBlankNote =
    activeNote &&
    !String(activeNote.title || '').trim() &&
    !String(activeNote.body || '').trim() &&
    (!activeNote.pts || activeNote.pts.length < 2);

  return (
    <div>
      {/* Ultra-Calm Frosted Top Bar (4 focal points + single ⋯ menu) */}
      <header className="topbar no-print">
        <div className="topbar-inner">
          <div className="brand-row">
            {role === 'researcher' && resTab === 'notes' && (
              <button
                type="button"
                id="btn-toggle-sidebar"
                className="sidebar-toggle-btn"
                aria-expanded={!sidebarCollapsed}
                title="Hide or show project folder tree (⌘\ / Ctrl+\)"
                onClick={() => setSidebarCollapsed(v => !v)}
              >
                ◧
              </button>
            )}

            <div className="logo" aria-hidden="true">
              L
            </div>

            <div className="breadcrumb-trail">
              <span className="brand-title">Lab Notebook</span>
              {role === 'researcher' && (
                <>
                  <span className="breadcrumb-sep">/</span>
                  <button
                    type="button"
                    id="btn-breadcrumb-brain"
                    className="breadcrumb-folder-btn"
                    title="Edit Project Brain, hypothesis & OpenAlex DOIs"
                    onClick={() => openBrainModal('edit', activeTopic)}
                  >
                    {activeTopic}
                  </button>
                </>
              )}
            </div>

            {appMode === 'demo' && (
              <button
                type="button"
                id="btn-return-personal"
                className="chip"
                style={{ fontSize: 11.2, padding: '2.5px 9px' }}
                onClick={() => handleSelectAppMode('personal')}
                title="Exit Sample Demo and return to your private My Lab vault"
              >
                🎓 Demo · ← My Lab
              </button>
            )}
          </div>

          {/* Center View Switcher */}
          {role === 'researcher' && (
            <nav className="seg-group" role="tablist" aria-label="Researcher views">
              <button
                type="button"
                id="tab-res-notes"
                role="tab"
                className="seg-btn"
                aria-selected={resTab === 'notes'}
                onClick={() => setResTab('notes')}
              >
                Notes
              </button>
              <button
                type="button"
                id="tab-res-graph"
                role="tab"
                className="seg-btn"
                aria-selected={resTab === 'graph'}
                onClick={() => setResTab('graph')}
              >
                Graph
              </button>
              <button
                type="button"
                id="tab-res-calendar"
                role="tab"
                className="seg-btn"
                aria-selected={resTab === 'calendar'}
                onClick={() => setResTab('calendar')}
              >
                Calendar
                {hasFailedExperiment && !pivoted && <span className="warn-dot" title="Failed run pivot needed" />}
              </button>
            </nav>
          )}

          {role === 'pi' && (
            <nav className="seg-group" role="tablist" aria-label="PI views">
              <button
                type="button"
                id="tab-pi-updates"
                role="tab"
                className="seg-btn"
                aria-selected={piTab === 'updates'}
                onClick={() => setPiTab('updates')}
              >
                Updates
                <span className="badge-dot">{(ws.piFeed || []).length}</span>
              </button>
              <button
                type="button"
                id="tab-pi-map"
                role="tab"
                className="seg-btn"
                aria-selected={piTab === 'map'}
                onClick={() => setPiTab('map')}
              >
                Team Map
              </button>
            </nav>
          )}

          {/* Quiet Right Utilities: Saved Status, Theme, & Single ⋯ Overflow Menu */}
          <div className="top-right">
            {appMode === 'demo' && (
              <>
                <label htmlFor="role-select" className="sr-only">
                  Active demo role
                </label>
                <select
                  id="role-select"
                  className="select"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  style={{ padding: '4px 9px', fontSize: 12, fontWeight: 560 }}
                >
                  <option value="researcher">Researcher (M. Arshad)</option>
                  <option value="pi">PI / Group Leader</option>
                  <option value="manager">Lab Manager (P. Toman)</option>
                  <option value="guest">Outside Guest (Dr. Kalina)</option>
                </select>
                <button
                  type="button"
                  id="btn-open-welcome"
                  className="icon-help-btn"
                  title="5-second role tour"
                  onClick={() => setModal('welcome')}
                >
                  ?
                </button>
              </>
            )}

            <button
              type="button"
              id="btn-sync-status"
              className="sync-status-quiet"
              onClick={() => {
                if (appMode === 'personal') {
                  setConfirmResetVault(false);
                  setModal('vault');
                } else {
                  refreshVault(true);
                }
              }}
              title={
                appMode === 'personal'
                  ? 'Private browser vault — click for .json / Obsidian .md backup'
                  : 'Sample Demo sandbox status'
              }
            >
              {syncState}
            </button>

            <button
              type="button"
              id="btn-theme-toggle"
              className="icon-help-btn"
              title="Toggle daylight ivory / dark-room optics theme"
              onClick={toggleTheme}
            >
              {theme === 'dark' ? '☀' : '☾'}
            </button>

            {/* Single Notion-Style ⋯ Page & Workspace Overflow Menu */}
            <div className="more-menu-wrap" ref={moreMenuRef}>
              <button
                type="button"
                id="btn-more-menu"
                className="more-trigger-btn"
                aria-label="Note and workspace actions"
                aria-expanded={moreMenuOpen}
                title="Actions, Export, Vault Backup, Setups & Settings"
                onClick={() => setMoreMenuOpen(v => !v)}
              >
                ⋯
              </button>

              {moreMenuOpen && (
                <div id="more-actions-popover" className="more-popover" role="menu">
                  {role === 'researcher' && resTab === 'notes' && activeNote && (
                    <>
                      <div className="menu-group-label">Current Note</div>
                      <button
                        type="button"
                        className="menu-item-row"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          fileInputRef.current?.click();
                        }}
                      >
                        <span>📂 Upload raw data &amp; fit</span>
                        <span className="menu-item-meta">/csv</span>
                      </button>
                      <button type="button" className="menu-item-row" onClick={handleExportMarkdown}>
                        <span>⬇ Export note as Markdown</span>
                        <span className="menu-item-meta">.md</span>
                      </button>
                      <button
                        type="button"
                        className="menu-item-row"
                        onClick={() => {
                          updateNote(activeNote.id, { failed: !activeNote.failed });
                          setMoreMenuOpen(false);
                        }}
                      >
                        <span>{activeNote.failed ? '✓ Clear failed-run flag' : '⚠ Flag run as failed'}</span>
                        <span className="menu-item-meta">Pivot</span>
                      </button>
                      {appMode === 'demo' && (
                        <button
                          type="button"
                          className="menu-item-row"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setShareHeadline(activeNote.title || `${activeTopic} run summary`);
                            setShareSummary(
                              `${(activeNote.body || '').split('\n')[0].slice(0, 145)}${
                                fitEval?.plot ? ` (${fitEval.plot.summary})` : ''
                              }`
                            );
                            setModal('share');
                          }}
                        >
                          <span>📤 Send 3-line summary to PI</span>
                        </button>
                      )}
                      <button
                        type="button"
                        id="btn-delete-note"
                        className="menu-item-row menu-item-danger"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          handleDeleteActiveNote();
                        }}
                      >
                        <span>🗑 Delete note</span>
                        <span className="menu-item-meta">Undoable</span>
                      </button>
                      <div className="menu-divider" />
                    </>
                  )}

                  <div className="menu-group-label">Lab Workspace</div>
                  <button
                    type="button"
                    className="menu-item-row"
                    onClick={() => openBrainModal('edit', activeTopic)}
                  >
                    <span>🧠 Project Brain &amp; DOIs</span>
                    <span className="menu-item-meta">{(activeBrain.papers || []).length} papers</span>
                  </button>
                  <button
                    type="button"
                    id="btn-open-my-setups"
                    className="menu-item-row"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setModal('setups');
                    }}
                  >
                    <span>⚙ Lab Setups &amp; QR Stickers</span>
                    <span className="menu-item-meta">{(ws.instruments || []).length}</span>
                  </button>
                  <button
                    type="button"
                    id="btn-open-vault"
                    className="menu-item-row"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setConfirmResetVault(false);
                      setModal('vault');
                    }}
                  >
                    <span>🗄 Vault Backup &amp; Restore</span>
                    <span className="menu-item-meta">.json / .md</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item-row"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setModal('ai');
                    }}
                  >
                    <span>🔑 Gemini / OpenAI Key</span>
                    <span className="menu-item-meta">{localAiKey.trim() ? 'Connected ✓' : 'BYOK'}</span>
                  </button>

                  <div className="menu-divider" />
                  {appMode === 'personal' ? (
                    <button
                      type="button"
                      id="btn-mode-demo"
                      className="menu-item-row"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        handleSelectAppMode('demo');
                      }}
                    >
                      <span>🎓 Sample Demo (4-Role Tour)</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        id="btn-mode-personal"
                        className="menu-item-row"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          handleSelectAppMode('personal');
                        }}
                      >
                        <span>🔒 Back to My Lab Vault</span>
                      </button>
                      <button
                        type="button"
                        id="btn-open-feedback"
                        className="menu-item-row"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          setModal('feedback');
                        }}
                      >
                        <span>💬 Colleague Tour Feedback</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        id="raw-file-input"
        type="file"
        accept=".csv,.txt,.xy,.dat,.tsv,.asc"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0];
          if (f) handleIngestFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={vaultImportRef}
        id="vault-import-input"
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0];
          if (f) handleImportVaultJson(f);
          e.target.value = '';
        }}
      />

      <div className="wrap">
        {/* ======================== 1. RESEARCHER: NOTES ======================== */}
        {role === 'researcher' && resTab === 'notes' && (
          <section className="sheet" aria-label="Researcher Lab Notes">
            <div className={`notes-grid${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
              {/* Obsidian-Style Collapsible Folder Tree Sidebar */}
              {!sidebarCollapsed && (
                <aside className="sidebar no-print">
                  <div className="sidebar-top">
                    <button
                      type="button"
                      id="btn-new-note"
                      className="sidebar-new-btn"
                      onClick={() => handleCreateNote({ topic: activeTopic })}
                    >
                      <span>+ New Note</span>
                      <span className="eyebrow-mono" style={{ fontSize: 10 }}>
                        Today
                      </span>
                    </button>
                  </div>

                  <input
                    id="note-search-input"
                    type="search"
                    className="sidebar-search"
                    placeholder="Search notes, tags, files…"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />

                  {/* Undo Deleted Note Strip */}
                  {lastDeletedNote && (
                    <div
                      className="soft-warning row-between"
                      style={{ padding: '6px 9px', borderRadius: 8, fontSize: 11.5 }}
                    >
                      <span>Note deleted</span>
                      <button
                        type="button"
                        id="btn-undo-delete-note"
                        className="text-btn primary-link"
                        onClick={handleUndoDeleteNote}
                      >
                        Undo ↩
                      </button>
                    </div>
                  )}

                  <div className="tree-section-head">
                    <span className="eyebrow-mono">Folders</span>
                    <button
                      type="button"
                      id="btn-new-project"
                      className="text-btn"
                      style={{ fontSize: 11.5 }}
                      onClick={() => openBrainModal('create')}
                    >
                      + Folder
                    </button>
                  </div>

                  {/* Hierarchical Project Folder Tree (No wrapping pill wall!) */}
                  <div className="folder-tree">
                    {projects.map(proj => {
                      const q = searchQuery.trim().toLowerCase();
                      const projNotes = (ws.notes || []).filter(n => {
                        if ((n.topic || 'Polymer Spectroscopy') !== proj) return false;
                        if (!q) return true;
                        return `${n.title} ${n.body} ${n.file} ${(n.tags || []).join(' ')}`
                          .toLowerCase()
                          .includes(q);
                      });
                      if (q && projNotes.length === 0) return null;
                      const isCollapsed = !q && Boolean(collapsedFolders[proj]);
                      const pBrain = ws.projectBrains?.[proj];
                      const hasBrainInfo = Boolean(
                        pBrain?.goal || pBrain?.papers?.length || pBrain?.linkedProjects?.length
                      );

                      return (
                        <div key={proj} className="folder-group">
                          <div className="folder-header-row">
                            <button
                              type="button"
                              className="folder-toggle-btn"
                              aria-expanded={!isCollapsed}
                              onClick={() => toggleFolderCollapsed(proj)}
                            >
                              <span className="folder-chevron">{isCollapsed ? '▸' : '▾'}</span>
                              <span className="folder-name-text">{proj}</span>
                              <span className="folder-count">{projNotes.length}</span>
                            </button>
                            <div className="folder-actions">
                              <button
                                type="button"
                                className="folder-icon-btn"
                                title={`Project Brain & DOIs for ${proj}`}
                                style={hasBrainInfo ? { color: 'var(--accent-teal)' } : undefined}
                                onClick={() => openBrainModal('edit', proj)}
                              >
                                🧠
                              </button>
                              <button
                                type="button"
                                className="folder-icon-btn"
                                title={`New note in ${proj}`}
                                onClick={() => {
                                  setCollapsedFolders(prev => ({ ...prev, [proj]: false }));
                                  handleCreateNote({ topic: proj });
                                }}
                              >
                                +
                              </button>
                            </div>
                          </div>

                          {!isCollapsed && (
                            <div className="folder-children">
                              {projNotes.length === 0 ? (
                                <button
                                  type="button"
                                  className="text-btn"
                                  style={{ textAlign: 'left', padding: '5px 8px', fontSize: 11.5 }}
                                  onClick={() => handleCreateNote({ topic: proj })}
                                >
                                  + Add note…
                                </button>
                              ) : (
                                projNotes.map(n => {
                                  const linkCount = extractOutgoingNotes(n, ws.notes || []).length;
                                  return (
                                    <button
                                      key={n.id}
                                      type="button"
                                      className="note-item"
                                      aria-current={activeNote?.id === n.id}
                                      onClick={() => setActiveNoteId(n.id)}
                                    >
                                      <div className="note-item-title">
                                        {n.failed ? '⚠ ' : ''}
                                        {n.title?.trim() || 'Untitled experiment'}
                                      </div>
                                      <div className="note-item-sub">
                                        <span>{n.shortSub || n.dateLabel}</span>
                                        {linkCount > 0 && <span>[[{linkCount}]]</span>}
                                      </div>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </aside>
              )}

              {/* Notion-Style Zero-Button Writing Paper */}
              {activeNote && (
                <div
                  className={`paper${dragOverPaper ? ' page-drop-active' : ''}`}
                  onDragOver={e => {
                    e.preventDefault();
                    setDragOverPaper(true);
                  }}
                  onDragLeave={() => setDragOverPaper(false)}
                  onDrop={e => {
                    e.preventDefault();
                    setDragOverPaper(false);
                    const f = e.dataTransfer?.files?.[0];
                    if (f) handleIngestFile(f);
                  }}
                >
                  <div className="paper-body">
                    {/* Targeted PI Check-In Request Banner (Demo mode only) */}
                    {appMode === 'demo' && (ws.pendingRequests || []).length > 0 && (
                      <div
                        className="soft-warning no-print"
                        style={{ padding: '8px 12px', borderRadius: 10, fontSize: 12 }}
                      >
                        <div className="row-between">
                          <span>
                            <strong>PI Quick Check-In ({ws.pendingRequests[0].toNames}):</strong>{' '}
                            {ws.pendingRequests[0].note}
                          </span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              id="btn-reply-pi-request"
                              className="btn btn-primary"
                              style={{ padding: '3px 9px', fontSize: 11.5 }}
                              onClick={() => {
                                setShareHeadline(activeNote.title || `${activeTopic} check-in`);
                                setShareSummary(
                                  (activeNote.body || 'Run logged; reviewing fit & next slot.').slice(0, 150)
                                );
                                setModal('share');
                              }}
                            >
                              Draft 3-line reply
                            </button>
                            <button
                              type="button"
                              className="text-btn"
                              onClick={() =>
                                setWs(prev => ({
                                  ...prev,
                                  pendingRequests: (prev.pendingRequests || []).slice(1)
                                }))
                              }
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Editorial Serif Title + Single Whisper-Quiet Property Line */}
                    <div>
                      <input
                        id="note-title-input"
                        className="note-title-input"
                        placeholder="Untitled experiment…"
                        value={activeNote.title || ''}
                        onChange={e => updateNote(activeNote.id, { title: e.target.value })}
                      />

                      <div className="quiet-props-line no-print">
                        <span>{activeNote.dateLabel}</span>
                        <span className="quiet-prop-sep">·</span>
                        <label htmlFor="note-folder-select" className="sr-only">
                          Project folder
                        </label>
                        <select
                          id="note-folder-select"
                          className="quiet-folder-select"
                          value={activeNote.topic || projects[0] || 'Polymer Spectroscopy'}
                          title="Move note to project folder"
                          onChange={e => {
                            if (e.target.value === '__new_folder__') {
                              openBrainModal('create');
                            } else {
                              updateNote(activeNote.id, { topic: e.target.value });
                            }
                          }}
                        >
                          {projects.map(p => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                          <option value="__new_folder__">+ New folder…</option>
                        </select>

                        <span className="quiet-prop-sep">·</span>
                        <button
                          type="button"
                          id="btn-toggle-private"
                          className="quiet-prop-btn"
                          onClick={() => updateNote(activeNote.id, { privateNote: !activeNote.privateNote })}
                          title="Toggle private vs opt-in shared status"
                        >
                          {activeNote.privateNote ? '🔒 Private' : '✓ Shared'}
                        </button>

                        {activeNote.failed && (
                          <button
                            type="button"
                            className="quiet-failed-badge"
                            title="Click to clear failed-run flag"
                            onClick={() => updateNote(activeNote.id, { failed: false })}
                          >
                            ⚠ Failed run ×
                          </button>
                        )}

                        {(activeNote.tags || []).map((tag, idx) => (
                          <span key={`${tag}-${idx}`} className="tag-badge">
                            <span>#{tag}</span>
                            <button
                              type="button"
                              className="tag-remove-btn"
                              aria-label={`Remove tag ${tag}`}
                              onClick={() => handleRemoveTag(tag)}
                            >
                              ×
                            </button>
                          </span>
                        ))}

                        <input
                          id="note-add-tag-input"
                          className="tag-add-input"
                          placeholder="+ tag"
                          value={newTagInput}
                          onChange={e => setNewTagInput(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === ',') {
                              e.preventDefault();
                              handleAddTag(newTagInput);
                            }
                          }}
                          onBlur={() => {
                            if (newTagInput.trim()) handleAddTag(newTagInput);
                          }}
                        />
                      </div>
                    </div>

                    {/* Pure Writing Canvas + Inline `/` Slash Menu + `[[` Wiki-Link Menu */}
                    <div className="editor-canvas-wrap">
                      {slashOpen && (
                        <div id="slash-command-popover" className="slash-popover no-print" role="listbox">
                          <div className="slash-head">
                            <span className="eyebrow-mono">
                              Commands {slashQuery ? `· /${slashQuery}` : '· ↑↓ Enter'}
                            </span>
                            <button
                              type="button"
                              className="text-btn"
                              onClick={() => {
                                setSlashOpen(false);
                                setSlashRange(null);
                              }}
                            >
                              ✕
                            </button>
                          </div>
                          {filteredSlashCommands.length === 0 ? (
                            <div style={{ padding: '8px 10px', fontSize: 12, color: 'var(--muted)' }}>
                              No matching command — press Esc to continue typing
                            </div>
                          ) : (
                            filteredSlashCommands.map((c, idx) => (
                              <button
                                key={c.id}
                                type="button"
                                className="slash-item"
                                data-active={idx === slashIdx}
                                onMouseEnter={() => setSlashIdx(idx)}
                                onClick={() => executeSlashCommand(c)}
                              >
                                <span className="slash-cmd-key">{c.cmd}</span>
                                <span className="slash-cmd-text">
                                  <span className="slash-cmd-title">{c.title}</span>
                                  <span className="slash-cmd-desc">{c.desc}</span>
                                </span>
                              </button>
                            ))
                          )}
                        </div>
                      )}

                      {wikiPopoverOpen && (
                        <div id="wikilink-popover" className="wikilink-popover no-print">
                          <div className="row-between">
                            <strong style={{ fontSize: 12 }}>Link Lab Note [[…]]</strong>
                            <button type="button" className="text-btn" onClick={() => setWikiPopoverOpen(false)}>
                              ✕
                            </button>
                          </div>
                          <input
                            id="wikilink-filter-input"
                            className="input"
                            placeholder="Search notes across folders…"
                            value={wikiFilter}
                            onChange={e => setWikiFilter(e.target.value)}
                          />
                          <div className="wl-list">
                            {(ws.notes || [])
                              .filter(
                                n =>
                                  n.id !== activeNote.id &&
                                  (!wikiFilter.trim() ||
                                    `${n.title} ${n.topic}`.toLowerCase().includes(wikiFilter.trim().toLowerCase()))
                              )
                              .map(n => (
                                <button
                                  key={n.id}
                                  type="button"
                                  className="wl-item"
                                  onClick={() => insertWikiLinkTarget(n)}
                                >
                                  <span style={{ fontWeight: 600 }}>{n.title?.trim() || 'Untitled experiment'}</span>
                                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                                    {n.topic !== activeNote.topic ? `🔗 ${n.topic}` : n.topic} · {n.dateLabel}
                                  </span>
                                </button>
                              ))}
                          </div>
                        </div>
                      )}

                      <textarea
                        ref={noteTextareaRef}
                        id="note-body-textarea"
                        className="note-textarea"
                        rows={isBlankNote ? 10 : 8}
                        placeholder="Write observations, type / for commands (upload CSV, plan matrix, book setup, ask AI), [[ to link notes, or drop any .csv / .txt file…"
                        value={activeNote.body || ''}
                        onChange={handleBodyChange}
                        onKeyDown={handleBodyKeyDown}
                      />
                    </div>

                    {/* Obsidian Connections & Two-Way Backlinks Strip */}
                    {(outgoingNotes.length > 0 ||
                      backlinkNotes.length > 0 ||
                      (activeBrain.linkedProjects || []).length > 0) && (
                      <div className="conn-bar no-print">
                        <span className="eyebrow-mono">CONNECTIONS</span>
                        {outgoingNotes.map(t => (
                          <button
                            key={'out-' + t.id}
                            type="button"
                            className={`conn-pill${t.topic !== activeNote.topic ? ' cross-conn' : ''}`}
                            onClick={() => setActiveNoteId(t.id)}
                            title={`Jump to ${t.title} (${t.topic})`}
                          >
                            ↗ [[{t.title || t.id}]]
                          </button>
                        ))}
                        {backlinkNotes.map(b => (
                          <button
                            key={'back-' + b.id}
                            type="button"
                            className={`conn-pill${b.topic !== activeNote.topic ? ' cross-conn' : ''}`}
                            onClick={() => setActiveNoteId(b.id)}
                            title={`Referenced by ${b.title} (${b.topic})`}
                          >
                            ↙ {b.title || b.id}
                          </button>
                        ))}
                        {(activeBrain.linkedProjects || []).map(lp => (
                          <button
                            key={'brain-' + lp}
                            type="button"
                            className="conn-pill cross-conn"
                            onClick={() => setResTab('graph')}
                          >
                            🧠 Linked Brain: {lp}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="text-btn primary-link"
                          style={{ marginLeft: 'auto' }}
                          onClick={() => setResTab('graph')}
                        >
                          Open Graph →
                        </button>
                      </div>
                    )}

                    {/* Inline Figure & 6-Model Physical Curve Fit */}
                    {fitEval && svgPlotData && (
                      <div className="figure-box">
                        <div className="row-between">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span className="eyebrow-mono">FIGURE ·</span>
                            <strong className="mono-num" style={{ fontSize: 12.2 }}>
                              {activeNote.file || 'Inline Measurement'} ({activeNote.pts.length} pts)
                            </strong>
                            {activeNote.sha256 && (
                              <span
                                className="mono-num"
                                style={{
                                  fontSize: 10.5,
                                  color: 'var(--success)',
                                  background: 'var(--success-soft)',
                                  border: '1px solid var(--success-border)',
                                  padding: '1.5px 8px',
                                  borderRadius: 999
                                }}
                                title={`Immutable Raw SHA-256: ${activeNote.sha256}`}
                              >
                                🔒 SHA-256 {activeNote.sha256.slice(0, 10)}…
                              </span>
                            )}
                          </div>

                          <div
                            className="no-print"
                            style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}
                          >
                            <label htmlFor="fit-model-select" className="sr-only">
                              Physical curve fit model
                            </label>
                            <select
                              id="fit-model-select"
                              className="select"
                              style={{ padding: '3.5px 9px', fontSize: 11.8 }}
                              value={fitEval.activeModel}
                              onChange={e => updateNote(activeNote.id, { fitType: e.target.value })}
                            >
                              {fitEval.candidates.map(c => (
                                <option key={c.key} value={c.key}>
                                  {c.name} ({(c.r2 * 100).toFixed(1)}%)
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              id="btn-toggle-math"
                              className="text-btn primary-link"
                              onClick={() => setShowMath(v => !v)}
                            >
                              {showMath ? 'Hide math' : 'Show math'}
                            </button>
                          </div>
                        </div>

                        <svg
                          className="plot-svg"
                          viewBox={`0 0 ${svgPlotData.W} ${svgPlotData.H}`}
                          role="img"
                          aria-label={`Fitted curve: ${svgPlotData.summary}`}
                        >
                          {[0.25, 0.5, 0.75].map(frac => {
                            const gy = svgPlotData.padT + frac * (svgPlotData.H - svgPlotData.padT - svgPlotData.padB);
                            return (
                              <line
                                key={frac}
                                x1={svgPlotData.padL}
                                y1={gy}
                                x2={svgPlotData.W - svgPlotData.padR}
                                y2={gy}
                                stroke="var(--line)"
                                strokeDasharray="3 3"
                                strokeWidth="1"
                              />
                            );
                          })}
                          <line
                            x1={svgPlotData.padL}
                            y1={svgPlotData.H - svgPlotData.padB}
                            x2={svgPlotData.W - svgPlotData.padR}
                            y2={svgPlotData.H - svgPlotData.padB}
                            stroke="var(--border-strong)"
                            strokeWidth="1"
                          />
                          <line
                            x1={svgPlotData.padL}
                            y1={svgPlotData.padT}
                            x2={svgPlotData.padL}
                            y2={svgPlotData.H - svgPlotData.padB}
                            stroke="var(--border-strong)"
                            strokeWidth="1"
                          />
                          <path
                            d={svgPlotData.linePath}
                            fill="none"
                            stroke="var(--accent-copper)"
                            strokeWidth="2.3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {svgPlotData.pairs.map((pt, idx) => (
                            <circle
                              key={idx}
                              cx={svgPlotData.sx(pt.x)}
                              cy={svgPlotData.sy(pt.y)}
                              r="3.8"
                              fill="var(--card)"
                              stroke="var(--fg)"
                              strokeWidth="1.7"
                            />
                          ))}
                          <text
                            x={(svgPlotData.padL + svgPlotData.W - svgPlotData.padR) / 2}
                            y={svgPlotData.H - 7}
                            textAnchor="middle"
                            fontSize="10.2"
                            fontFamily="var(--font-mono)"
                            fill="var(--muted)"
                          >
                            {svgPlotData.xName}
                          </text>
                          <text
                            x={14}
                            y={(svgPlotData.padT + svgPlotData.H - svgPlotData.padB) / 2}
                            textAnchor="middle"
                            fontSize="10.2"
                            fontFamily="var(--font-mono)"
                            fill="var(--muted)"
                            transform={`rotate(-90 14 ${(svgPlotData.padT + svgPlotData.H - svgPlotData.padB) / 2})`}
                          >
                            {svgPlotData.yName}
                          </text>
                          <text
                            x={svgPlotData.W - svgPlotData.padR - 4}
                            y={svgPlotData.padT + 10}
                            textAnchor="end"
                            fontSize="10.8"
                            fontWeight="600"
                            fontFamily="var(--font-mono)"
                            fill="var(--accent-copper)"
                          >
                            {svgPlotData.summary}
                          </text>
                        </svg>

                        {showMath && (
                          <pre className="math-pre">
                            {`Model:     ${fitEval.plot.name}\nEquation:  ${fitEval.plot.equation}\nBest R²:   ${fitEval.bestModel.name} (${(fitEval.bestModel.r2 * 100).toFixed(2)}%) | Runner-up: ${fitEval.runnerUp.name} (${(fitEval.runnerUp.r2 * 100).toFixed(2)}%)\nRaw SHA256: ${activeNote.sha256 || 'inline-points'}`}
                          </pre>
                        )}
                      </div>
                    )}

                    {/* Quiet On-Demand Co-Researcher Pill vs Expanded Drawer (Zero permanent bottom clutter!) */}
                    {!agentOpen && !agentCard ? (
                      <div className="paper-footer-quiet no-print">
                        <button
                          type="button"
                          id="btn-open-slash-footer"
                          className="quiet-slash-trigger"
                          onClick={() => {
                            setSlashQuery('');
                            setSlashIdx(0);
                            setSlashRange(null);
                            setSlashOpen(v => !v);
                          }}
                        >
                          <span>+ Command</span>
                          <span className="quiet-kbd">/</span>
                        </button>

                        <button
                          type="button"
                          id="btn-toggle-agent"
                          className="co-researcher-pill"
                          onClick={() => {
                            setAgentOpen(true);
                            setTimeout(() => notesAgentInputRef.current?.focus(), 40);
                          }}
                          title="Open Co-Researcher assistant (⌘J / Ctrl+J)"
                        >
                          {localAiKey.trim() && <span className="ai-status-dot" title="Personal AI key connected" />}
                          <span>✨ Co-Researcher</span>
                          <span className="quiet-kbd">⌘J</span>
                        </button>
                      </div>
                    ) : (
                      <div className="agent-drawer no-print">
                        {agentCard && (
                          <div className={`agent-answer ${agentCard.tone || 'soft-primary'}`}>
                            <div className="row-between">
                              <strong>
                                {agentCard.kind === 'plan' && liveBrainstorm
                                  ? `${liveBrainstorm.profile.name} — Protocol & Tunable Parameters (${agentCard.llmProvider})`
                                  : agentCard.title}
                              </strong>
                              <button type="button" className="text-btn" onClick={() => setAgentCard(null)}>
                                ✕
                              </button>
                            </div>

                            {agentCard.kind === 'text' && <div>{agentCard.body}</div>}

                            {agentCard.kind === 'fit' && (
                              <>
                                <div style={{ whiteSpace: 'pre-line' }}>{agentCard.body}</div>
                                <div>
                                  <button
                                    type="button"
                                    className="btn btn-primary"
                                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                                    onClick={() => {
                                      updateNote(activeNote.id, n => ({
                                        body: `${(n.body || '').trim()}\n\n${agentCard.insertText}`.trim()
                                      }));
                                      showToast('Inserted verified curve-fit summary ✓');
                                    }}
                                  >
                                    + Insert fit equation into note
                                  </button>
                                </div>
                              </>
                            )}

                            {agentCard.kind === 'papers' && (
                              <>
                                <div>
                                  <strong>Hypothesis:</strong> {agentCard.goal}
                                </div>
                                {agentCard.papers.length > 0 ? (
                                  <ul style={{ margin: '2px 0 2px 18px', padding: 0 }}>
                                    {agentCard.papers.map((p, idx) => (
                                      <li key={idx}>{p}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <div>No papers pinned in {activeTopic} yet.</div>
                                )}
                                <div className="row-between" style={{ marginTop: 2 }}>
                                  <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>{agentCard.isolatedNote}</span>
                                  <button
                                    type="button"
                                    className="btn"
                                    style={{ padding: '3px 9px', fontSize: 11.5 }}
                                    onClick={() => openBrainModal('edit', activeTopic)}
                                  >
                                    🧠 Manage Brain &amp; OpenAlex DOIs
                                  </button>
                                </div>
                              </>
                            )}

                            {agentCard.kind === 'pi-draft' && (
                              <>
                                <div>
                                  <strong>Headline:</strong> {agentCard.headline}
                                </div>
                                <div>
                                  <strong>3-Line Summary:</strong> {agentCard.summary}
                                </div>
                                <div>
                                  <button
                                    type="button"
                                    className="btn btn-primary"
                                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                                    onClick={() => {
                                      navigator.clipboard?.writeText(`${agentCard.headline}\n${agentCard.summary}`);
                                      if (appMode === 'demo') setModal('share');
                                      else showToast('Copied 3-line summary to clipboard ✓');
                                    }}
                                  >
                                    {appMode === 'demo' ? 'Review & Publish to PI Feed' : 'Copy 3-Line Summary ✓'}
                                  </button>
                                </div>
                              </>
                            )}

                            {agentCard.kind === 'plan' && liveBrainstorm && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {agentLoading && (
                                  <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                                    Consulting your {localAiProvider === 'openai' ? 'OpenAI' : 'Gemini'} key…
                                  </div>
                                )}

                                {agentCard.llmError && (
                                  <div
                                    className="soft-warning row-between"
                                    style={{ padding: '6px 10px', borderRadius: 8, fontSize: 11.5 }}
                                  >
                                    <span>⚠ API Key Error: {agentCard.llmError}</span>
                                    <button
                                      type="button"
                                      className="text-btn primary-link"
                                      onClick={() => setModal('ai')}
                                    >
                                      🔑 Check / create new Gemini key →
                                    </button>
                                  </div>
                                )}

                                {agentCard.llmText ? (
                                  <div
                                    style={{
                                      whiteSpace: 'pre-line',
                                      background: 'var(--card)',
                                      padding: '8px 10px',
                                      borderRadius: 8,
                                      border: '1px solid var(--line)'
                                    }}
                                  >
                                    {agentCard.llmText}
                                  </div>
                                ) : (
                                  <div>
                                    <div style={{ fontWeight: 600, marginBottom: 3 }}>
                                      Bench Protocol (zero unasked assumptions):
                                    </div>
                                    <ol style={{ margin: '0 0 0 18px', padding: 0 }}>
                                      {liveBrainstorm.profile.protocol.map((step, i) => (
                                        <li key={i}>{step}</li>
                                      ))}
                                    </ol>
                                  </div>
                                )}

                                <div>
                                  <div style={{ fontWeight: 600, marginBottom: 4 }}>
                                    Choose 1 parameter to vary (everything else stays fixed):
                                  </div>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                                    {liveBrainstorm.profile.params.map((p, idx) => (
                                      <button
                                        key={p.label}
                                        type="button"
                                        className="chip"
                                        style={{ fontSize: 11.5, padding: '2px 9px' }}
                                        aria-pressed={!planCustomParam && liveBrainstorm.paramIdx === idx}
                                        onClick={() => {
                                          setPlanParamIdx(idx);
                                          setPlanCustomParam('');
                                        }}
                                      >
                                        {p.label} ({p.range})
                                      </button>
                                    ))}
                                    <input
                                      id="plan-custom-param-input"
                                      className="input"
                                      style={{ padding: '2px 8px', fontSize: 11.5, width: 165 }}
                                      placeholder="Or custom parameter…"
                                      value={planCustomParam}
                                      onChange={e => setPlanCustomParam(e.target.value)}
                                    />
                                  </div>
                                </div>

                                <div
                                  style={{
                                    background: 'var(--card)',
                                    padding: '7px 10px',
                                    borderRadius: 8,
                                    border: '1px solid var(--line)',
                                    fontSize: 12
                                  }}
                                >
                                  {liveBrainstorm.steps.map((s, idx) => (
                                    <div key={idx}>• {s}</div>
                                  ))}
                                </div>

                                <div className="row-between">
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                    <label htmlFor="plan-device-select" style={{ fontWeight: 600, fontSize: 12 }}>
                                      Device:
                                    </label>
                                    <select
                                      id="plan-device-select"
                                      className="select"
                                      style={{ padding: '3px 8px', fontSize: 12 }}
                                      value={liveBrainstorm.setup1}
                                      onChange={e => setPlanCustomSetup(e.target.value)}
                                    >
                                      {Array.from(
                                        new Set([liveBrainstorm.setup1, ...(ws.instruments || []).map(i => i.name)])
                                      ).map(name => (
                                        <option key={name} value={name}>
                                          {name}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    <button
                                      type="button"
                                      id="btn-insert-plan-note"
                                      className="btn btn-primary"
                                      style={{ padding: '4px 10px', fontSize: 11.5 }}
                                      onClick={handleInsertBrainstormIntoNote}
                                    >
                                      + Insert Protocol &amp; Matrix
                                    </button>
                                    <button
                                      type="button"
                                      id="btn-plan-choose-slot"
                                      className="btn"
                                      style={{ padding: '4px 10px', fontSize: 11.5 }}
                                      onClick={() =>
                                        openDeviceSlotPicker({
                                          dateISO: todayISO,
                                          dayKey: 'mon',
                                          time: '14:00',
                                          equip: liveBrainstorm.setup1,
                                          title: liveBrainstorm.shortTitle
                                        })
                                      }
                                    >
                                      📅 Choose Device &amp; Slot…
                                    </button>
                                  </div>
                                </div>

                                {!localAiKey.trim() && (
                                  <div
                                    style={{
                                      fontSize: 11.5,
                                      color: 'var(--muted)',
                                      borderTop: '1px dashed var(--line)',
                                      paddingTop: 6
                                    }}
                                  >
                                    Running Built-in Lab KB ·{' '}
                                    <button
                                      type="button"
                                      id="btn-inline-connect-gemini"
                                      className="text-btn primary-link"
                                      onClick={() => setModal('ai')}
                                    >
                                      🔑 Click here to create &amp; add your free Gemini API key →
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="chips-strip">
                          <button
                            type="button"
                            id="chip-plan-experiment"
                            className="chip"
                            onClick={() =>
                              runNotesAgent(
                                'plan',
                                agentInput.trim() || activeNote.title?.trim() || 'how to do spin casting'
                              )
                            }
                          >
                            Plan matrix
                          </button>
                          <button
                            type="button"
                            id="chip-check-fit"
                            className="chip"
                            onClick={() => runNotesAgent('fit')}
                          >
                            Verify fit
                          </button>
                          <button
                            type="button"
                            id="chip-compare-papers"
                            className="chip"
                            onClick={() => runNotesAgent('papers')}
                          >
                            Brain papers
                          </button>
                          <button
                            type="button"
                            id="chip-draft-pi"
                            className="chip"
                            onClick={() => runNotesAgent('pi-draft')}
                          >
                            3-line summary
                          </button>
                          <button
                            type="button"
                            id="btn-ai-settings"
                            className="chip"
                            aria-pressed={Boolean(localAiKey.trim())}
                            onClick={() => setModal('ai')}
                          >
                            {localAiKey.trim()
                              ? `🟢 ${localAiProvider === 'openai' ? 'OpenAI' : 'Gemini'}`
                              : '🔑 Gemini Key'}
                          </button>
                          <button
                            type="button"
                            id="btn-collapse-agent"
                            className="text-btn"
                            style={{ marginLeft: 'auto', padding: '0 6px' }}
                            title="Minimize Co-Researcher (Esc)"
                            onClick={() => {
                              setAgentOpen(false);
                              setAgentCard(null);
                            }}
                          >
                            Hide ✕
                          </button>
                        </div>

                        <div className="dock-input-row">
                          <input
                            ref={notesAgentInputRef}
                            id="notes-agent-input"
                            className="dock-input"
                            placeholder="Ask Co-Researcher (protocol, parameter sweep, fit check)…"
                            value={agentInput}
                            onChange={e => setAgentInput(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter' && agentInput.trim()) {
                                runNotesAgent('plan', agentInput.trim());
                              }
                            }}
                          />
                          <button
                            type="button"
                            id="btn-notes-ask"
                            className="btn btn-primary pill"
                            onClick={() =>
                              runNotesAgent(
                                'plan',
                                agentInput.trim() || activeNote.title?.trim() || 'how to do spin casting'
                              )
                            }
                          >
                            Ask
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ======================== 2. RESEARCHER: GRAPH ======================== */}
        {role === 'researcher' && resTab === 'graph' && (
          <BrainGraphView
            notes={ws.notes || []}
            projectBrains={ws.projectBrains || {}}
            projects={projects}
            activeNoteId={activeNote?.id}
            areBrainsLinked={areBrainsLinked}
            onToggleBrainsLinked={toggleBrainsLinked}
            onLinkTwoNotes={handleLinkTwoNotes}
            onJumpToNote={noteId => {
              setActiveNoteId(noteId);
              setResTab('notes');
            }}
            onEditBrain={projName => openBrainModal('edit', projName)}
            onCreateProject={() => openBrainModal('create')}
            onSpawnCrossBrainPlan={handleSpawnCrossBrainPlan}
          />
        )}

        {/* ======================== 3. RESEARCHER: CALENDAR ======================== */}
        {role === 'researcher' && resTab === 'calendar' && (
          <section className="sheet" aria-label="Lab Equipment Calendar">
            <div className="section-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <strong>
                  {appMode === 'personal' ? realWeek.rangeLabel : '5-Day Demo Equipment Schedule'}
                </strong>
                {appMode === 'personal' && (
                  <div style={{ display: 'inline-flex', gap: 4 }}>
                    <button
                      type="button"
                      id="btn-cal-prev-week"
                      className="btn"
                      style={{ padding: '3px 9px', fontSize: 11.5 }}
                      onClick={() => setWeekOffset(w => w - 1)}
                    >
                      ← Prev
                    </button>
                    <button
                      type="button"
                      id="btn-cal-today"
                      className="btn"
                      style={{ padding: '3px 9px', fontSize: 11.5 }}
                      onClick={() => setWeekOffset(0)}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      id="btn-cal-next-week"
                      className="btn"
                      style={{ padding: '3px 9px', fontSize: 11.5 }}
                      onClick={() => setWeekOffset(w => w + 1)}
                    >
                      Next →
                    </button>
                  </div>
                )}
                <span style={{ color: 'var(--muted)', fontSize: 12 }}>
                  Click any booking to edit/remove · Configure setups via ⚙ Setups
                </span>
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                {appMode === 'personal' && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setModal('setups')}
                  >
                    ⚙ My Setups
                  </button>
                )}
                <button
                  type="button"
                  id="btn-book-slot-top"
                  className="btn btn-primary"
                  onClick={() => openDeviceSlotPicker({ dateISO: todayISO, dayKey: 'mon', time: '14:00' })}
                >
                  + Book Device / Slot
                </button>
              </div>
            </div>

            {/* Failed-Run Schedule Pivot Banner (Demo or flagged failed note) */}
            {appMode === 'demo' && hasFailedExperiment && !pivoted && (
              <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--line)' }} className="soft-warning">
                <div style={{ fontWeight: 600, marginBottom: 6 }}>
                  ⚠ Failed Run Detected — Adjust downstream bookings?
                </div>
                <div className="pivots-grid">
                  <button
                    type="button"
                    id="btn-pivot-shift"
                    className="btn"
                    style={{ justifyContent: 'flex-start', background: 'var(--card)' }}
                    onClick={() => handleApplyPivot('shift')}
                  >
                    1. Shift Tue/Wed slots +2h for slow-ramp prep
                  </button>
                  <button
                    type="button"
                    id="btn-pivot-reprep"
                    className="btn"
                    style={{ justifyContent: 'flex-start', background: 'var(--card)' }}
                    onClick={() => handleApplyPivot('reprep')}
                  >
                    2. Choose Spin Coater / Hotplate re-prep slot…
                  </button>
                  <button
                    type="button"
                    id="btn-pivot-keep"
                    className="btn"
                    style={{ justifyContent: 'flex-start', background: 'var(--card)' }}
                    onClick={() => handleApplyPivot('keep')}
                  >
                    3. Keep current bookings unchanged
                  </button>
                </div>
              </div>
            )}

            {appMode === 'demo' && pivoted && (
              <div
                className="soft-success row-between"
                style={{ padding: '8px 18px', borderBottom: '1px solid var(--line)', fontSize: 12 }}
              >
                <span>✓ Downstream schedule pivot applied.</span>
                <button type="button" className="text-btn primary-link" onClick={handleUndoPivot}>
                  Undo pivot
                </button>
              </div>
            )}

            {/* Real 7-Day ISO Calendar Week in My Lab vs 5-Day Grid in Sample Demo */}
            <div className="week-scroll">
              {appMode === 'personal' ? (
                <div className="week-grid-7">
                  {realWeek.days.map(day => (
                    <div
                      key={day.dateISO}
                      className={`day-col${day.isToday ? ' today-col' : ''}${day.isWeekend ? ' weekend-col' : ''}`}
                    >
                      <div>
                        <div className="row-between" style={{ marginBottom: 4 }}>
                          <strong style={{ fontSize: 12.2 }}>{day.label}</strong>
                          {(day.events || []).length > 0 && (
                            <span className="eyebrow-mono">{day.events.length}</span>
                          )}
                        </div>

                        {(day.events || []).map(ev => (
                          <div
                            key={ev.id}
                            className={`ev-card ${ev.tone || ''}`}
                            role="button"
                            tabIndex={0}
                            style={{ cursor: 'pointer' }}
                            title="Click to change date, time, device, or remove booking"
                            onClick={() =>
                              openDeviceSlotPicker({
                                dateISO: ev.dateISO,
                                time: ev.time,
                                equip: ev.equip,
                                title: ev.title,
                                editRef: { eventId: ev.id }
                              })
                            }
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                openDeviceSlotPicker({
                                  dateISO: ev.dateISO,
                                  time: ev.time,
                                  equip: ev.equip,
                                  title: ev.title,
                                  editRef: { eventId: ev.id }
                                });
                              }
                            }}
                          >
                            <div className="mono-num" style={{ fontWeight: 600, fontSize: 11.5 }}>
                              {ev.time} · {ev.equip}
                            </div>
                            <div style={{ color: 'var(--muted)', marginTop: 2 }}>{ev.title}</div>
                            <div className="mono-num" style={{ fontSize: 10.5, fontWeight: 600, marginTop: 3 }}>
                              {ev.status}
                            </div>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="slot-add"
                        onClick={() => openDeviceSlotPicker({ dateISO: day.dateISO, time: '14:00' })}
                      >
                        + Book slot
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="week-grid">
                  {(ws.calDays || []).map(day => (
                    <div key={day.key} className={`day-col${day.isToday ? ' today-col' : ''}`}>
                      <div>
                        <div className="row-between" style={{ marginBottom: 4 }}>
                          <strong style={{ fontSize: 12.5 }}>{day.label}</strong>
                          <span className="eyebrow-mono">{(day.events || []).length} slots</span>
                        </div>

                        {(day.events || []).map((ev, idx) => (
                          <div
                            key={`${ev.time}-${idx}`}
                            className={`ev-card ${ev.tone || ''}`}
                            role="button"
                            tabIndex={0}
                            style={{ cursor: 'pointer' }}
                            title="Click to change device, time, or remove slot"
                            onClick={() =>
                              openDeviceSlotPicker({
                                dayKey: day.key,
                                time: ev.time,
                                equip: ev.equip,
                                title: ev.title,
                                editRef: { dayKey: day.key, idx }
                              })
                            }
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                openDeviceSlotPicker({
                                  dayKey: day.key,
                                  time: ev.time,
                                  equip: ev.equip,
                                  title: ev.title,
                                  editRef: { dayKey: day.key, idx }
                                });
                              }
                            }}
                          >
                            <div style={{ fontWeight: 600 }}>
                              {ev.time} · {ev.equip}
                            </div>
                            <div style={{ color: 'var(--muted)', marginTop: 1 }}>{ev.title}</div>
                            <div style={{ fontSize: 11, fontWeight: 600, marginTop: 3 }}>{ev.status}</div>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="slot-add"
                        onClick={() => openDeviceSlotPicker({ dayKey: day.key, time: '14:00' })}
                      >
                        + Choose device &amp; slot
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quiet Collapsible Calendar Scheduling Assistant */}
            {!calAgentOpen && !calAgentMsg ? (
              <div
                className="no-print"
                style={{
                  padding: '0 20px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap'
                }}
              >
                <span style={{ fontSize: 12, color: 'var(--subtle)' }}>
                  Click any day&rsquo;s <strong>+ Book slot</strong> or any booking card to edit
                </span>
                <button
                  type="button"
                  id="btn-toggle-cal-agent"
                  className="co-researcher-pill"
                  onClick={() => setCalAgentOpen(true)}
                >
                  <span>✨ Quick schedule by text</span>
                </button>
              </div>
            ) : (
              <div className="dock no-print">
                {calAgentMsg && (
                  <div className="agent-answer soft-primary">
                    <div className="row-between">
                      <strong>Calendar Assistant</strong>
                      <button type="button" className="text-btn" onClick={() => setCalAgentMsg('')}>
                        ✕
                      </button>
                    </div>
                    <div>{calAgentMsg}</div>
                  </div>
                )}
                <div className="chips-strip">
                  {(ws.instruments || []).slice(0, 3).map(inst => (
                    <button
                      key={inst.id}
                      type="button"
                      className="chip"
                      onClick={() =>
                        openDeviceSlotPicker({
                          dateISO: todayISO,
                          dayKey: 'mon',
                          time: '10:30',
                          equip: inst.name,
                          title: `${inst.name.split(' (')[0]} run`
                        })
                      }
                    >
                      Book {inst.name.split(' (')[0]}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="chip"
                    onClick={() => {
                      const count =
                        appMode === 'personal'
                          ? realWeek.days.reduce((acc, d) => acc + d.events.length, 0)
                          : (ws.calDays || []).reduce((acc, d) => acc + (d.events || []).length, 0);
                      const offline = (ws.instruments || []).filter(i => !i.online).map(i => i.name);
                      setCalAgentMsg(
                        `${count} booking(s) scheduled in this week view across ${(ws.instruments || []).length} setups. ${
                          offline.length ? `Maintenance: ${offline.join(', ')}.` : 'All configured setups are online.'
                        }`
                      );
                    }}
                  >
                    Week summary
                  </button>
                  <button
                    type="button"
                    className="text-btn"
                    style={{ marginLeft: 'auto', padding: '0 6px' }}
                    onClick={() => {
                      setCalAgentOpen(false);
                      setCalAgentMsg('');
                    }}
                  >
                    Hide ✕
                  </button>
                </div>
                <div className="dock-input-row">
                  <input
                    id="calendar-agent-input"
                    className="dock-input"
                    placeholder="Type a run to schedule (e.g. Pump-probe tomorrow 10:30, Spin Coater 14:00)…"
                    value={calAgentInput}
                    onChange={e => setCalAgentInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && calAgentInput.trim()) {
                        const dev = inferSetupFromText(calAgentInput, ws.instruments);
                        const [ay, am, ad] = todayISO.split('-').map(Number);
                        const base = new Date(ay, am - 1, ad, 12, 0, 0);
                        if (/tomorrow/i.test(calAgentInput)) base.setDate(base.getDate() + 1);
                        openDeviceSlotPicker({
                          dateISO: formatLocalISODate(base),
                          dayKey: /tomorrow|tue/i.test(calAgentInput) ? 'tue' : 'mon',
                          time: (calAgentInput.match(/\b(\d{1,2}:\d{2})\b/) || [])[1] || '10:30',
                          equip: dev,
                          title: calAgentInput.trim().slice(0, 42)
                        });
                      }
                    }}
                  />
                  <button
                    type="button"
                    id="btn-calendar-ask"
                    className="btn btn-primary pill"
                    onClick={() => {
                      const dev = inferSetupFromText(calAgentInput, ws.instruments);
                      const [ay, am, ad] = todayISO.split('-').map(Number);
                      const base = new Date(ay, am - 1, ad, 12, 0, 0);
                      if (/tomorrow/i.test(calAgentInput)) base.setDate(base.getDate() + 1);
                      openDeviceSlotPicker({
                        dateISO: formatLocalISODate(base),
                        dayKey: /tomorrow|tue/i.test(calAgentInput) ? 'tue' : 'mon',
                        time: (calAgentInput.match(/\b(\d{1,2}:\d{2})\b/) || [])[1] || '10:30',
                        equip: dev,
                        title: calAgentInput.trim().slice(0, 42) || 'Scheduled run'
                      });
                    }}
                  >
                    Pick Slot…
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ======================== 4. PI: OPT-IN UPDATES ======================== */}
        {role === 'pi' && piTab === 'updates' && (
          <section className="sheet" aria-label="PI Opt-In Lab Updates">
            <div className="section-head">
              <div>
                <strong>Opt-In Researcher Milestones</strong>
                <span style={{ color: 'var(--muted)', marginLeft: 8 }}>
                  Private bench drafts stay private; only researcher-approved 3-line summaries appear here.
                </span>
              </div>
            </div>

            <div
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid var(--line)',
                background: 'var(--elevated)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600 }}>
                Ask a targeted 3-line update (select specific researcher):
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                {(ws.people || [])
                  .filter(p => p.role === 'Postdoc' || p.role === 'PhD')
                  .map(person => {
                    const active = piAskTargets.includes(person.name);
                    return (
                      <button
                        key={person.id}
                        type="button"
                        className="chip"
                        aria-pressed={active}
                        onClick={() =>
                          setPiAskTargets(prev =>
                            prev.includes(person.name)
                              ? prev.filter(x => x !== person.name)
                              : [...prev, person.name]
                          )
                        }
                      >
                        {person.name} ({person.badge})
                      </button>
                    );
                  })}
                <input
                  id="pi-checkin-input"
                  className="input"
                  style={{ flex: 1, minWidth: 210 }}
                  value={piAskNote}
                  onChange={e => setPiAskNote(e.target.value)}
                  placeholder="Short question for selected researcher…"
                />
                <button
                  type="button"
                  id="btn-pi-send-checkin"
                  className="btn btn-primary"
                  onClick={() => {
                    if (!piAskTargets.length) {
                      showToast('Select at least 1 researcher');
                      return;
                    }
                    setWs(prev => ({
                      ...prev,
                      pendingRequests: [
                        { toNames: piAskTargets.join(', '), note: piAskNote.trim() || 'Quick 3-line check-in' },
                        ...(prev.pendingRequests || [])
                      ]
                    }));
                    showToast(`Sent targeted check-in to ${piAskTargets.join(', ')} ✓`);
                  }}
                >
                  Ask Update
                </button>
              </div>
            </div>

            <div className="feed-body">
              {(ws.piFeed || []).length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted)' }}>
                  No opt-in updates sent yet. Researchers can click &ldquo;Send to PI&rdquo; on any note when ready.
                </div>
              ) : (
                (ws.piFeed || []).map((item, idx) => (
                  <article key={idx} className="feed-card">
                    <div className="row-between eyebrow-mono">
                      <span>
                        {item.author} · {item.topic}
                      </span>
                      <span>{item.when}</span>
                    </div>
                    <div className="feed-headline">{item.headline}</div>
                    <div style={{ fontSize: 13.2, lineHeight: 1.55 }}>{item.summary}</div>
                  </article>
                ))
              )}
            </div>

            <div className="dock no-print">
              {piAgentMsg && (
                <div className="agent-answer soft-primary">
                  <div className="row-between">
                    <strong>PI Lab Digest Agent</strong>
                    <button type="button" className="text-btn" onClick={() => setPiAgentMsg('')}>
                      ✕
                    </button>
                  </div>
                  <div style={{ whiteSpace: 'pre-line' }}>{piAgentMsg}</div>
                </div>
              )}
              <div className="chips-strip">
                <button
                  type="button"
                  className="chip"
                  onClick={() =>
                    setPiAgentMsg(
                      (ws.piFeed || []).length
                        ? `Weekly Opt-In Digest (${ws.piFeed.length} milestones):\n` +
                            ws.piFeed.map(f => `• ${f.author} [${f.topic}]: ${f.headline}`).join('\n')
                        : 'No opt-in updates published yet this week.'
                    )
                  }
                >
                  Summarize week
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    const busiest = [...(ws.instruments || [])].sort(
                      (a, b) => parseInt(b.hours, 10) - parseInt(a.hours, 10)
                    )[0];
                    setPiAgentMsg(
                      `Equipment & Schedule Check: Highest utilization is ${busiest?.name || 'Shared XRD'} (${
                        busiest?.hours || '74 h/mo'
                      }). ${(ws.pendingRequests || []).length} targeted check-in(s) awaiting researcher reply.`
                    );
                  }}
                >
                  Spot bottlenecks
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ======================== 5. PI: VISUAL TEAM MAP ======================== */}
        {role === 'pi' && piTab === 'map' && (
          <section className="sheet" aria-label="PI Visual Team Access Map">
            <div className="section-head">
              <div>
                <strong>Visual Lab Access &amp; Project Wiring Map</strong>
                <span style={{ color: 'var(--muted)', marginLeft: 8 }}>
                  Click (or drag) a Person to any Project or Setup to grant/revoke booking &amp; topic access.
                </span>
              </div>
            </div>

            <div className="map-scroll" style={{ padding: 18 }}>
              <div ref={mapStageRef} className="map-stage">
                <svg className="map-wires" aria-hidden="true">
                  {mapWires.map(w => (
                    <path
                      key={w.key}
                      d={w.d}
                      fill="none"
                      stroke={w.kind === 'manage' ? 'var(--warning)' : 'var(--accent-copper)'}
                      strokeWidth="1.9"
                      strokeDasharray={w.kind === 'manage' ? '5 4' : undefined}
                      opacity="0.78"
                    />
                  ))}
                </svg>

                <div className="map-cols">
                  <div className="map-col">
                    <div className="eyebrow-mono">01 / PEOPLE</div>
                    {(ws.people || []).map(p => (
                      <div
                        key={p.id}
                        data-node-id={p.id}
                        draggable
                        onDragStart={() => setDragMapFrom(p.id)}
                        onClick={() =>
                          selectedMapNode ? toggleMapConnection(selectedMapNode, p.id) : setSelectedMapNode(p.id)
                        }
                        className={`map-node${selectedMapNode === p.id ? ' selected-node' : ''}`}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="row-between">
                          <strong>{p.name}</strong>
                          <span style={{ fontSize: 11, color: 'var(--accent-copper)', fontWeight: 600 }}>
                            {p.badge}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{p.ruleNote}</div>
                      </div>
                    ))}
                  </div>

                  <div className="map-col">
                    <div className="eyebrow-mono">02 / PROJECT TOPICS</div>
                    {(ws.topics || []).map(t => (
                      <div
                        key={t.id}
                        data-node-id={t.id}
                        onDragOver={e => e.preventDefault()}
                        onDrop={() => {
                          if (dragMapFrom) toggleMapConnection(dragMapFrom, t.id);
                          setDragMapFrom(null);
                        }}
                        onClick={() =>
                          selectedMapNode ? toggleMapConnection(selectedMapNode, t.id) : setSelectedMapNode(t.id)
                        }
                        className={`map-node${selectedMapNode === t.id ? ' selected-node' : ''}`}
                        style={{ cursor: 'pointer' }}
                      >
                        <strong>{t.name}</strong>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{t.sub}</div>
                      </div>
                    ))}
                  </div>

                  <div className="map-col">
                    <div className="eyebrow-mono">03 / SETUPS &amp; INSTRUMENTS</div>
                    {(ws.instruments || []).map(inst => (
                      <div
                        key={inst.id}
                        data-node-id={inst.id}
                        onDragOver={e => e.preventDefault()}
                        onDrop={() => {
                          if (dragMapFrom) toggleMapConnection(dragMapFrom, inst.id);
                          setDragMapFrom(null);
                        }}
                        onClick={() =>
                          selectedMapNode ? toggleMapConnection(selectedMapNode, inst.id) : setSelectedMapNode(inst.id)
                        }
                        className={`map-node${selectedMapNode === inst.id ? ' selected-node' : ''}`}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="row-between">
                          <strong>{inst.name}</strong>
                          <span style={{ fontSize: 11, color: inst.online ? 'var(--success)' : 'var(--warning)' }}>
                            {inst.online ? '● Online' : '● Maint.'}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                          {inst.sub} · {inst.hours}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ======================== 6. LAB MANAGER VIEW ======================== */}
        {role === 'manager' && (
          <section className="sheet" aria-label="Lab Manager Equipment & Bench QR Stickers">
            <div className="section-head">
              <div>
                <strong>Lab Setups, Maintenance &amp; Bench QR Stickers</strong>
                <span style={{ color: 'var(--muted)', marginLeft: 8 }}>
                  0 access to private researcher notes · Manage uptime &amp; print live bench QR capture stickers
                </span>
              </div>
            </div>

            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="setups-grid">
                {(ws.instruments || []).map(inst => (
                  <div
                    key={inst.id}
                    style={{
                      padding: 14,
                      borderRadius: 13,
                      border: '1px solid var(--border)',
                      background: 'var(--rail)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 9
                    }}
                  >
                    <div className="row-between">
                      <div>
                        <strong style={{ fontSize: 13.5 }}>{inst.name}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                          {inst.sub} · Usage: {inst.hours}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          padding: '2px 9px',
                          borderRadius: 999,
                          background: inst.online ? 'var(--success-soft)' : 'var(--warning-soft)',
                          color: inst.online ? 'var(--success)' : 'var(--warning)'
                        }}
                      >
                        {inst.online ? 'Online' : 'Maintenance'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {
                          setQrInstrument(inst);
                          setModal('qr');
                        }}
                      >
                        🖨 Bench QR Sticker
                      </button>
                      <a
                        href={`/qr/${encodeURIComponent(inst.id)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn"
                      >
                        Open Mobile QR Page ↗
                      </a>
                      <button
                        type="button"
                        className="btn"
                        onClick={() =>
                          setWs(prev => ({
                            ...prev,
                            instruments: (prev.instruments || []).map(x =>
                              x.id === inst.id ? { ...x, online: !x.online } : x
                            )
                          }))
                        }
                      >
                        {inst.online ? 'Set Maintenance' : 'Mark Online'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div
                className="soft-box"
                style={{
                  padding: 12,
                  borderRadius: 12,
                  border: '1px dashed var(--border)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 8,
                  alignItems: 'center'
                }}
              >
                <strong style={{ fontSize: 12 }}>+ Add Lab Setup:</strong>
                <input
                  id="mgr-new-inst-name"
                  className="input"
                  placeholder="Device name (e.g. Glovebox Spin Coater)"
                  value={newInstName}
                  onChange={e => setNewInstName(e.target.value)}
                />
                <input
                  id="mgr-new-inst-sub"
                  className="input"
                  placeholder="Room / Bay (e.g. Cleanroom)"
                  value={newInstSub}
                  onChange={e => setNewInstSub(e.target.value)}
                />
                <button
                  type="button"
                  id="btn-mgr-add-inst"
                  className="btn btn-primary"
                  onClick={() => {
                    if (!newInstName.trim()) return;
                    setWs(prev => ({
                      ...prev,
                      instruments: [
                        ...(prev.instruments || []),
                        {
                          id: 'i-' + Date.now(),
                          name: newInstName.trim(),
                          sub: newInstSub.trim() || 'Shared Lab',
                          hours: '0 h/mo',
                          online: true
                        }
                      ]
                    }));
                    setNewInstName('');
                    setNewInstSub('');
                    showToast('Added setup & generated QR route ✓');
                  }}
                >
                  Add Setup
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ======================== 7. OUTSIDE GUEST VIEW ======================== */}
        {role === 'guest' && (
          <div className="wrap-narrow">
            <section className="sheet" aria-label="Outside Guest Scoped Instrument Booking">
              <div className="section-head">
                <div>
                  <strong>Outside Guest Portal — Dr. Kalina</strong>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    Scoped strictly to setups wired on the PI Team Map · 0 access to lab notes or project brains
                  </div>
                </div>
              </div>

              <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {guestAllowedInstruments.length === 0 ? (
                  <div className="soft-warning" style={{ padding: 12, borderRadius: 10 }}>
                    No instruments are currently wired to Dr. Kalina. Switch to <strong>PI → Team Map</strong> and
                    connect Dr. Kalina to an instrument (e.g. Shared XRD).
                  </div>
                ) : (
                  <>
                    <div className="soft-primary" style={{ padding: 11, borderRadius: 10, fontSize: 12.5 }}>
                      <strong>Authorized Setup(s):</strong> {guestAllowedInstruments.map(i => i.name).join(', ')}
                    </div>

                    {!ws.guestApprovalDone ? (
                      <button
                        type="button"
                        id="btn-guest-request-access"
                        className="btn btn-primary"
                        onClick={() => {
                          setWs(prev => ({ ...prev, guestApprovalDone: true }));
                          showToast('Host safety & calibration check confirmed ✓');
                        }}
                      >
                        1. Confirm Facility Safety &amp; Host Check-In
                      </button>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                          Select an open slot on {guestAllowedInstruments[0].name}:
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {['Wed 10 · 14:00', 'Thu 11 · 11:00', 'Fri 12 · 09:30'].map(slot => (
                            <button
                              key={slot}
                              type="button"
                              className="chip"
                              aria-pressed={ws.guestBookedSlot === slot}
                              onClick={() => {
                                setWs(prev => ({ ...prev, guestBookedSlot: slot }));
                                showToast(`Booked ${guestAllowedInstruments[0].name} (${slot}) ✓`);
                              }}
                            >
                              {slot}
                            </button>
                          ))}
                        </div>
                        {ws.guestBookedSlot && (
                          <div className="soft-success" style={{ padding: 10, borderRadius: 10, fontSize: 12.5 }}>
                            ✓ Confirmed: <strong>{guestAllowedInstruments[0].name}</strong> on{' '}
                            <strong>{ws.guestBookedSlot}</strong> (Dr. Kalina — Guest).
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* ======================== MODALS ======================== */}

      {/* 1. Interactive Device & Slot Picker Modal (Real ISO Date & Time in My Lab!) */}
      {modal === 'book' && (
        <div className="backdrop" onClick={() => setModal(null)}>
          <div id="modal-book-slot" className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="row-between">
              <strong className="modal-title-serif">
                {slotEditRef ? 'Edit or Remove Equipment Slot' : 'Choose Device & Calendar Slot'}
              </strong>
              <button type="button" className="text-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label
                  htmlFor="slot-device-select"
                  style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 3 }}
                >
                  1. Instrument / Bench Setup
                </label>
                <select
                  id="slot-device-select"
                  className="select"
                  style={{ width: '100%' }}
                  value={slotEquip}
                  onChange={e => setSlotEquip(e.target.value)}
                >
                  {(ws.instruments || []).map(inst => (
                    <option key={inst.id} value={inst.name}>
                      {inst.name} ({inst.sub}){inst.online ? '' : ' — Maintenance'}
                    </option>
                  ))}
                  <option value="__custom__">+ Other device (enter custom setup)…</option>
                </select>
                {slotEquip === '__custom__' && (
                  <input
                    id="slot-custom-device-input"
                    className="input"
                    style={{ width: '100%', marginTop: 6 }}
                    placeholder="Type device name (e.g. Raman Microscope, Profilometer)…"
                    value={slotCustomEquip}
                    onChange={e => setSlotCustomEquip(e.target.value)}
                  />
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label
                    htmlFor="slot-date-input"
                    style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 3 }}
                  >
                    2. {appMode === 'personal' ? 'Date' : 'Day'}
                  </label>
                  {appMode === 'personal' ? (
                    <input
                      id="slot-date-input"
                      type="date"
                      className="input mono-num"
                      style={{ width: '100%' }}
                      value={slotDateISO}
                      onChange={e => setSlotDateISO(e.target.value)}
                    />
                  ) : (
                    <select
                      id="slot-date-input"
                      className="select"
                      style={{ width: '100%' }}
                      value={slotDayKey}
                      onChange={e => setSlotDayKey(e.target.value)}
                    >
                      {(ws.calDays || []).map(d => (
                        <option key={d.key} value={d.key}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="slot-time-input"
                    style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 3 }}
                  >
                    3. Time
                  </label>
                  <input
                    id="slot-time-input"
                    type="time"
                    className="input mono-num"
                    style={{ width: '100%' }}
                    value={slotTime}
                    onChange={e => setSlotTime(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                <span className="eyebrow-mono">QUICK TIMES:</span>
                {TIME_PRESETS.map(t => (
                  <button
                    key={t}
                    type="button"
                    className="chip mono-num"
                    style={{ padding: '2px 8px', fontSize: 11 }}
                    aria-pressed={slotTime === t}
                    onClick={() => setSlotTime(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div>
                <label
                  htmlFor="slot-title-input"
                  style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 3 }}
                >
                  4. Run Label / Sample Series
                </label>
                <input
                  id="slot-title-input"
                  className="input"
                  style={{ width: '100%' }}
                  value={slotTitle}
                  onChange={e => setSlotTitle(e.target.value)}
                  placeholder="e.g. PBTTT spin-cast 1000/2000/4000 rpm"
                />
              </div>

              {slotConflict && (
                <div className="soft-warning" style={{ padding: '8px 10px', borderRadius: 8, fontSize: 12 }}>
                  ⚠ Conflict: <strong>{slotConflict.equip}</strong> already has &ldquo;{slotConflict.title}&rdquo; at{' '}
                  {slotConflict.time}. Pick another time or confirm overlap.
                </div>
              )}
            </div>

            <div className="row-between" style={{ marginTop: 4 }}>
              {slotEditRef ? (
                <button type="button" id="btn-slot-delete" className="btn" onClick={handleDeleteSlotBooking}>
                  Remove Slot
                </button>
              ) : (
                <span />
              )}
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setModal(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  id="btn-slot-confirm"
                  className="btn btn-primary"
                  onClick={handleConfirmSlotBooking}
                >
                  {slotEditRef ? 'Save Changes' : 'Confirm Booking'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Project & 🧠 Brain Modal (Supports Renaming & Deleting Project Folders!) */}
      {modal === 'brain' && (
        <div className="backdrop" onClick={() => setModal(null)}>
          <div id="modal-project-brain" className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="row-between">
              <strong className="modal-title-serif">
                {brainModalMode === 'create'
                  ? 'New Project Folder & Project Brain'
                  : `Project Brain — ${brainOriginalName}`}
              </strong>
              <button type="button" className="text-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>

            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              Each project keeps an isolated Brain by default so literature &amp; hypotheses never mix—unless you
              explicitly connect projects below.
            </div>

            <div>
              <label
                htmlFor="brain-name-input"
                style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 3 }}
              >
                Project Folder Name {brainModalMode === 'edit' && '(editable to rename folder)'}
              </label>
              <input
                id="brain-name-input"
                className="input"
                style={{ width: '100%' }}
                placeholder="e.g. PBTTT Spin-Coating, Transient Absorption, Perovskite PL"
                value={brainNameDraft}
                onChange={e => setBrainNameDraft(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="brain-goal-input"
                style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 3 }}
              >
                Project Goal / Core Hypothesis (optional)
              </label>
              <textarea
                id="brain-goal-input"
                className="textarea"
                rows={2}
                style={{ width: '100%' }}
                placeholder="What are you optimizing or testing in this project?"
                value={brainGoalDraft}
                onChange={e => setBrainGoalDraft(e.target.value)}
              />
            </div>

            <div>
              <div className="row-between" style={{ marginBottom: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>
                  Anchor Benchmark Papers ({brainPapersDraft.length})
                </span>
                <button
                  type="button"
                  id="btn-fetch-openalex"
                  className="btn"
                  style={{ padding: '3px 9px', fontSize: 11.5 }}
                  disabled={papersLoading}
                  onClick={handleFetchOpenAlexPapers}
                >
                  {papersLoading ? 'Searching OpenAlex…' : '✨ Auto-find 3 real papers (OpenAlex DOI)'}
                </button>
              </div>

              {brainPapersDraft.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 6 }}>
                  {brainPapersDraft.map((p, idx) => (
                    <div
                      key={idx}
                      className="soft-box row-between"
                      style={{ padding: '5px 8px', borderRadius: 7, fontSize: 11.8 }}
                    >
                      <span style={{ flex: 1 }}>{p}</span>
                      <button
                        type="button"
                        className="text-btn"
                        onClick={() => setBrainPapersDraft(prev => prev.filter((_, i) => i !== idx))}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  id="brain-add-paper-input"
                  className="input"
                  style={{ flex: 1 }}
                  placeholder="Paste citation, DOI, or key benchmark value…"
                  value={brainNewPaper}
                  onChange={e => setBrainNewPaper(e.target.value)}
                />
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    if (!brainNewPaper.trim()) return;
                    setBrainPapersDraft(prev => [...prev, brainNewPaper.trim()]);
                    setBrainNewPaper('');
                  }}
                >
                  + Add
                </button>
              </div>
            </div>

            {projects.filter(p => p !== brainOriginalName && p !== brainNameDraft).length > 0 && (
              <div className="soft-box" style={{ padding: 10, borderRadius: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                  🔗 Connect Across Other Project Brains (Obsidian Graph Mode)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {projects
                    .filter(p => p !== brainOriginalName && p !== brainNameDraft)
                    .map(other => {
                      const checked = brainLinksDraft.includes(other);
                      return (
                        <button
                          key={other}
                          type="button"
                          className="chip"
                          aria-pressed={checked}
                          onClick={() =>
                            setBrainLinksDraft(prev =>
                              prev.includes(other) ? prev.filter(x => x !== other) : [...prev, other]
                            )
                          }
                        >
                          {checked ? '🔗 Connected: ' : '+ Link '}
                          {other}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="row-between">
              {brainModalMode === 'edit' && projects.length > 1 ? (
                <button
                  type="button"
                  id="btn-delete-project-folder"
                  className="text-btn"
                  onClick={handleDeleteProjectFolder}
                >
                  Remove folder
                </button>
              ) : (
                <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>Saved to your workspace</span>
              )}
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setModal(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  id="btn-save-brain"
                  className="btn btn-primary"
                  onClick={handleSaveProjectBrain}
                >
                  Save Project Brain
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. ⚙ My Lab Setups Manager Modal (Customize Your Real Instruments & Print QR Stickers!) */}
      {modal === 'setups' && (
        <div className="backdrop" onClick={() => setModal(null)}>
          <div id="modal-my-setups" className="modal-box" style={{ maxWidth: 580 }} onClick={e => e.stopPropagation()}>
            <div className="row-between">
              <div>
                <strong className="modal-title-serif">My Lab Setups &amp; Bench QR Stickers</strong>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Customize your real instruments for Calendar booking, Co-Researcher protocols &amp; QR logging
                </div>
              </div>
              <button type="button" className="text-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 340, overflowY: 'auto' }}>
              {(ws.instruments || []).map(inst => (
                <div
                  key={inst.id}
                  className="soft-box row-between"
                  style={{ padding: '8px 10px', borderRadius: 10, gap: 8 }}
                >
                  <div style={{ display: 'flex', gap: 6, flex: 1, minWidth: 210, flexWrap: 'wrap' }}>
                    <input
                      className="input"
                      style={{ flex: '1 1 160px', padding: '4px 8px', fontSize: 12 }}
                      value={inst.name}
                      aria-label="Setup name"
                      onChange={e =>
                        setWs(prev => ({
                          ...prev,
                          instruments: (prev.instruments || []).map(x =>
                            x.id === inst.id ? { ...x, name: e.target.value } : x
                          )
                        }))
                      }
                    />
                    <input
                      className="input"
                      style={{ width: 125, padding: '4px 8px', fontSize: 11.5 }}
                      value={inst.sub || ''}
                      placeholder="Room / Bay"
                      aria-label="Setup room or category"
                      onChange={e =>
                        setWs(prev => ({
                          ...prev,
                          instruments: (prev.instruments || []).map(x =>
                            x.id === inst.id ? { ...x, sub: e.target.value } : x
                          )
                        }))
                      }
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: '4px 8px', fontSize: 11.5 }}
                      onClick={() => {
                        setQrInstrument(inst);
                        setModal('qr');
                      }}
                      title="Print bench QR sticker"
                    >
                      🖨 QR
                    </button>
                    <button
                      type="button"
                      className="text-btn"
                      title="Remove setup"
                      onClick={() => {
                        if ((ws.instruments || []).length <= 1) {
                          showToast('Keep at least 1 setup');
                          return;
                        }
                        setWs(prev => ({
                          ...prev,
                          instruments: (prev.instruments || []).filter(x => x.id !== inst.id)
                        }));
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div
              className="soft-box"
              style={{
                padding: 10,
                borderRadius: 10,
                border: '1px dashed var(--border-strong)',
                display: 'flex',
                gap: 6,
                flexWrap: 'wrap'
              }}
            >
              <input
                id="personal-new-inst-name"
                className="input"
                style={{ flex: '1 1 180px' }}
                placeholder="Add setup (e.g. Raman Microscope, AFM, Glovebox)…"
                value={newInstName}
                onChange={e => setNewInstName(e.target.value)}
              />
              <input
                id="personal-new-inst-sub"
                className="input"
                style={{ width: 130 }}
                placeholder="Room / Table"
                value={newInstSub}
                onChange={e => setNewInstSub(e.target.value)}
              />
              <button
                type="button"
                id="btn-personal-add-inst"
                className="btn btn-primary"
                onClick={() => {
                  if (!newInstName.trim()) return;
                  setWs(prev => ({
                    ...prev,
                    instruments: [
                      ...(prev.instruments || []),
                      {
                        id: 'i-' + Date.now(),
                        name: newInstName.trim(),
                        sub: newInstSub.trim() || 'Lab',
                        hours: '0 h/mo',
                        online: true
                      }
                    ]
                  }));
                  setNewInstName('');
                  setNewInstSub('');
                  showToast('Added custom lab setup ✓');
                }}
              >
                + Add
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary" onClick={() => setModal(null)}>
                Done ✓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. 🗄 Personal Vault Backup & Restore Modal (.json Snapshot + Full Obsidian .md Lab Book) */}
      {modal === 'vault' && (
        <div className="backdrop" onClick={() => setModal(null)}>
          <div id="modal-vault-backup" className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="row-between">
              <div>
                <strong className="modal-title-serif">My Lab Vault &amp; 1-Click Backup</strong>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  100% data ownership — private to your browser{!isServerlessPublic ? ' + local ./data disk' : ''},
                  portable anywhere
                </div>
              </div>
              <button type="button" className="text-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>

            <div className="soft-success" style={{ padding: '10px 12px', borderRadius: 10, fontSize: 12.2 }}>
              <div className="mono-num" style={{ fontWeight: 600 }}>
                🔒 {(personalWs.notes || []).length} Note(s) · {Object.keys(personalWs.projectBrains || {}).length}{' '}
                Project Brain(s) · {(personalWs.calEvents || []).length} Scheduled Run(s)
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3 }}>
                Stored privately in your device&rsquo;s <code>localStorage</code> (never exposed to public visitors).
                Download a snapshot anytime to back up or move between your lab PC and laptop.
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                type="button"
                id="btn-vault-download-json"
                className="btn btn-primary"
                style={{ justifyContent: 'space-between', padding: '10px 14px' }}
                onClick={handleDownloadVaultJson}
              >
                <span>⬇ Download Full Vault Backup (.json)</span>
                <span className="mono-num" style={{ fontSize: 11, opacity: 0.8 }}>
                  All notes, raw points &amp; bookings
                </span>
              </button>

              <button
                type="button"
                id="btn-vault-restore-json"
                className="btn"
                style={{ justifyContent: 'space-between', padding: '10px 14px' }}
                onClick={() => vaultImportRef.current?.click()}
              >
                <span>📂 Restore / Import Vault Snapshot (.json)</span>
                <span className="mono-num" style={{ fontSize: 11, color: 'var(--muted)' }}>
                  Load backup from disk
                </span>
              </button>

              <button
                type="button"
                id="btn-vault-export-all-md"
                className="btn"
                style={{ justifyContent: 'space-between', padding: '10px 14px' }}
                onClick={handleExportCompleteLabBookMd}
              >
                <span>📓 Export Complete Obsidian Lab Book (.md)</span>
                <span className="mono-num" style={{ fontSize: 11, color: 'var(--muted)' }}>
                  Markdown + equations + DOIs
                </span>
              </button>
            </div>

            <div className="row-between" style={{ paddingTop: 6, borderTop: '1px solid var(--line)' }}>
              {!confirmResetVault ? (
                <button
                  type="button"
                  id="btn-vault-reset-prompt"
                  className="text-btn"
                  onClick={() => setConfirmResetVault(true)}
                >
                  Reset My Lab to clean blank state…
                </button>
              ) : (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: 11.5, color: 'var(--warning)', fontWeight: 600 }}>
                    Erase current browser vault?
                  </span>
                  <button
                    type="button"
                    id="btn-vault-reset-confirm"
                    className="btn"
                    style={{ padding: '3px 9px', fontSize: 11.5 }}
                    onClick={() => {
                      const fresh = createPersonalWorkspace(formatNoteTimestamp(new Date()));
                      fresh.updatedAt = new Date().toISOString();
                      setPersonalWs(fresh);
                      setAppMode('personal');
                      setProjectFilter('ALL');
                      setActiveNoteId(fresh.notes[0].id);
                      try {
                        localStorage.setItem('ln_personal_vault_v1', JSON.stringify(fresh));
                      } catch (_) {}
                      setConfirmResetVault(false);
                      setModal(null);
                      showToast('Reset My Lab to a fresh blank vault ✓');
                    }}
                  >
                    Yes, Reset
                  </button>
                  <button type="button" className="text-btn" onClick={() => setConfirmResetVault(false)}>
                    Cancel
                  </button>
                </div>
              )}

              <button type="button" className="btn" onClick={() => setModal(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Opt-In Send to PI Preview Modal */}
      {modal === 'share' && (
        <div className="backdrop" onClick={() => setModal(null)}>
          <div id="modal-share-pi" className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="row-between">
              <strong className="modal-title-serif">Send 3-Line Opt-In Summary to PI</strong>
              <button type="button" className="text-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              Your raw private notes remain private. Only this approved card is added to the PI Updates feed.
            </div>
            <input
              id="share-pi-headline"
              className="input"
              value={shareHeadline}
              onChange={e => setShareHeadline(e.target.value)}
              placeholder="1-line headline…"
            />
            <textarea
              id="share-pi-summary"
              className="textarea"
              rows={3}
              value={shareSummary}
              onChange={e => setShareSummary(e.target.value)}
              placeholder="Key finding, parameter, & next planned run…"
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button
                type="button"
                id="btn-confirm-share-pi"
                className="btn btn-primary"
                onClick={() => {
                  setWs(prev => ({
                    ...prev,
                    piFeed: [
                      {
                        author: 'M. Arshad (Postdoc)',
                        topicId: 't-own',
                        topic: activeTopic,
                        when: 'Just now',
                        headline: shareHeadline.trim() || 'Experiment update',
                        summary: shareSummary.trim() || 'Summary shared from Lab Notebook.'
                      },
                      ...(prev.piFeed || [])
                    ],
                    pendingRequests: (prev.pendingRequests || []).slice(1)
                  }));
                  setModal(null);
                  showToast('Published 3-line summary to PI Updates ✓');
                }}
              >
                Publish to PI Feed
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Printable Bench QR Sticker Modal */}
      {modal === 'qr' && qrInstrument && (
        <div className="backdrop" onClick={() => setModal(null)}>
          <div id="modal-qr-sticker" className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="row-between no-print">
              <strong className="modal-title-serif">Bench QR Sticker — {qrInstrument.name}</strong>
              <button type="button" className="text-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>
            <div
              style={{
                padding: 16,
                borderRadius: 12,
                border: '1px dashed var(--border-strong)',
                background: 'var(--elevated)',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                flexWrap: 'wrap'
              }}
            >
              <QrMatrixSvg seed={`${qrInstrument.id}-${qrInstrument.name}`} size={136} />
              <div style={{ flex: 1, minWidth: 190 }}>
                <div className="eyebrow-mono" style={{ color: 'var(--accent-copper)' }}>
                  SCAN AT BENCH TO LOG RUN
                </div>
                <div className="serif-heading" style={{ fontSize: 18, marginTop: 3 }}>
                  {qrInstrument.name}
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{qrInstrument.sub}</div>
                <code style={{ display: 'block', marginTop: 8, fontSize: 11.5 }}>/qr/{qrInstrument.id}</code>
              </div>
            </div>
            <div className="row-between no-print">
              <a
                href={`/qr/${encodeURIComponent(qrInstrument.id)}`}
                target="_blank"
                rel="noreferrer"
                className="btn"
              >
                Test Live QR Upload Route ↗
              </a>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                Print Sticker
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. User-Owned BYOK Gemini / OpenAI API Key Modal */}
      {modal === 'ai' && (
        <div className="backdrop" onClick={() => setModal(null)}>
          <div id="modal-ai-settings" className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="row-between">
              <div>
                <strong className="modal-title-serif">Connect Your Own Gemini API Key</strong>
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  100% user-owned key — stored only in your browser, never shared on the server
                </div>
              </div>
              <button type="button" className="text-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>

            <div
              className="soft-primary"
              style={{
                padding: '11px 12px',
                borderRadius: 11,
                fontSize: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <div style={{ fontWeight: 650 }}>Step 1 — Create a free API key in a new project (takes ~10 sec):</div>
              {localAiProvider === 'openai' ? (
                <a
                  id="link-create-ai-key"
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  style={{ justifyContent: 'center', textDecoration: 'none', padding: '7px 12px' }}
                >
                  🔑 Click here to create your OpenAI API key ↗
                </a>
              ) : (
                <a
                  id="link-create-ai-key"
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  style={{ justifyContent: 'center', textDecoration: 'none', padding: '7px 12px' }}
                >
                  🔑 Click here to create free Gemini API key (Google AI Studio) ↗
                </a>
              )}
              <div style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.45 }}>
                {localAiProvider === 'openai' ? (
                  <>
                    Create a new project key on OpenAI Platform, copy the <code>sk-...</code> key, and paste it below.
                  </>
                ) : (
                  <>
                    Tip: In Google AI Studio, click <strong>&ldquo;Create API key&rdquo;</strong> →{' '}
                    <strong>&ldquo;Create API key in new project&rdquo;</strong> so it stays isolated from your other
                    projects, then copy the <code>AIza...</code> key.
                  </>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <label htmlFor="ai-provider-select" style={{ fontSize: 12, fontWeight: 650 }}>
                Step 2 — Paste your key below:
              </label>
              <select
                id="ai-provider-select"
                className="select"
                value={localAiProvider}
                onChange={e => setLocalAiProvider(e.target.value)}
              >
                <option value="gemini">Google Gemini 2.5 Flash (Free AI Studio key)</option>
                <option value="openai">OpenAI GPT-4o-mini</option>
              </select>

              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  id="ai-key-input"
                  type={showAiKey ? 'text' : 'password'}
                  className="input"
                  style={{ flex: 1 }}
                  placeholder={
                    localAiProvider === 'openai' ? 'Paste your sk-... key here' : 'Paste your AIza... Gemini key here'
                  }
                  value={localAiKey}
                  onChange={e => setLocalAiKey(e.target.value)}
                  autoComplete="off"
                />
                <button
                  type="button"
                  id="btn-toggle-show-ai-key"
                  className="btn"
                  onClick={() => setShowAiKey(v => !v)}
                >
                  {showAiKey ? 'Hide' : 'Show'}
                </button>
              </div>

              <div style={{ fontSize: 11.3, color: 'var(--muted)' }}>
                🔒 Stored strictly in <strong>your own browser&rsquo;s <code>localStorage</code></strong>. Your key is
                never saved in our database or shared with other lab members.
              </div>
            </div>

            <div className="row-between" style={{ paddingTop: 4 }}>
              <button
                type="button"
                id="btn-clear-ai-key"
                className="text-btn"
                onClick={() => {
                  setLocalAiKey('');
                  try {
                    localStorage.removeItem('ln_ai_key');
                  } catch (_) {}
                  setModal(null);
                  showToast('Switched to Offline Built-in Lab KB');
                }}
              >
                Use Offline Lab KB (Remove key)
              </button>
              <button
                type="button"
                id="btn-save-ai-key"
                className="btn btn-primary"
                onClick={() => {
                  const clean = localAiKey.trim();
                  if (!clean) {
                    showToast('Paste your API key first (or click Use Offline Lab KB)');
                    return;
                  }
                  setLocalAiKey(clean);
                  try {
                    localStorage.setItem('ln_ai_provider', localAiProvider);
                    localStorage.setItem('ln_ai_key', clean);
                  } catch (_) {}
                  setModal(null);
                  showToast(`Connected your ${localAiProvider === 'openai' ? 'OpenAI' : 'Gemini'} key ✓`);
                }}
              >
                Connect My Key ✓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. 5-Second Demo Role Picker Modal */}
      {modal === 'welcome' && (
        <div className="backdrop" onClick={() => setModal(null)}>
          <div id="modal-welcome" className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="row-between">
              <strong className="modal-title-serif">Sample Demo — 4 Lab Perspectives</strong>
              <button type="button" className="text-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>
            <div style={{ fontSize: 12.8, color: 'var(--muted)', lineHeight: 1.5 }}>
              You are previewing the shared <strong>Sample Demo</strong> sandbox. Switch back to{' '}
              <strong>My Lab</strong> in the top bar anytime for your private daily research vault:
            </div>

            <div className="welcome-grid">
              <button
                type="button"
                className="role-card"
                onClick={() => {
                  setRole('researcher');
                  setResTab('notes');
                  setModal(null);
                }}
              >
                <div className="role-card-title">
                  <span>🔬 Researcher</span>
                  <span style={{ color: 'var(--accent-copper)' }}>→</span>
                </div>
                <div className="role-card-sub">
                  Private notes, SHA-256 raw file curve-fitting, isolated 🧠 Project Brains, &amp; Obsidian Graph.
                </div>
              </button>

              <button
                type="button"
                className="role-card"
                onClick={() => {
                  setRole('pi');
                  setPiTab('updates');
                  setModal(null);
                }}
              >
                <div className="role-card-title">
                  <span>👩‍🏫 PI / Leader</span>
                  <span style={{ color: 'var(--accent-copper)' }}>→</span>
                </div>
                <div className="role-card-sub">
                  Targeted 3-line check-ins (no spam) + drag-and-connect Team Access Map.
                </div>
              </button>

              <button
                type="button"
                className="role-card"
                onClick={() => {
                  setRole('manager');
                  setModal(null);
                }}
              >
                <div className="role-card-title">
                  <span>🛠 Lab Manager</span>
                  <span style={{ color: 'var(--accent-copper)' }}>→</span>
                </div>
                <div className="role-card-sub">
                  Instrument uptime &amp; printable Bench QR Stickers (zero access to private notes).
                </div>
              </button>

              <button
                type="button"
                className="role-card"
                onClick={() => {
                  setRole('guest');
                  setModal(null);
                }}
              >
                <div className="role-card-title">
                  <span>🎟 Outside Guest</span>
                  <span style={{ color: 'var(--accent-copper)' }}>→</span>
                </div>
                <div className="role-card-sub">
                  Book only PI-wired shared instruments with zero visibility into lab notes.
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. 10-Second Colleague Feedback Modal */}
      {modal === 'feedback' && (
        <div className="backdrop" onClick={() => setModal(null)}>
          <div id="modal-feedback" className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="row-between">
              <strong className="modal-title-serif">Quick Lab Colleague Feedback (10 sec)</strong>
              <button type="button" className="text-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['Very clear', 'Mostly clear', 'Felt busy'].map(opt => (
                <button
                  key={opt}
                  type="button"
                  className="fb-pill"
                  aria-pressed={fbEase === opt}
                  onClick={() => setFbEase(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
            <textarea
              id="feedback-note-input"
              className="textarea"
              rows={3}
              placeholder="What would make this indispensable at your bench?"
              value={fbNote}
              onChange={e => setFbNote(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const text = `Lab Notebook Feedback [${role}]: ${fbEase} — ${fbNote}`;
                  navigator.clipboard?.writeText(text);
                  setModal(null);
                  showToast('Copied feedback to clipboard ✓');
                }}
              >
                Copy Feedback
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
