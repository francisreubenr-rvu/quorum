# CLAUDE.md — debate-board (SynthBoard Open-Source Clone)

## Project identity
- **Name:** debate-board
- **What:** Free, open-source Decision Intelligence Platform — multi-agent AI debate boardroom
- **Clone of:** https://www.synthboard.ai
- **License:** AGPL-3.0 with commercial exception
- **Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui · Zustand

## Working directory
`/Volumes/1TB SSD/brain/raw/synthboard/`

## Project structure
```
src/
  app/
    page.tsx              ← Main boardroom UI (4-step wizard)
    layout.tsx            ← Root layout
    api/v1/
      sessions/route.ts   ← POST/GET sessions (create, list)
      synths/route.ts     ← GET synths (list, search, diverse panel)
  components/
    ui/                   ← shadcn/ui primitives
  lib/
    debate/engine.ts      ← Core debate engine (Round 1→2→3 state machine)
    consensus/scoring.ts  ← Trace-level consensus synthesis + Fresh Eyes
    llm/adapter.ts        ← Multi-provider LLM adapter (circuit breakers, fallback, cost)
    synths/personas.ts    ← 12 hand-crafted Synth personas
  stores/
    debateStore.ts        ← Zustand store for wizard state
  types/
    index.ts              ← All TypeScript types
  PLAN.md                 ← Full implementation plan (v2.1, roast-converged)
  ROAST.md                ← Roast-loop findings and convergence record
```

## Current phase: Phase 1 (Core Debate Engine) — BUILDING

Completed:
- [x] Stack: Next.js 16 + Tailwind 4 + shadcn/ui + Zustand
- [x] Types: Full type system (SynthPersona, DebateSession, ConsensusResult, etc.)
- [x] LLM Adapter: OpenRouter + circuit breakers + fallback chains + cost tracking
- [x] Synth Personas: 12 hand-crafted system synths across 5 model families
- [x] Debate Engine: 3-round anti-sycophancy state machine
- [x] Consensus Engine: Trace-level synthesis (inference graph, not voting)
- [x] API Routes: POST /api/v1/sessions, GET /api/v1/synths
- [x] Frontend: 4-step wizard (Frame → Assemble → Debate → Consensus)
- [x] Build passing: `bun run build` compiles clean

## Key design rules
- Anti-sycophancy protocol is the core IP — embedding-level enforcement + text gates
- Trace-level synthesis, not voting — research-validated (2.4x recovery ratio)
- Multi-LLM by default — each persona has a fallback chain from different provider
- Single runtime — all TypeScript, no Python/FastAPI/Redis
- All features free — no tier gates; SynthBoard-compatible API superset

## Commands
```bash
bun dev              # Start dev server (port 3000)
bun run build        # Production build
```

## Reference repos (in ../../repos/)
- `aragora/` — Multi-model debate engine with ELO rankings
- `ai-council-framework/` — Anti-sycophancy protocol (MIT, direct protocol reuse)
- `mallm/` — 144+ debate configurations (academic)
- `a-recursive-root/` — 9-archetype council system

## Design language: "flip" style
- Light warm paperback surfaces (stone-50), subtle grid, retro button stylings
- Serif (font-serif) + mono (font-mono) type pairing
- Amber accent (#d97706) for primary actions
- Mobile-first responsive
