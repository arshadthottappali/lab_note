# Lab Note — Agent-First ELN MVP Plan

An electronic lab notebook (ELN) built for **small experimental labs** (2–20 researchers) working with shared setups and offline instruments.

> **Core Philosophy — Agent-First for Simplicity, Not for Jargon:**
> Traditional ELNs fail within three months because they force scientists into rigid forms, settings menus, and software bureaucracy. **Lab Note is agent-first for one reason: the agent absorbs the technical mess** (messy instrument headers, curve-fitting scripts, literature lookups, schedule adjustments, report formatting, and permission tables) so the human scientist experiences a calm, zero-jargon workspace as effortless as Apple Notes.
>
> Every action works **two ways**: **say it in plain English** to the Lab Agent, and **verify or adjust it visually** (click, check, or drag-and-connect)—with exact math, raw files, and verified paper citations tucked neatly underneath whenever anyone wants to check.

- **Pilot:** One pilot lab first, built as a general platform for any experimental lab.
- **Timeline:** 4 weeks.
- **Trust Rule:** The agent never guesses numbers, never invents citations, and never changes records or permissions silently—every action previews visually for 1-click human confirmation.

---

## 1. Core Product Decisions

| Topic | Decision |
|---|---|
| **Surface UX** | **Zero developer jargon on screen** (`Today's Note`, `Plan & Calendar`, `Daily & Custom Reports`, `Team & Access Map`); plain Markdown, checksums, and Python/SciPy scripts run invisibly under the hood (inspectable on click) |
| **Agent-First Interaction** | Persistent **"Ask Lab Agent"** plain-English bar + contextual 1-click chips paired with visual cards across the entire app |
| **Team & Access Setup** | **60-second solo start**; PIs onboard **PhDs, Postdocs, Technicians, and Outside Users** either by telling the Agent in plain English **or** via a **3-column Drag-and-Connect Visual Map** (`People ↔ Research Topics ↔ Instruments`) |
| **Offline Instrument Capture** | Printable QR sticker per setup, USB raw file drop (`.csv`, `.txt`, `.dat`, `.xlsx`), LCD screen photo OCR, or short voice/text note |
| **Analysis & Literature** | On-click deterministic Python/SciPy curve fitting + comparison against your own past runs **and** verified published papers (OpenAlex / Semantic Scholar DOIs + saved sample PDFs) |
| **Adaptive Planning** | Day-0 plain-English brainstorm → living schedule & setup bookings + **Pivot / Backup Plans** when runs fail (saving *"Why we changed plans"*) |
| **Daily & Custom Reports** | **Today's Summary + Tomorrow's Plan** (*Share* or *Not Today* opt-in + PI-requested updates), **Yesterday**, **Last Week**, or **Custom Dates**—with a **Cherry-Pick Checklist** & *"Tell Agent how to tailor"* bar |
| **AI Privacy** | On-click / user-triggered AI with zero training on customer data; drafts stay private to the experimenter until shared |

---

## 2. Effortless Onboarding, Roles & Visual Access Map

### Bottom-Up Adoption First
- Anyone (PhD, Postdoc, Technician, or PI) signs up with Email or Google and lands immediately in a working personal notebook in **under 60 seconds**—no IT ticket or mandatory admin setup wall.

### PI Onboarding: "Tell the Agent ⇄ Drag-and-Connect Visual Map"
Instead of complex enterprise role tables, creating and managing a lab uses a **3-Column Visual Board** synced with the Lab Agent:

```
[1. People & Roles]        ◄══════►  [2. Research Topics]   ◄══════►  [3. Lab Instruments]
 • Postdoc / PhD                      • Oxide Dielectrics              • Keithley Sourcemeter
 • Technician / Setup Mgr             • Polymer Spectroscopy           • Keysight LCR Meter
 • Lab Manager / Co-PI                • Resistive Memory               • Shared XRD (Open to Guests)
 • Outside Booker
```

1. **Tell the Agent in Plain English:**
   The PI types (or speaks): *"Add Ambika as a PhD on Polymer Spectroscopy with UV-Vis and Shared XRD access, and add Katerina as Technician managing the Keithley and LCR."*
2. **Visual Verification & Drag-and-Connect Editing:**
   The Agent draws the proposed connection wires on the visual map. The PI sees every rule at a glance, **drags (or clicks) between cards** to connect or disconnect access anytime, and clicks **Confirm & Send Invite**.

| Role / Connection | Plain-English Access Rule |
|---|---|
| **PI / Lab Manager** | Full lab map control, setup registry, request team updates, view shared topic entries & approved member reports |
| **Postdoc / PhD (`Works on Topic` + `Can Book`)** | Own working notes private by default; sees shared notes on connected topics; books & uploads data on connected instruments |
| **Technician / Setup Manager (`Manages Setup`)** | Controls setup status (`Available` / `Maintenance`), prints QR stickers, approves outside slot requests, sees *"Booked · Data Pending"* logs—**never** sees private experimental notes |
| **Outside User (`Booking Only`)** | Books approved shared instruments only; their experimental data stays isolated in their own notebook |

---

## 3. Four Everyday Workspace Views (Powered by the Lab Agent)

### 3.1 `Today's Note` — Capture, Plot & 4 Co-Researcher Agent Actions
- **Clean Apple-Notes-Style Editor:** Write naturally without learning syntax (stored cleanly as portable Markdown + `[[links]]` behind the scenes, with Obsidian `.md` drag-and-drop import).
- **Zero-Config Offline Instrument Drop:**
  - Drop any messy file from a USB stick **or** scan the instrument's **QR sticker** on a phone to snap a photo of the screen + a 10-second voice note.
  - The Ingestion Agent strips vendor headers, tags key conditions (`450 °C`, `2 °C/min`, `Keithley`), matches your active booking (`Data pending → Logged`), locks an unaltered backup copy (SHA-256 verified), and draws an interactive plot.
- **4 On-Click Co-Researcher Agent Buttons** *(backed by sandboxed Python/SciPy + verified DOIs)*:
  1. **Suggest Best Fit:** Recommends the right physical curve model (linear, exponential, Gaussian/Lorentzian, Arrhenius, Poole-Frenkel/I-V, RC/LCR, or custom equation) and explains why in plain language.
  2. **Explain Result & Past Runs:** Flags anomalies, fit quality, and how today's measurement compares with earlier runs on that sample or instrument.
  3. **Compare with Papers:** Benchmarks your fitted values side-by-side against saved sample PDFs and published ranges from **OpenAlex / Semantic Scholar / CrossRef / arXiv** (real clickable DOIs).
  4. **Advise Next Experiment:** Suggests the next diagnostic or confirmatory step and adds it to your calendar in 1 click.
  - *(Optional **"Verify exact equation & raw readings"** link expands the executed Python/SciPy script and checksum for full scientific transparency.)*

### 3.2 `Plan & Calendar` — Brainstorming, Bookings & Backup Pivots
- **Day-0 Brainstorming:** Tell the Agent what you want to investigate; grounded in saved sample papers and your lab's instruments, it drafts a realistic step-by-step schedule linked to instrument booking slots (with double-booking prevention).
- **Adapt When Things Go Wrong:**
  - **Extend / Push Schedule:** Shift delayed steps in 1 click when an instrument is under maintenance or a run needs repeating.
  - **Pivot / Diversion Plans:** Click *"Didn't work — suggest backup plans"* on any failed or surprising run. The Agent proposes **2–3 concrete pivot branches** and saves a simple **"Why we changed plans"** history for future papers and theses.

### 3.3 `Daily & Custom Reports` — Cherry-Picked Summaries
- **Both Daily Sharing Flows Built In:**
  - **End-of-Day Draft:** Drafts **Today's Summary + Tomorrow's Plan**; researcher reviews, edits, and clicks **Share with PI** or **Not Today (Keep Private)**.
  - **PI-Requested Update:** PI can request a quick update anytime; the member gets an auto-drafted card to review and approve before sending.
- **Any Custom Window + Cherry-Pick Control:**
  - Switch between **Today + Tomorrow's Plan**, **Yesterday**, **Last Week**, or **Custom Dates**.
  - **Interactive Checklist:** Uncheck noisy probe-calibration or scratch runs so only real findings go into group meetings or PI updates.
  - **Tailor via Agent:** Type *"Make it 3 short bullets"* or export cleanly to **PDF / Markdown**.

### 3.4 Storage, Search & Open Portability
- Plain-English + parameter search across notes, auto-detected tags, samples, and instruments (*"Show HfO2 runs above 400 °C with low leakage"*).
- Cloud database (PostgreSQL) + immutable raw file storage, 1-click full lab export, optional **Google Drive (`drive.file`)** connection for large raw files to keep MVP hosting free, and an optional `/api/mcp` connector for power users.

---

## 4. Four-Week Build Schedule

| Week | Build Focus | Done When ("Aha!" Milestone) |
|---|---|---|
| **Week 1** | **Calm Core UI, Auth, QR Setups & Visual Access Map:** Sign-in (Email + Google), 60-second solo notebook, Setup Cards + printable QR stickers, and PI **Agent + Drag-and-Connect Team Map** (`People ↔ Topics ↔ Instruments`). | A PI types one sentence (or drags wires) to add a PhD and Technician, prints a setup QR sticker, and logs a backed-up raw instrument file on a phone. |
| **Week 2** | **Zero-Config File/Photo Ingestion & Sandboxed SciPy Fits:** Automatic vendor-header cleaning, LCD photo OCR, voice/text condition tagging, interactive plotting, and **Suggest Fit** + **Explain Result & Past Runs** (with collapsible *"Verify math"* drawer). | Three totally different unformatted raw files/screen photos are dropped with zero setup—cleanly plotted and fitted via real SciPy with plain-English takeaways. |
| **Week 3** | **Paper Benchmarking + Adaptive Plan, Bookings & Pivot Engine:** Sample saved-paper shelf + OpenAlex/Semantic Scholar **Compare with Papers** table; **Advise Next Experiment**; unified schedule & setup booking calendar + **Pivot Plans** when runs fail. | Measured parameters are compared side-by-side against real DOIs, and a failed run pivots into a new calendar branch in 1 click without losing history. |
| **Week 4** | **Daily & Custom Cherry-Picked Reports, Search & Live Pilot:** **Today + Tomorrow's Plan** (*Share / Not Today* + PI update requests), **Yesterday / Last Week / Custom** cherry-picked report builder, natural search, Google Drive large-file backup, and 1-week lab pilot. | Pilot lab members use Lab Note daily for a week without a single tutorial and share cherry-picked daily/weekly updates in under 30 seconds. |

---

## 5. Technology Stack (Rigorous Under the Hood, Invisible to Users)

- **Web & Mobile QR App:** Next.js (App Router, TypeScript, Tailwind CSS) + interactive SVG/Canvas plots & 3-column Drag-and-Connect Visual Map
- **Database, Auth & Files:** Supabase (PostgreSQL `JSONB` + `pgvector`, Email + Google Auth, immutable raw file storage + optional Google Drive `drive.file`)
- **Deterministic Scientific Math:** Sandboxed Python runner (`scipy`, `numpy`, `pandas`, `lmfit`)
- **Agent Layer & Vision OCR:** Claude API (structured tool-use, multimodal instrument photo/note parsing, zero-training data policy)
- **Literature Grounding:** OpenAlex, Semantic Scholar, CrossRef, and arXiv APIs + sample PDF parser
- **Hosting:** Vercel + lightweight Python compute service

---

## 6. Version 2 Roadmap (Post-MVP)

- **Department & Graduating-Student Handover:** Department Head utilization rollups, expiring safety/training certificate files, and 1-click alumni handover archiving.
- **Privacy-Preserving Setup Health Drift:** Alerts Technicians when an instrument's baseline noise/calibration drifts across bookings without exposing private sample notes.
- **Multi-Model AI Roundtable:** Multiple models debate an unexpected experimental anomaly before proposing a pivot.
- **Automated Offline Instrument Bridges:** Watched local network folder, offline PC sync agent, Raspberry Pi USB-to-Wi-Fi bridge, and direct REST API for custom acquisition scripts.
- **Ecosystem & Self-Hosting:** Chemical/sample inventory, Notion/Obsidian sync plugins, RO-Crate export, and Docker self-hosting for restricted institutes.

---

## 7. Needed to Start Building

- GitHub repo (`arshadthottappali/lab_note`) & live UX prototype (`https://arshadthottappali.github.io/lab_note/`) — *ready*
- Supabase project (free tier) + Anthropic Claude API key
- 2–3 real raw instrument files/photos + 1–2 reference papers from the pilot lab to validate zero-config fitting and paper benchmarking
