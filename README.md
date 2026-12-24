# CapPrep AI — Capgemini Exceller & AI-Assisted Coding Lab

A full-stack, AI-powered Capgemini exam preparation platform inspired by **OnlineStudy4U's AI-Assisted Coding Lab** and **Biblo.in's** interactive AI evaluation experience.

## Architecture

```text
Frontend (React + Vite + Tailwind, :5173)
   │  (Supports LoadBalancer Proxy Mode OR Direct Frontend Round-Robin Mode)
   │  (Add/remove/enable/disable multiple backend links directly in the UI!)
   ▼
LoadBalancer (Node.js + Express, :4000)
   │  Round-Robin routing + periodic /api/health probes + automatic failover
   ├──► Backend Node 1 (:5001)  ──► Gemini Key #1 → fail → Key #2 → fail → Key #3
   ├──► Backend Node 2 (:5002)  ──► Gemini Key #1 → fail → Key #2 → fail → Key #3
   └──► Backend Node 3 (:5003)  ──► Gemini Key #1 → fail → Key #2 → fail → Key #3
```

## All 6 Capgemini Preparation Rounds

1. **English Communication** — Reading passage, grammar MCQs, business email/writing prompt, and voice speaking (Web Speech API with text fallback) scored by AI with model answer comparison.
2. **Technical Module** — Timed MCQs & pseudocode tracing across DSA, OOPs, DBMS/SQL, OS/Networking, and GenAI Prompt Literacy.
3. **Cognitive Assessment** — Playable interactive mini-games: Motion Grid Pathfinding, Digit Switch Challenge, and Inductive Logic & Matrix patterns.
4. **Debugging Assessment** — Live code editor with automated test cases, hints, root-cause reveal, and AI evaluation.
5. **AI-Assisted Coding Lab (Flagship)** — 3-pane OnlineStudy4U-style workspace: Problem Statement & Tests + Multi-language Code Editor + Integrated Gemini AI Pair-Programmer with one-click **Insert to Editor**. Evaluates **both Code Correctness AND Prompt Engineering Score** plus `gemini-embedding-001` similarity.
6. **Additional Technical Assessment (Performance-Based)** — Generates a predicted Capgemini tier, weak-spot focus areas, 7-day roadmap, scenario deep-dive, and Biblo-style conversational AI technical panel interview (voice or text).

## Gemini Models & 3+ Key Failover Setup

Edit `Backend/.env` and paste your real Gemini API keys:

```env
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
GEMINI_GENERATION_MODEL=gemini-3.5-flash-lite

GEMINI_API_KEY_1=your_first_key
GEMINI_API_KEY_2=your_second_key
GEMINI_API_KEY_3=your_third_key
# Optionally add GEMINI_API_KEY_4, GEMINI_API_KEY_5, ...
```

**Failover behavior (`Backend/src/geminiClient.js`):**
- Every generation/embedding call tries **Key #1** first.
- If Key #1 fails (`429`, `401`, `403`, `5xx`, timeout, or malformed JSON), it **immediately retries Key #2**.
- If Key #2 fails, it **immediately retries Key #3** (and any extra configured keys).
- Rate-limited/failing keys enter a configurable cooldown (`GEMINI_KEY_COOLDOWN_MS=30000`) while remaining as last-resort fallback.
- Until you add real keys, the platform runs seamlessly in **Demo Fallback Mode** with a curated Capgemini question bank so you can explore every round immediately.

## Running Locally (Windows PowerShell)

One command launches all 3 Backends (`5001`, `5002`, `5003`), the LoadBalancer (`4000`), and the Frontend (`5173`):

```powershell
.\start-all.ps1
```

Or run individually:
```powershell
# Backend (3 nodes)
cd Backend
npm run start:node1   # :5001
npm run start:node2   # :5002
npm run start:node3   # :5003

# LoadBalancer
cd LoadBalancer
npm start             # :4000

# Frontend
cd Frontend
npm run dev           # :5173
```

## Using Multiple Backend Links on the Frontend

Click the **LB → RR • 3 Nodes** status pill in the top-right navbar to:
- Add, remove, enable, or disable multiple Backend URLs (local or deployed cloud links).
- Switch between **LoadBalancer Proxy Mode** and **Direct Frontend Round-Robin Mode**.
- Click **Sync Pool to LB** to push your frontend backend list directly to the LoadBalancer (`PUT /lb/backends`).
- Click **Probe All** to check node health, latency, active Gemini key slots (`Key #1`, `Key #2`, `Key #3`), and view the **Live Round-Robin Routing Trace**.
