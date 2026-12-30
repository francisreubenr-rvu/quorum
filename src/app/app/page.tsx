'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useDebateStore } from '@/stores/debateStore';
import { getSystemSynths, getDiversePanel } from '@/lib/synths/personas';
import type { SynthPersona, SessionMode, DecisionQuadrant, ConsensusResult } from '@/types';
import { quorum, quorumStyleSheet, QuorumButton, HairlineCard, Badge, Label } from '@/components/quorum/ui';
import { MODE_ICONS } from '@/components/quorum/mode-icons';
import { QuorumMarkdown } from '@/components/quorum/markdown';

const MODE_CONFIGS: Array<{
  id: SessionMode; name: string; description: string; example: string; agents: string; recommendedFor: string; keywords: string[];
}> = [
  { id: 'boardroom', name: 'The Boardroom', description: 'Collaborative multi-perspective advice from your full team.', example: '"Should we raise a Series A now or wait?"', agents: '4–6 agents, 3 rounds', recommendedFor: 'Strategic decisions with multiple valid paths. Not sure? Start here.', keywords: ['strategy', 'strategic', 'should we', 'raise', 'expand', 'invest'] },
  { id: 'arena', name: 'The Arena', description: 'Structured debate with clear for/against and scoring.', example: '"Should we pivot from B2C to B2B?"', agents: '2 Pro + 2 Con + 1 Judge', recommendedFor: 'Polarized either/or calls where you need the strongest case on both sides.', keywords: ['pivot', 'versus', 'vs', 'either', 'sunset', 'kill'] },
  { id: 'sharktank', name: 'Shark Tank', description: 'Ruthless interrogation. Exposes every weakness.', example: '"Here is our plan. Tear it apart."', agents: '1 Presenter + 3 Interrogators', recommendedFor: 'Due diligence on a plan, pitch, or proposal you already wrote.', keywords: ['pitch', 'pressure-test', 'plan', 'proposal', 'review my', 'critique'] },
  { id: 'warroom', name: 'War Room', description: 'Crisis management with rapid triage.', example: '"Our biggest client just churned."', agents: '3–4 agents, 2 rounds', recommendedFor: 'Time-critical decisions with hours, not days, to act.', keywords: ['urgent', 'urgently', 'crisis', 'churned', 'emergency', 'immediately', 'right now'] },
  { id: 'idealab', name: 'Idea Lab', description: 'Divergent brainstorming with creative prompts.', example: '"Ten unconventional growth channels?"', agents: '3–5 creative personas', recommendedFor: 'Generating options before you\'re ready to evaluate any of them.', keywords: ['ideas', 'brainstorm', 'angles', 'options', 'ways to'] },
];

/** Heuristic question-to-mode classifier — keyword matching, no LLM call.
 * A placeholder for the LLM-based classifier in docs/planning/plan.md §5; upgrade path is swapping
 * this function for a call through lib/llm/adapter.ts once that's worth the latency/cost. */
function classifyMode(question: string): { mode: SessionMode; rationale: string } | null {
  const q = question.toLowerCase();
  if (q.length < 10) return null;
  for (const m of MODE_CONFIGS) {
    if (m.id === 'boardroom') continue; // boardroom is the fallback default, not a keyword match
    // Word-boundary match — plain .includes() false-positives on short keywords
    // (e.g. "or" matching inside "morning"), so every keyword is checked as a whole word/phrase.
    if (m.keywords.some((k) => new RegExp(`\\b${k}\\b`).test(q))) {
      return { mode: m.id, rationale: m.recommendedFor };
    }
  }
  return null;
}

const QUADRANT_INFO: Record<DecisionQuadrant, { label: string; explanation: string; action: string }> = {
  strong_signal: { label: 'Strong Signal', explanation: 'The board agrees and is sure.', action: 'Proceed.' },
  superficial: { label: 'Superficial Agreement', explanation: "The board agrees but isn't confident why.", action: 'Proceed with checkpoints — gather more evidence before the point of no return.' },
  strategic_fork: { label: 'Strategic Fork', explanation: 'Two fundamentally different approaches are each supported strongly.', action: 'Run a follow-up Arena session comparing the two approaches directly, or accept the fork and decide on values, not evidence.' },
  insufficient_info: { label: 'Insufficient Info', explanation: "The board doesn't have enough to go on.", action: 'Provide more context and re-run, or narrow the question.' },
};

/** The API returns SynthBoard-compatible snake_case (§8.1); the store/types are camelCase.
 * res.json() is untyped, so a naive `store.setConsensus(data.consensus)` type-checks but
 * crashes at runtime on the field-name mismatch — map explicitly instead. */
function mapConsensusResponse(raw: Record<string, unknown>): ConsensusResult {
  const stats = (raw.alignment_stats as Record<string, unknown>) || {};
  return {
    id: '',
    sessionId: '',
    recommendation: (raw.recommendation as string) || '',
    confidence: (raw.confidence as number) ?? 0,
    supportedInferenceCount: 0,
    contestedInferenceCount: 0,
    alignmentStats: {
      agreeCount: (stats.agreeCount as number) ?? (stats.agree_count as number) ?? 0,
      clashCount: (stats.clashCount as number) ?? (stats.clash_count as number) ?? 0,
      claimCount: (stats.claimCount as number) ?? (stats.claim_count as number) ?? 0,
      agreementPct: (stats.agreementPct as number) ?? (stats.agreement_pct as number) ?? 0,
    },
    quadrant: (raw.quadrant as DecisionQuadrant) || 'insufficient_info',
    rankedIdeas: (raw.ranked_ideas as ConsensusResult['rankedIdeas']) || [],
    minorityReport: (raw.minority_report as string) || '',
    blindspots: (raw.blindspots as string) || '',
    validatorModelFamily: (raw.validator_model_family as string) || 'unknown',
    createdAt: new Date(),
  };
}

function confidenceQualifier(agreeCount: number, clashCount: number, confidence: number): string {
  const total = agreeCount + clashCount;
  const alignment = total > 0 ? `${agreeCount}/${total} agents aligned` : 'insufficient data';
  const confidenceLabel = confidence >= 70 ? 'High confidence' : confidence >= 40 ? 'Moderate confidence' : 'Low confidence';
  return `${confidenceLabel} — ${alignment}`;
}

/** Lightweight stand-in for docs/planning/plan.md §4.4's 2D diversity heatmap — flags framework clustering
 * across the selected panel using data already on SynthPersona (no new backend needed). */
function diversityWarning(selected: SynthPersona[]): string | null {
  if (selected.length < 2) return null;
  const frameworkCounts = new Map<string, string[]>();
  for (const s of selected) {
    frameworkCounts.set(s.framework, [...(frameworkCounts.get(s.framework) || []), s.name]);
  }
  for (const [framework, names] of frameworkCounts) {
    if (names.length >= 3) {
      return `${names.join(', ')} all use ${framework.replace(/_/g, ' ')} — this panel may converge quickly rather than genuinely debate.`;
    }
  }
  const evidenceRigors = selected.map((s) => s.behavioralProfile.evidenceRigor);
  const riskTolerances = selected.map((s) => s.behavioralProfile.riskTolerance);
  const spread = (arr: number[]) => Math.max(...arr) - Math.min(...arr);
  if (selected.length >= 3 && spread(evidenceRigors) < 15 && spread(riskTolerances) < 15) {
    return 'This panel is clustered on evidence rigor and risk tolerance — consider swapping one synth for more contrast.';
  }
  return null;
}

function TopNav() {
  return (
    <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 clamp(20px,4vw,48px)', height: 64, borderBottom: `1px solid ${quorum.border}` }}>
      <Link href="/" style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: 18, letterSpacing: '0.06em', color: quorum.ink }}>QUORUM</Link>
      <span style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, color: quorum.inkFaint }}>Assemble your board</span>
    </nav>
  );
}

export default function BoardroomPage() {
  const store = useDebateStore();
  const [synths, setSynths] = useState<SynthPersona[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { setSynths(getSystemSynths()); }, []);

  const modeRecommendation = useMemo(() => classifyMode(store.question), [store.question]);
  const selectedSynths = useMemo(
    () => synths.filter((s) => store.selectedSynthIds.includes(s.id)),
    [synths, store.selectedSynthIds]
  );
  const diversityNote = useMemo(() => diversityWarning(selectedSynths), [selectedSynths]);

  const handleAutoSelect = () => {
    const panel = getDiversePanel(5, []);
    store.setSynths(panel.map(s => s.id));
  };

  const handleStartDebate = async () => {
    if (!store.question.trim() || store.selectedSynthIds.length < 2) return;
    setLoading(true);
    store.setStep('debate');
    store.setIsDebating(true);
    store.setError(null);

    try {
      const res = await fetch('/api/v1/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: store.question,
          mode: store.mode,
          synths: store.selectedSynthIds,
          auto_select: false,
        }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'Session failed'); }
      const data = await res.json();
      store.setSessionStatus(data.status);
      if (data.status === 'failed' || !data.consensus) {
        throw new Error('The board could not reach a consensus — every agent failed to respond. Try again or adjust your panel.');
      }
      store.setSessionId(data.id);
      store.setConsensus(mapConsensusResponse(data.consensus));
      store.setActualCost(data.cost?.actual || 0);
      store.setStep('consensus');
    } catch (error) {
      store.setError((error as Error).message);
    } finally {
      store.setIsDebating(false);
      setLoading(false);
    }
  };

  // ---- Shared Stepper ----
  const Stepper = ({ current }: { current: number }) => {
    const steps = ['Frame', 'Assemble', 'Debate', 'Consensus'];
    return (
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 40, borderBottom: `1px solid ${quorum.border}` }}>
        {steps.map((label, i) => (
          <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{
              fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, letterSpacing: '0.02em',
              color: i < current ? quorum.ink : i === current ? quorum.rustDeep : quorum.muted,
              fontWeight: i === current ? 600 : 400,
            }}>{i + 1}. {label}</span>
            {i < 3 && <span style={{ fontSize: 13, color: quorum.border }}>→</span>}
          </span>
        ))}
      </nav>
    );
  };

  // ---- Step 1: Frame ----
  if (store.step === 'frame') {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: quorum.paper, color: quorum.ink }}>
        <style>{quorumStyleSheet}</style>
        <TopNav />
        <div style={{ margin: '0 auto', width: '100%', maxWidth: 720, padding: '64px 24px', flex: 1 }}>
          <div style={{ marginBottom: 56 }}>
            <h1 style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: 'clamp(2.4rem,5vw,3.2rem)', lineHeight: 1, letterSpacing: '-0.01em', color: quorum.ink, margin: 0 }}>
              Quorum
            </h1>
            <p style={{ marginTop: 18, fontSize: 16, lineHeight: 1.6, color: quorum.inkSoft, maxWidth: '48ch' }}>
              Assemble your advisory board. They will disagree with each other — and with you. The board tells you what you need to hear, not what you want to hear.
            </p>
          </div>

          {/* Question */}
          <div style={{ marginBottom: 40 }}>
            <Label>What decision are you facing?</Label>
            <textarea
              className="qn-input"
              style={{
                width: '100%', padding: 18, fontFamily: 'Georgia, serif', fontSize: 17, lineHeight: 1.6, resize: 'vertical',
                background: quorum.paperDeep, color: quorum.ink,
                border: `1px solid ${quorum.border}`,
                borderBottom: store.question ? `2px solid ${quorum.rust}` : `1px solid ${quorum.border}`,
                borderRadius: 2,
              }}
              rows={3}
              placeholder="What decision are you facing?"
              value={store.question}
              onChange={(e) => store.setQuestion(e.target.value)}
            />
          </div>

          {/* Templates */}
          <div style={{ marginBottom: 40 }}>
            <Label>Quick templates</Label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {['Raise funding or bootstrap?', 'Hire a VP or promote internally?', 'Pivot or stay the course?', 'Enter a new market?', 'Pricing: freemium or trial?'].map((t) => (
                <button
                  key={t}
                  className="qn-btn-ghost"
                  style={{
                    padding: '7px 14px', fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, color: quorum.inkFaint,
                    background: 'transparent', border: `1px solid ${quorum.border}`, borderRadius: 2, cursor: 'pointer',
                  }}
                  onClick={() => store.setQuestion(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Mode Selector */}
          <div style={{ marginBottom: 48 }}>
            <Label>Session mode</Label>
            {modeRecommendation && modeRecommendation.mode !== store.mode && (
              <button
                style={{
                  marginBottom: 12, width: '100%', textAlign: 'left', padding: '14px 16px', fontSize: 13.5, lineHeight: 1.6,
                  background: quorum.accent, border: `1px dashed ${quorum.rust}`, color: quorum.ink, borderRadius: 2, cursor: 'pointer',
                }}
                onClick={() => store.setMode(modeRecommendation.mode)}
              >
                This sounds like a {MODE_CONFIGS.find((m) => m.id === modeRecommendation.mode)?.name} question — {modeRecommendation.rationale} <span style={{ color: quorum.rustDeep, fontStyle: 'italic' }}>Switch mode →</span>
              </button>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
              {MODE_CONFIGS.map((m) => {
                const isSelected = store.mode === m.id;
                const ModeIcon = MODE_ICONS[m.id];
                return (
                  <HairlineCard key={m.id} selected={isSelected} onClick={() => store.setMode(m.id)} style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                    <ModeIcon style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <div style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: 18, color: quorum.ink }}>
                        {m.name}
                      </div>
                      <div style={{ fontSize: 14, marginTop: 3, color: quorum.inkSoft }}>
                        {m.description}
                      </div>
                      <div style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 12.5, marginTop: 6, color: quorum.muted }}>
                        {m.example} — {m.agents}
                      </div>
                      <div style={{ fontSize: 12.5, marginTop: 6, color: quorum.inkFaint }}>
                        {m.recommendedFor}
                      </div>
                    </div>
                  </HairlineCard>
                );
              })}
            </div>
          </div>

          {/* Your Position (optional) */}
          <div style={{ marginBottom: 48 }}>
            <Label>
              Your position <span style={{ color: quorum.muted, fontStyle: 'normal' }}>(optional — lets you compare your instinct to the board&apos;s verdict)</span>
            </Label>
            <textarea
              className="qn-input"
              style={{ marginTop: 6, width: '100%', padding: 14, fontFamily: 'Georgia, serif', fontSize: 14, lineHeight: 1.6, resize: 'vertical', background: quorum.paperDeep, color: quorum.ink, border: `1px solid ${quorum.border}`, borderRadius: 2 }}
              rows={2}
              placeholder="What do you currently believe, and how sure are you?"
              value={store.userStance}
              onChange={(e) => store.setUserStance(e.target.value)}
            />
            {store.userStance && (
              <>
                <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 16 }}>
                  <span style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, color: quorum.inkFaint }}>Confidence</span>
                  <input
                    type="range" min={0} max={100} value={store.userConfidence}
                    onChange={(e) => store.setUserConfidence(Number(e.target.value))}
                    style={{ flex: 1, accentColor: quorum.rust }}
                  />
                  <span style={{ fontFamily: quorum.serif, fontSize: 14, width: 40, textAlign: 'right', color: quorum.rustDeep }}>{store.userConfidence}%</span>
                </div>
                <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {store.userArguments.map((arg, i) => (
                    <input
                      key={i}
                      className="qn-input"
                      style={{ width: '100%', padding: '10px 12px', fontFamily: 'Georgia, serif', fontSize: 13.5, background: quorum.paperDeep, color: quorum.ink, border: `1px solid ${quorum.border}`, borderRadius: 2 }}
                      placeholder={`Supporting argument ${i + 1} (optional)`}
                      value={arg}
                      onChange={(e) => store.setUserArgument(i, e.target.value)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* CTA */}
          <div style={{ textAlign: 'center' }}>
            <QuorumButton
              disabled={store.question.trim().length < 10}
              onClick={() => store.setStep('assemble')}
              style={{ padding: '15px 40px', fontSize: 16 }}
            >
              Assemble the Board
            </QuorumButton>
          </div>
        </div>
      </main>
    );
  }

  // ---- Step 2: Assemble ----
  if (store.step === 'assemble') {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: quorum.paper, color: quorum.ink }}>
        <style>{quorumStyleSheet}</style>
        <TopNav />
        <div style={{ margin: '0 auto', width: '100%', maxWidth: 900, padding: '48px 24px' }}>
          <Stepper current={1} />

          <div style={{ margin: '40px 0' }}>
            <h2 style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: '2rem', lineHeight: 1.2, color: quorum.ink, margin: 0 }}>
              Choose your board
            </h2>
            <p style={{ marginTop: 8, fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13.5, color: quorum.inkFaint }}>
              {store.selectedSynthIds.length} selected · {store.mode} mode
            </p>
          </div>

          <div style={{ marginBottom: 32, display: 'flex', gap: 12 }}>
            <button
              className="qn-btn-outline"
              style={{ padding: '11px 22px', fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13.5, color: quorum.ink, background: 'transparent', border: `1px solid ${quorum.ink}`, borderRadius: 2, cursor: 'pointer' }}
              onClick={handleAutoSelect}
            >
              Auto-select balanced team
            </button>
            <button
              style={{ padding: '11px 22px', fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13.5, color: quorum.inkFaint, background: 'transparent', border: `1px solid ${quorum.border}`, borderRadius: 2, cursor: 'pointer' }}
              onClick={() => store.setSynths([])}
            >
              Clear
            </button>
          </div>

          <div style={{ marginBottom: 40, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 14 }}>
            {synths.map((synth) => {
              const isSelected = store.selectedSynthIds.includes(synth.id);
              return (
                <HairlineCard key={synth.id} selected={isSelected} onClick={() => store.toggleSynth(synth.id)}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                    <h3 style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: 17, lineHeight: 1.3, color: quorum.ink, margin: 0 }}>
                      {synth.name}
                    </h3>
                    <span style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 11, padding: '3px 8px', background: isSelected ? quorum.rust : quorum.paperDeep, color: isSelected ? quorum.paper : quorum.inkFaint, borderRadius: 2, whiteSpace: 'nowrap' }}>
                      {isSelected ? 'Selected' : 'Select'}
                    </span>
                  </div>
                  <div style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, marginBottom: 8, color: quorum.rustDeep }}>
                    {synth.role}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                    <Badge tone="muted">{synth.framework.replace(/_/g, ' ')}</Badge>
                    <Badge tone="muted">{synth.modelChain[0]?.provider}</Badge>
                  </div>
                  <p style={{ fontSize: 13, lineHeight: 1.55, color: quorum.inkFaint, margin: 0, maxWidth: '60ch' }}>
                    {synth.examples[0]?.response?.slice(0, 180)}...
                  </p>
                </HairlineCard>
              );
            })}
          </div>

          {diversityNote && (
            <div style={{ marginBottom: 32, padding: '14px 18px', fontSize: 13.5, lineHeight: 1.6, background: '#E4EAEC', border: `1px solid ${quorum.dissent}`, color: quorum.ink, borderRadius: 2 }}>
              {diversityNote}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button
              style={{ padding: '13px 28px', fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 14, color: quorum.inkFaint, background: 'transparent', border: `1px solid ${quorum.border}`, borderRadius: 2, cursor: 'pointer' }}
              onClick={() => store.setStep('frame')}
            >
              Back
            </button>
            <QuorumButton
              disabled={store.selectedSynthIds.length < 2}
              onClick={handleStartDebate}
            >
              Launch Session ({store.selectedSynthIds.length})
            </QuorumButton>
          </div>
        </div>
      </main>
    );
  }

  // ---- Step 3: Debate (loading) ----
  if (store.step === 'debate') {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: quorum.paper, color: quorum.ink }}>
        <style>{quorumStyleSheet}</style>
        <TopNav />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ padding: '0 24px', textAlign: 'center' }}>
            {loading ? (
              <>
                <div style={{
                  marginBottom: 40, width: 56, height: 56, marginLeft: 'auto', marginRight: 'auto', borderRadius: '50%',
                  border: `3px solid ${quorum.accent}`,
                  borderTopColor: quorum.rust,
                  animation: 'quorum-spin 1.2s linear infinite',
                }} />
                <h2 style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: '1.9rem', marginBottom: 14, color: quorum.ink }}>
                  Your board is debating
                </h2>
                <p style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 14, color: quorum.inkFaint }}>
                  {store.selectedSynthIds.length} agents · {store.mode} · usually 30-90 seconds
                </p>
                <div style={{ marginTop: 40, display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'left', maxWidth: 380, marginLeft: 'auto', marginRight: 'auto' }}>
                  {store.selectedSynthIds.map((id) => {
                    const synth = synths.find(s => s.id === id);
                    return (
                      <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', background: quorum.paperDeep, borderRadius: 2 }}>
                        <div style={{ width: 7, height: 7, flexShrink: 0, borderRadius: '50%', background: quorum.rust, animation: 'quorum-pulse 2s ease-in-out infinite' }} />
                        <span style={{ fontFamily: quorum.serif, fontSize: 15, color: quorum.ink }}>{synth?.name || id}</span>
                        <span style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 12, marginLeft: 'auto', color: quorum.muted }}>thinking</span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : store.error ? (
              <>
                <h2 style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: '1.9rem', marginBottom: 10, color: quorum.ink }}>
                  Session interrupted
                </h2>
                <p role="alert" style={{ fontSize: 14, marginBottom: 28, color: quorum.danger }}>
                  {store.error}
                </p>
                <QuorumButton onClick={() => { store.setStep('assemble'); store.setError(null); }}>
                  Try again
                </QuorumButton>
              </>
            ) : null}
          </div>
        </div>
      </main>
    );
  }

  // ---- Step 4: Consensus ----
  const c = store.consensus;
  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: quorum.paper, color: quorum.ink }}>
      <style>{quorumStyleSheet}</style>
      <TopNav />
      <div style={{ margin: '0 auto', width: '100%', maxWidth: 720, padding: '48px 24px' }}>
        <Stepper current={3} />

        {c ? (
          <>
            {/* Verdict */}
            <div style={{ margin: '48px 0', textAlign: 'center' }}>
              {store.sessionStatus === 'degraded' && (
                <p style={{ marginBottom: 20, fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 12.5, padding: '6px 14px', display: 'inline-block', background: '#F6E2DA', color: quorum.danger, borderRadius: 2 }}>
                  Completed with fewer agents than assembled — some seats failed to respond
                </p>
              )}
              <p style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 14, letterSpacing: '0.02em', marginBottom: 16, color: quorum.rustDeep }}>
                {QUADRANT_INFO[c.quadrant].label}
              </p>
              <div style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: 'clamp(3.2rem,7vw,4.8rem)', lineHeight: 1, marginBottom: 12, color: quorum.rust }}>
                {c.confidence}%
              </div>
              <p style={{ fontSize: 13.5, marginBottom: 24, color: quorum.inkFaint }}>
                {confidenceQualifier(c.alignmentStats.agreeCount, c.alignmentStats.clashCount, c.confidence)} · {c.alignmentStats.claimCount} claims
              </p>
              <div style={{ margin: '0 auto', maxWidth: 440, padding: '20px 26px', textAlign: 'left', background: quorum.paperDeep, border: `1px solid ${quorum.border}`, borderRadius: 2 }}>
                <p style={{ fontSize: 14, lineHeight: 1.6, color: quorum.ink, margin: 0 }}>
                  {QUADRANT_INFO[c.quadrant].explanation}
                </p>
                <p style={{ marginTop: 10, fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13.5, lineHeight: 1.6, color: quorum.rustDeep }}>
                  → {QUADRANT_INFO[c.quadrant].action}
                </p>
              </div>
            </div>

            {/* You vs The Board */}
            {store.userStance && (
              <section style={{ marginBottom: 36, padding: '22px 26px', background: quorum.paperDeep, borderLeft: `2px solid ${quorum.rust}`, borderRadius: 2 }}>
                <h3 style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, marginBottom: 14, color: quorum.inkFaint }}>
                  You vs. The Board
                </h3>
                <p style={{ fontSize: 14, lineHeight: 1.6, color: quorum.ink, margin: 0 }}>
                  You believed <strong>&ldquo;{store.userStance}&rdquo;</strong> with <strong>{store.userConfidence}%</strong> confidence.
                  The board recommends its verdict above with <strong>{c.confidence}%</strong> confidence.
                </p>
                {Math.abs(store.userConfidence - c.confidence) >= 20 && (
                  <p style={{ marginTop: 10, fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, color: quorum.rustDeep }}>
                    That&apos;s a {Math.abs(store.userConfidence - c.confidence)}-point confidence gap — worth reading the reasoning below closely.
                  </p>
                )}
              </section>
            )}

            {/* Recommendation */}
            <section style={{ marginBottom: 36, padding: '32px 34px', background: quorum.accent, border: `1px solid ${quorum.rust}`, borderRadius: 2 }}>
              <h3 style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, marginBottom: 20, color: quorum.rustDeep }}>
                Recommendation
              </h3>
              <div style={{ maxWidth: '65ch' }}>
                <QuorumMarkdown size={17}>{c.recommendation}</QuorumMarkdown>
              </div>
            </section>

            {/* Ranked Ideas */}
            {c.rankedIdeas.length > 0 && (
              <section style={{ marginBottom: 36 }}>
                <h3 style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, marginBottom: 18, color: quorum.inkFaint }}>
                  Top Ranked Ideas
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {c.rankedIdeas.map((idea, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 16, padding: '16px 20px', background: quorum.paperDeep, border: `1px solid ${quorum.border}`, borderRadius: 2 }}>
                      <span style={{ flexShrink: 0, fontFamily: quorum.serif, fontWeight: 600, fontSize: 14, marginTop: 2, padding: '4px 9px', background: quorum.rust, color: quorum.paper, borderRadius: 2 }}>
                        {idea.score}
                      </span>
                      <div>
                        <QuorumMarkdown size={15}>{idea.text}</QuorumMarkdown>
                        {idea.supportingAgents.length > 0 && (
                          <p style={{ marginTop: 8, fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 12, color: quorum.muted }}>
                            Supported by: {idea.supportingAgents.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Minority Report */}
            {c.minorityReport && c.minorityReport !== 'No significant minority positions detected.' && (
              <section style={{ marginBottom: 36, padding: '28px 32px', background: quorum.dissent, borderRadius: 2 }}>
                <h3 style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, marginBottom: 16, color: 'rgba(243,239,228,0.75)' }}>
                  Minority Report
                </h3>
                <p style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: 19, lineHeight: 1.3, marginBottom: 14, color: quorum.paper }}>
                  Don&apos;t ignore the dissent.
                </p>
                <QuorumMarkdown tone="paper" size={15}>{c.minorityReport}</QuorumMarkdown>
              </section>
            )}

            {/* Blindspots */}
            {c.blindspots && (
              <section style={{ marginBottom: 36, padding: '26px 30px', background: quorum.paperDeep, borderLeft: `2px solid ${quorum.rust}`, borderRadius: 2 }}>
                <h3 style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, marginBottom: 14, color: quorum.rustDeep }}>
                  What Could Go Wrong
                </h3>
                <QuorumMarkdown size={14}>{c.blindspots}</QuorumMarkdown>
                <p style={{ marginTop: 12, fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 12, color: quorum.muted }}>
                  Validated by {c.validatorModelFamily}
                </p>
              </section>
            )}

            {/* Footer */}
            <div style={{ marginBottom: 36, display: 'flex', gap: 24, fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 12, color: quorum.muted }}>
              <span>Session {store.sessionId?.slice(0, 24)}</span>
              {store.actualCost !== null && <span>Cost ${store.actualCost.toFixed(4)}</span>}
            </div>

            <div style={{ display: 'flex', gap: 16 }}>
              <QuorumButton onClick={() => store.reset()}>
                New Session
              </QuorumButton>
              <button
                style={{ padding: '13px 28px', fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 14, color: quorum.inkFaint, background: 'transparent', border: `1px solid ${quorum.border}`, borderRadius: 2, cursor: 'pointer' }}
                onClick={() => store.setStep('assemble')}
              >
                Re-run with changes
              </button>
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <p style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 14, marginBottom: 28, color: quorum.inkFaint }}>
              No consensus data available
            </p>
            <QuorumButton onClick={() => store.reset()}>
              Start Over
            </QuorumButton>
          </div>
        )}
      </div>
    </main>
  );
}
