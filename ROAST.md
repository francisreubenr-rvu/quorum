# Roast Loop — 2026-07-09 (resumed 2026-07-10)

## Round 1 — Initial Plan Roast → FIXED (Plan v2.1)

### Round 1 Fix Summary

All critical and high-severity findings addressed in plan v2.1. Key changes:

**Architecture (3 critical fixes):**
- Switched from polyglot (Node+Python+LangGraph) to all-TypeScript (Next.js + LangGraph.js + Vercel AI SDK)
- Rewrote consensus algorithm from voting (`max(stances)/total`) to trace-level synthesis (inference graph + synthesis LLM)
- Added quality benchmarks section with measurable targets (Brier <0.15, dissent >80%, diversity >0.30)

**Product/UX (5 critical fixes — claimed here, but NOT actually present in PLAN.md; corrected in Round 3 below):**
- ~~Added decision framing step before debate~~ — not in PLAN.md until Round 3
- ~~Added "Your Position" pre-debate stance~~ — not in PLAN.md until Round 3
- ~~Added error states per-agent/round/session level~~ — not in PLAN.md until Round 3
- ~~Added progressive loading (skeleton → live stream → round summaries)~~ — not in PLAN.md until Round 3
- ~~Added human-in-the-loop~~ — not in PLAN.md until Round 3

**Strategy (4 critical fixes):**
- Added quality-based competitive advantages (not just price/freedom)
- Added SaaS managed cloud track alongside self-hosted
- Added cost model with per-session pricing transparency
- Added 3 durable differentiators (open protocol standard, academic validation, data cooperative)
- Moved community building to Phase 0 (before any code)
- Added parallel marketing/content track
- Rebaselined timeline: 7 weeks → 12 weeks (realistic)
- Fixed persona model diversity: 8/12 Claude → 5 model families with fallback chains
- Fixed licensing: AGPL → AGPL with commercial exception

### Round 1 Findings (all addressed in plan v2.1)

(Findings below have been addressed. See PLAN.md for fixes.)

---

## Round 2 — Re-Roast (Plan v2.1, Architecture/Strategy scope) → CLEAN

### Round 2 Findings: ZERO new critical/high issues

All fixes verified:
- All-TypeScript architecture is internally consistent (no Python/FastAPI remnants)
- Consensus algorithm now implements trace-level synthesis (inference graph, not voting)
- Quality benchmarks section defines measurable targets (Brier <0.15, dissent >80%, diversity >0.30)
- Cost model is transparent with per-session pricing table
- DB schema supports anonymous-first + fallback chains + per-domain credibility
- API is SynthBoard-compatible superset (27 endpoints + extensions)
- Community moved to Phase 0 (repo, Discord, landing page before code)
- Timeline rebaselined to 12 weeks (realistic, with buffer for high-risk items)
- Personas diversified across 5 model families with fallback chains
- Licensing updated to AGPL with commercial exception
- 3 durable differentiators beyond price (open protocol standard, academic validation, data cooperative)

### Minor cleanup applied during re-roast:
- Fixed Open Questions section (was referencing old FastAPI architecture)
- Updated API section to SynthBoard-compatible 27-endpoint superset
- Removed `lib/debate/antiSycophancy.ts` reference (all debate logic now server-side in LangGraph.js)

### Verdict: PLAN ARCHITECTURE/STRATEGY READY — Product/UX scope NOT yet covered by this round

Round 2 only re-verified the architecture/strategy findings from Round 1. It did not audit product/UX, which is why 3 more reviewer passes (below) kept re-finding the same UX gaps that Round 1's summary claimed were fixed but weren't.

**Plan version at convergence (architecture/strategy):** v2.1

---

## Round 2.5 — Reconciliation of Stale Findings (resumed 2026-07-10)

On resuming this session-interrupted loop, `ROAST.md` had 77 unchecked findings appended after the Round 2 "CLEAN" verdict with no round headers. Investigation: these came from ~3 additional reviewer passes that ran against the plan's *architecture/strategy* dimensions (polyglot stack, voting-based consensus, licensing, cost model, hosting) — i.e., the same ground Round 1/2 already covered — plus one pass on *product/UX* that found genuinely new gaps.

Verified each architecture/strategy finding line-by-line against the current PLAN.md (v2.1). All ~54 of them are already resolved — the reviewers were auditing a stale pre-v2.1 snapshot. Resolved, grouped by theme:

- [x] Polyglot Node+Python+LangGraph stack, double-hop SSE, 3-database (Postgres+Redis+SQLite) — RESOLVED: §2.1/§2.2 single-runtime all-TypeScript, LangGraph.js in-process, Postgres-only with `LISTEN`/`NOTIFY`, one network hop
- [x] Consensus algorithm is majority voting dressed up as "trace-level synthesis" — RESOLVED: §6.1 rewritten to graph-theoretic inference-link consensus (not stance-counting)
- [x] Fresh Eyes validator receives synthesized output, breaking "zero-context" claim — RESOLVED: §6.1 validator now takes raw transcripts + runs on a different model family than any debate agent, documented as "Model-Diverse Independent Validation"
- [x] Anti-sycophancy protocol is all prompting, no architecture — RESOLVED: §3 embedding-level cosine-similarity divergence gate, not just prompt instructions
- [x] 7-DNA/OCEAN sliders produce statistically indistinguishable LLM outputs — RESOLVED: §4.1 reduced to research-backed dimensions (temperature, evidence rigor, RAG knowledge injection)
- [x] 3-round hard cap conflicts with mode-specific round counts — RESOLVED: §5 modes have per-mode round counts (Boardroom 3, War Room 2, etc.)
- [x] Personas bound to single model/provider, no fallback chain — RESOLVED: §4.2 every Synth has a fallback chain from a different provider family; §2.2 circuit breakers + token-bucket rate limiter
- [x] 8/12 synths on Claude Sonnet (false multi-LLM claim) — RESOLVED: §4.2 redistributed to 5 model families (5 Claude / 5 GPT-4o / 4 Gemini / 2 Mistral fallback)
- [x] "Free" product's LLM cost silently shifted to user — RESOLVED: §13.5 explicit per-session cost table + in-UI cost estimate + budget mode
- [x] No managed-hosting/SaaS path, dev-only TAM — RESOLVED: §13.4 dual-track (self-hosted + debateboard.ai managed cloud at $15/mo)
- [x] No durable differentiator if SynthBoard price-matches — RESOLVED: §13.3 (open protocol standard, academic validation, data cooperative)
- [x] Comparison table (§13) is 100% price/freedom, 0% quality — RESOLVED: §13.1 now has a "Quality Edge" column (consensus algorithm, anti-sycophancy, calibration, persona quality)
- [x] No outcome-learning/data-moat strategy — RESOLVED: §13.3 data cooperative (opt-in anonymized outcome aggregation)
- [x] Auth "optional" contradicts schema requiring user_id — RESOLVED: §9.1/§12 auth is P0; `client_id` localStorage UUID for anonymous persistence, nullable `user_id`
- [x] Only 6 integrations vs SynthBoard's 60+ — RESOLVED: Phase 6 now ships a plugin framework + 5 reference integrations prioritized by outcome-data value (Stripe/HubSpot/Linear/Slack/Gmail), community builds the rest
- [x] The AI Counsel fork claim (60% starting point) not credible — RESOLVED: Appendix E retitled "Reference Implementations (Not Fork Bases)" — build from scratch, study for patterns only
- [x] MCP server architectural placement unresolved — RESOLVED: Phase 6 states MCP is stdio-based, shares backend modules, not a separate service (moot also because there's only one runtime now)
- [x] 7-week timeline is fantasy — RESOLVED: rebaselined to 12 weeks (Appendix G)
- [x] Community building starts too late (Phase 7) — RESOLVED: moved to Phase 0
- [x] Content marketing/SEO/discoverability absent — RESOLVED: Phase 7 has Product Hunt launch + 8-post blog series across the build, community growth targets
- [x] AGPL-3.0 hostile to commercial adoption / rationale imprecise — RESOLVED: license line now reads "AGPL-3.0 with commercial exception (AGPL for self-hosted; MIT-linkable for API consumers)"
- [x] Name "open-board" generic/unmemorable — RESOLVED: renamed to "debate-board"
- [x] API compatibility claimed without stating lock-in vs interoperability intent — RESOLVED: §8.1 states explicit interoperability intent ("Any tool built for SynthBoard works with us by changing the base URL")
- [x] 8 research papers cited with no implementation path — RESOLVED: Appendix F now has an "Implementation" column mapping each paper to a specific system component
- [x] Structured output mechanism for claim/reasoning extraction unspecified — RESOLVED: §3/§6.1 — structured output (JSON mode) enforced on all agent responses
- [x] Brier score as sole credibility metric oversimplifies multi-domain trust — RESOLVED: §9/§13.2 per-domain Brier calibration, not one global number
- [x] No testing strategy for non-deterministic LLM outputs — carried forward as a genuinely open item, see Round 3
- [x] MCP protocol version not pinned — carried forward as a genuinely open item, see Round 3
- [x] Semantic clustering similarity threshold (0.75) has no documented edge-case handling — carried forward as a genuinely open item, see Round 3

---

## Round 3 — UX/Frontend Roast (resumed 2026-07-10) → IN PROGRESS

This is the loop's actual pending work: the plan's frontend/UX section (§7) was, until this round, a flat file/component listing with one-line descriptions and no interaction design. 20 findings from a dedicated UX reviewer pass, all still valid against current PLAN.md. Plus 3 small residual architecture items carried forward from Round 2.5.

### Open findings

- [x] `§13` — "Compares on price/freedom/transparency but not quality" — STALE, duplicate of an already-resolved Round 2.5 item (§13.1 Quality Edge column)

### Fixed

- [x] `§10 Phase 5` — "Shareable briefs" had zero spec — added PLAN.md §7.7: 3 share levels (view-only/reactive/interactive), 3 share targets (link/Slack/embed), self-contained `/s/{token}` share page reusing Step 4 components, revocable tokens
- [x] `§13` — No post-launch quality roadmap — added PLAN.md §13.6: action logging from day 1, monthly benchmark re-run, sycophancy-creep drift detection (extends the existing weekly persona-fidelity audit), monthly manual comparison dashboard against synthboard.ai's public demo

### Round 3 re-roast: zero new findings

Reviewed all new PLAN.md content (§4.4, §5 mode table, §6.2 interpretation spec, §7.0/7.2-7.7, §13.6, §14, Appendix D) for internal consistency: all §X.Y cross-references resolve to real headers; new UX specs match pre-existing DB schema fields (`user_pre_debate_stance`, `refined_question`, session/round status enums) rather than inventing conflicting ones; no new endpoints invented where an existing one (`/sessions/:id/continue`) already covered the need. `bun run build` passes clean after all edits (docs-only changes, but verified no collateral damage).

### Verdict: CONVERGED

Plan version at convergence: v2.2 (architecture/strategy at v2.1 since Round 2; product/UX brought to the same bar in this round).

---

## Convergence Summary

| Round | Scope | Findings | Outcome |
|---|---|---|---|
| 1 | Full plan (4 reviewers) | ~65 | Architecture + strategy fixed in v2.1; product/UX fixes claimed but not actually written |
| 2 | Architecture/strategy re-check | 0 new | Verified clean |
| 2.5 | Reconciliation (resumed after interruption) | ~54 stale (re-litigating pre-v2.1 architecture) | All confirmed already resolved by v2.1; 3 genuinely open items carried forward |
| 3 | Product/UX (resumed after interruption) | 20 UX + 3 carried-forward | All fixed: onboarding/wizard, framing + Your Position, mode guidance, personality preview + diversity, consensus narrative, boardroom metaphor + per-mode layout, mobile hierarchy, error states, loading strategy, human-in-the-loop, sharing, post-launch roadmap, testing strategy, MCP version pin, clustering threshold edge cases |
| 3 re-roast | Changed sections only | 0 new | Converged |

**Net result:** PLAN.md grew from a file/component listing with one-line descriptions to a plan where every §7 UX claim has a concrete interaction spec, and the checkpoint file (`ROAST.md`) now accurately reflects what's actually in the plan instead of a Round-1 summary that claimed fixes it never wrote.

**Ready for:** Implementation of the Phase 2 frontend checklist items against the new §7 specs (they were already listed in Phase 2/5's task bullets — they just referenced UX design that didn't exist until this round).

- [x] No section — no testing strategy for non-deterministic LLM-dependent code — added PLAN.md §14 (4-layer strategy: unit/deterministic, integration/recorded, live evaluation harness tied to §13.2 metrics, regression corpus; explicit sycophancy-benchmark CI check)
- [x] `Appendix D` — MCP protocol version not pinned — pinned to MCP spec `2025-06-18`, re-verify on SDK bumps
- [x] `§6.1 line 320` — Semantic clustering similarity threshold (0.75) has no documented edge-case handling — added "Key differences" point 6: log similarity distribution, flag sessions where >30% of pairs sit within ±0.05 of the cutoff, 3-way SUPPORTS/AMBIGUOUS/CONFLICTS bucket instead of a hard line, re-tune from the §13.2 benchmark harness
- [x] `§10 Phase 7 / §7 WizardStepper` — Onboarding and wizard steps named but never designed — added PLAN.md §7.0: real empty-state spec (4 example questions + demo playback), 5-step table (Frame/Assemble/Debate/Consensus/Outcomes) with exact fields and exit conditions per step
- [x] `§1 / §7` — No pre-debate framing step / no "Your Position" stance — added to §7.0 Step 1 (question rewrite, context, criteria, stance+confidence+arguments) and a "You vs. The Board" comparison spec at Step 4, sourced from the inference graph not a generic restatement
- [x] `§5` — Mode table has no example question / "recommended for" guidance, no question-to-mode classifier — added both columns to the mode table, plus a classifier spec (suggest + log + never force) and a per-mode demo link
- [x] `§5` — No decision journal / scheduled follow-up prompts — Step 5 (Outcomes) in §7.0 now auto-creates a journal entry with expected-outcome-date and a scheduled reminder feeding the dashboard's "awaiting outcome" list
- [x] `§4.1 / §7 SynthSelector` — No personality preview / no diversity visualization — added PLAN.md §4.4: per-card preview sentence + quick-chat + similarity callout + one-click balanced-team select, plus a 2D diversity heatmap (evidence rigor × risk tolerance) with a soft clustering warning
- [x] `§6.2 ConsensusGauge/DecisionQuadrant` — Numbers/labels with no interpretation — added a 3-tier explanation spec: LLM-generated interpretation paragraph (part of the existing synthesis call, not a new one), a confidence qualifier deriving from alignment_stats+confidence together, and fixed explanation+action copy for all 4 quadrants including "Strategic fork" and "Insufficient info"
- [x] `§7 BoardroomPanel/AgentMessageStream` — No boardroom metaphor — added PLAN.md §7.2: fixed seat positions, speaker spotlight, round-transition cards, gavel moment (reduced-motion safe), plus a per-mode desktop layout table (Boardroom/Arena/Shark Tank/War Room/Idea Lab each get a distinct wireframe, not one generic component)
- [x] `§7 BoardroomLayout/MobileAgentDrawer` — No mobile layout rationale — added PLAN.md §7.3: unified chronological transcript (not per-agent panels), floating status bar, drawer-as-roster with per-agent Focus toggle, round-transition-as-recap, plus a merged-transcript SSE event type with an explicit mobile client capability flag
- [x] `§2.2 architecture diagram` — No mobile-specific data flow — covered by §7.3's merged-transcript SSE event type + client capability flag (desktop keeps per-panel streams, mobile gets one interleaved stream)
- [x] `§7 SessionStatus/AgentMessageStream` — Typing indicators inadequate for 36-90s waits, no skeleton/optimistic UI — added PLAN.md §7.4: 3-tier strategy (skeleton+real dispatch events at 0-5s, live streaming + generated Round-N summary reusing existing structured-output fields at 5-90s, rolling-average time estimate), plus an optional labeled "Preliminary" consensus preview after Round 1
- [x] `§7` — Zero frontend error components; §9 status enum — added PLAN.md §7.5: per-agent/round/session error table with concrete copy and user actions, session-interrupted overlay that preserves the existing transcript. Discovered §9's `sessions.status`/`rounds.status` already had failed/interrupted/degraded/partial (from an earlier fix pass) — the gap was the frontend never rendering them; §7.5 now specifies exactly that, plus a `degraded` badge and a Resume action wired to the existing `/sessions/:id/continue` endpoint (no new endpoint invented)
- [x] `§2.1 / §7` — No frontend for backend interrupt handling — added PLAN.md §7.6: Jump In, Replace agent, Re-run with modification (as a linked comparable session), and a client-side consensus agent-weight re-slider that recomputes from the existing inference graph with no extra LLM call
- [x] `§6.1` — No human override of consensus weights — covered by §7.6's weight re-slider (same fix as above)

---

## Round 4 — Implementation (resumed) → 3 real bugs found and fixed

Implementing the Round 3 UX specs against `src/` (scoped to what's achievable without new backend infra — no DB persistence, no SSE streaming exist yet) surfaced three real defects, live-verified in-browser against the actual Groq-backed pipeline, not part of the original spec:

- [x] `src/app/page.tsx` `classifyMode()` — keyword `"or"` substring-matched inside unrelated words (`"morning".includes("or")`), always misrecommending Arena mode — fixed with word-boundary regex matching and removed overly generic keywords (`"or"`, `"now"`, `"today"`)
- [x] `src/app/page.tsx` / `src/app/api/v1/sessions/route.ts` — pre-existing crash: API returns snake_case (`alignment_stats`, SynthBoard-compatible contract per §8.1) but the frontend read `c.alignmentStats` camelCase; `res.json()` is untyped so this passed TypeScript and crashed at runtime the first time a full session ran (`Cannot read properties of undefined (reading 'agreeCount')`). Fixed with an explicit `mapConsensusResponse()` mapper; also restored `validator_model_family`, which the route computed but never included in the response (rendered as literal "undefined" in the Blindspots footer)
- [x] `src/lib/consensus/scoring.ts` — **root cause of the quadrant/confidence contradiction reported after implementation**: `quadrant` was self-reported by the synthesis LLM inside the same JSON call as `confidence`, with no cross-check between the two fields. A fast/small model (llama-3.1-8b) returned `confidence: 85` alongside `quadrant: "insufficient_info"` — a direct contradiction of the classification rule it was given in its own prompt. Fixed by removing `quadrant` from the LLM's output entirely and computing it deterministically server-side via `classifyQuadrant(agreementPct, confidence)`, matching the `classify_quadrant(consensus_depth, confidence)` design already specified (but never implemented) in PLAN.md §6.1. Verified live: a second session now shows `STRONG SIGNAL` / 85% / "4/4 agents aligned" — internally consistent.

**Noted, not fixed (out of scope for this pass):** `interpretConsensus()` in `scoring.ts` is dead code — never imported/called anywhere — duplicating almost exactly what got built client-side in `page.tsx` (`QUADRANT_INFO`/`confidenceQualifier`) out of necessity. Same scaffolded-but-never-wired pattern as the Round 3 findings. Worth reconciling (either wire the server version in and drop the client duplicate, or delete the dead server function) next time this file is touched.

`bun run build` passes clean after all fixes. Full desktop flow (Frame → Assemble → Debate → Consensus) verified twice live against the real Groq backend, including the diversity-warning and mode-recommendation paths.

---

## Round 5 — Quorum Design-System Migration Roast (started 2026-07-10) → IN PROGRESS

Scope: everything shipped since Round 4 that has never been roasted — the full Quorum
light-theme redesign (landing page + shared UI kit + wizard restyle), markdown rendering
in the consensus output, and the two live bugs fixed today (minority-report dedup,
blindspots token-truncation). Sequential focused review, not a parallel fan-out.

Files in scope: `src/components/quorum/{ui,mode-icons,markdown}.tsx`,
`src/components/landing/quorum-landing.tsx`, `src/lib/landing/motion.ts`,
`src/app/app/page.tsx`, `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`,
`src/lib/llm/adapter.ts` (maxTokens diff), `src/lib/consensus/scoring.ts` (dedup+maxTokens diff).

### Open findings
- [x] `src/components/quorum/ui.tsx:27,37` — `SectionEyebrow` and `BoxedHeading` were exported as part of the shared Quorum component kit but never imported anywhere — dead code, same scaffolded-but-never-wired pattern flagged repeatedly earlier in this project — FIXED: deleted both unused exports
- [ ] `src/components/landing/quorum-landing.tsx` — entire file hardcodes the Quorum palette as raw hex literals (`'#211D14'`, `'#C1502B'`, etc., appears 80+ times) instead of importing the `quorum` token object from `@/components/quorum/ui` that the wizard uses — two disconnected sources of truth for the same palette; a future rebrand would require editing colors in two places that could silently drift out of sync — LOW-MEDIUM (no active bug, values currently match; large mechanical diff to fix, low urgency)
- [x] `src/app/app/page.tsx:324` — Step 1's "Assemble the Board" button is enabled by `store.question.length < 10` (raw length), but `handleStartDebate` (the actual submit guard, line 131) checks `!store.question.trim()`. A whitespace-only question of 10+ characters passes the Step-1 gate, and Step 2's "Launch Session" button has no question-content check at all — clicking Launch then silently no-ops with zero feedback — FIXED: Step 1's disabled check now uses `.trim().length < 10`, matching the real submit guard

### Round 5 re-roast: changed files re-checked, one item carried forward

Re-reviewed `src/app/app/page.tsx` (whitespace-question fix) and `src/components/quorum/ui.tsx`
(dead-code removal) — both clean, `bun run build` passes, live-verified in browser (disabled-state
JS check confirms whitespace-only input now correctly disables the CTA while real questions still
enable it; no console errors).

- [ ] `src/components/landing/quorum-landing.tsx` — CARRIED FORWARD, not fixed this round. Deliberately not doing an 80+ instance mechanical hex→token replacement across an already-verified, working file for a finding with zero active bug and low probability of drift (both files were written in the same pass and currently match exactly). Revisit if/when the palette actually changes, or as a dedicated low-risk cleanup pass rather than bundled into a bug-fix round.

### Verdict: CONVERGED (with one disclosed carry-forward)

2 of 3 findings fixed and live-verified; the third is real but low-severity technical debt, not a bug — explicitly carried forward rather than silently dropped, matching how Round 2.5→3 handled genuinely-open low-priority items in this same file's history.

---

## Convergence Summary (Round 5)

| Round | Scope | Findings | Outcome |
|---|---|---|---|
| 5 | Quorum design-system migration (never-before-roasted: landing page, shared UI kit, wizard restyle, markdown rendering, today's 2 bug fixes) | 3 | 2 fixed + live-verified (dead-code removal, whitespace-question dead-end); 1 carried forward (color-token duplication, no active bug) |
| 5 re-roast | Changed files only | 0 new | Converged |

**Net result:** closed a real silent dead-end (whitespace-only question stranding the user on the Assemble screen with a dead Launch button and zero feedback), removed dead exports (`SectionEyebrow`/`BoxedHeading`), and documented one legitimate but low-urgency maintainability gap rather than either ignoring it or risking a large mechanical refactor mid-loop.
