# Lab Notebook (Working Title)

Calm, researcher-first **Electronic Lab Notebook (ELN)** — as approachable as Apple Notes, connected across projects like Obsidian, and purpose-built for wet-bench, thin-film, electrical, and transient spectroscopy workflows.

- **Live Static Colleague Prototype (GitHub Pages `/docs`):** <https://arshadthottappali.github.io/lab_note/>
- **Full-Stack Next.js App Router Build:** Persistent notes, SHA-256 immutable raw-file backup, 6-model physical curve fitting, isolated & Obsidian-linked `🧠 Project Brains` with live OpenAlex DOI lookup, 100% user-owned BYOK Co-Researcher AI, interactive Calendar Device & Slot Picker, and mobile Bench QR Sticker capture (`/qr/[instrumentId]`).
- **Editorial Design System ([`DESIGN.md`](DESIGN.md)):** Synthesized from [`voltagent/awesome-design-md`](https://github.com/voltagent/awesome-design-md) (Anthropic × Perplexity × Claude × v0) — archival ivory `#faf9f5` & oat `#f5f4ed` in daylight, zero-glare warm obsidian `#141413` for dark optics/laser rooms, `Newsreader` editorial serif titles + `Inter` UI + `JetBrains Mono` tabular equations, and a floating `20px` Co-Researcher prompt capsule.

---

## Core Architecture & Features

1. **Four Calm Role-Scoped Home Screens**
   - **Researcher (`Notes | Graph | Calendar`):** Private-by-default bench notes, multi-project folders (`+ Project`), isolated `🧠 Project Brains` with opt-in `[[wiki-links]]` & symmetric Cross-Brain synthesis, portable Obsidian `.md` export, and interactive equipment booking (never auto-hardcodes devices or slots).
   - **PI / Group Leader (`Updates | Team Map`):** Opt-in 3-line researcher milestones, targeted non-spam check-in requests, and a visual 3-column drag-and-connect access map (`People → Project Topics → Setups`).
   - **Lab Manager:** Instrument online/maintenance status and printable SVG **Bench QR Stickers** (`/qr/[instrumentId]`) with zero access to private researcher notes.
   - **Outside Guest:** Strictly scoped booking portal showing only setups wired to the guest on the PI Team Map.

2. **Immutable SHA-256 Raw Data Ingestion & 6-Model Physical Curve Fitting (`/api/ingest`, `/api/fit`)**
   - Strips vendor headers from `.csv`, `.txt`, `.xy`, `.dat`, `.tsv` files, archives an immutable read-only SHA-256 raw copy in `./data/raw_files/`, and ranks 6 physical models by $R^2$:
     - Poole–Frenkel Trap Conduction ($\ln(|I|/|V|)$ vs. $\sqrt{|V|}$)
     - Exponential Decay Lifetime $\tau$ ($Y = A e^{-X/\tau} + Y_0$, TA / TRPL)
     - Gaussian Peak Center & FWHM (UV-Vis, PL, XRD Bragg peaks)
     - Power-Law / Space-Charge-Limited Current ($Y \propto X^n$)
     - Semi-Log / Arrhenius ($\ln|Y|$ vs. $X$)
     - Linear Least-Squares ($Y = mX + b$)

3. **100% User-Owned BYOK Co-Researcher AI + Built-In Technique KB**
   - **No shared server API key:** Every user gets a direct 1-click button (**`🔑 Click here to create free Gemini API key (Google AI Studio) ↗`** → <https://aistudio.google.com/app/apikey>) to generate a free key in a fresh project and store it strictly in their own browser's `localStorage` (never saved on the server or shared across users).
   - Works 100% offline out of the box via the built-in `TECHNIQUE_KB` (Spin Casting, Drop Casting, Thermal Annealing, Transient Absorption Pump-Probe, UV-Vis/PL, Electrical I–V/LCR, XRD) with clickable tunable parameter sweeps and zero unasked assumptions.

4. **Real Literature Lookup (`/api/papers`)**
   - Queries the live [OpenAlex Works API](https://api.openalex.org/works) for real authors, journals, years, and DOIs, with curated domain fallback.

---

## Quickstart (Local Development)

```bash
npm install
npm run dev
```

### Production & Database Options
- **Zero-Config Persistence (Default):** Atomic JSON state in `./data/workspace.json` + immutable SHA-256 raw measurements in `./data/raw_files/` (falls back automatically to `/tmp/lab_note_data` on serverless read-only filesystems).
- **Supabase PostgreSQL + Row-Level Security (Production Multi-User):** Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor to enforce row-level privacy (`private_note = true` visible only to `author_id`; Outside Guests restricted strictly to PI-wired instruments).
- **GitHub Pages Prototype:** `/docs/index.html` and `/docs/MVP_PLAN.md` stay live alongside full-stack deployments (e.g. Vercel).
