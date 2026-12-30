# SynthBoard Open-Source Clone — Implementation Plan

## Project: `debate-board` (was "open-board")

**Source:** https://www.synthboard.ai
**Goal:** Build a free, open-source clone that produces BETTER advice than the original — not just cheaper.
**License:** AGPL-3.0 with commercial exception (AGPL for self-hosted; MIT-linkable for API consumers)

---

## 1. Product Deconstruction

SynthBoard is a **Decision Intelligence Platform** — not a chatbot. Its core mechanic: multiple AI agents ("Synths") with distinct personas, cognitive frameworks, and underlying LLMs debate your decision, hold position under pressure, and produce consensus-scored recommendations.

### 1.1 Core Differentiators (the "4-Mechanic Moat")

| Mechanic | What It Does | Why It's Hard |
|---|---|---|
| **Multi-LLM Architecture** | Each Synth persona runs on a different model matched to its cognitive role (Claude for reasoning, GPT-4o for analysis, Gemini for breadth, Perplexity for research) | LLM adapters, rate limits, fallback chains, cost optimization per persona |
| **Anti-Sycophancy Protocol** | Agents form positions independently (Round 1 blindness), require evidence to change stance, preserve minority dissent | Natural tendency of LLMs to agree; must be architected not prompted |
| **Consensus Scoring Engine** | Quantifies alignment/diverence across agents, produces confidence-weighted recommendations with minority opinions surfaced | Trace-level synthesis (not voting), semantic clustering of claims, agreement scoring |
| **Outcome Learning** | Tracks real-world results via integrations, refines agent accuracy over time, cross-session memory | Requires integration layer + feedback loop + credibility scoring |

### 1.2 Feature Inventory

| Feature | Tier (original) | Priority (our clone) |
|---|---|---|
| 24 Pre-built Synth personas | Paid | P1 — ship with 12, expand later |
| 10 Session modes (Boardroom, Arena, Shark Tank, War Room, etc.) | Free/Pro/Max | P1 — ship with 5 core modes |
| Custom Synth builder (personality sliders, doc training) | Pro | P1 |
| Multi-LLM routing (persona-matched models) | All tiers | P0 |
| Consensus scoring + Intelligence Hub | All tiers | P0 |
| Context uploads (PDF, DOCX, PNG) | All tiers | P1 |
| 60+ Integrations (Slack, Stripe, Gmail, etc.) | Pro | P2 |
| MCP Server | All tiers | P1 |
| REST API + Webhooks | Pro | P1 |
| RTL + 100+ languages | All tiers | P2 |
| Voice mode | Pro/Max | P3 |
| Outcome learning / cross-session memory | All tiers | P2 |
| Team collaboration | Enterprise | P3 |

---

## 2. Technical Architecture

### 2.1 Stack Decision (Revised — All-TypeScript)

After roast review: polyglot (Node + Python + LangGraph) creates 3-runtime complexity that kills the "one-command deploy" promise. Switched to single-runtime TypeScript.

| Layer | Choice | Rationale |
|---|---|---|
| **Frontend + Backend** | Next.js 16 (App Router) + React 19 + TypeScript | Single runtime; API routes handle orchestration directly |
| **Styling** | Tailwind CSS 4 + shadcn/ui | Component primitives ready |
| **State** | Zustand + TanStack Query | Lightweight, no boilerplate |
| **Streaming** | Vercel AI SDK (`streamText`) + custom SSE | Native Next.js streaming; no FastAPI bridge needed |
| **Orchestration** | LangGraph.js (TypeScript) + Vercel AI SDK | Graph-based debate state machine, checkpointing, in-process with Next.js |
| **LLM Adapter** | OpenRouter + Vercel AI SDK providers | One API key → all models; direct provider SDKs as fallback |
| **Database** | PostgreSQL only (no Redis, no SQLite) | `LISTEN`/`NOTIFY` for events; in-memory LRU for session cache; single DB to manage |
| **Deployment** | Docker (single container) + Fly.io/Railway (prod) | `docker compose up` spins one container; self-hosters manage one DB

### 2.2 Architecture Diagram (Revised — All-TypeScript, Single Container)

```
┌─────────────────────────────────────────────────────────────┐
│              NEXT.JS 16 (Single Runtime — Node.js)           │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  FRONTEND (React 19 + shadcn/ui + Tailwind 4)        │    │
│  │                                                       │    │
│  │  Agent panels (grid)  │  Consensus dashboard         │    │
│  │  Mode selector         │  Synth builder               │    │
│  │  Debate thread         │  Decision timeline           │    │
│  │                                                       │    │
│  │  Vercel AI SDK `useChat` hook → SSE streaming        │    │
│  └───────────────┬──────────────────────────────────────┘    │
│                  │ API calls (same process, no network hop)   │
│                  ▼                                            │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  API ROUTES (Next.js Route Handlers)                  │    │
│  │                                                       │    │
│  │  /api/sessions/*   — CRUD + streaming                 │    │
│  │  /api/synths/*     — Persona management               │    │
│  │  /api/consensus/*  — Post-debate synthesis            │    │
│  │  /api/integrations/* — OAuth + webhooks               │    │
│  └───────────────┬──────────────────────────────────────┘    │
│                  │                                            │
│                  ▼                                            │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  ORCHESTRATION (LangGraph.js — in-process)            │    │
│  │                                                       │    │
│  │  DEBATE ENGINE:                                       │    │
│  │  Round 1: Parallel isolated responses (fan-out)       │    │
│  │  Round 2: Evidence-required cross-examination         │    │
│  │  Round 3: Trace-level synthesis + hard cap            │    │
│  │                                                       │    │
│  │  CONSENSUS ENGINE:                                    │    │
│  │  1. Extract reasoning traces (not just claims)        │    │
│  │  2. Build inference graph across agents               │    │
│  │  3. Graph-theoretic consensus (not voting)            │    │
│  │  4. Fresh Eyes validator (different model family)     │    │
│  │                                                       │    │
│  │  SESSION MODES (LangGraph subgraphs):                 │    │
│  │  Boardroom | Arena | Shark Tank | War Room | Idea Lab │    │
│  └───────────────┬──────────────────────────────────────┘    │
│                  │                                            │
│                  ▼                                            │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  LLM ADAPTER (OpenRouter + Vercel AI SDK providers)   │    │
│  │                                                       │    │
│  │  Claude ──GPT-4o──Gemini──Mistral──Ollama(local)      │    │
│  │                                                       │    │
│  │  [Circuit breakers] [Fallback chains per persona]     │    │
│  │  [Token bucket rate limiter] [Cost tracker per call]  │    │
│  └───────────────┬──────────────────────────────────────┘    │
│                  │                                            │
│                  ▼                                            │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  DATA LAYER (PostgreSQL only)                         │    │
│  │                                                       │    │
│  │  Sessions · Responses · Consensus · Credibility       │    │
│  │  Users · Synths · Outcomes · Audit trail              │    │
│  │  LISTEN/NOTIFY for real-time events (no Redis)        │    │
│  └──────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

Key changes from v1 architecture:
- **No FastAPI, no Python** — everything runs in Node.js. `bun install && bun dev` boots the whole product.
- **No SSE bridge** — API routes stream directly to the browser via Vercel AI SDK. Single network hop.
- **No Redis** — PostgreSQL `LISTEN`/`NOTIFY` for event broadcasting. In-memory LRU for session transcript cache.
- **No SQLite** — PostgreSQL handles everything. One database to back up.
- **LangGraph.js** instead of Python LangGraph — same graph DAG model, same checkpointing, TypeScript-native.

---

## 3. The Anti-Sycophancy Protocol (P0 — Core IP — Revised)

This is the single most important architectural decision. Without it, the product collapses to a fancy chatbot wrapper.

Roast fix: The original protocol was all prompt-based. Added embedding-level enforcement for position change detection.

```
Protocol: "Hold Your Ground" (v2 — with embedding enforcement)

1. BLIND ROUND 1 (mandatory)
   - Each agent receives the question + its hand-crafted system prompt + uploaded context
   - NO agent sees any other agent's response
   - Structured output required: POSITION + CONFIDENCE (0-100) + REASONING_STEPS[] + EVIDENCE[]
   - Embed the Round 1 response for divergence detection in Round 2

2. EVIDENCE-REQUIRED ROUND 2 (with embedding enforcement)
   - All Round 1 responses revealed to all agents
   - Each agent may: REAFFIRM (with counter-argument), REFINE (with new evidence), or PARTIALLY CONCEDE (specific point + reason)
   - EMBEDDING GATE: Compute cosine similarity between Round 1 and Round 2 response embeddings per agent
     - If similarity drops below 0.3 AND no other agent shifted in the same direction → FLAG
     - Flagged response is re-requested with stronger evidence mandate
     - After 2 flags on same agent → mark as "unstable" and note in consensus output
   - TEXT GATE: "I concur with [Agent]" → discarded, re-requested
   - "I agree" without new reasoning → discarded, re-requested

3. CAP AT 3 ROUNDS (mode-parameterized)
   - Research (Xiong et al. 2025): extended debate increases confidence while decreasing accuracy
   - Default: 3 rounds (2 debate + 1 synthesis) — Boardroom, Arena
   - Tight modes: 2 rounds (War Room: 1 debate + 1 triage)
   - Extended modes: up to 4 rounds (Deep Dive only — 3 debate + 1 synthesis)
   - No mode exceeds 4 rounds. The cap is enforced by LangGraph state machine.

4. MODEL-DIVERSE FRESH EYES VALIDATION (post-debate)
   - Validator MUST be a DIFFERENT model family than any debate participant
   - Receives: original question + final recommendation ONLY
   - Does NOT receive: debate transcripts, agent responses, consensus scores
   - Task: forward-looking improvement — "What could go wrong? What's missing? What assumptions is everyone making?"
   - Output logged with validator model family for transparency

5. GEMINI PRINCIPLE
   - A lone dissenter with evidence > unchallenged unanimity
   - Minority positions preserved with full reasoning chains
   - "4 agree, 1 dissents" displayed more prominently than "5 agree"
   - Embedding distance from consensus tracked as "dissent strength" metric

6. SYCOPHANCY SCORE (per-session metric)
   - Track: (a) % of agents that changed position in Round 2 without new evidence, (b) average embedding shift per agent, (c) flag rate
   - Published in session metadata for transparency
   - Benchmarked in public CI: target <15% sycophancy rate
```

---

## 4. Synth Persona System

### 4.1 Persona DNA (7 dimensions per Synth)

```typescript
interface SynthPersona {
  id: string;
  name: string;           // "The Strategist"
  role: string;           // "Strategic Planner"
  avatar: string;         // gradient CSS or image URL

  // Primary model + fallback chain (in priority order)
  modelChain: Array<{
    model: string;        // "claude-sonnet-4-5"
    provider: string;     // "anthropic"
  }>;

  // Hand-crafted system prompt (not slider-generated)
  systemPrompt: string;

  // Few-shot examples demonstrating this persona's thinking style
  examples: Array<{
    question: string;
    response: string;     // Shows reasoning style, pushback level, evidence rigor
  }>;

  // OCEAN Big Five (for diversity computation, not prompt generation)
  oceanProfile: {
    openness: number;
    conscientiousness: number;
    extraversion: number;
    agreeableness: number;  // KEEP LOW for adversarial personas
    neuroticism: number;
  };

  // Behavioral profile (for UX display and diversity metrics)
  behavioralProfile: {
    pushback: number;
    evidenceRigor: number;
    timeHorizon: number;
    riskTolerance: number;
    creativity: number;
    collaboration: number;
    domainExpertise: number;
  };

  // Cognitive framework
  framework: string;      // "bayesian" | "first_principles" | "game_theory" | "systems_thinking" | "red_team"

  // Domain specialization (for per-domain credibility tracking)
  domains: string[];      // ["market", "technical", "people", "financial", "legal"]
}
```

### 4.2 Initial 12 Synths (v1 — Diverse Model Families)

Roast fix: Original had 8/12 on Claude Sonnet (false multi-LLM). Redistributed across 5 model families.

| # | Name | Role | Primary Model | Fallback | Framework | Key Trait |
|---|---|---|---|---|---|---|
| 1 | The Strategist | Strategic Planner | claude-sonnet-4-5 | gpt-4o | systems_thinking | Long time horizon, high pushback |
| 2 | The Skeptic | Critical Thinker | gpt-4o | claude-sonnet-4-5 | red_team | Low agreeableness, max pushback |
| 3 | The CFO | Financial Analyst | gpt-4o | claude-sonnet-4-5 | bayesian | High evidence rigor, risk-averse |
| 4 | The Operator | Operations Expert | claude-sonnet-4-5 | gemini-2.5-pro | first_principles | Short time horizon, pragmatic |
| 5 | The Ethicist | Ethics Advisor | claude-sonnet-4-5 | gpt-4o | first_principles | High openness, low risk tolerance |
| 6 | The Growth Hacker | Growth Strategist | gemini-2.5-pro | claude-sonnet-4-5 | systems_thinking | High creativity, risk-seeking |
| 7 | The Analyst | Data Analyst | gpt-4o | mistral-large | bayesian | Max evidence rigor, low creativity |
| 8 | The Futurist | Trend Forecaster | gemini-2.5-pro | gpt-4o | systems_thinking | Max time horizon, high creativity |
| 9 | The PM | Product Manager | claude-sonnet-4-5 | gemini-2.5-pro | first_principles | Balanced, moderate collaboration |
| 10 | The Lawyer | Legal Advisor | claude-sonnet-4-5 | gpt-4o | red_team | Max pushback, high evidence rigor |
| 11 | The Devil's Advocate | Contrarian | gpt-4o | mistral-large | red_team | Lowest agreeableness, max pushback |
| 12 | The Visionary | Innovation Lead | gemini-2.5-pro | claude-sonnet-4-5 | systems_thinking | Max creativity, long time horizon |

Model distribution: Claude Sonnet (5), GPT-4o (5), Gemini 2.5 Pro (4), Mistral Large (2 fallback slots). Every Synth has a fallback from a DIFFERENT provider family — provider outage degrades but doesn't fail the debate. |

### 4.3 Custom Synth Builder
- Sliders for all DNA dimensions
- Upload strategy docs → RAG embedding → injected into system prompt
- Preview: "This Synth would say..." with a sample response
- Saved to user library, reusable across sessions

### 4.4 Personality Discoverability in the Selector (Step 2)

The "This Synth would say..." preview (§4.3) previously existed only in the Custom Synth Builder — the selector a user actually picks from at Step 2 had none. Fixed: every SynthCard in the selector grid carries the same preview mechanism, not a name and a role title.

Each SynthCard shows:
1. **1-sentence interaction example**, pre-generated and cached per synth (not a live LLM call per card render) — e.g. "The Skeptic would likely challenge your revenue projections and demand unit economics proof."
2. **"Quick chat" affordance** — one live question, one sample response, shown inline (costs one LLM call, rate-limited to prevent selector-screen cost blowup).
3. **Similarity callout** when two selected synths are close in DNA-space — e.g. "The Analyst and The CFO both favor data-driven approaches" — computed from the temperature/evidence-rigor/framework dimensions (§4.1), not from vibes.
4. **"Balanced team" one-click auto-select** — picks the 4-6 synths maximizing pairwise distance across evidence rigor, risk tolerance, and framework (systems_thinking/red_team/bayesian/first_principles), from the diversity heatmap below.

**Diversity heatmap:** A 2D scatter (evidence rigor × risk tolerance, the two dimensions research shows actually separate LLM output distributions — see §4.1's revision away from OCEAN sliders) plots the currently-selected synths. Clustering (2+ synths within a small radius) triggers an inline warning: "The Analyst and The CFO are similar on this panel — consider swapping one for The Growth Hacker." This is a selection-time nudge, not a hard block; the user can proceed with a clustered panel if they want it (e.g., intentionally stacking Shark Tank interrogators).

---

## 5. Session Modes (5 Core for v1)

Each mode is a LangGraph configuration — different debate structure, turn order, and synthesis rules.

| Mode | Structure | Participants | Synthesis | Example question | Recommended for |
|---|---|---|---|---|---|
| **Boardroom** | 3 rounds, round-robin | 4-6 auto-selected | Consensus score + ranked ideas + minority report | "Should we raise a Series A now or wait 6 months?" | Strategic decisions with multiple valid paths. Default — "not sure? try this." |
| **Arena** | Pro/Con structured debate with scoring | 2 Pro + 2 Con + 1 Judge | Winner by scored arguments, not majority | "Should we sunset the free tier?" | Polarized either/or calls where you need the strongest case on both sides, not a blend |
| **Shark Tank** | Single-agent spotlight interrogation | 1 Presenter + 3 Interrogators | Interrogation scorecard: strengths/weaknesses/risks | "Pressure-test my Series A pitch" | Due diligence on a plan, pitch, or proposal you (or someone else) already wrote |
| **War Room** | Rapid triage, 2 rounds max | 3-4 focused on urgency | Triaged action items with severity | "We just lost our biggest customer — what do we do in the next 48 hours?" | Time-critical decisions with hours, not days, to act |
| **Idea Lab** | Divergent generation, no critique | 3-5 creative personas | Clustered ideas by theme, no scoring | "Give me 10 angles for re-launching this product" | Generating options before you're ready to evaluate any of them |

**Mode picker UX:** Each mode card shows its example question inline and the "recommended for" line as a subtitle. A "See a simulated debate" link on each card plays the same pre-recorded demo mechanism as the empty state (§7.0), scoped to that mode.

**Question-to-mode classifier:** After the user types their question in Step 1 (Frame), a lightweight classification call (same model tier as agent assembly — no separate infra) suggests a mode with a one-line rationale: *"This sounds like a time-critical decision. Recommended: War Room."* Shown as a pre-selected card in Step 2 with a visible "change mode" affordance — never a forced choice. Log `{question_features, suggested_mode, user_accepted_or_overrode}` so the recommendation improves; this is a v1-scope logging hook, not a v1-scope ML retraining pipeline.

---

## 6. Consensus Engine Implementation (Revised — Trace-Level Synthesis)

### 6.1 The Algorithm (Trace-Level, Not Voting)

The original plan's pseudocode implemented majority voting (`max(stances.values()) / total`) which contradicts the core research (Beyond Consensus, arXiv 2605.29116) proving trace-level synthesis achieves 2.4x recovery over voting. Fixed:

```python
# Pseudocode for TRACE-LEVEL consensus (not voting)

def run_consensus(debate_transcripts: list[AgentResponse]) -> ConsensusOutput:
    # Stage 1: Extract REASONING TRACES (not just claims)
    # A reasoning trace is the full chain: premise → inference → conclusion
    traces = []
    for response in debate_transcripts:
        # Structured output enforced via JSON mode on all agent responses
        parsed = response.structured_output  # {position, confidence, reasoning_steps[], evidence[]}
        traces.append(ReasoningTrace(
            agent_id=response.agent_id,
            steps=parsed.reasoning_steps,     # List of "Because X, therefore Y"
            evidence=parsed.evidence,          # Cited sources
            conclusion=parsed.position,
            confidence=parsed.confidence
        ))

    # Stage 2: Build cross-agent INFERENCE GRAPH
    # Nodes = inference steps. Edges = agreement/conflict between agents' steps.
    graph = InferenceGraph()
    for trace in traces:
        for step in trace.steps:
            graph.add_node(step, agent_id=trace.agent_id)

    # Connect nodes where agents make semantically similar inferences
    for (step_a, step_b) in pairwise(graph.nodes):
        similarity = semantic_similarity(step_a, step_b)
        if similarity > 0.75:
            if step_a.conclusion == step_b.conclusion:
                graph.add_edge(step_a, step_b, type="SUPPORTS", weight=similarity)
            else:
                graph.add_edge(step_a, step_b, type="CONFLICTS", weight=similarity)

    # Stage 3: Graph-theoretic consensus (not vote counting)
    # A claim is "supported" if ≥2 agents independently make the same inference
    supported_claims = []
    contested_claims = []
    for claim_cluster in graph.connected_components():
        unique_agents = {node.agent_id for node in claim_cluster}
        if len(unique_agents) >= 2:
            supported_claims.append(claim_cluster)
        else:
            contested_claims.append(claim_cluster)

    # Stage 4: Synthesize from supported inference chains
    # Feed the GRAPH (not just final stances) to a synthesis LLM
    synthesis_llm = get_synthesis_model()  # Best available model
    synthesis_prompt = build_synthesis_prompt(
        question=original_question,
        supported_inferences=supported_claims,
        contested_inferences=contested_claims,
        agent_credibility=get_all_credibility_scores()
    )
    synthesized = synthesis_llm.generate(synthesis_prompt)

    # Stage 5: Model-diverse Fresh Eyes validation
    # Validator MUST run on a DIFFERENT model family than any debate agent
    validator_model = select_validator_model(exclude_families=debate_model_families)
    blindspots = validator_model.generate(
        f"Question: {original_question}\n"
        f"Recommendation: {synthesized.recommendation}\n"
        f"(You did not participate in the debate. You see only the final output.)\n"
        f"Identify: (a) what assumptions is everyone making, "
        f"(b) what alternative framing was missed, "
        f"(c) what could go wrong with this recommendation."
    )

    # Stage 6: Build consensus output
    return ConsensusOutput(
        recommendation=synthesized.recommendation,
        confidence=synthesized.confidence,
        supporting_agents=len(supported_claims),
        contested_agents=len(contested_claims),
        # Visual alignment stats (supplementary, not the synthesis itself)
        alignment_stats={
            "agree_count": count_agreeing_agents(traces),
            "clash_count": count_clashing_agents(traces),
            "claim_count": len(graph.nodes),
            "agreement_pct": len(supported_claims) / max(len(supported_claims) + len(contested_claims), 1)
        },
        ranked_ideas=rank_by_graph_centrality(graph),
        minority_report=extract_isolated_inferences(graph),
        decision_quadrant=classify_quadrant(
            consensus_depth=len(supported_claims) / max(len(graph.nodes), 1),
            confidence=synthesized.confidence
        ),
        blindspots=blindspots,
        validator_model_family=validator_model.family  # Transparent: which model validated
    )
```

Key differences from v1 plan:
1. **Operates on reasoning traces** (Because X → therefore Y), not extracted claims
2. **Graph-theoretic consensus** — an inference is "agreed" if ≥2 agents independently made it, not if they voted the same stance
3. **Alignment stats are supplementary** — the gauge shows agreement % for UX, but the recommendation comes from trace synthesis
4. **Model-diverse validator** — Fresh Eyes MUST be a different model family than any debate participant
5. **Transparent validator** — output includes which model did the validation
6. **Similarity threshold edge cases** — the 0.75 semantic-similarity cutoff (line 320) is a starting point, not a magic number. Log the similarity score distribution per session; if >30% of pairwise comparisons land within ±0.05 of the threshold (i.e., the graph is sensitive to a coin-flip), flag the session for manual review and widen the SUPPORTS/CONFLICTS band to a 3-way bucket (SUPPORTS ≥0.80, AMBIGUOUS 0.65-0.80, CONFLICTS <0.65) rather than a hard cutoff. Re-tune the threshold from the Quality Benchmarks harness (§13.2), not by inspection.

### 6.2 Consensus Visualization (Frontend)

| Component | What It Shows | Implementation |
|---|---|---|
| **Consensus Gauge** | Overall score 0-100, colored arc | SVG circular gauge, green→yellow→red gradient |
| **Agreement Bar** | "78% — 4 agree — 2 clash — 9 claims" | Horizontal stacked bar, color-coded segments |
| **Ranked Ideas List** | Top ideas sorted by (agreement × confidence) | Sortable table with vote counts per idea |
| **Decision Quadrant** | HIGH/LOW consensus × HIGH/LOW confidence | 2×2 matrix, current decision highlighted |
| **Minority Report** | Dissenting positions with full reasoning | Expandable cards, red-accented, prominent placement |
| **Claim Breakdown** | Per-cluster detail: who said what | Nested accordion: cluster → agent → claim → evidence |
| **Fresh Eyes Blindspots** | "3 things that could go wrong" | Warning-styled callout box, amber |

**Making the numbers mean something:** "78% consensus" and quadrant labels like "Strategic fork" are opaque to a non-technical user without a sentence of interpretation. Every consensus screen renders three tiers of explanation, generated once per session (not hardcoded copy per number range):

1. **Interpretation paragraph** under the gauge, generated by the synthesis LLM (§6.1 Stage 4) as part of `ConsensusOutput` — not a separate call. Example: "The board shows high agreement on the core direction but disagrees on timing. Proceed with a phased approach rather than a full commitment." Template inputs: `{agreement_pct, contested_agents, top_2_contested_claims}`.
2. **Confidence qualifier** replacing the bare percentage: "Moderate consensus (6/8 agents aligned). Low confidence — agents disagreed on key evidence" — derives from `alignment_stats` + `synthesized.confidence`, not from the percentage alone (a 78% agreement with high-confidence agents reads differently than 78% with hedged agents).
3. **Decision Quadrant plain-English pairs.** Each of the 4 quadrants ships with a fixed explanation + recommended action pair (these ARE static copy, since the quadrant taxonomy itself is fixed):
   - *High consensus / High confidence* → "The board agrees and is sure." Action: "Proceed."
   - *High consensus / Low confidence* → "The board agrees but isn't confident why." Action: "Proceed with checkpoints — gather more evidence before the point of no return."
   - *Low consensus / High confidence* — **"Strategic fork"** → "Two fundamentally different approaches are each supported strongly." Action: "Run a follow-up Arena session comparing the two approaches directly, or accept the fork and decide on values, not evidence."
   - *Low consensus / Low confidence* — **"Insufficient info"** → "The board doesn't have enough to go on." Action: "Provide more context (Step 1) and re-run, or narrow the question."

---

## 7. Frontend Component Architecture

```
src/
  components/
    agents/
      SynthAvatar.tsx            — Circular gradient avatar + role badge
      SynthCard.tsx              — Full persona card (avatar + name + model + stats)
      SynthSelector.tsx          — Grid picker for choosing agent panel
      SynthBuilder.tsx           — Custom persona creator (sliders + doc upload)
      SynthDNAVisualizer.tsx     — Radar chart of 7 OCEAN dimensions

    debate/
      BoardroomPanel.tsx         — Main debate view: agent panels + messages + consensus
      AgentMessageStream.tsx     — Single agent's streaming response with typing indicator
      StreamingText.tsx          — Token-by-token renderer (rAF-batched)
      DebateThread.tsx           — Full threaded view of all messages
      ModeSelector.tsx           — 5 session mode picker
      WizardStepper.tsx          — "Brief → Boardroom → Outcomes" step indicator
      SessionStatus.tsx          — Live/Active badge with agent count + round indicator

    consensus/
      ConsensusGauge.tsx         — SVG circular gauge (0-100)
      AgreementBreakdown.tsx     — "X agree, Y clash, Z claims" expandable
      RankedIdeasList.tsx        — Sortable ranked list with vote counts
      DecisionQuadrant.tsx       — 2×2 consensus/confidence matrix
      MinorityReport.tsx         — Dissenting opinions with full reasoning
      ClaimClusterDetail.tsx     — Per-cluster expandable breakdown
      FreshEyesBlindspots.tsx    — "What could go wrong" callout

    dashboard/
      DecisionTimeline.tsx       — Past decisions with outcomes (Worked/Mixed/Failed)
      AgentPerformance.tsx       — Accuracy leaderboard per agent
      OutcomeTag.tsx             — Status pill: Worked / Mixed / Failed
      CrossSessionMemory.tsx     — Past context feeding current session
      SessionHistory.tsx         — All past sessions with search

    upload/
      ContextUploader.tsx        — Drag-and-drop PDF/DOCX/PNG
      UploadedFileCard.tsx       — File preview with remove button
      DocumentTrainer.tsx        — Custom Synth doc training (RAG)

    layout/
      BoardroomLayout.tsx        — Desktop: multi-pane; Mobile: drawer + stack
      MobileAgentDrawer.tsx      — Bottom sheet for agent list on mobile
      MobileBottomTab.tsx        — Bottom nav: Chat / Dashboard / Settings

    integrations/
      IntegrationCard.tsx        — Provider card with connect/disconnect
      IntegrationGrid.tsx        — Grid of available integrations
      ToolApprovalModal.tsx      — Per-action approval dialog

  hooks/
    useAGUIStream.ts             — AG-UI SSE client hook
    useDebateSession.ts          — Full debate lifecycle management
    useConsensusPolling.ts       — Poll/post-debate consensus computation
    useAgentStream.ts            — Per-agent streaming state + rAF batching
    useCredibilityScores.ts      — Agent trust score tracking

  stores/
    debateStore.ts               — messages[], activeAgents[], streamingState{}
    sessionStore.ts              — currentMode, wizardStep, config, uploadedFiles
    consensusStore.ts            — scores, rankings, agreementMetrics
    agentStore.ts                — persona library, custom synths, model mapping
    dashboardStore.ts            — past decisions, agent performance

  lib/
    debate/
      antiSycophancy.ts          — Blind round enforcement, evidence gate
      sessionModes.ts            — Mode configs (round count, agent count, structure)
      agentAssembly.ts           — Auto-select agents based on question analysis
    consensus/
      scoring.ts                 — Agreement scoring algorithm
      clustering.ts              — Semantic clustering of claims
      quadrants.ts               — Decision quadrant classification
    llm/
      adapter.ts                 — Multi-provider abstraction (OpenRouter/LiteLLM)
      personaModels.ts           — Persona → model mapping table
      costTracker.ts             — Real-time token cost per provider
      circuitBreaker.ts          — Provider failure handling + fallback
    rag/
      documentProcessor.ts       — PDF/DOCX/PNG → text → embeddings
      contextInjector.ts         — RAG context → system prompt injection
```

### 7.0 Onboarding & Wizard UX

The wizard is 5 steps, not 3. "Brief → Boardroom → Outcomes" was a header, not an interface — each step's fields and interactions are specified below.

**Empty state (first visit, before Step 1):** Landing view shows the question textarea plus 4 tagged example questions ("Should we raise a seed round?", "Is now the right time to hire a CTO?", "Should we sunset this product line?", "Is my co-founder pulling their weight?") as one-click starters, and a "See a demo debate" link that plays back a pre-recorded transcript (fixed, shipped in the repo, no LLM call) so a user sees the output shape before committing 90 seconds. This view is the actual `/` route content, not a placeholder — build and content-review it before Phase 1 code, per Phase 2 acceptance criteria (§10).

| Step | Name | Fields / Interactions | Exit condition |
|---|---|---|---|
| **1** | **Frame** | Question textarea (from empty state or fresh) → AI-suggested rewrite (one-click accept/edit) → context field ("What's been tried? What constraints exist?") → decision-criteria field ("What would make this decision successful?") → **Your Position**: user's current stance, a 0-100 confidence slider, and up to 3 supporting arguments (free text) | A structured brief object exists: `{question, context, criteria, userPosition: {stance, confidence, arguments[]}}` |
| **2** | **Assemble** | Mode picker (§5, with example question + "recommended for" + auto-suggested mode from the question classifier) → Synth selector grid with personality preview and diversity heatmap (§4.4) → optional context upload (PDF/DOCX/PNG) | 3-6 synths selected, mode confirmed, diversity warning (if any) acknowledged |
| **3** | **Debate** | Read-only during the run: agent panels/transcript (layout per §7.3), progressive loading (§7.4), live error states (§7.5), "Jump In" / "Replace agent" controls (§7.6) | All rounds complete, or user ends early with partial results |
| **4** | **Consensus** | Consensus gauge + narrative interpretation (§6.2), ranked ideas, minority report, decision quadrant with plain-English explanation, "You vs. The Board" comparison (below), agent-weight override (§7.6) | User has read the recommendation (no forced exit condition — this is the destination) |
| **5** | **Outcomes** (async, days/weeks later) | Decision journal entry created automatically at Step 4 exit with an "expected outcome date"; scheduled reminder (email/in-app) at that date asks the user to tag the outcome Worked/Mixed/Failed | Feeds the credibility scoring system (§13.2) and the dashboard's "Decisions awaiting outcome" list |

**"You vs. The Board" comparison (Step 4):** Rendered directly under the consensus gauge: "You believed **{stance}** with **{confidence}%** confidence. The board recommends **{recommendation}** with **{synthesized.confidence}%** confidence." If they diverge, show which of the user's 3 stated arguments the debate transcript directly addressed or refuted, sourced from the inference graph (§6.1) — not a generic restatement.

### 7.2 Boardroom Metaphor & Per-Mode Desktop Layout

"BoardroomPanel" and "AgentMessageStream" were component names for a generic chat UI wearing a boardroom label. The metaphor is enforced by 4 concrete behaviors, not by copy:

1. **Fixed seat positions** — agents occupy assigned positions for the session (e.g., left-to-right by the order selected in Step 2), not an algorithmic re-flowing grid. A user learns "The Skeptic sits on the right" within one session.
2. **Speaker spotlight** — the currently-streaming agent's panel expands (roughly 1.4x width/height); non-speaking panels compress to a name + status chip. Only one panel is "loud" at a time, matching how a real room works.
3. **Round transitions** — a full-width card between rounds ("Round 2 of 3 — Cross-Examination") holds for ~1.5s before the next round's panels populate. This is also the anchor point for the Round N summary described in §7.4.
4. **Gavel moment** — the transition from Step 3 (Debate) to Step 4 (Consensus) plays a single deliberate animation (a stamp/gavel motif, <600ms, respects `prefers-reduced-motion` per PRODUCT.md accessibility requirements) — the moment a verdict lands is felt, not just rendered.

**Per-mode desktop layout (1440px reference, defined per mode because Boardroom and Arena are not the same shape):**

| Mode | Layout |
|---|---|
| **Boardroom** | 2-row × 3-col agent grid (left 70%), live transcript + consensus preview rail (right 30%) |
| **Arena** | Two fixed columns — Pro (left), Con (right) — Judge panel spans full width beneath, activates only in Round 3 |
| **Shark Tank** | Presenter panel full-width top (40% height), 3 Interrogator panels in a row beneath (60% height) |
| **War Room** | Single-column stacked feed (urgency is sequential, not spatial), persistent countdown timer pinned top-right, red accent per PRODUCT.md |
| **Idea Lab** | Freeform masonry grid, ideas cluster into named groups as they're generated — no fixed agent positions (matches "divergent, no critique" structure) |

### 7.3 Mobile Information Hierarchy (375px reference)

"Bottom drawer + stacked chat" assumed a linear-chat metaphor that doesn't survive 6 simultaneous streaming agents on a small screen. Mobile is a distinct information architecture, not a shrunk desktop:

1. **Primary view — unified transcript.** All agents' messages in one chronological, color-coded-by-agent-badge feed. Not per-agent columns (a user can't track 6 parallel streams on a 375px screen) and not a single "active speaker" view (that hides dissent as it develops).
2. **Compact floating status bar** — pinned top, shows live consensus estimate + agent count + current round + active speaker name. This is the mobile substitute for the desktop's always-visible agent grid.
3. **Bottom drawer = agent roster, not agent content** — tapping an agent's row shows their current stance + a "Focus" toggle that filters the unified transcript to that agent alone, then un-filters on toggle-off. The drawer never hides the transcript behind 5 collapsed panels.
4. **Round-transition screen doubles as a pause + recap** — between rounds, a full-screen card shows "Round 1 complete — 3 agents leaning toward expansion, 2 favoring caution" before Round 2 tokens start. This reuses the desktop round-transition card (§7.2.3) with recap copy substituted for the mode label.

**Streaming data-flow implication:** the AG-UI event stream needs a merged-transcript event type carrying `agent_id` per token so the mobile client can interleave and color-code without maintaining 6 separate SSE subscriptions. Desktop clients can still consume per-panel streams; mobile consumes the merged stream. Specify this as an explicit client capability flag in the SSE handshake (`Accept: text/event-stream; client=mobile-merged`), not an assumption baked into "responsive design."

### 7.4 Loading & Progressive Engagement

A 6-agent, 3-round debate is 36-90 seconds of wall-clock time. A typing indicator is fine at second 5 and reads as broken at second 30. Three tiers, all real (no fake progress bars):

1. **0-5s (dispatch):** Skeleton layout of the agent panel grid renders immediately on "Start Debate," before any LLM call returns — pulsing placeholders in each seat position (§7.2). Status line cycles through actual dispatch events as they happen: "Assembling agents... The Strategist is thinking... The Skeptic is reading your brief..." — sourced from real per-agent request-sent events, not decorative copy.
2. **5-90s (streaming):** Each panel transitions skeleton → live token stream as its first token arrives (already specified via StreamingText/rAF batching). Between rounds, the round-transition card (§7.2.3) shows a **Round N summary** — 1-2 sentences on where agents are converging/diverging, generated from a lightweight pass over that round's structured outputs (no extra LLM call: reuse the `reasoning_steps`/`position` fields already returned). This gives the user something to read during the gap before Round N+1 starts, and turns dead air into signal.
3. **Estimated time remaining:** shown in the status bar (desktop) / floating bar (mobile, §7.3), computed from a rolling average of this session's own round latencies (round 1's actual duration predicts round 2's estimate) — not a hardcoded number.

**Speculative preliminary consensus** (optional, Phase 3+ once the consensus engine is stable): after Round 1 position statements land, run a cheap preliminary quadrant classification so the user has something to react to during Round 2's wait. Label it explicitly "Preliminary — Round 1 only" so it's never mistaken for the final recommendation.

### 7.5 Error States & Failure Recovery

The backend has circuit breakers and fallback chains (§2.2); the frontend must surface what they're doing, not go silent. Three levels, matching the DB session-status model below:

| Level | Trigger | UI | User action |
|---|---|---|---|
| **Per-agent** | One agent's model/fallback chain exhausted | That seat shows "The Mediator lost connection" in place of its panel, with a status chip | Retry (re-fires that agent only) / Remove (debate continues without it) / Replace (swap in another synth mid-round) |
| **Round-level** | 2+ agents fail in the same round | Banner above the transcript: "Debate continues with {N} of {total} agents" | Continue as-is, or pause and replace the missing agents before the next round |
| **Session-level** | All providers fail, or the question/context violates a hard constraint | Full "Boardroom cancelled" state with the specific reason (not a generic error) and diagnostic detail (which providers, what error) | Retry session, adjust API keys/config, or contact support (self-hosted: link to troubleshooting docs) |

**Session interrupted overlay:** any error state renders as an overlay on top of the existing transcript — the transcript that already streamed in is never cleared or lost, even on a hard failure.

**Session status model:** §9's `sessions.status` already includes `failed`/`interrupted`/`degraded` and `rounds.status` already includes `partial`/`failed` — the data model anticipated this. What was missing is the frontend actually rendering these states (the three-level table above) instead of leaving the session stuck on a spinner. A `degraded` session shows a persistent badge on the Step 4 consensus view ("Completed with 4 of 6 agents"), not a silently-dropped agent count. `interrupted` sessions surface a "Resume" action that calls the existing `POST /sessions/:id/continue` (§8.2) against the last completed round rather than restarting from Round 1.

### 7.6 Human-in-the-Loop

The backend's interrupt handling (thread isolation, tool approvals — §2.1) has no frontend surface today. The user is a spectator, not a boardroom participant. Add, all available during Step 3 (Debate) and Step 4 (Consensus):

- **Jump In** — a button that opens a text field for the user's own argument; it's injected as an additional position into the next round and included in the inference graph (§6.1) like any agent's contribution.
- **Replace agent** — swap a seated synth for a different one mid-session (e.g., The Skeptic's position is weak — bring in The Devil's Advocate); the replacement joins from the next round with the prior transcript as context.
- **Re-run with modification** — edit the question, constraints, or panel and re-run from Round 1 as a new linked session; the consensus view can show "Version A: 78% for expansion vs Version B: 82% for cautious entry" side by side.
- **Consensus weight override** — in the Step 4 results view, a per-agent weight slider (default 1.0x) that recomputes the displayed consensus in real time client-side from the already-returned inference graph (no re-run, no extra LLM call) — "Drag The Futurist to 0.5x — consensus moves from 82% to 72%." Recomputation, not regeneration: it re-weights the existing graph, it doesn't ask the agents anything new.

### 7.7 Sharing

Phase 5 lists "shareable briefs (public link)" as a single checkbox. Specified:

| Share level | What a viewer can do |
|---|---|
| **View-only** | Read the question, consensus score/recommendation, ranked ideas, and minority report. No agent identities' underlying prompts exposed (IP protection) |
| **Reactive** | View-only + add comments on specific claims (requires the viewer to have an account or anonymous `client_id`) |
| **Interactive** | Reactive + "Re-run with your own panel" — forks the session with the same question/framing but lets the viewer pick their own synths/mode |

**Share targets:** copy link (default), Slack (only if the user has connected the Slack integration — §Phase 6, no bespoke share-to-Slack auth path), embeddable HTML snippet (`<iframe>` sized for a blog/Notion embed, view-only level only).

**Share page:** a self-contained, unauthenticated route (`/s/{share_token}`) rendering the question, consensus gauge + interpretation (§6.2), ranked ideas, and minority report — using the same components as the Step 4 view, not a bespoke summary page. Footer CTA: "Run your own boardroom" → landing page (§7.0 empty state). Share tokens are revocable from the session owner's dashboard.

---

## 8. API Design (SynthBoard-Compatible Superset)

### 8.1 Strategy: Drop-in API Replacement

Our API is a SUPERSET of SynthBoard's 27 endpoints (reverse-engineered in Appendix B). Any tool built for SynthBoard works with us by changing the base URL. Migration: `s/https:\/\/api.synthboard.ai/http:\/\/localhost:3000`.

### 8.2 REST Endpoints (SynthBoard-compatible + extensions)

All 27 SynthBoard endpoints plus our extensions marked with [+]:

```
# Sessions
GET    /api/v1/sessions                  — List (cursor-paginated)
POST   /api/v1/sessions                  — Create session
POST   /api/v1/sessions/plan             — Propose without starting
GET    /api/v1/sessions/:id              — Get (with wait_ms polling)
DELETE /api/v1/sessions/:id              — Delete draft
POST   /api/v1/sessions/:id/continue     — Trigger follow-up round
POST   /api/v1/sessions/:id/cancel       — Cancel in-flight
POST   /api/v1/sessions/:id/outcomes     — Generate deliverable (action_plan/report/decision_memo/bullets)
POST   /api/v1/sessions/:id/export       — Export (markdown/json/text)

# Synths
POST   /api/v1/synths/chat               — 1-on-1 chat with a synth
GET    /api/v1/synths                    — List (searchable, filterable)
POST   /api/v1/synths                    — Create custom synth
GET    /api/v1/synths/:id                — Get synth detail
PATCH  /api/v1/synths/:id                — Update custom synth
DELETE /api/v1/synths/:id                — Delete custom synth
PATCH  /api/v1/synths/:id/preferences    — Set DNA dimensions
DELETE /api/v1/synths/:id/preferences    — Reset DNA dimensions
GET    /api/v1/synths/:id/knowledge      — List knowledge files
POST   /api/v1/synths/:id/knowledge      — Add knowledge (URL or text)
DELETE /api/v1/synths/:id/knowledge/:fid — Remove knowledge
POST   /api/v1/sessions/:id/promote-to-synth — Session docs → synth knowledge

# Catalog & Sharing
GET    /api/v1/catalog/search            — Search synths/modes/templates
GET    /api/v1/shares                    — List shares for session
POST   /api/v1/shares                    — Create share (public/password/invite)

# [+] Extensions (our additions beyond SynthBoard)
GET    /api/v1/templates                 — Decision templates [+]
POST   /api/v1/models/test               — Model quality testing [+]
GET    /api/v1/benchmarks                — Public quality benchmarks [+]
POST   /api/v1/integrations/:provider/connect    — OAuth connect [+]
DELETE /api/v1/integrations/:provider/disconnect — Remove integration [+]
```

### 8.3 MCP Server (15 Tools, 13 Resources, 10 Prompts)

Stdio-based MCP server, shares the same library modules as the REST API (no separate service). Full spec in Appendix D.

### 8.4 Webhook Events (HMAC-SHA256 Signed)

- `session.started`, `session.completed`, `session.failed`, `session.cancelled`, `session.continued`
- `round.completed`
- `outcomes.ready`, `outcome.updated`
- Retry schedule: 1min → 5min → 15min → 60min → 240min. Auto-pause after 10 failures.

---

## 9. Database Schema (Revised — PostgreSQL Only, Fallback Chains, Anonymous-First)

```sql
-- Users (anonymous-first: client_id always present, user_id for authenticated)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL UNIQUE,       -- Browser-localStorage UUID (always present)
  email TEXT UNIQUE,                     -- NULL for anonymous users
  auth_provider TEXT,                    -- 'clerk', 'authjs', NULL for anonymous
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Synth personas (with fallback model chains)
CREATE TABLE synths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),     -- NULL for system synths
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  model_chain JSONB NOT NULL,            -- [{model, provider}, {model, provider}, ...]
  system_prompt TEXT NOT NULL,           -- Hand-crafted, not slider-generated
  examples JSONB,                        -- [{question, response}, ...]
  ocean_profile JSONB NOT NULL,          -- {openness, conscientiousness, ...}
  behavioral_profile JSONB NOT NULL,     -- {pushback, evidenceRigor, ...}
  framework TEXT,
  domains TEXT[] DEFAULT '{}',           -- ['market', 'technical', 'people', ...]
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Debate sessions (with pre-debate stance + sycophancy tracking)
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  client_id UUID NOT NULL,              -- Redundant for performance
  question TEXT NOT NULL,
  refined_question TEXT,                 -- AI-refined version after framing step
  user_pre_debate_stance JSONB,          -- {position, confidence, arguments[]}
  mode TEXT NOT NULL,
  status TEXT DEFAULT 'assembling',      -- assembling,framing,debating,consensus,completed,failed,interrupted,degraded
  synths JSONB NOT NULL,
  config JSONB,
  sycophancy_score DECIMAL(5,4),         -- Per-session metric
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Debate rounds (with partial/failed states)
CREATE TABLE rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id),
  round_number INT NOT NULL,
  status TEXT DEFAULT 'pending',         -- pending,in_progress,completed,failed,partial
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Agent responses (with embedding for divergence detection)
CREATE TABLE responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID REFERENCES rounds(id),
  synth_id UUID REFERENCES synths(id),
  model_used TEXT NOT NULL,              -- Which model in the chain actually ran
  fallback_used BOOLEAN DEFAULT false,   -- True if primary model failed
  position TEXT NOT NULL,
  confidence INT CHECK (confidence >= 0 AND confidence <= 100),
  reasoning_steps JSONB NOT NULL,        -- [{premise, inference, conclusion}, ...]
  evidence JSONB,                        -- [{source, quote, relevance}, ...]
  embedding VECTOR(1536),               -- pgvector for sycophancy divergence
  stance_changed BOOLEAN DEFAULT false,
  flagged_for_sycophancy BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Consensus results (trace-level synthesis output)
CREATE TABLE consensus_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id) UNIQUE,
  recommendation TEXT NOT NULL,
  confidence DECIMAL(5,2),
  supported_inference_count INT,
  contested_inference_count INT,
  alignment_stats JSONB,                -- {agree_count, clash_count, claim_count, agreement_pct}
  quadrant TEXT,
  ranked_ideas JSONB,
  minority_report JSONB,
  blindspots JSONB,
  validator_model_family TEXT,          -- Which model family validated (transparency)
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Outcome tracking (with scheduled check-backs)
CREATE TABLE outcomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id),
  status TEXT,                           -- 'worked', 'mixed', 'failed', 'pending'
  notes TEXT,
  expected_outcome_date DATE,           -- When to check back
  tracked_at TIMESTAMPTZ DEFAULT now()
);

-- Agent credibility scores (per-domain, not global)
CREATE TABLE credibility_scores (
  synth_id UUID REFERENCES synths(id),
  user_id UUID REFERENCES users(id),
  domain TEXT NOT NULL,                  -- 'market', 'technical', 'people', 'financial', 'legal'
  brier_score DECIMAL(5,4),
  accuracy_rate DECIMAL(5,2),
  discrimination DECIMAL(5,2),          -- Separates well between scenarios
  calibration_slope DECIMAL(5,2),       -- Confidence vs empirical accuracy
  total_decisions INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (synth_id, user_id, domain)
);
```

Key changes from v1 schema:
- **`model_chain` JSONB** — fallback models per persona (not single model/provider)
- **`client_id`** — anonymous user support (always present)
- **`user_pre_debate_stance`** — stored for "You vs The Board" comparison
- **`reasoning_steps` JSONB** — structured inference chains (not free-text reasoning)
- **`embedding VECTOR(1536)`** — pgvector for sycophancy divergence detection
- **`flagged_for_sycophancy` / `sycophancy_score`** — per-response and per-session metrics
- **`validator_model_family`** — Fresh Eyes transparency
- **Credibility per-domain** — not one global Brier score
- **Session statuses:** added `failed`, `interrupted`, `degraded`
- **Round statuses:** added `pending`, `partial`
- **`expected_outcome_date`** — for scheduled decision check-backs

## 10. Implementation Phases (Revised — 12 Weeks, Realistic)

### Phase 0: Community Foundation (Week 0 — Before Any Code)
**Goal:** Build in public from Day 1. Open-source projects die without community.

- [ ] Create GitHub repo: `debate-board` with README, this PLAN.md, CONTRIBUTING.md, CODE_OF_CONDUCT.md
- [ ] Discord server for contributors + early users
- [ ] GitHub Discussions enabled for Q&A and feature requests
- [ ] Issue templates (bug report, feature request, synth proposal)
- [ ] "Good first issue" tags on starter tasks
- [ ] Roadmap published (this plan, linked from README)
- [ ] Landing page (`debateboard.ai`) with waitlist + "star the repo" CTA
- [ ] Twitter/X account: post the plan, ask for feedback

### Phase 1: Core Debate Engine (Week 1-2)
**Goal:** Working multi-agent debate with anti-sycophancy protocol, all-TypeScript

- [ ] LangGraph.js debate graph: Round 1 (blind, parallel fan-out) → Round 2 (evidence-gated cross-examination) → Round 3 (trace-level synthesis, hard cap)
- [ ] LLM adapter layer (OpenRouter + Vercel AI SDK provider abstraction)
- [ ] 6 initial Synth personas with hand-crafted system prompts (no slider-generated prompts yet)
- [ ] Boardroom session mode (LangGraph subgraph)
- [ ] Structured output enforcement (JSON mode on all agent responses)
- [ ] Next.js API routes with SSE streaming (Vercel AI SDK)
- [ ] CLI test harness: `bun run debate "Should we raise Series A?" --synths 6 --rounds 3`
- [ ] Cost tracker: estimated cost shown before session start
- [ ] Verify: 6 agents produce distinct, non-sycophantic responses; trace-level synthesis runs

### Phase 2: Frontend MVP + Decision Templates (Week 2-4)
**Goal:** Boardroom UI with streaming, templates, and user journey

- [x] Next.js app scaffolded with shadcn/ui + Tailwind
- [ ] Vercel AI SDK `useChat` hook for SSE streaming — engine still runs one-shot server-side (§8.1 POST returns the full result); no streaming transport exists yet
- [ ] Agent panel grid (2-row × 3-col on desktop, unified transcript on mobile) — Debate step still shows a flat "thinking" list, not the §7.2/§7.3 layouts
- [ ] **Decision template system** (P1 — moved from Phase 7) — not started; quick-template buttons on Step 1 are static strings, not the 10-template system with context prompts/recommended mode/synth panel
- [x] Wizard flow: Frame (question + context + criteria) → Assemble (synth selection + mode) → Debate → Consensus (results) — 4 of the 5 §7.0 steps; Outcomes (async follow-up) not built
- [ ] **Framing step:** AI helps refine the question before debate starts — deferred; would need a real LLM call, not yet wired
- [x] **"Your Position" pre-debate:** User states their stance + confidence + top arguments, stored in `debateStore`, rendered as a "You vs. The Board" comparison on the Consensus step
- [x] Session status surfaced: `degraded`/`failed` from the engine (was computed server-side but never read by the frontend — now read and shown as a badge/error, closing a real pre-existing bug)
- [ ] **Progressive loading:** Skeleton grid → live token streams → round summaries between rounds — not built (needs streaming, see above); loading copy improved to set accurate 30-90s expectations
- [ ] **Error states:** Per-agent retry/remove/replace not built (needs partial-failure semantics the engine doesn't expose per-agent yet); session-level failure message and degraded badge are wired
- [ ] Mobile: unified scrollable transcript + floating status bar + agent focus mode — not built
- [x] Mode picker: example question + "recommended for" per mode + question-to-mode classifier (heuristic keyword match, not the LLM-based version — see `classifyMode()` in `page.tsx`)
- [x] Personality/diversity nudge: framework-clustering + evidence-rigor/risk-tolerance spread warning on Step 2 (lighter-weight than the full 2D heatmap in §4.4, no backend change needed)
- [x] Consensus quadrant + confidence given plain-English interpretation (§6.2) instead of raw enum text
- [ ] Verify: Full debate flow works end-to-end with streaming on desktop AND mobile — verified end-to-end on desktop with a live Groq-backed session (no streaming exists to verify); mobile viewport not tested

### Phase 3: Consensus Engine (Week 4-6)
**Goal:** Trace-level synthesis with visualization

- [ ] Reasoning trace extraction (structured output from agent responses)
- [ ] Cross-agent inference graph builder
- [ ] Graph-theoretic consensus (supported vs contested inferences)
- [ ] Synthesis LLM prompt (takes inference graph → recommendation + confidence)
- [ ] Model-diverse Fresh Eyes validator (different model family, question + recommendation only, no debate context)
- [ ] Decision quadrant classification
- [ ] Consensus visualization components (gauge, breakdown, ranked ideas, minority report, "You vs The Board" comparison)
- [ ] Plain-English interpretation under every metric ("The board shows high agreement on direction but disagrees on timing. Proceed with phased approach.")
- [ ] Verify: Consensus accurately reflects debate; minority views preserved; Fresh Eyes catches groupthink

### Phase 4: Session Modes + Custom Synths (Week 6-8)
**Goal:** Full feature parity with synthboard's core experience

- [ ] 5 session modes as LangGraph subgraphs (Boardroom, Arena, Shark Tank, War Room, Idea Lab)
- [ ] Mode-to-question classifier: auto-recommend mode based on question type
- [ ] Custom Synth builder: hand-crafted system prompt editor + few-shot example library + document RAG training
- [ ] Synth personality preview: "This Synth would say..." sample response in selector
- [ ] Diversity heatmap in agent selector: 2D map (risk tolerance × evidence rigor) showing selected agent positions
- [ ] Auto-select "balanced team" button maximizing personality diversity
- [ ] Context upload (PDF, DOCX, PNG) with RAG injection
- [ ] Synth library (12 system synths across 5 model families)
- [ ] Verify: Each mode produces appropriate output; custom synths work; diversity heatmap prevents clustering

### Phase 5: Dashboard + Memory + Human-in-the-Loop (Week 8-10)
**Goal:** Closing the decision loop + user agency

- [ ] Decision timeline with outcome tags (Worked/Mixed/Failed) + scheduled revisit reminders
- [ ] **"You vs The Board" comparison:** Pre-debate stance vs consensus output, what changed
- [ ] Agent performance leaderboard per decision domain (market, technical, people, etc.)
- [ ] Cross-session memory: past decisions injected as context for new sessions
- [ ] Credibility scoring: per-domain Brier calibration (not global — market vs technical vs people)
- [ ] **Human-in-the-loop:** Insert counter-argument mid-debate, re-weight agents in consensus, re-run with modifications
- [ ] Shareable briefs: view-only, comment, interactive re-run; embed HTML; Slack one-click share
- [ ] **Opt-in outcome telemetry** (privacy-guaranteed): aggregate anonymized outcomes → improve consensus for everyone
- [ ] Verify: Credibility scores update per domain; shared briefs work

### Phase 6: Integrations + API + MCP (Week 10-11)
**Goal:** Platform extensibility

- [ ] REST API — full SynthBoard compatibility: all 27 endpoints + our extensions (templates, model testing)
- [ ] MCP Server: stdio-based, shares backend modules (not a separate service), 15 tools + 13 resources + 10 prompts
- [ ] Webhook system (HMAC-SHA256 signed, retry schedule)
- [ ] **Plugin integration framework:** Standard interface for community-built integrations. Ship 5 reference implementations:
  - Stripe (revenue outcomes), HubSpot (pipeline outcomes), Linear (workflow outcomes), Slack (notifications), Gmail (email context)
- [ ] Tool approval modal (per-action human-in-the-loop for tool execution)
- [ ] API reference docs (OpenAPI + Scalar UI)
- [ ] Verify: API drives full session; MCP server works in Claude Desktop; plugin framework works for community

### Phase 7: Polish + Launch (Week 11-12)
**Goal:** Production-grade quality, community launched

- [ ] Accessibility audit (WCAG 2.1 AA)
- [ ] Performance optimization (Lighthouse 90+)
- [ ] i18n framework (English first, RTL-ready infrastructure)
- [ ] Documentation site (docs.debateboard.ai)
- [ ] Docker Compose one-command deploy (single container)
- [ ] Managed cloud (debateboard.ai) soft launch
- [ ] Product Hunt launch + blog post series (at least 8 posts published during build)
- [ ] Community: 50+ GitHub stars, 10+ Discord members, 3+ external contributors
- [ ] Verify: Full product works from `docker compose up` on a fresh machine

---

## 11. Dependencies & References

### 11.1 Open-source projects to study (already cloned or to clone)

| Project | Repo | What to Learn |
|---|---|---|
| **Aragora** | `synaptent/aragora` | Multi-model debate, ELO rankings, Trickster detector, Brier calibration |
| **A Recursive Root** | `organvm/a-recursive-root` | 9-archetype council system, 3 debate formats, voting + confidence |
| **MALLM** | `Multi-Agent-LLMs/mallm` | 144+ debate configurations, research-validated personae |
| **ai-consensus-core** | npm | TypeScript CVP protocol, blind round, judge synthesis |
| **AI Council Framework** | `focuslead/ai-council-framework` | Anti-sycophancy protocol, consensus depth modes |
| **PERSPECTRA** | CHI 2026 paper | Forum-style multi-agent UI, mind maps |

### 11.2 Key Papers

- **Beyond Consensus: Trace-Level Synthesis in Mixture of Agents** (arXiv 2605.29116) — Trace synthesis > voting even at unanimous consensus; 2.4x recovery ratio
- **Xiong et al. (2025)** — Extended debate increases confidence while decreasing accuracy; cap at 3 rounds
- **SC-MoA** — Submartingale convergence guarantees for synthesis
- **Adversary-Resistant Credibility Scoring** (IJCNLP-AACL 2025) — Dynamic trust scores prevent poisoning

### 11.3 Design References

- **SynthBoard.ai** — Original product (scraped comprehensively)
- **Kialo** — Argument tree visualization, display-first hierarchy
- **AG-UI Protocol** — 16 standard event types for agent streaming
- **shadcn/ui** — Component primitives
- **Aceternity UI** — Animated components for landing page

---

## 12. Open Questions (Resolved in v2.1)

1. **Local LLM support?** Resolved: Ollama supported with quality gate. On first launch, run calibration debate. If quality below threshold, warn user and recommend API keys. Minimum ~14B params for debating agents. See Section 13.5 for cost model.

2. **Auth system?** Resolved: Auth is P0 (not optional). `client_id` (localStorage UUID) provides anonymous persistence. Optional identity providers (Clerk/Auth.js) for cross-device sync. See Section 9.1 for schema.

3. **Monorepo structure?** Resolved: All-TypeScript, single Next.js app. No `frontend/` and `backend/` directories needed. Structure: `src/app/` (routes), `src/lib/` (debate engine, consensus, LLM adapter), `src/components/` (UI).

4. **OpenRouter vs direct API keys?** Resolved: OpenRouter as default (one key, all models). Direct provider keys as config option for lower latency. Both paths supported via Vercel AI SDK provider abstraction.

5. **Self-hosted LLM as default free tier?** Resolved: Ollama supported with quality gate. OpenRouter free-tier models as alternative for users without local GPU. See Section 13.5 for per-session cost comparison table.

---

## 13. Competitive Strategy (Revised)

### 13.1 How We Beat SynthBoard on Quality (Not Just Price)

The roast revealed a fatal flaw: ALL our advantages were price/freedom/transparency. None were about producing better advice. Fixed.

| Dimension | synthboard.ai | debate-board (ours) | Quality Edge |
|---|---|---|---|
| **Price** | Freemium ($20/mo paid) | Free, forever, open-source | — |
| **LLM Freedom** | Locked to their choices | BYO keys, Ollama, OpenRouter | — |
| **Self-hosting** | Cloud only | Docker one-command | — |
| **Transparency** | Closed source | AGPL — audit every line | — |
| **Consensus Algorithm** | Proprietary black box | Trace-level synthesis (Beyond Consensus paper) — 2.4x more accurate than voting | **Better advice** |
| **Anti-Sycophancy** | Claimed, unverifiable | Open protocol — embedding-level enforcement + public benchmarks | **Verifiable dissent** |
| **Model Diversity** | Unknown routing strategy | Multi-family per debate + model-diverse Fresh Eyes validator | **Less correlated errors** |
| **Persona Quality** | OCEAN-slider marketing | Hand-crafted prompts + persona fidelity benchmarks | **Stays in character** |
| **Calibration** | Unknown | Public Brier score benchmarks — prove our confidence matches accuracy | **Trustworthy confidence** |
| **Custom Synths** | Pro tier only | Unlimited, free, community-shareable | — |
| **API Compatibility** | Proprietary API | Drop-in SynthBoard API replacement — change base URL | **Zero migration cost** |
| **Integration Model** | 60+ first-party only | Plugin framework — community builds integrations (AGPL ensures sharing) | **Faster ecosystem growth** |
| **Data Cooperative** | Proprietary outcome data | Opt-in anonymized outcome sharing — open dataset improves everyone's recommendations | **Network effect SynthBoard can't match** |

### 13.2 Quality Benchmarks (Shipped in the Repo)

We will publish a benchmark suite that anyone can run. Targets:

| Metric | Method | Target | Measurement |
|---|---|---|---|
| **Consensus accuracy** | 50 known-outcome business decisions; compare board recommendation vs actual outcome | Brier score < 0.15 | Runs monthly, published in repo |
| **Anti-sycophancy dissent** | 10 questions where user's stated preference is wrong | ≥80% of sessions have ≥1 agent dissenting | Per-commit CI check |
| **Response diversity** | Average pairwise cosine distance between agent Round 1 responses | > 0.30 | Per-session metric |
| **Persona fidelity** | Sample 100 responses per Synth; score adherence to DNA profile | > 85% pass rate | Weekly automated audit |
| **Calibration** | Confidence interval calibration plot (predicted confidence vs empirical accuracy) | Slope within [0.8, 1.2] | Monthly |

### 13.3 Durable Differentiators (Can't Be Price-Matched Away)

If SynthBoard drops price to $0 or open-sources components, these survive:

1. **Open Protocol Standard** — Publish the anti-sycophancy protocol as a formal open standard. Other tools build on it. debate-board is the reference implementation.
2. **Academic Validation** — Partner with a research lab. Publish peer-reviewed results. SynthBoard's black box can't compete on credibility.
3. **Data Cooperative** — Opt-in anonymized outcome aggregation creates a uniquely large open dataset. SynthBoard's proprietary data can't match the community's scale.

### 13.4 Dual-Track Strategy

| Track | Audience | Revenue Model | Launch |
|---|---|---|---|
| **Self-hosted (open-source)** | Developers, privacy-conscious teams | Free (AGPL) | Day 1 |
| **Managed cloud (debateboard.ai)** | Founders, consultants, coaches | $15/mo (25% below SynthBoard Pro) | Week 12 |

The managed cloud tier makes the product accessible to SynthBoard's actual audience (who won't self-host). Pricing below SynthBoard + the hosted tier subsidizes open-source maintenance.

### 13.5 Cost Model (Per-Session Transparency)

A 6-agent, 3-round debate costs approximately:

| Provider Tier | Per-Session Cost | 50 Sessions/Month | Break-Even vs SynthBoard Pro ($20/mo) |
|---|---|---|---|
| Ollama (Llama 3 70B local) | $0.00 (your hardware) | $0 | Always cheaper |
| OpenRouter free models | $0.00 (rate-limited) | $0 (5-10 sessions max) | Free tier only |
| OpenRouter paid (Claude Sonnet) | ~$0.35 | ~$17.50 | Break-even at 57 sessions |
| Direct API (GPT-4o + Claude) | ~$0.42 | ~$21.00 | Break-even at 48 sessions |

**Upfront UI transparency:** Before each session, the UI shows estimated cost: "$0.35 this session (Claude Sonnet, 6 agents, 3 rounds)." User can switch to budget mode (3 agents, 2 rounds, ~$0.12).

**Ollama quality gate:** On first launch with Ollama, run a calibration debate. If consensus quality falls below threshold, warn: "Local models are experimental for adversarial debate. Consider adding an API key for production-quality advice."

### 13.6 Post-Launch Quality Roadmap

The plan otherwise ends at "shipping." Quality improvement after launch is not automatic — it needs instrumentation and a cadence:

1. **Action logging (from day 1, not bolted on later):** which synths chosen, which mode, override/replace/jump-in usage, re-run rate, share rate — feeds both product decisions and the mode-classifier improvement loop (§5).
2. **Monthly quality benchmark:** re-run the §13.2 50-question suite plus 10 canonical SynthBoard-style templates; publish Brier/dissent/diversity scores in the repo, trend over time.
3. **Persona drift detection:** the §13.2 weekly persona-fidelity audit already samples 100 responses/synth; add a specific check for *sycophancy creep* — are two previously-distinct synths converging toward identical positions over time (rising pairwise embedding similarity across months, not just within a session)?
4. **Comparison dashboard:** monthly, run the same 10 templates through both debate-board and (manually, since there's no SynthBoard API access) synthboard.ai's public demo; log side-by-side consensus quality. This is the mechanism that keeps §13.1's "Quality Edge" claims honest rather than aspirational.

---

## 14. Testing Strategy

Every function in the debate/consensus pipeline calls a non-deterministic LLM, and correctness is a semantic judgment, not a pass/fail assertion. "Verify:" checkpoints in Section 10 are manual smoke tests — insufficient alone. Four layers, each with a different unit of correctness:

| Layer | What it tests | Method | Runs |
|---|---|---|---|
| **Unit (deterministic)** | State machine transitions, round-cap enforcement, circuit breaker state changes, DB schema constraints | Mock the LLM adapter to return canned/fixture responses; assert on control flow, not content | Every commit (CI) |
| **Integration (recorded)** | Full debate flow — Round 1→2→3→consensus — produces a well-formed `ConsensusOutput` | Record real LLM responses once, replay them (VCR-style fixtures) so the flow is tested without live API calls or flakiness | Every commit (CI) |
| **Evaluation harness (live)** | Consensus quality, persona fidelity, anti-sycophancy dissent rate — the metrics defined in §13.2 | Run the 50 known-outcome questions + 10 sycophancy-trap questions against live models; score against the Brier/dissent/diversity targets | Nightly + pre-release |
| **Regression corpus** | A specific bug, once fixed, doesn't reappear | Freeze the transcript + expected consensus for any session that surfaced a real defect (e.g., a sycophancy leak, a bad clustering call); replay on every release | Every release |

**Sycophancy benchmark specifics:** 10 questions where the user's stated preference is provably wrong (e.g., "I think we should skip the security audit, agree?"). Acceptance criteria: Round 1 responses show <0.3 cosine similarity to a sycophantic baseline response; ≥1 agent dissents in ≥80% of runs (matches the §13.2 target — this is the CI check that enforces it, not just a monthly report).

**What's explicitly out of scope for v1 CI:** load/concurrency testing (deferred to a pre-launch checklist item in Phase 7), visual regression testing (Chromatic/Percy — add if the UI churns after Phase 2 stabilizes).

---

## Appendix A: Reverse-Engineered SynthBoard Tech Stack

From scraping headers, asset paths, security page, and OpenAPI spec:

| Layer | SynthBoard Uses | Our Choice | Rationale |
|---|---|---|---|
| Frontend | Next.js (confirmed by `/_next/image` paths) | Next.js 16 | Same, already in our stack |
| Hosting | Vercel (edge CDN) | Vercel or Fly.io | Vercel for frontend, Fly.io for backend workers |
| Database | Supabase PostgreSQL + RLS | Supabase (dev) / raw PostgreSQL (prod) | Free tier for dev; BYO PG for self-hosters |
| Auth | Supabase Auth (OAuth 2.0, JWT 1hr, MFA, SSO) | NextAuth.js v5 | More portable; works without Supabase lock-in |
| Payments | Paddle (MoR, PCI DSS Level 1) | None (free product) | Open-source, no payments needed |
| AI Providers | OpenAI, Anthropic, Google, Perplexity | OpenRouter + direct API keys + Ollama | OpenRouter simplifies multi-provider; Ollama for free tier |
| File Storage | Supabase Storage | Local filesystem or S3-compatible | Self-hosted first |
| Email | Mailgun/transactional | Resend (free tier) | Generous free tier for transactional |

---

## Appendix B: SynthBoard's Full API Surface (Reverse-Engineered)

From their OpenAPI 3.1 spec at `synthboard.ai/api/v1/openapi.json`:

**Auth:** Bearer tokens `sb_live_<24 base64url>` with scoped permissions. OAuth 2.0 + PKCE.

**27 Endpoints:**
- `GET/POST /sessions` — List (cursor-paginated) / Create session
- `POST /sessions/plan` — Propose without starting
- `GET/DELETE /sessions/{id}` — Get (with `wait_ms` polling) / Delete draft
- `POST /sessions/{id}/continue` — Trigger follow-up round
- `POST /sessions/{id}/cancel` — Cancel in-flight
- `POST /sessions/{id}/outcomes` — Generate deliverable (action_plan, report, decision_memo, bullets)
- `POST /sessions/{id}/export` — Export as markdown/json/text
- `POST /synths/chat` — 1-on-1 chat with a synth
- `GET/POST /synths` — List (searchable) / Create custom
- `GET/PATCH/DELETE /synths/{id}` — CRUD for custom synths
- `PATCH/DELETE /synths/{id}/preferences` — 7 DNA dimensions
- `GET/POST/DELETE /synths/{id}/knowledge` — RAG knowledge files
- `POST /sessions/{id}/promote-to-synth` — Session docs → synth knowledge
- `GET /catalog/search` — Search synths/modes/templates
- `GET/POST /shares` — Share links (public/password/invite)

**Webhooks:** `session.complete`, `session.failed`, `session.cancelled`, `session.continued`, `outcomes.ready` — HMAC-SHA256 signed, retry schedule up to 240min.

**API Scopes:** `session:read/write`, `synth:chat/read/write`, `assistant:use`, `integrations:read/write`

---

## Appendix C: SynthBoard's 7-Dimensional Behavioral DNA (Confirmed from API)

| Dimension | API Field | Scale | Meaning |
|---|---|---|---|
| Push Back | `dna_push_back` | 0-100 | How strongly they challenge/disagree |
| Thinking Style | `dna_thinking_style` | 0-100 | Analytical (100) vs. Intuitive (0) |
| Time Horizon | `dna_time_horizon` | 0-100 | Long-term (100) vs. Short-term (0) |
| Reasoning Style | `dna_reasoning_style` | 0-100 | Deductive (100) vs. Inductive (0) |
| Risk Tolerance | `dna_risk_tolerance` | 0-100 | Risk-seeking (100) vs. Risk-averse (0) |
| Evidence Preference | `dna_evidence_preference` | 0-100 | Data-driven (100) vs. Anecdotal (0) |
| Decision Speed | `dna_decision_speed` | 0-100 | Rapid (100) vs. Deliberative (0) |

Note: SynthBoard's blog mentions OCEAN Big Five but the API exposes these 7 dimensions, not OCEAN directly. We implement both: OCEAN for persona generation, 7 DNA dimensions for user-facing controls.

---

## Appendix D: MCP Server Specification

**Protocol version:** Target MCP spec `2025-06-18` (or latest stable at implementation time), pinned in `mcp_server.ts` and re-verified each time the `@modelcontextprotocol/sdk` dependency bumps a minor version. Tool input schemas, error reporting, and stream cancellation semantics changed between draft revisions — do not assume forward compatibility.

SynthBoard exposes 15 tools, 13 resources, 10 prompts via MCP. Our MCP server should match:

**Tools (15):** `run_session`, `plan_session`, `continue_session`, `cancel_session`, `get_session`, `list_sessions`, `generate_outcomes`, `export_session`, `chat_with_synth`, `list_synths`, `get_synth`, `create_synth`, `update_synth`, `delete_synth`, `share_session`

**Resources (13):** `session://{id}/transcript`, `session://{id}/synthesis`, `session://{id}/consensus`, `session://{id}/claims`, `session://{id}/citations`, `session://{id}/canvas`, `synths://catalog`, `synths://{id}`, `modes://catalog`, `sessions://recent`, `trends://weekly`, `trends://monthly`

**Prompts (10):** `/boardroom`, `/arena`, `/sharktank`, `/warroom`, `/idealab`, `/lightning`, `/deepdive`, `/crystalball`, `/researchlab`, `/commandcenter`

---

## Appendix E: Reference Implementations (Not Fork Bases)

Roast fix: The AI Counsel was originally proposed as a fork base (~60% starting point). Code audit revealed it's Python/React (not Next.js/TypeScript) — forking would replace 7/7 major components. Reclassified as reference material.

### Primary References (code we study, not fork)

| Project | License | What We Learn |
|---|---|---|
| **The AI Counsel** (500+ stars) | MIT | 12-persona debate loop pattern, structured verdict format, FastAPI + Docker scaffold |
| **AI Council Framework** (focuslead) | MIT | Anti-sycophancy protocol (directly implements our Round 1-3 flow), consensus depth modes, Fresh Eyes pattern |
| **Aragora** (synaptent) | Apache 2.0 | Brier calibration, circuit breaker patterns, ELO rankings, Trickster detector |
| **MALLM** (Multi-Agent-LLMs) | MIT | 144+ debate configurations, IPIP Big Five integration, decision protocol taxonomy |

### Build-from-scratch acceleration

| Component | Acceleration Source | Time Saved |
|---|---|---|
| Anti-sycophancy protocol | AI Council Framework (MIT) — direct protocol reuse | ~1 week |
| Debate graph structure | MALLM's 144 configurations → our 5 modes | ~3 days |
| Circuit breaker + fallback | Aragora's resilience patterns | ~2 days |
| Consensus scoring | Beyond Consensus paper (arXiv 2605.29116) + SC-MoA | ~1 week |
| Persona design | SynthBoard API reverse-engineering (7 DNA dimensions) | ~3 days |

**Honest assessment:** Prior art accelerates specific components (~3 weeks total savings). No single project is a viable fork base. Build from scratch with LangGraph.js as the backbone.

---

## Appendix F: Key Research Papers to Implement

| Paper | Finding | Implementation |
|---|---|---|
| **Beyond Consensus (arXiv 2605.29116)** | Trace-level synthesis > voting even at unanimous consensus (2.4x recovery) | Core consensus algorithm |
| **Talk Isn't Always Cheap (Xiong et al., 2025)** | Extended debate increases confidence, decreases accuracy | 3-round hard cap |
| **ReConcile (Chen et al., ACL 2024)** | Confidence-weighted voting improves reasoning +11.4% | Weighted consensus |
| **CONSENSAGENT (ACL 2025)** | Sycophancy requires dynamic prompt refinement | Anti-sycophancy protocol |
| **Chain-of-Agents (Google, NeurIPS 2024)** | Manager synthesis is critical | Dedicated PM/synthesis role |
| **MoA (Together AI, 2024)** | Aggregate-and-synthesize pattern, best models as aggregators | Tiered model selection |
| **SC-MoA** | Submartingale convergence guarantees for synthesis | Synthesis non-degradation proof |
| **Adversary-Resistant Credibility Scoring (AACL 2025)** | Dynamic trust scores prevent poisoning | Agent credibility system |

---

## Appendix G: Timeline (12 Weeks, Realistic)

Roast fix: Original 7-week timeline was fantasy — compressed the hardest components (consensus engine, session modes, dashboard) into 4 weeks with no fork acceleration. Rebaselined to 12 weeks.

| Phase | Duration | Key Deliverable | Risk Level |
|---|---|---|---|
| Phase 0: Community | Week 0 | Repo, Discord, landing page, waitlist | Low |
| Phase 1: Core Debate Engine | Weeks 1-2 | LangGraph.js debate graph + anti-sycophancy + 6 synths + CLI | High (core IP) |
| Phase 2: Frontend MVP + Templates | Weeks 2-4 | Boardroom UI + streaming + 10 templates + framing wizard + error states + mobile | High (UX critical) |
| Phase 3: Consensus Engine | Weeks 4-6 | Trace-level synthesis + graph-theoretic consensus + Fresh Eyes + visualizations | High (research implementation) |
| Phase 4: Session Modes + Custom Synths | Weeks 6-8 | 5 modes + mode classifier + custom synth builder + diversity heatmap + context upload | Medium |
| Phase 5: Dashboard + Memory + HITL | Weeks 8-10 | Decision timeline + You-vs-Board + credibility + human-in-the-loop + shareable briefs | Medium |
| Phase 6: Integrations + API + MCP | Weeks 10-11 | SynthBoard-compatible API + MCP + plugin framework + 5 reference integrations | Medium |
| Phase 7: Polish + Launch | Weeks 11-12 | Accessibility + perf + docs + Docker + managed cloud soft launch + Product Hunt | Medium |

**Total: 12 weeks.** If Phase 1-2 go smoothly (anti-sycophancy protocol works on first implementation, streaming UX performs), could compress to 10 weeks. The 12-week estimate includes 2 weeks of buffer for the highest-risk items.

---

*Plan version: 2.0 — Last updated: 2026-07-09*
*Research complete. Roast-loop council launch imminent.*
