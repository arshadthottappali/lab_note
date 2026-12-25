# Lab Notebook — Agent-First ELN MVP Plan

*(Working title: **Lab Notebook** — final conflict-free brand name to be locked in after pilot validation.)*

An electronic lab notebook (ELN) built for **small experimental labs** (2–20 researchers) working with shared setups and offline instruments—starting with **Experimental Materials, Spectroscopy/Photonics & Device Labs** (sweep files, UV-Vis/TA spectra, I-V/C-V curves, XRD, annealing setups) and expanding to all experimental labs.

> **Core Philosophy — Familiar Muscle-Memory UX, Agent Under the Hood:**
> Traditional ELNs fail within three months because they overwhelm scientists with rigid forms, nested cards, and software bureaucracy ("builder thinking" instead of "user thinking"). **Lab Notebook looks and feels like tools researchers already know without a manual**—an **Apple-Notes-style sheet** for daily experiments, a **Google-Calendar-style 5-day grid** for instrument bookings and backup plans, and a **single WhatsApp/ChatGPT-style Agent dock** at the bottom of every view.
>
> Every screen has **1 slim 48px top bar + 1 clean canvas + 1 unified bottom Agent dock**. The Agent absorbs the technical mess (messy vendor headers, curve-fitting scripts, literature lookups, schedule shifts, report formatting, and permission wiring) while keeping exact math, immutable raw files, and verified paper DOIs one click underneath.

- **Beachhead Pilot:** 1 experimental spectroscopy / materials / device lab first, architected for any experimental lab.
- **Timeline:** 4 weeks.
- **Trust Rule:** The Agent never guesses numbers, never invents citations, and never shares notes or changes permissions silently—every action previews visually for 1-click human confirmation.

---

## 1. Core Product Decisions

| Topic | Decision |
|---|---|
| **Familiar Zero-Jargon UX** | Built on everyday muscle memory (**Apple Notes** chronological sidebar + clean page with inline figures, **Google Calendar** 5-day week grid, **1 unified bottom Agent dock**). Zero developer jargon (`JSONB`, `SHA-256`, `SciPy`, `MCP`) on the main surface |
| **4 Role-Tailored Home Screens** | Login routes each person directly to the **one uncluttered home screen** for their job (**Researcher**, **PI**, **Lab Manager / Technician**, **Outside Guest**)—no clutter from other roles' tools |
| **Tailored Bottom Agent Dock** | Every tab of every role has **one bottom Agent dock** with 3–4 role-and-tab-specific 1-click task chips + plain-English input; answers unfold right above the dock only when asked |
| **Team & Access Setup** | **60-second solo start**; PIs onboard **PhDs, Postdocs, Technicians, and Outside Guests** either by telling the Agent in plain English **or** via the **3-column Drag-and-Connect Visual Map** (`People ↔ Research Topics ↔ Instruments`) |
| **Offline Instrument Capture** | `+` button in the Note dock (or printable bench **QR sticker** on a phone): USB raw file drop (`.csv`, `.txt`, `.dat`, `.xlsx`), LCD screen photo OCR, or short voice/text note |
| **Analysis & Literature** | On-click deterministic Python/SciPy curve fitting + comparison against your own past runs **and** verified published papers (OpenAlex / Semantic Scholar / CrossRef / arXiv DOIs + saved lab PDFs) |
| **Adaptive Calendar & Pivots** | Plain-English weekly brainstorm → 5-day setup booking grid + **3 Backup Pivot Plans** directly inside the calendar when a run fails (saving *"Why we changed plans"*) |
| **Project Brains + Obsidian Graph** | Each sidebar project folder (`+ Project`) gets its own **`🧠 Project Brain`** (1-line goal + benchmark papers + auto-learned setups), isolated by default so two projects don't mix noise—with opt-in **`[[wiki-links]]`**, **two-way backlinks**, and an interactive **Obsidian-style `Graph` view** to connect notes, setups, and Project Brains across projects |
| **Opt-In & Targeted Updates** | Researcher controls **Send Update** (`Today + Tomorrow`, `Yesterday`, `Last Week`, `Custom Dates` with a **Cherry-Pick Checklist** and **Not Today** privacy option). PI **Ask Update** targets **1 specific researcher or 1 specific topic**—never spamming technicians, guests, or the whole lab |
| **AI Privacy** | User-triggered AI with zero training on lab data; working notes stay private to the experimenter until explicitly shared |

---

## 2. Four Role-Tailored Home Screens ( & What the Agent Does on Each )

In production, signing in opens **only** the home screen matching that person's role (previewable anytime in the live prototype via the top-left `Role` switcher, plus a visible `Sample Lab | Start Empty` switch):

| User Role | Default Home Screen | Top Bar Controls | Unified Bottom Agent Dock Tasks |
|---|---|---|---|
| **1. Researcher** *(PhD / Postdoc)* | **Today's Note** *(Apple-Notes folders + clean page + Obsidian `[[links]]`)* | `Notes \| Graph \| Calendar` toggle · **`Send Update`** *(cherry-picked opt-in summary or `Not Today`)* | **Notes tab:** *Blank note:* `💡 Brainstorm & Plan` · `↻ Repeat Last Run` · `🧪 Sample Prep` · `🔧 Setup Check` · `📄 Add File` / *With data:* `Suggest Fit` · `Compare Past Notes` · `Compare Papers` · `Next Step`<br>**Graph tab:** `Find Cross-Project Bridges` · `Link Related Notes` · `Cross-Brain Hypothesis`<br>**Calendar tab:** `Brainstorm Week` · `Find Open Slot` · `3 Backup Plans` · `Shift +1 Day` |
| **2. PI** *(Group Leader)* | **Group Updates Feed** *(approved member updates + pending requests)* | `Updates \| Team Map` toggle · **`Ask Update`** *(targeted to **1 person** or **1 topic**)* | **Updates tab:** `Meeting Brief` · `Grant Paragraph` · `Bottlenecks` *(+ plain-English `"Ask Yadu..."` routing)*<br>**Team Map tab:** `+ Add PhD` · `+ Add Technician` · `+ Add Guest` · `Audit Privacy` *(+ plain-English `"Wire..."` input)* |
| **3. Lab Manager / Technician** | **Instruments & Bench QR Console** *(private research notes hidden)* | `Online / Maintenance` toggles · `QR` sticker print · External guest approval · `Export Hours (.csv)` | `Plan Maintenance` · `Grant Hours Table` · `Check Conflicts` · `QR Sticker Sheet` |
| **4. Outside Guest** *(External Collaborator)* | **Scoped 1-Setup Slot Picker** *(shows **only** setups wired to that guest on the PI's Team Map)* | 1-click slot request on permitted shared setup(s) only | `Earliest Slot` · `Stage Specs` · `Release Slot` *(strictly isolated from internal lab notes, people, and non-wired setups)* |

---

## 3. Core Workflows in Detail

### 3.1 Researcher Home: `Notes`, `Graph` & `Calendar`
- **Clean Note Sheet + Per-Project `🧠 Brain` + Obsidian `[[Links]]`:** Write plain notes like Apple Notes (stored as portable Markdown + `[[wiki-links]]`, with automatic outgoing `↗` & backlink `↙` pills). Each project folder (`+ Project`) has its own isolated **`🧠 Project Brain`** (optional 1-line goal, benchmark papers with `✨ Auto-find 3 papers`, and auto-learned setup tags) that can be connected (`🔗`) to other Project Brains whenever cross-project insights are wanted.
- **Interactive Obsidian-Style `Graph` View:** Visualizes **Project Brains**, **Notes**, **Shared Setups / Scientific Concepts** (`#Thermal Ordering`, `#Trap & Polaron States`, `#Shared XRD`), and **Papers**. Drag any node, drag one Project Brain (or Note) onto another to connect them across projects, or ask the Brain Agent to surface hidden cross-project bridges.
- **Zero-Config Offline Capture (`+` Menu & Bench QR):**
  - Drop a raw USB sweep file (`.csv`, `.txt`, `.dat`, `.xy`, `.tsv`) or scan the setup's **QR sticker** on a phone to snap an LCD screen photo + quick note.
  - Under the hood, the Ingestion Agent strips messy vendor headers, tags experimental conditions (`450 °C`, `2 °C/min`, `Keithley`), matches the active calendar booking (`Data pending → Logged`), locks an immutable raw backup copy (checksum-verified), and plots the data inline.
- **Context-Smart Co-Researcher Agent Actions in the Note Dock:**
  1. **`💡 Brainstorm & Plan` / Starters (on blank notes):** Turns a Day-0 idea or project goal into a 3-step control-vs-variable experimental matrix and books required setups onto `Calendar` in 1 click—or carries over yesterday's setup via `↻ Repeat Last Run`.
  2. **`Suggest Fit`:** Recommends and runs deterministic physical curve fits (linear, semi-log/Poole-Frenkel trap, power-law, multi-exponential TA decay, Arrhenius, RC/LCR) with plain-English interpretation + expandable *"Show equation & raw backup"*.
  3. **`Compare Past Notes` & `Compare Papers`:** Compares strictly within the active Project Brain by default—and adds **`🔗 Cross-Brain`** comparisons across linked Project Brains and `[[wiki-linked]]` notes when connected.
  4. **`Next Step`:** Proposes the concrete confirmatory experiment and books it onto your `Calendar` in 1 click.
- **Google-Calendar-Style 5-Day Week Grid + In-Calendar Pivots:**
  - Click any open cell to book a connected setup (with conflict & maintenance checks), or click a failed/surprising run block (or `3 Backup Plans` in the dock) to swap in a concrete backup pivot while preserving a **"Why we changed plans"** trail for papers and theses.

### 3.2 Frictionless Updates: Researcher Opt-In + Targeted PI `Ask Update`
- **Researcher `Send Update` Modal:**
  - Choose window: **Today + Tomorrow**, **Yesterday**, **Last Week**, or **Custom Dates**.
  - **Cherry-Pick Checklist:** Uncheck scratch/calibration runs so only meaningful results are summarized, edit freely or ask the Agent to condense, and click **Approve & Send to PI**—or click **Not Today (Keep Private)** on quiet measurement days.
- **PI Targeted `Ask Update` Modal:**
  - A PI rarely wants to ping the whole group at once. Clicking **`Ask Update`** lets the PI pick **1 specific researcher** (e.g., *Yadu* or *Ambika*—Technicians and Outside Guests are automatically excluded) **or 1 specific research topic** (e.g., *Oxide Dielectrics*), add an optional 1-line question (*"Did the 400 °C N₂ anneal fix leakage?"*), and send a gentle nudge.
  - The researcher still sees an auto-drafted card on their own screen and chooses **Approve & Send** or **Not Today**.

### 3.3 PI `Team Map`: Plain-English Agent ⇄ 3-Column Drag-and-Connect Board
Instead of enterprise permission matrices, lab access is a single visual diagram synced with the Agent dock:

```
[1. People]                ◄══════►  [2. Research Topics]      ◄══════►  [3. Instruments]
 • Postdoc / PhD                      • Oxide Dielectrics                 • Keithley 2450
 • Lab Manager / Tech                 • Polymer Spectroscopy              • Keysight LCR
 • Outside Guest                      • Resistive Memory                  • Shared XRD
```

- **Click Two Cards (or Tell the Agent):** Click any two cards to toggle a live wire—or type *"Add Ambika as PhD on Polymer Spectroscopy with Shared XRD"* in the bottom dock.
- **Live Cross-Role Effect:** Connecting or disconnecting an instrument wire on the PI's Team Map immediately updates what that PhD, Technician, or Outside Guest can see and book on their own Home Screen.

---

## 4. Four-Week Build Schedule

| Week | Build Focus | Done When ("Aha!" Milestone) |
|---|---|---|
| **Week 1** | **4 Role Home Screens, Auth, Bench QR & Visual Team Map:** Email/Google sign-in, role-routed 48px-header shell, printable instrument QR stickers, Lab Manager console, Outside Guest 1-setup slot picker, and PI **Agent + Drag-and-Connect Team Map**. | A PI wires a PhD, a Technician, and an Outside Guest in 30 seconds; each role sees only their own clean Home Screen, and a raw file is logged via QR. |
| **Week 2** | **Zero-Config File/Photo Ingestion & Sandboxed SciPy Fits:** `+` attachment menu in `Today's Note`, vendor-header stripping, LCD photo OCR, immutable raw backup, inline interactive plots, and **`Suggest Fit`** + **`Compare Past Notes`** in the bottom Agent dock. | Three unformatted raw files/screen photos from real setups drop into a note with zero config—plotted inline and fitted via real SciPy. |
| **Week 3** | **Paper Benchmarking + 5-Day Calendar & Backup Pivots:** Group PDF shelf + OpenAlex/Semantic Scholar **`Compare Papers`** table, **`Next Step`**, 5-day Google-Calendar-style setup booking grid, and **`3 Backup Plans`** pivot blocks. | Fitted parameters benchmark side-by-side against real DOIs, and a failed run swaps cleanly to a backup plan on the calendar in 1 click. |
| **Week 4** | **Cherry-Picked Updates, Targeted PI Requests, Search & Pilot:** Researcher **`Send Update`** (*Approve / Not Today* + cherry-pick checklist), PI targeted **`Ask Update`** (1 person or 1 topic) + **`Meeting Brief` / `Grant Paragraph`**, plain-English search, Google Drive large-file backup, and 1-week live lab pilot. | Pilot lab members use their role Home Screen daily for a week without a tutorial and exchange cherry-picked updates in under 30 seconds. |

---

## 5. Technology Stack (Rigorous Under the Hood, Invisible on Screen)

- **Web & Mobile QR App:** Next.js (App Router, TypeScript, Tailwind CSS) + inline interactive SVG/Canvas figures & 3-column SVG Drag-and-Connect Team Map
- **Database, Auth & Files:** Supabase (PostgreSQL `JSONB` + `pgvector`, Email + Google Auth, row-level security mapped directly to Team Map wires, immutable raw file storage + optional Google Drive `drive.file`)
- **Deterministic Scientific Math:** Sandboxed Python compute service (`scipy`, `numpy`, `pandas`, `lmfit`)
- **Agent Layer & Vision OCR:** Claude API (role-scoped tool-use for each bottom Agent dock, multimodal LCD photo/note parsing, zero-training policy)
- **Literature Grounding:** OpenAlex, Semantic Scholar, CrossRef, and arXiv APIs + group PDF parser
- **Hosting:** Vercel + lightweight Python runner

---

## 6. Version 2 Roadmap (Post-MVP)

- **Department & Graduating-Student Handover:** Institute utilization rollups, safety/training expiry alerts, and 1-click alumni thesis/data handover packages.
- **Privacy-Preserving Setup Health Drift:** Alerts Lab Managers when an instrument's baseline noise drifts across runs without exposing private sample notes.
- **Automated Offline Instrument Bridges:** Watched local folder sync agent and Raspberry Pi USB-to-Wi-Fi bridge for air-gapped Windows XP/7 lab PCs.
- **Ecosystem & Self-Hosting:** Sample/chemical barcode labels, Obsidian/Notion two-way sync, RO-Crate export for journal data availability, and Docker self-hosting.

---

## 7. Ready to Start Building

- GitHub repo (`arshadthottappali/lab_note`) & live simplified 4-role UX prototype (`https://arshadthottappali.github.io/lab_note/`) — **live**
- Next inputs for Week 1 kickoff: Supabase project (free tier), Claude API key, and 2–3 real raw sweep/spectrum files + 1–2 reference papers from the pilot lab.
