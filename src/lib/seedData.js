// Shared Lab Workspace Seed Factory & Assumption-Free Technique Knowledge Base

export const SAMPLE_TEMPLATES = {
  iv: {
    kind: 'iv',
    file: 'HfO2_450C_IV.csv',
    tags: ['Sample HfO2-B3', 'Keithley Bay 2', '450 °C'],
    pts: [
      [0.25, 1.18e-10], [0.50, 3.95e-10], [0.75, 1.02e-9], [1.00, 2.48e-9], [1.25, 5.52e-9],
      [1.50, 1.19e-8], [1.75, 2.41e-8], [2.00, 4.95e-8], [2.25, 9.68e-8], [2.50, 1.88e-7]
    ]
  },
  lcr: {
    kind: 'lcr',
    file: 'Keysight_LCR.csv',
    tags: ['Sample HfO2-B1', 'Keysight LCR', 'k = 18.4'],
    pts: [
      [1, 59.4], [2, 58.9], [5, 58.3], [10, 58.1], [25, 57.7],
      [50, 57.4], [100, 57.0], [250, 56.5], [500, 55.9], [1000, 55.2]
    ]
  },
  decay: {
    kind: 'custom',
    file: 'PBTTT_TA_650nm_decay.csv',
    tags: ['PBTTT-C14', 'UV-Vis / Pump-Probe', '532 nm'],
    customMeta: { isCustom: true, xLabel: 'Delay (ps)', yLabel: 'ΔT/T (×10⁻³)' },
    pts: [
      [0.5, 9.8], [2.0, 8.9], [5.0, 7.4], [10.0, 5.4], [20.0, 3.0],
      [35.0, 1.3], [50.0, 0.62], [75.0, 0.25], [100.0, 0.14]
    ]
  }
};

export const DEFAULT_INSTRUMENTS = [
  { id: 'i-spin', name: 'Spin Coater (Wet Bench)', sub: 'Film Prep', hours: '42 h/mo', online: true },
  { id: 'i-hotplate', name: 'Hotplate / Furnace', sub: 'Annealing', hours: '51 h/mo', online: true },
  { id: 'i-uvvis', name: 'UV-Vis / Pump-Probe', sub: 'Optics', hours: '58 h/mo', online: true },
  { id: 'i-keithley', name: 'Keithley Sourcemeter', sub: 'Bay 2', hours: '46 h/mo', online: true },
  { id: 'i-lcr', name: 'Keysight LCR Meter', sub: 'Dielectric', hours: '31 h/mo', online: true },
  { id: 'i-xrd', name: 'Shared XRD', sub: 'Facility', hours: '74 h/mo', online: true }
];

export const DEFAULT_PEOPLE = [
  { id: 'p-arshad', name: 'M. Arshad', role: 'Postdoc', badge: 'Postdoc', ruleNote: 'Private drafts · Shared topic notes · Books wired setups' },
  { id: 'p-yadu', name: 'Y. Panthi', role: 'PhD', badge: 'PhD', ruleNote: 'Private drafts · Opt-in updates' },
  { id: 'p-petr', name: 'P. Toman', role: 'Technician', badge: 'Manager / Tech', ruleNote: 'Manages QR & maintenance (0 access to private notes)' },
  { id: 'p-kalina', name: 'Dr. Kalina', role: 'Outside', badge: 'Guest', ruleNote: 'Booking-only on wired setup · 0 note visibility' }
];

export function createSampleWorkspace() {
  return {
    emptyWorkspace: false,
    updatedAt: '2026-12-08T14:45:00.000Z',
    notes: [
      {
        id: 'n-today',
        dateLabel: 'Today · 2:45 PM',
        shortSub: '38× lower leak',
        topic: 'HfO2 Films',
        privateNote: true,
        failed: false,
        kind: 'iv',
        fitType: 'pf',
        file: 'HfO2_450C_IV.csv',
        sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        title: '450 °C slow-heating test on HfO2 film',
        tags: ['Sample HfO2-B3', 'Keithley Bay 2', '450 °C (2 °C/min)', '28 nm'],
        body: "Heated Sample HfO2-B3 slowly at 2 °C/min to 450 °C in oxygen, then measured dark current on pad C2 (compare [[350 °C baseline capacitance (1 kHz – 1 MHz)]] and [[500 °C fast-heating run on HfO2-B2]]).\n\nSmooth under microscope — none of Friday's fast-ramp micro-cracking.",
        pts: SAMPLE_TEMPLATES.iv.pts
      },
      {
        id: 'n-fri',
        dateLabel: 'Fri, Dec 5',
        shortSub: '⚠ Cracked film',
        topic: 'HfO2 Films',
        privateNote: true,
        failed: true,
        kind: 'iv',
        fitType: 'pf',
        file: 'HfO2_500C_fast.csv',
        sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        title: '500 °C fast-heating run on HfO2-B2',
        tags: ['Sample HfO2-B2', 'Keithley Bay 2', '500 °C (20 °C/min)', '⚠ Pinholes'],
        body: 'Fast 20 °C/min ramp to 500 °C caused grain-boundary cracks and a 42× jump in leakage above 1.5 V.',
        pts: [
          [0.25, 3.8e-9], [0.50, 1.5e-8], [0.75, 4.9e-8], [1.00, 1.3e-7], [1.25, 3.4e-7],
          [1.50, 8.9e-7], [1.75, 2.1e-6], [2.00, 2.08e-6], [2.25, 5.4e-6], [2.50, 1.1e-5]
        ]
      },
      {
        id: 'n-thu',
        dateLabel: 'Thu, Dec 4',
        shortSub: 'Baseline k = 18.4',
        topic: 'HfO2 Films',
        privateNote: false,
        failed: false,
        kind: 'lcr',
        fitType: 'linear',
        file: 'HfO2_350C_LCR.csv',
        sha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
        title: '350 °C baseline capacitance (1 kHz – 1 MHz)',
        tags: ['Sample HfO2-B1', 'Keysight LCR', 'k = 18.4'],
        body: 'Baseline amorphous film baked at 350 °C. Flat capacitance response with low loss (0.015).',
        pts: SAMPLE_TEMPLATES.lcr.pts
      },
      {
        id: 'n-poly',
        dateLabel: 'Wed, Dec 3',
        shortSub: 'PBTTT UV-Vis check',
        topic: 'Polymers',
        privateNote: false,
        failed: false,
        kind: 'custom',
        fitType: 'exp',
        file: 'PBTTT_TA_650nm_decay.csv',
        sha256: '7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451',
        customMeta: SAMPLE_TEMPLATES.decay.customMeta,
        title: 'Polymer absorption vibronic ratio & TA decay check',
        tags: ['PBTTT-C14', 'UV-Vis / Pump-Probe', 'Quartz'],
        body: 'Spin-coated PBTTT-C14 on quartz; verified vibronic peak ratio (0.94) and polaron decay kinetics at 650 nm.',
        pts: SAMPLE_TEMPLATES.decay.pts
      }
    ],
    projectBrains: {
      'HfO2 Films': {
        goal: 'Suppress shallow oxygen-vacancy trap leakage in sol-gel HfO2 below 450 °C while keeping dielectric constant k > 18.',
        papers: [
          'Wilk et al. — High-k gate dielectrics (J. Appl. Phys., k = 16–22) · doi:10.1063/1.1361065',
          'Park et al. — Sol-gel HfO2 annealing & 0.65–0.78 eV trap barrier (Thin Solid Films)',
          'Frenkel — On pre-breakdown phenomena in insulators & electronic semi-conductors (Phys. Rev. 54, 647)'
        ],
        linkedProjects: []
      },
      'Polymers': {
        goal: 'Maximize ordered vibronic packing (A0-0/A0-1 > 0.90) and polaron lifetime in PBTTT-C14 thin films.',
        papers: [
          'McCulloch et al. — Liquid-crystalline semiconducting polymers with high charge-carrier mobility (Nature Mater. 5, 328) · doi:10.1038/nmat1612',
          'Spano — Modeling disorder in polymer aggregates: The optical properties of P3HT & PBTTT (Acc. Chem. Res. 43, 429)'
        ],
        linkedProjects: []
      }
    },
    calDays: [
      { key: 'thu', label: 'Thu 4', isToday: false, events: [{ time: '10:30', title: '350 °C baseline', equip: 'Keithley Sourcemeter', status: 'Done ✓', tone: 'soft-success' }] },
      { key: 'fri', label: 'Fri 5', isToday: false, events: [{ time: '15:00', title: '500 °C fast-ramp', equip: 'Hotplate / Furnace', status: '⚠ Failed (Pivot)', tone: 'soft-warning', isFailed: true }] },
      { key: 'mon', label: 'Mon 8 · Today', isToday: true, events: [{ time: '14:45', title: '450 °C slow-ramp', equip: 'Keithley Sourcemeter', status: '38× lower leak ✓', tone: 'soft-success' }] },
      { key: 'tue', label: 'Tue 9', isToday: false, shiftable: true, events: [{ time: '14:00', title: '1 kHz–1 MHz sweep', equip: 'Keysight LCR Meter', status: 'Booked ✓', tone: 'soft-primary' }] },
      { key: 'wed', label: 'Wed 10', isToday: false, shiftable: true, events: [{ time: '10:00', title: 'Phase check', equip: 'Shared XRD', status: 'Booked ✓', tone: 'soft-primary' }] }
    ],
    history: [
      'Started with 350 °C vs. 500 °C comparison.',
      'Fri Dec 5: Fast 500 °C ramp cracked film (42× leakage).'
    ],
    piFeed: [
      {
        author: 'Y. Panthi (PhD)',
        topicId: 't-poly',
        topic: 'Polymer Spectroscopy',
        when: 'Yesterday',
        headline: 'PBTTT-C14 vibronic ratio 0.94 verified ahead of pump-probe',
        summary: 'Spin-coated 4 quartz substrates; absorption ratio matches ordered-phase benchmark. Optics Room booked Wednesday.'
      },
      {
        author: 'M. Arshad (Postdoc)',
        topicId: 't-oxide',
        topic: 'HfO2 Oxide Dielectrics',
        when: 'Thu, Dec 4',
        headline: '350 °C baseline established (k = 18.4, loss 0.015)',
        summary: 'Completed 1 kHz–1 MHz sweep on Sample HfO2-B1. Testing 450–500 °C annealing next to reduce trap leakage.'
      }
    ],
    pendingRequests: [
      { toNames: 'M. Arshad', note: "Quick check-in on HfO2 Films (today's run + tomorrow's plan)" }
    ],
    people: JSON.parse(JSON.stringify(DEFAULT_PEOPLE)),
    topics: [
      { id: 't-oxide', name: 'HfO2 Oxide Dielectrics', sub: '12 notes' },
      { id: 't-poly', name: 'Polymer Spectroscopy', sub: '19 notes' },
      { id: 't-mem', name: 'Resistive Memory', sub: '6 notes' }
    ],
    instruments: JSON.parse(JSON.stringify(DEFAULT_INSTRUMENTS)),
    links: [
      { from: 'p-arshad', to: 't-oxide', kind: 'use' },
      { from: 'p-arshad', to: 't-mem', kind: 'use' },
      { from: 'p-arshad', to: 'i-spin', kind: 'use' },
      { from: 'p-arshad', to: 'i-hotplate', kind: 'use' },
      { from: 'p-arshad', to: 'i-keithley', kind: 'use' },
      { from: 'p-arshad', to: 'i-lcr', kind: 'use' },
      { from: 'p-yadu', to: 't-poly', kind: 'use' },
      { from: 'p-yadu', to: 'i-spin', kind: 'use' },
      { from: 'p-yadu', to: 'i-uvvis', kind: 'use' },
      { from: 'p-petr', to: 'i-xrd', kind: 'manage' },
      { from: 'p-petr', to: 'i-uvvis', kind: 'manage' },
      { from: 'p-kalina', to: 'i-xrd', kind: 'use' }
    ],
    guestApprovalDone: false,
    guestBookedSlot: null,
    savedStarters: []
  };
}

export function createEmptyWorkspace() {
  return {
    emptyWorkspace: true,
    updatedAt: '2026-12-08T09:00:00.000Z',
    notes: [
      {
        id: 'n-own-1',
        dateLabel: 'Today',
        shortSub: 'Blank note',
        topic: 'My Research',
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
      }
    ],
    projectBrains: {
      'My Research': { goal: '', papers: [], linkedProjects: [] }
    },
    calDays: [
      { key: 'thu', label: 'Thu 4', isToday: false, events: [] },
      { key: 'fri', label: 'Fri 5', isToday: false, events: [] },
      { key: 'mon', label: 'Mon 8 · Today', isToday: true, events: [] },
      { key: 'tue', label: 'Tue 9', isToday: false, shiftable: true, events: [] },
      { key: 'wed', label: 'Wed 10', isToday: false, shiftable: true, events: [] }
    ],
    history: [],
    piFeed: [],
    pendingRequests: [],
    people: JSON.parse(JSON.stringify(DEFAULT_PEOPLE)),
    topics: [{ id: 't-own', name: 'My Research', sub: '1 note' }],
    instruments: JSON.parse(JSON.stringify(DEFAULT_INSTRUMENTS)),
    links: [
      { from: 'p-arshad', to: 't-own', kind: 'use' },
      { from: 'p-arshad', to: 'i-spin', kind: 'use' },
      { from: 'p-arshad', to: 'i-hotplate', kind: 'use' },
      { from: 'p-arshad', to: 'i-uvvis', kind: 'use' },
      { from: 'p-arshad', to: 'i-keithley', kind: 'use' },
      { from: 'p-petr', to: 'i-xrd', kind: 'manage' },
      { from: 'p-kalina', to: 'i-xrd', kind: 'use' }
    ],
    guestApprovalDone: false,
    guestBookedSlot: null,
    savedStarters: []
  };
}

export const PERSONAL_DEFAULT_INSTRUMENTS = [
  { id: 'i-spin', name: 'Spin Coater (Wet Bench)', sub: 'Film Prep', hours: '0 h/mo', online: true },
  { id: 'i-hotplate', name: 'Hotplate / Annealing Stage', sub: 'Thermal', hours: '0 h/mo', online: true },
  { id: 'i-uvvis', name: 'UV-Vis Spectrophotometer', sub: 'Steady-State Optics', hours: '0 h/mo', online: true },
  { id: 'i-pl', name: 'PL / Fluorometer', sub: 'Emission', hours: '0 h/mo', online: true },
  { id: 'i-ta', name: 'Transient Absorption (Pump-Probe)', sub: 'Ultrafast Laser', hours: '0 h/mo', online: true },
  { id: 'i-keithley', name: 'Keithley Sourcemeter', sub: 'Electrical Probe', hours: '0 h/mo', online: true }
];

export function createPersonalWorkspace(initialDateLabel = 'Today') {
  return {
    personalMode: true,
    emptyWorkspace: true,
    updatedAt: '2026-12-29T08:00:00.000Z',
    notes: [
      {
        id: 'n-personal-1',
        dateLabel: initialDateLabel,
        shortSub: 'Ready for notes',
        topic: 'Polymer Spectroscopy',
        privateNote: true,
        failed: false,
        kind: 'custom',
        fitType: 'exp',
        file: '',
        sha256: '',
        title: '',
        tags: [],
        body: '',
        pts: []
      }
    ],
    projectBrains: {
      'Polymer Spectroscopy': {
        goal: '',
        papers: [],
        linkedProjects: []
      }
    },
    // Real ISO-dated calendar bookings ({ id, dateISO: 'YYYY-MM-DD', time: 'HH:MM', equip, title, status, tone })
    calEvents: [],
    calDays: [],
    history: [],
    piFeed: [],
    pendingRequests: [],
    people: JSON.parse(JSON.stringify(DEFAULT_PEOPLE)),
    topics: [{ id: 't-poly-own', name: 'Polymer Spectroscopy', sub: '1 note' }],
    instruments: JSON.parse(JSON.stringify(PERSONAL_DEFAULT_INSTRUMENTS)),
    links: PERSONAL_DEFAULT_INSTRUMENTS.map(inst => ({
      from: 'p-arshad',
      to: inst.id,
      kind: 'use'
    })),
    guestApprovalDone: false,
    guestBookedSlot: null,
    savedStarters: []
  };
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatLocalISODate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatNoteTimestamp(dateObj) {
  const day = DAY_SHORT[dateObj.getDay()];
  const mon = MONTH_SHORT[dateObj.getMonth()];
  const d = dateObj.getDate();
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mm = String(dateObj.getMinutes()).padStart(2, '0');
  return `${day}, ${mon} ${d} · ${hh}:${mm}`;
}

export function buildRealWeekDays(anchorDateISO = '2026-12-29', weekOffset = 0, calEvents = []) {
  const [ay, am, ad] = anchorDateISO.split('-').map(Number);
  const anchor = new Date(ay || 2026, (am || 12) - 1, ad || 29, 12, 0, 0);
  // Shift to Monday of the target week
  const dow = anchor.getDay(); // 0=Sun, 1=Mon...
  const diffToMon = (dow === 0 ? -6 : 1 - dow) + weekOffset * 7;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + diffToMon);

  const days = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const iso = formatLocalISODate(cur);
    const dShort = DAY_SHORT[cur.getDay()];
    const mShort = MONTH_SHORT[cur.getMonth()];
    const dNum = cur.getDate();
    const isToday = iso === anchorDateISO;
    const evs = (calEvents || [])
      .filter(ev => ev && ev.dateISO === iso)
      .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    days.push({
      key: iso,
      dateISO: iso,
      dayShort: dShort,
      dayNum: dNum,
      monthShort: mShort,
      year: cur.getFullYear(),
      label: isToday ? `${dShort} ${dNum} ${mShort} · Today` : `${dShort} ${dNum} ${mShort}`,
      isToday,
      isWeekend: i >= 5,
      events: evs
    });
  }

  const first = days[0];
  const last = days[6];
  const rangeLabel =
    first.monthShort === last.monthShort && first.year === last.year
      ? `${first.monthShort} ${first.dayNum}–${last.dayNum}, ${first.year}`
      : first.year === last.year
        ? `${first.monthShort} ${first.dayNum} – ${last.monthShort} ${last.dayNum}, ${first.year}`
        : `${first.monthShort} ${first.dayNum}, ${first.year} – ${last.monthShort} ${last.dayNum}, ${last.year}`;

  return { days, rangeLabel };
}

export function inferSetupFromText(text, instruments = DEFAULT_INSTRUMENTS) {
  const t = String(text || '').toLowerCase();
  const list = Array.isArray(instruments) && instruments.length ? instruments : DEFAULT_INSTRUMENTS;

  // 1. Direct name / keyword match against the user's configured custom setups
  for (const inst of list) {
    const words = String(inst.name || '')
      .toLowerCase()
      .split(/[^a-z0-9-]+/)
      .filter(w => w.length >= 3 && !['wet', 'bench', 'shared', 'stage', 'meter', 'room'].includes(w));
    if (words.some(w => t.includes(w))) return inst.name;
  }

  const findByRe = (re, fallback) => list.find(i => re.test(`${i.name} ${i.sub}`))?.name || fallback;

  if (/spin[\s-]*(cast|coat)|spinner|\brpm\b|wet bench|pipette|syringe filter/.test(t)) {
    return findByRe(/spin/i, 'Spin Coater (Wet Bench)');
  }
  if (/drop[\s-]*cast|blade[\s-]*coat|dip[\s-]*coat|anneal|hotplate|furnace|bake|ramp|°c/.test(t)) {
    return findByRe(/hotplate|anneal|furnace/i, 'Hotplate / Annealing Stage');
  }
  if (/pump[\s-]*probe|\bta\b|transient|ultrafast|polaron|fluence/.test(t)) {
    return findByRe(/pump|transient|\bta\b|uv-vis/i, 'Transient Absorption (Pump-Probe)');
  }
  if (/\bpl\b|photolum|fluoresc|emission|stokes/.test(t)) {
    return findByRe(/\bpl\b|fluor|uv-vis/i, 'PL / Fluorometer');
  }
  if (/uv-vis|uvvis|absorb|optic|vibronic|\bnm\b/.test(t)) {
    return findByRe(/uv-vis|optic/i, 'UV-Vis Spectrophotometer');
  }
  if (/\blcr\b|capacitance|dielectric|khz|mhz|tan\s*δ/.test(t)) {
    return findByRe(/lcr|dielectric/i, 'Keysight LCR Meter');
  }
  if (/\bxrd\b|diffract|giwaxs|phase|crystal|2theta/.test(t)) {
    return findByRe(/xrd|diffract/i, 'Shared XRD');
  }
  if (/keithley|\biv\b|i-v|leak|sourcemeter|current|voltage/.test(t)) {
    return findByRe(/keithley|sourcemeter|electric/i, 'Keithley Sourcemeter');
  }
  return list[0]?.name || 'Spin Coater (Wet Bench)';
}

export const TECHNIQUE_KB = [
  {
    id: 'spin',
    re: /spin[\s-]*(cast|coat)|spinner|\brpm\b/i,
    name: 'Spin Casting (Spin Coating)',
    defaultSetup: 'Spin Coater (Wet Bench)',
    checkStep: 'Inspect film under optical microscope for pinholes/comets + measure thickness or absorbance.',
    protocol: [
      'Substrate prep: Clean (acetone → IPA sonication), N₂ dry + 10 min UV-ozone/plasma so solution wets evenly.',
      'Solution prep: Dissolve completely at target mg/mL and filter (0.22–0.45 µm PTFE) to prevent comet streaks.',
      'Dispense & spin: Pipette fixed volume (e.g. 40–60 µL); optional 500 rpm 5 s spread → target RPM for 45–60 s.',
      'Drying: Wipe edge bead if needed + soft-bake on Hotplate to remove residual solvent.'
    ],
    params: [
      { label: 'Spin speed (RPM)', range: '1000 / 2000 / 4000 rpm', effect: 'thickness (d ∝ RPM⁻¹/²) & drying rate', fixed: 'concentration, solvent, dispense volume (50 µL), acceleration & hotplate bake' },
      { label: 'Concentration (mg/mL)', range: '5 / 10 / 20 mg/mL', effect: 'viscosity, thickness & pinhole coverage', fixed: 'spin speed (2000 rpm, 45 s), solvent, substrate UV-ozone prep & bake' },
      { label: 'Solvent boiling point', range: 'Chloroform (61 °C) / Chlorobenzene (132 °C) / o-DCB (180 °C)', effect: 'evaporation speed vs. molecular ordering', fixed: 'spin speed (2000 rpm), concentration & substrate cleaning' },
      { label: 'Acceleration & dispense', range: '500 / 1500 / 3000 rpm/s (static vs. dynamic)', effect: 'edge bead, radial striations & wetting', fixed: 'final RPM (2000 rpm), concentration, solvent & bake' },
      { label: 'Hotplate soft-bake', range: 'RT (no bake) / 80 °C / 120 °C for 10 min', effect: 'residual solvent removal & morphology', fixed: 'spin speed (2000 rpm), concentration & dispense volume' }
    ]
  },
  {
    id: 'drop',
    re: /drop[\s-]*cast|blade[\s-]*coat|dip[\s-]*coat|meniscus/i,
    name: 'Drop / Solution Casting',
    defaultSetup: 'Hotplate / Furnace',
    checkStep: 'Check center-to-edge thickness uniformity (coffee-ring effect) under microscope / profilometer.',
    protocol: [
      'Level stage carefully (even <1° tilt pools drying film to one corner).',
      'Prepare substrate surface energy (UV-ozone for spreading vs. hydrophobic edge confinement).',
      'Dispense exact µL/cm² filtered solution; cover with Petri dish to slow vapor loss.',
      'Dry at controlled stage temperature until solvent fully clears.'
    ],
    params: [
      { label: 'Droplet volume (µL)', range: '20 / 40 / 80 µL per substrate', effect: 'average film thickness & drying time', fixed: 'concentration, stage temperature & vapor cover' },
      { label: 'Stage drying temp (°C)', range: '25 °C / 50 °C / 75 °C', effect: 'convection flow & coffee-ring vs. uniform drying', fixed: 'droplet volume, concentration & solvent' },
      { label: 'Vapor enclosure', range: 'Open air / Half-vented dish / Sealed solvent-vapor Petri dish', effect: 'evaporation rate & crystal domain size', fixed: 'droplet volume, concentration & stage temp' },
      { label: 'Concentration (mg/mL)', range: '2 / 5 / 10 mg/mL', effect: 'mass loading & aggregation onset', fixed: 'droplet volume, solvent & stage temp' }
    ]
  },
  {
    id: 'anneal',
    re: /anneal|hotplate|furnace|calcine|thermal ramp|cooling rate|\bbake\b/i,
    name: 'Thermal Annealing',
    defaultSetup: 'Hotplate / Furnace',
    checkStep: 'Check surface for thermal-shock micro-cracks under microscope + verify phase/response.',
    protocol: [
      'Set aside 1 un-annealed control sample from the exact same deposition batch.',
      'Stabilize atmosphere (N₂ glovebox / purged tube / O₂ / ambient air) before heating.',
      'Heat at controlled ramp rate (°C/min) to target temperature and hold fixed dwell time.',
      'Control cooling path (slow controlled ramp vs. immediate quench onto room-temp metal block).'
    ],
    params: [
      { label: 'Target temperature (°C)', range: 'Low / Mid / High °C (e.g. 80 / 130 / 180 °C or 350 / 425 / 500 °C)', effect: 'crystallinity, grain growth & defect healing', fixed: 'heating ramp rate, dwell time, cooling rate & atmosphere' },
      { label: 'Heating / cooling ramp', range: '2 °C/min (slow) / 10 °C/min / Quench', effect: 'thermal-shock cracking vs. equilibrium packing', fixed: 'peak temperature, dwell time & atmosphere' },
      { label: 'Dwell time (min)', range: '5 min / 20 min / 60 min', effect: 'completion of phase conversion vs. degradation', fixed: 'target temperature, ramp rate & atmosphere' },
      { label: 'Atmosphere', range: 'Dry N₂ / Ambient Air / O₂ flow', effect: 'vacancy stoichiometry & oxidation stability', fixed: 'temperature, ramp rate & dwell time' }
    ]
  },
  {
    id: 'ta',
    re: /pump[\s-]*probe|\bta\b|transient absorption|ultrafast|fluence|polaron/i,
    name: 'Transient Absorption (Pump-Probe)',
    defaultSetup: 'UV-Vis / Pump-Probe',
    checkStep: 'Re-measure steady-state UV-Vis after scan on same spot to confirm zero photo-bleaching.',
    protocol: [
      'Measure steady-state absorption first to pick pump wavelength (target OD 0.3–0.7).',
      'Overlap pump & probe beams spatially and set magic-angle (54.7°) polarization.',
      'Record ΔT/T kinetics across delay window at low fluence first to stay in linear regime.',
      'Compare normalized kinetics across fluences to separate 1st-order decay from bimolecular annihilation.'
    ],
    params: [
      { label: 'Pump fluence (µJ/cm²)', range: '5 / 20 / 80 µJ/cm²', effect: 'linear monomolecular decay vs. exciton-exciton annihilation', fixed: 'pump wavelength, spot size, magic-angle polarization & N₂ purge' },
      { label: 'Pump wavelength (nm)', range: 'Band-edge vs. high-energy vibronic excitation', effect: 'hot-carrier cooling & initial exciton localization', fixed: 'absorbed photon density, polarization & sample spot' },
      { label: 'Sample environment', range: 'Vacuum/N₂ cell vs. ambient air', effect: 'triplet/polaron quenching by O₂ & photostability', fixed: 'pump fluence, wavelength & film batch' }
    ]
  },
  {
    id: 'uvpl',
    re: /uv-vis|uvvis|absorbance|absorption|\bpl\b|photolum|fluoresc|emission|vibronic/i,
    name: 'UV-Vis / PL Spectroscopy',
    defaultSetup: 'UV-Vis / Pump-Probe',
    checkStep: 'Subtract bare substrate / solvent blank and verify repeatability on 2 spots.',
    protocol: [
      'Record blank reference (clean bare substrate or pure solvent cuvette) across full wavelength window.',
      'Keep absorbance in linear detector range (OD 0.1–1.0; <0.1 OD for solution PL to avoid self-absorption).',
      'Mount sample at fixed angle and lock slit width & integration time across series.',
      'Extract peak λ_max, FWHM / vibronic peak ratio, and scattering baseline.'
    ],
    params: [
      { label: 'Concentration / thickness', range: 'Dilute / Mid / Dense (or 20 / 50 / 100 nm)', effect: 'inner-filter reabsorption & aggregate shoulder', fixed: 'excitation wavelength, slit width & solvent/substrate' },
      { label: 'Excitation wavelength (nm)', range: '3 excitation wavelengths across absorption band', effect: 'selective sub-population emission & Raman shift check', fixed: 'slit width, long-pass filter & sample position' },
      { label: 'Solvent / thermal history', range: 'As-cast vs. annealed (or good vs. marginal solvent)', effect: 'H-/J-aggregate vibronic ratio & Stokes shift', fixed: 'film thickness, slit width & integration time' }
    ]
  },
  {
    id: 'elec',
    re: /\biv\b|i-v|c-v|keithley|\blcr\b|leak|capacitance|dielectric|voltage|resistiv/i,
    name: 'Electrical I–V / Dielectric Sweep',
    defaultSetup: 'Keithley Sourcemeter',
    checkStep: 'Measure 3 separate pads per chip to distinguish intrinsic bulk transport from pinhole shorts.',
    protocol: [
      'Set current compliance and run open/short cable correction before contacting pads.',
      'Measure dark forward & reverse sweep (0 → +V → -V → 0) inside light-tight shield.',
      'Record pad area and thickness to normalize current density J (A/cm²) and permittivity k.',
      'Plot linear, semi-log, and √V / log-log axes to identify conduction mechanism.'
    ],
    params: [
      { label: 'Sweep rate & hold time', range: 'Slow (0.05 V/s) / Medium (0.5 V/s) / Fast (2 V/s)', effect: 'trap charging hysteresis & displacement current', fixed: 'max voltage, compliance, dark shield & temperature' },
      { label: 'Stage temperature (°C)', range: '25 °C / 65 °C / 105 °C', effect: 'thermal activation barrier (Arrhenius / Poole-Frenkel)', fixed: 'pad geometry, voltage window & sweep rate' },
      { label: 'Max bias / frequency', range: '±1 V / ±2 V / ±3 V (or 1 kHz – 1 MHz C–f)', effect: 'low-field ohmic vs. high-field trap emission & breakdown', fixed: 'compliance limit & probe contact pressure' }
    ]
  },
  {
    id: 'xrd',
    re: /\bxrd\b|diffract|giwaxs|crystal|phase|2theta/i,
    name: 'X-Ray Diffraction (XRD)',
    defaultSetup: 'Shared XRD',
    checkStep: 'Compare against bare substrate scan to separate film Bragg peaks from substrate background.',
    protocol: [
      'Calibrate sample height z and zero ω/2θ alignment so peak positions do not shift artificially.',
      'Choose 2θ angular window covering primary Bragg reflection + reference peak.',
      'Set step size (e.g. 0.02°) and counting time/step for clean peak FWHM.',
      'Extract 2θ peak center (d-spacing) and FWHM (Scherrer crystallite domain size).'
    ],
    params: [
      { label: 'Step size & dwell time', range: 'Fast scout (0.05°, 0.5 s) vs. High-res (0.015°, 2 s)', effect: 'signal-to-noise & FWHM accuracy', fixed: 'slit optics, tube power & sample alignment' },
      { label: 'Incidence angle ω (thin film)', range: '0.2° / 0.5° / θ–2θ symmetric', effect: 'surface vs. bulk penetration depth', fixed: '2θ range & step time' },
      { label: 'Annealing / prep history', range: 'As-deposited vs. annealed conditions', effect: 'amorphous halo → crystalline phase transition', fixed: 'scan geometry & film thickness' }
    ]
  }
];

export function buildBrainstormPlan(goal, paramIdx = 0, customParam = '', customSetup = '', instruments = DEFAULT_INSTRUMENTS) {
  const cleanGoal = (goal || '').trim() || 'Plan single-variable experiment';
  const shortTitle = cleanGoal.replace(/^(how\s+to\s+(do\s+)?|what\s+is\s+)/i, '').trim();
  const tidyTitle = ((shortTitle.charAt(0).toUpperCase() + shortTitle.slice(1)) || 'Experiment').slice(0, 46);

  const matched = TECHNIQUE_KB.find(t => t.re.test(cleanGoal));
  const profile = matched || {
    id: 'custom',
    name: tidyTitle,
    defaultSetup: inferSetupFromText(cleanGoal, instruments),
    checkStep: 'Verify repeatability on a duplicate sample + archive raw file.',
    protocol: [
      'Prepare blank / reference control using your standard baseline procedure.',
      'List all fixed conditions (substrate, concentration, ambient temperature, instrument settings).',
      'Change only 1 target parameter across 3 levels (Low / Mid / High) while keeping everything else fixed.',
      'Measure in bracketed order (Control → Run 1 → Run 2 → Run 3 → Control drift check).'
    ],
    params: [
      { label: 'Concentration / Dose', range: 'Low / Mid / High', effect: 'primary signal magnitude & saturation', fixed: 'temperature, time, substrate & instrument settings' },
      { label: 'Temperature (°C)', range: 'RT / Mid / Elevated °C', effect: 'kinetics, ordering & thermal activation', fixed: 'concentration, time & atmosphere' },
      { label: 'Speed / Rate / Time', range: 'Short / Standard / Long (or Low / Mid / High RPM)', effect: 'thickness, equilibration & drift', fixed: 'concentration, temperature & setup geometry' },
      { label: 'Solvent / Atmosphere', range: 'Condition A vs. B vs. C', effect: 'environment / drying / quenching', fixed: 'temperature, concentration & duration' }
    ]
  };

  const idx = Math.max(0, Math.min(profile.params.length - 1, Number(paramIdx) || 0));
  const cleanCustomP = String(customParam || '').trim();
  const chosenParam = cleanCustomP
    ? { label: cleanCustomP, range: 'Low / Baseline / High', effect: 'user-selected variable response', fixed: 'all other prep & measurement settings' }
    : profile.params[idx];

  const hasExactDefault = Array.isArray(instruments) && instruments.some(
    i => String(i.name || '').toLowerCase() === String(profile.defaultSetup || '').toLowerCase()
  );
  const setup1 =
    String(customSetup || '').trim() ||
    (hasExactDefault ? profile.defaultSetup : inferSetupFromText(`${cleanGoal} ${profile.defaultSetup}`, instruments));
  const steps = [
    `Fixed controls: Keep ${chosenParam.fixed} identical across all runs.`,
    `3-run sweep — ${chosenParam.label} (${chosenParam.range}) on ${setup1}: Measure effect on ${chosenParam.effect}.`,
    `Quality & repeatability check: ${profile.checkStep}`
  ];

  return {
    goal: cleanGoal,
    shortTitle: `${profile.id === 'custom' ? tidyTitle : profile.name} — ${chosenParam.label}`,
    profile,
    chosenParam,
    paramIdx: idx,
    setup1,
    steps
  };
}
