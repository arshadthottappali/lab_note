# Lab Note — "Co-Researcher" Agentic ELN MVP Plan

An electronic lab notebook (ELN) with a **verifiable agentic co-researcher layer** built for **small experimental labs** (2–20 researchers) working with shared setups and offline instruments.

Most ELNs fail within three months because they act as rigid, manual filing cabinets while actual thinking, plotting, literature checking, and re-planning happen elsewhere. **Lab Note** keeps the base notebook as fast and lock-in-free as Markdown/Obsidian, while an **agentic layer** handles the five hardest parts of daily experimental science:
1. **Brainstorming & adaptive scheduling** (with pivot/diversion branches when runs fail),
2. **Zero-friction capture from offline instruments** (QR sticker, messy raw files, screen photos, voice notes),
3. **Deterministic Python/SciPy curve fitting** (inspectable code, zero hallucinated numbers),
4. **Sample-grounded literature benchmarking** (comparing your measured values against verified DOIs and attached papers), and
5. **Custom-range, cherry-picked report generation** (yesterday, last week, or any custom range—selecting exactly what to include).

- **Pilot:** One pilot lab first, designed as a general platform for any experimental lab.
- **Timeline:** 4 weeks.
- **Core Principle:** Dead-simple Markdown record + human-approved, verifiable scientific agents (every number traces to executable Python + raw SHA-256 file; every citation traces to a real DOI or uploaded PDF).

---

## 1. Core Decisions

| Topic | Decision |
|---|---|
| **First users** | One pilot lab; schema-less `JSONB` parameter extraction works for any experimental discipline |
| **Notebook format** | Plain Markdown (`[[wikilinks]]`, LaTeX `$...$`, tables, embedded live plot/fit cards) + Obsidian `.md` import |
| **Setups & schemas** | Lightweight Setup Cards + printable QR stickers; agent auto-discovers fields from uploaded files (editable by Admin) |
| **Data capture** | Offline-instrument friendly: USB drop, QR phone scan, LCD screen photo OCR, or short voice/text note |
| **Research planning** | Day-0 AI brainstorm → Living Research Calendar linked to setup slots + **Pivot / Diversion Branches** when experiments go wrong |
| **Analysis** | Sandboxed Python/SciPy deterministic curve fitting + cross-run anomaly check against prior lab entries |
| **Literature benchmark** | Side-by-side comparison of sample + fitted results against **OpenAlex / Semantic Scholar / CrossRef / arXiv** + user-attached PDFs |
| **Reporting** | **Yesterday / Last Week / Custom Range** report builder with an interactive **Cherry-Pick Checklist** before generating or sharing |
| **AI trust & privacy** | Agents never silently mutate records; provider configured for zero training on user data; all outputs require 1-click scientist approval |
| **Open AI access** | Built-in **Model Context Protocol (`/api/mcp`)** server so users can query their notebook from Claude, Cursor, or VS Code |
| **Login & Hosting** | Email/password + Google OAuth; cloud-hosted (free-tier friendly) |

---

## 2. Roles, Permissions & Data Ownership

To keep Week 1–4 adoption frictionless while protecting lab governance, the MVP starts with a clean role model (expanding to granular Setup Managers and formal certificates in V1.1/V2):

```
Lab Admin / PI (lab owner)
 ├── Members         → full experiments, planning, fitting, setup booking, selective sharing
 └── Outside Bookers → (optional share link) book shared setups only; data stays in their own workspace
```

| Role | Assigned by | Can do |
|---|---|---|
| **Lab Admin (PI / Lab Manager)** | Creator of the lab (can promote co-admins) | Manage lab settings, invite/approve members, register & maintain setups, print QR labels, request member updates, view shared lab entries |
| **Member** | Invite link or approved join request | Plan campaigns, book setups, capture data, run SciPy fits & literature benchmarks, generate custom reports, control entry sharing |
| **Outside User** | Approved by Lab Admin on a shared setup | Book a shared setup and see setup status/calendar; their experimental data stays private in their own notebook |

### Joining & Data Ownership Rules
- **Personal mode works immediately:** Anyone can sign up and use a personal notebook before creating or joining a lab.
- **Controlled lab entry:** Join via expiring invite link or join request (no lab data visible until approved; all membership events logged).
- **Scientist-first privacy:**
  - The experimenter always owns and accesses their entries (`Private` by default, or `Shared with Lab`).
  - Setup usage logs show *who booked when* (and whether booking data is still pending), **never** private experimental content of outside users or unshared drafts.
  - PI updates are **always human-reviewed and cherry-picked** by the member before sending.

---

## 3. Closed-Loop "Co-Researcher" Workflow & MVP Features

```
[1. Brainstorm & Adaptive Calendar] ──► [2. QR / Multimodal Instrument Capture]
         ▲                                                │
         │ (Extend timeline or                            ▼
         │  fork Pivot Branches)            [3. Sandboxed SciPy Fit & Past-Run Diff]
         │                                                │
[4. Sample Literature Benchmark] ◄────────────────────────┘
         │
         ▼
[5. Custom-Range Cherry-Picked Report]
```

### 3.1 Accounts, Labs & Sample Registry (`[[Samples]]`)
- Sign up (Email/password or Google), create/join a lab, or work solo.
- **`[[Sample]]` Cards:** Material/system name, composition, synthesis/preparation conditions, parent sample lineage (e.g. `Sample-B3` derived from `Sample-B`), and a **Sample Reference Shelf** (attach key reference PDFs or DOIs once, automatically used across all runs on that sample).

### 3.2 Setup Registry & Printable QR Stickers
- Register an experimental setup: name, instrument type, location, status (`Available`, `Maintenance`, `Out of Order`), visibility (`Lab Only` or `Shared`), and optional default fields/units.
- **Zero-configuration field discovery:** Members are never blocked waiting for someone to design a form—the Ingestion Agent auto-extracts instrument parameters from the first uploaded file and proposes reusable setup fields.
- **Printable QR Label:** Generates a ready-to-print sticker per setup. Scanning with a phone camera opens the user's active booking/entry for that setup (or the setup booking/status page if none is active).

### 3.3 Day-0 Brainstorming, Living Calendar & Pivot Engine ("Thinking Like a Researcher")
Linear to-do lists fail in real labs because experiments hit unexpected physics or equipment downtime.
- **Day-0 Campaign Brainstorm:** Describe a research goal and target sample. Grounded in your lab's setups and published literature, the **Planner Agent** helps brainstorm hypotheses, control checks, and parameter sweeps, turning them into a phased **Experiment Tree**.
- **Unified Research & Setup Calendar:** Maps planned experiment steps onto an editable calendar and links instrument steps directly to setup booking slots (with double-booking prevention).
- **Dynamic Re-Planning & Pivot Branches (when things go wrong):**
  - **Extend or Shift:** If a run needs repeats or an instrument goes under maintenance, drag or ask the agent to extend a step—dependent calendar steps and bookings shift cleanly for confirmation.
  - **Diversion & Pivot Proposals:** When a measurement fails or produces an unexpected result, click **Pivot / Troubleshoot**. The agent cross-checks the anomaly against past runs and literature to propose **2–3 concrete Pivot Branches** (e.g., *Branch A: Quick diagnostic contact/thickness check*, *Branch B: Adjusted parameter window*, *Branch C: Side-investigation of an unexpected phenomenon*).
  - **Pivot Lineage:** Old branches are never lost; they remain linked as `Tried → Pivoted (Reason)` so the full scientific reasoning is preserved for papers and theses.

### 3.4 Markdown Notebook & Offline Instrument Capture
- **Markdown-Native Editor:** Fast plain-text Markdown with `[[wikilinks]]` + backlinks (between entries, samples, setups, and plans), LaTeX math (`$...$`), tables, checklists, templates, and drag-and-drop **Obsidian `.md` import**.
- **Multimodal Offline-Instrument Dropzone:** Because most lab rigs are offline or IT-locked:
  - Drop any raw `.csv`, `.txt`, `.dat`, `.tsv`, or `.xlsx` file (via USB or computer) **or** scan the setup's QR code on a phone to snap an **instrument LCD screen / printout photo** + optional **15-second voice/text note**.
  - **Universal Ingestion Agent:** Automatically strips messy 30-line vendor headers, detects columns and physical units, OCRs screen photos, extracts structured searchable parameters into `JSONB`, and prepares a clean draft entry for 1-click review.
- **Booking → Entry → Data Follow-Up:**
  - Every booking auto-creates or links an entry (`Data pending` until resolved) and auto-matches uploaded files by user, setup, and timestamp.
  - At booking end, prompts the user to drop data, snap via QR, or mark *"No data (with reason)"*.
- **Immutable Raw Data:** Original raw files are locked with a **SHA-256 checksum**; all cleaning and fitting run on copies.

### 3.5 Verifiable SciPy Analysis & Sample Literature Benchmarking
- **Interactive Plotting & Deterministic Curve Fitting:**
  - Preview tabular columns, plot interactively (zoom, log/linear axes, multi-trace overlays).
  - **Sandboxed Python / SciPy Agent:** Supports standard models (linear, polynomial, exponential, power law, Gaussian/Lorentzian peaks, Arrhenius, diode/I-V, RC/LCR) **plus** agent-written custom physical equations executed in a real Python/SciPy sandbox.
  - Outputs exact fit parameters $\pm$ standard errors, $R^2$, residual plots, and the **inspectable Python script** (zero LLM math hallucination).
- **Cross-Run Lab Memory Diff:** Automatically compares extracted values against prior runs on the same `[[Sample]]` or `[[Setup]]` to flag drift, outliers, or contact/calibration issues.
- **Sample-Aware Literature Benchmarking Agent:**
  - Queries **OpenAlex, Semantic Scholar, CrossRef, and arXiv APIs** alongside PDFs/DOIs on the sample's Reference Shelf.
  - Produces a **Measured vs. Literature Comparison Card**: your fitted values side-by-side with published literature ranges, experimental conditions, **verified clickable DOIs**, and physical hypotheses explaining agreement or deviation.

### 3.6 Custom-Range & Cherry-Picked Report Generator
Replaces rigid daily-only summaries with full scientist control for 1-on-1s, weekly group meetings, and thesis logs:
- **Flexible Time & Scope Windows:** 1-click presets for **Yesterday**, **Today**, **Last Week (7 days)**, **Last Month**, or any **Custom Date / Project / Sample Range**.
- **Interactive "Cherry-Pick" Inclusion Selector:** Before generating, presents a checklist of all entries, plots, fit tables, literature comparisons, failed runs, and active calendar pivots in that window. The researcher **checks exactly what to include** (and excludes noisy scratch/calibration runs).
- **Editable Draft & Export:** Generates a clean, structured report (Goals → Key Results & Plots → Literature Context → Blockers/Pivots → Updated Plan) that the user can edit, export to **Markdown / PDF**, or share 1-click with the PI (also supports PI-requested updates with member approval).

### 3.7 Hybrid Search & Open MCP Server
- **Scientist-Grade Search:** Combine full-text/semantic search with structured parameter filters across runs (e.g., *"Find all `[[MgO]]` entries where `annealing_temp >= 400` and `R2 > 0.98`"*).
- **Built-in `/api/mcp` Endpoint:** Authenticated Model Context Protocol server allowing researchers to query experiments, compare sample lineages, and draft plans directly from external AI tools (Claude Desktop, Cursor, VS Code).

### 3.8 Cloud Storage & Free-Tier Sustainability
- Entries, Markdown notes, experiment trees, extracted `JSONB` parameters, embeddings (`pgvector`), bookings, and fit outputs live in **managed PostgreSQL**.
- Raw data files, images, and reference PDFs live in **S3-compatible cloud object storage** with SHA-256 verification and full lab export (Markdown + CSV + JSON manifest) at any time.
- **Optional Google Drive Backup / Large-File Link:** Narrow `drive.file` OAuth scope or external institute-storage link + checksum for multi-GB imaging/video datasets so MVP hosting remains near-zero cost.

---

## 4. Four-Week Build Schedule

| Week | Build Focus | Done When ("Aha!" Milestone) |
|---|---|---|
| **Week 1** | **Foundation, Samples, QR Setups & Markdown Core:** Project setup, Auth (Email + Google), Labs (`Admin`/`Member`), `[[Samples]]` with PDF/DOI Reference Shelf, Setup Cards + printable QR stickers, Markdown editor (`[[wikilinks]]`, KaTeX, Obsidian `.md` drop), immutable SHA-256 raw file upload. | A lab is created, a QR sticker is scanned on a phone, and a raw instrument file + reference paper are logged to a `[[Sample]]` entry with checksum verification. |
| **Week 2** | **Agentic Universal Ingestion & Verifiable SciPy Fitting:** Multimodal Ingest Agent (messy CSV/TXT/XLSX headers, LCD screen photo OCR, voice/text note → `JSONB` fields), Sandboxed Python/SciPy curve-fitting engine, interactive plots + residuals, past-run anomaly comparison. | Three totally different unformatted raw instrument files/photos are dropped with zero pre-configuration—the agent parses them, executes real SciPy fits with inspectable Python code, and flags anomalies vs. prior runs. |
| **Week 3** | **Literature Benchmark + Adaptive Brainstorm, Calendar & Pivot Engine:** OpenAlex / Semantic Scholar / CrossRef + PDF Literature Benchmark Agent; Day-0 Brainstorm → Experiment Tree → Unified Research & Setup Booking Calendar (with "Data pending" follow-up) + **Pivot / Diversion Branch** re-planner. | Fitted sample results are benchmarked side-by-side against verified DOIs; when a run fails, the agent proposes 3 pivot branches and shifts/forks the research calendar in 1 click. |
| **Week 4** | **Cherry-Picked Custom Reports, Hybrid Search, MCP & Pilot:** **Yesterday / Last Week / Custom-Range Report Builder** with interactive inclusion checklist (Markdown/PDF export + PI share), hybrid parameter + `pgvector` search, `/api/mcp` server, polish, and live pilot rollout. | Pilot lab members run real experiments for a week and generate a cherry-picked weekly group-meeting report (plots, literature table, and pivoted next-week schedule) in under 30 seconds. |

---

## 5. Concrete Technology Stack

- **Web App (Desktop, Tablet & Mobile QR):** Next.js (App Router, TypeScript, Tailwind CSS, `shadcn/ui`)
- **Scientific Plots & Visual Trees:** `Plotly.js` (zoomable data + residual subplots) + `FullCalendar` / `React Flow` (adaptive schedule & branching pivot tree)
- **Editor:** Markdown + `[[wikilinks]]` + `KaTeX` (Obsidian-compatible plain Markdown source)
- **Database & Auth:** Supabase (Managed PostgreSQL with `JSONB` + `pgvector`, Email + Google Auth, S3-compatible Raw Storage)
- **Deterministic Scientific Compute:** Sandboxed Python runner (`FastAPI` microservice with `scipy`, `numpy`, `pandas`, `lmfit`, or `Pyodide` WebAssembly SciPy)
- **Agent Orchestration & Vision OCR:** Claude API (structured tool use, multimodal screen/note extraction, zero-data-retention / no-training API policy)
- **Scientific Literature Grounding:** OpenAlex API, Semantic Scholar API, CrossRef API, arXiv API + `pypdf` / PDF table & text chunking
- **Interoperability:** Model Context Protocol (`/api/mcp`) + 1-click full Markdown/JSON/CSV zip export
- **Hosting:** Vercel (web app) + lightweight Python runner (Modal / Railway / Fly.io or WASM)

---

## 6. Version 2 Roadmap (Post-MVP)

- **Granular Governance:** Full 5-tier hierarchy (`PI`, `Lab Manager`, `Setup Manager`, `Member`, `Outside User`) with expiring training certificate files and institute Super Admin.
- **Privacy-Preserving Instrument Health Agent:** Detects baseline calibration/noise drift across shared setup users without exposing private sample notes to Setup Managers.
- **Multi-Model AI Roundtable:** Multiple frontier models critique an experimental anomaly or pivot plan and synthesize a debated recommendation.
- **Automated Offline-to-Cloud Hardware Bridges:**
  - *Watched network folder uploader*,
  - *Offline sync agent* on instrument PCs,
  - *Raspberry Pi USB/Ethernet bridge* next to air-gapped instruments,
  - *Direct REST API* for custom LabVIEW/Python acquisition scripts (e.g., homemade LCR/I-V apps).
- **Expanded Storage & Sync:** Automatic `<10 MB` hybrid Google Shared Drive / OneDrive / Dropbox router, Notion API two-way sync, Obsidian community plugin, Evernote `.enex` import, and RO-Crate academic archiving.
- **Lab Operations:** Fair-use booking quotas/waitlists, chemical & consumable inventory with hazard tracking, and Docker self-hosted deployment for restricted institutes.

---

## 7. Needed to Start Building

- GitHub repository (`arshadthottappali/lab_note`) — *ready*
- Supabase project (free tier) + Anthropic Claude API key
- 2–3 real raw data files from your pilot setups (e.g., LCR sweep, I-V curve, spectroscopy CSV/TXT, or an instrument screen photo) + 1–2 reference papers (DOI/PDF) to validate ingestion, SciPy fitting, and literature benchmarking end-to-end
