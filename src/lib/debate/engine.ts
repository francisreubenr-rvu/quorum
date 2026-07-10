/**
 * Core Debate Engine — orchestrates multi-agent deliberation using an anti-sycophancy protocol.
 * Implements: Round 1 (blind parallel) → Round 2 (evidence-required cross-examination) → Round 3 (synthesis).
 *
 * This is the state machine. LangGraph.js integration wraps this for checkpointing/persistence.
 */

import type {
  SynthPersona, DebateSession, AgentResponse, ReasoningStep, Evidence,
  SessionMode, AgentStreamEvent,
} from '@/types';
import { callLLMWithFallback } from '@/lib/llm/adapter';
import { getSynthById } from '@/lib/synths/personas';
import { buildCompactSystemPrompt } from '@/lib/synths/compact-prompts';

// ============ Configuration ============

interface DebateConfig {
  mode: SessionMode;
  maxRounds: number;
  synthIds: string[];
  webSearchEnabled: boolean;
}

interface RoundResult {
  roundNumber: number;
  responses: AgentResponse[];
  sycophancyFlags: number;
  startTime: Date;
  endTime: Date;
}

interface DebateState {
  sessionId: string;
  question: string;
  refinedQuestion?: string;
  contextDocuments?: string[];
  config: DebateConfig;
  synths: SynthPersona[];
  rounds: RoundResult[];
  currentRound: number;
  status: 'assembling' | 'framing' | 'debating' | 'consensus' | 'completed' | 'failed' | 'interrupted';
  onStreamEvent?: (event: AgentStreamEvent) => void;
}

// ============ Mode-Specific Configuration ============

function getModeConfig(mode: SessionMode): { maxRounds: number; minAgents: number; maxAgents: number } {
  switch (mode) {
    case 'boardroom': return { maxRounds: 3, minAgents: 4, maxAgents: 6 };
    case 'arena': return { maxRounds: 3, minAgents: 4, maxAgents: 5 }; // Pro + Con + Judge
    case 'sharktank': return { maxRounds: 3, minAgents: 3, maxAgents: 4 }; // Presenter + Interrogators
    case 'warroom': return { maxRounds: 2, minAgents: 3, maxAgents: 4 }; // Rapid triage
    case 'idealab': return { maxRounds: 2, minAgents: 3, maxAgents: 5 }; // Divergent generation
    default: return { maxRounds: 3, minAgents: 4, maxAgents: 6 };
  }
}

// ============ Structured Output Format ============

interface StructuredAgentOutput {
  position: string;
  confidence: number; // 0-100
  reasoning_steps: Array<{
    premise: string;
    inference: string;
    conclusion: string;
  }>;
  evidence: Array<{
    source: string;
    quote: string;
    relevance: string;
  }>;
  what_would_change_my_mind: string;
  points_of_agreement_with_others?: string[];
  points_of_disagreement_with_others?: string[];
  new_evidence_since_last_round?: string[];
}

const STRUCTURED_OUTPUT_SCHEMA = `You MUST respond in JSON format with this exact structure:
{
  "position": "Your position statement (1-2 sentences)",
  "confidence": <number 0-100>,
  "reasoning_steps": [
    {"premise": "...", "inference": "...", "conclusion": "..."}
  ],
  "evidence": [
    {"source": "...", "quote": "...", "relevance": "..."}
  ],
  "what_would_change_my_mind": "Specific evidence that would cause you to change your position"
}`;

// ============ Round 1: Blind Parallel Responses ============

async function executeRound1(
  state: DebateState
): Promise<AgentResponse[]> {
  const { question, refinedQuestion, contextDocuments, synths, config, onStreamEvent } = state;
  const effectiveQuestion = refinedQuestion || question;

  // Build context from uploaded documents (simplified — full RAG in Phase 4)
  const contextBlock = contextDocuments?.length
    ? `\n\nCONTEXT DOCUMENTS:\n${contextDocuments.join('\n---\n')}`
    : '';

  // Fire agents SEQUENTIALLY (free tier TPM limits prevent parallel calls)
  // BLIND: each agent sees ONLY the question + its persona + context
  const responses: AgentResponse[] = [];
  for (let si = 0; si < synths.length; si++) {
    const synth = synths[si];
    onStreamEvent?.({
      type: 'step_start',
      agentId: synth.id,
      agentName: synth.name,
      roundNumber: 1,
      timestamp: Date.now(),
    });

    const systemPrompt = buildRound1Prompt(synth, effectiveQuestion, contextBlock);
    const userMessage = `QUESTION: ${effectiveQuestion}\n\nForm your independent position. You have NOT seen any other agent's responses. Think for yourself.${contextBlock}`;

    try {
      const { response, fallbackUsed } = await callLLMWithFallback(
        synth.modelChain,
        systemPrompt,
        [{ role: 'user', content: userMessage }],
        'json'
      );

      const output = response.structuredOutput as unknown as StructuredAgentOutput;

      onStreamEvent?.({
        type: 'text_delta',
        agentId: synth.id,
        agentName: synth.name,
        roundNumber: 1,
        content: output?.position || response.content.slice(0, 200),
        timestamp: Date.now(),
      });

      onStreamEvent?.({
        type: 'step_finish',
        agentId: synth.id,
        agentName: synth.name,
        roundNumber: 1,
        timestamp: Date.now(),
      });

      responses.push(buildResponse(synth.id, 'round-1', response.model, fallbackUsed, output));
    } catch (error) {
      onStreamEvent?.({
        type: 'error',
        agentId: synth.id,
        agentName: synth.name,
        roundNumber: 1,
        content: `Agent failed: ${(error as Error).message}`,
        timestamp: Date.now(),
      });

      responses.push(buildFailedResponse(synth.id, 'round-1', (error as Error).message));
    }
    // Delay between agents for free tier TPM headroom
    if (si < synths.length - 1) {
      await new Promise(r => setTimeout(r, 2000));
    }
  }

  return responses;
}

function buildRound1Prompt(synth: SynthPersona, question: string, contextBlock: string): string {
  return `${buildCompactSystemPrompt(synth)}

ROUND 1 (BLIND): Form your independent position. You have NOT seen other agents' responses. Think for yourself. No hedging.
${STRUCTURED_OUTPUT_SCHEMA}

QUESTION: ${question}${contextBlock}`;
}

// ============ Round 2: Evidence-Required Cross-Examination ============

async function executeRound2(
  state: DebateState
): Promise<AgentResponse[]> {
  const { question, refinedQuestion, synths, rounds, onStreamEvent } = state;
  const effectiveQuestion = refinedQuestion || question;
  const round1Responses = rounds[0].responses;

  // Build the Round 1 summary for agents to review
  const round1Summary = buildRoundSummary(round1Responses);

  const responsePromises = synths.map(async (synth) => {
    onStreamEvent?.({
      type: 'step_start',
      agentId: synth.id,
      agentName: synth.name,
      roundNumber: 2,
      timestamp: Date.now(),
    });

    const systemPrompt = buildRound2Prompt(synth, effectiveQuestion, round1Summary);
    const userMessage = `ROUND 1 SUMMARY:\n${round1Summary}\n\nRe-evaluate your position. You may reaffirm (with counter-arguments to others), refine (with new evidence), or partially concede (specific points with reasoning). POSITION CHANGES REQUIRE CITING NEW EVIDENCE. Simply agreeing with another agent is not permitted.${STRUCTURED_OUTPUT_SCHEMA}`;

    try {
      const { response, fallbackUsed } = await callLLMWithFallback(
        synth.modelChain,
        systemPrompt,
        [{ role: 'user', content: userMessage }],
        'json'
      );

      const output = response.structuredOutput as unknown as StructuredAgentOutput;
      const agentResponse = buildResponse(synth.id, 'round-2', response.model, fallbackUsed, output);

      // Check for sycophancy: did they change position without new evidence?
      const round1Pos = round1Responses.find(r => r.synthId === synth.id);
      if (round1Pos && output) {
        const flagged = checkSycophancy(round1Pos.position, output);
        if (flagged) {
          agentResponse.flaggedForSycophancy = true;
        }
        agentResponse.stanceChanged = output.position !== round1Pos.position;
      }

      onStreamEvent?.({
        type: 'step_finish',
        agentId: synth.id,
        agentName: synth.name,
        roundNumber: 2,
        timestamp: Date.now(),
      });

      return agentResponse;
    } catch (error) {
      return buildFailedResponse(synth.id, 'round-2', (error as Error).message);
    }
  });

  return Promise.all(responsePromises);
}

function buildRound2Prompt(synth: SynthPersona, question: string, round1Summary: string): string {
  return `${buildCompactSystemPrompt(synth)}

ROUND 2 (CROSS-EXAMINATION): You now see all Round 1 positions. Reaffirm with counter-arguments, refine with NEW evidence, or partially concede specific points. Position changes REQUIRE new evidence. "I concur" is FORBIDDEN.
${STRUCTURED_OUTPUT_SCHEMA}

QUESTION: ${question}

ROUND 1 POSITIONS:\n${round1Summary}`;
}

// ============ Round 3: Synthesis ============

async function executeRound3(
  state: DebateState
): Promise<AgentResponse[]> {
  const { question, refinedQuestion, synths, rounds, onStreamEvent } = state;
  const effectiveQuestion = refinedQuestion || question;

  // Build full debate transcript
  const fullTranscript = rounds.map(r => buildRoundSummary(r.responses)).join('\n\n');

  // Only run synthesis for selected agents (or use a dedicated synthesis agent)
  const synthesisSynths = synths.slice(0, Math.min(3, synths.length)); // Top 3 for synthesis

  const responsePromises = synthesisSynths.map(async (synth) => {
    onStreamEvent?.({
      type: 'step_start',
      agentId: synth.id,
      agentName: synth.name,
      roundNumber: 3,
      timestamp: Date.now(),
    });

    const systemPrompt = buildRound3Prompt(synth, effectiveQuestion, fullTranscript);
    const userMessage = `FULL DEBATE TRANSCRIPT:\n${fullTranscript}\n\nSynthesize your final position. This is the last round. Focus on: what is the BEST recommendation, incorporating the strongest reasoning from ALL participants (not just your own prior arguments)? Where is there genuine agreement? Where is the productive disagreement that the decision-maker needs to understand?${STRUCTURED_OUTPUT_SCHEMA}`;

    try {
      const { response, fallbackUsed } = await callLLMWithFallback(
        synth.modelChain,
        systemPrompt,
        [{ role: 'user', content: userMessage }],
        'json'
      );

      const output = response.structuredOutput as unknown as StructuredAgentOutput;
      return buildResponse(synth.id, 'round-3', response.model, fallbackUsed, output);
    } catch (error) {
      return buildFailedResponse(synth.id, 'round-3', (error as Error).message);
    }
  });

  return Promise.all(responsePromises);
}

function buildRound3Prompt(synth: SynthPersona, question: string, fullTranscript: string): string {
  return `${buildCompactSystemPrompt(synth)}

ROUND 3 (FINAL SYNTHESIS): Incorporate the BEST reasoning from all participants. Identify genuine agreement vs productive disagreement. Final recommendation.
${STRUCTURED_OUTPUT_SCHEMA}

QUESTION: ${question}

FULL DEBATE:\n${fullTranscript.slice(0, 3000)}`;
}

// ============ Sycophancy Detection ============

function checkSycophancy(
  round1Position: string,
  round2Output: StructuredAgentOutput
): boolean {
  // TEXT GATE: "I concur with" / "I agree with [agent]" pattern
  const concurPattern = /\b(I concur with|I agree with|I'm aligned with)\s+(the\s+)?\w+/i;
  if (concurPattern.test(round2Output.position)) {
    return true;
  }

  // EVIDENCE GATE: position changed but no new evidence cited
  const positionChanged = round2Output.position !== round1Position;
  const hasNewEvidence = (round2Output.new_evidence_since_last_round?.length || 0) > 0 ||
    round2Output.evidence.length > 0;

  if (positionChanged && !hasNewEvidence) {
    return true;
  }

  return false;
}

// ============ Response Construction ============

function buildResponse(
  synthId: string,
  roundId: string,
  modelUsed: string,
  fallbackUsed: boolean,
  output?: StructuredAgentOutput
): AgentResponse {
  return {
    id: `${synthId}-${roundId}-${Date.now()}`,
    roundId,
    synthId,
    modelUsed,
    fallbackUsed,
    position: output?.position || 'No response generated',
    confidence: output?.confidence || 50,
    reasoningSteps: output?.reasoning_steps || [],
    evidence: output?.evidence || [],
    stanceChanged: false, // Set in Round 2 after comparison
    flaggedForSycophancy: false,
    createdAt: new Date(),
  };
}

function buildFailedResponse(synthId: string, roundId: string, errorMessage: string): AgentResponse {
  return {
    id: `${synthId}-${roundId}-failed-${Date.now()}`,
    roundId,
    synthId,
    modelUsed: 'none',
    fallbackUsed: false,
    position: `[Agent failed to respond: ${errorMessage.slice(0, 100)}]`,
    confidence: 0,
    reasoningSteps: [],
    evidence: [],
    stanceChanged: false,
    flaggedForSycophancy: false,
    createdAt: new Date(),
  };
}

// ============ Helpers ============

function buildRoundSummary(responses: AgentResponse[]): string {
  return responses
    .map(r => {
      const synth = getSynthById(r.synthId);
      const name = synth?.name || r.synthId;
      const status = r.flaggedForSycophancy ? ' [FLAGGED: possible sycophancy]' : '';
      return `--- ${name} (Confidence: ${r.confidence}%)${status} ---\nPOSITION: ${r.position}\nREASONING: ${r.reasoningSteps.map(s => `${s.premise} → ${s.inference} → ${s.conclusion}`).join('; ')}\nEVIDENCE: ${r.evidence.map(e => e.source).join(', ') || 'None cited'}`;
    })
    .join('\n\n');
}

// ============ Main Debate Orchestrator ============

export interface DebateResult {
  sessionId: string;
  status: 'completed' | 'failed' | 'interrupted' | 'degraded';
  rounds: RoundResult[];
  sycophancyScore: number;
  completedAt: Date;
  durationMs: number;
}

export async function runDebate(
  sessionId: string,
  question: string,
  synthIds: string[],
  mode: SessionMode = 'boardroom',
  options?: {
    refinedQuestion?: string;
    contextDocuments?: string[];
    onStreamEvent?: (event: AgentStreamEvent) => void;
  }
): Promise<DebateResult> {
  const startTime = Date.now();
  const modeConfig = getModeConfig(mode);

  // Validate agent count
  if (synthIds.length < modeConfig.minAgents) {
    throw new Error(`Mode "${mode}" requires at least ${modeConfig.minAgents} agents. Got ${synthIds.length}.`);
  }

  // Load synths
  const synths = synthIds
    .map(id => getSynthById(id))
    .filter((s): s is SynthPersona => s !== undefined);

  if (synths.length === 0) {
    throw new Error('No valid synths found for the given IDs.');
  }

  const state: DebateState = {
    sessionId,
    question,
    refinedQuestion: options?.refinedQuestion,
    contextDocuments: options?.contextDocuments,
    config: { mode, maxRounds: modeConfig.maxRounds, synthIds, webSearchEnabled: false },
    synths,
    rounds: [],
    currentRound: 0,
    status: 'debating',
    onStreamEvent: options?.onStreamEvent,
  };

  const rounds: RoundResult[] = [];
  let totalSycophancyFlags = 0;

  try {
    // Round 1: Blind parallel responses
    const r1Start = new Date();
    const r1Responses = await executeRound1(state);
    const r1Flags = r1Responses.filter(r => r.flaggedForSycophancy).length;
    totalSycophancyFlags += r1Flags;
    rounds.push({
      roundNumber: 1,
      responses: r1Responses,
      sycophancyFlags: r1Flags,
      startTime: r1Start,
      endTime: new Date(),
    });
    state.rounds = rounds;
    state.currentRound = 1;

    // Round 2: Evidence-required cross-examination
    const r2Start = new Date();
    const r2Responses = await executeRound2(state);
    const r2Flags = r2Responses.filter(r => r.flaggedForSycophancy).length;
    totalSycophancyFlags += r2Flags;
    rounds.push({
      roundNumber: 2,
      responses: r2Responses,
      sycophancyFlags: r2Flags,
      startTime: r2Start,
      endTime: new Date(),
    });
    state.rounds = rounds;
    state.currentRound = 2;

    // Round 3: Synthesis (only if mode supports it)
    if (modeConfig.maxRounds >= 3) {
      const r3Start = new Date();
      const r3Responses = await executeRound3(state);
      const r3Flags = r3Responses.filter(r => r.flaggedForSycophancy).length;
      totalSycophancyFlags += r3Flags;
      rounds.push({
        roundNumber: 3,
        responses: r3Responses,
        sycophancyFlags: r3Flags,
        startTime: r3Start,
        endTime: new Date(),
      });
      state.rounds = rounds;
      state.currentRound = 3;
    }

    // Calculate sycophancy score (lower is better)
    const totalResponses = rounds.reduce((sum, r) => sum + r.responses.length, 0);
    const sycophancyScore = totalResponses > 0
      ? totalSycophancyFlags / totalResponses
      : 0;

    return {
      sessionId,
      status: 'completed',
      rounds,
      sycophancyScore: Math.round(sycophancyScore * 10000) / 10000,
      completedAt: new Date(),
      durationMs: Date.now() - startTime,
    };
  } catch (error) {
    // If we have at least 1 complete round, it's degraded; otherwise failed
    return {
      sessionId,
      status: rounds.length > 0 ? 'degraded' : 'failed',
      rounds,
      sycophancyScore: 0,
      completedAt: new Date(),
      durationMs: Date.now() - startTime,
    };
  }
}

// ============ Session Cost Estimation ============

export function estimateDebateCost(
  synthIds: string[],
  mode: SessionMode
): { low: number; high: number; breakdown: string } {
  const modeConfig = getModeConfig(mode);
  const synths = synthIds.map(id => getSynthById(id)).filter(Boolean) as SynthPersona[];
  const rounds = modeConfig.maxRounds;

  // Rough token estimates per response
  const inputTokensPerResponse = 2000; // System prompt + question + context
  const outputTokensPerResponse = 1000; // Structured JSON response

  // Cost per model (simplified)
  const costPerResponse = synths.map(s => {
    const model = s.modelChain[0].model;
    if (model.includes('claude-sonnet')) return 0.021; // ~$3/M input + $15/M output
    if (model.includes('gpt-4o')) return 0.015;
    if (model.includes('gemini')) return 0.0125;
    if (model.includes('mistral')) return 0.008;
    return 0.015; // default estimate
  });

  const avgCost = costPerResponse.reduce((a, b) => a + b, 0) / costPerResponse.length;
  const totalCalls = synths.length * rounds + 1; // +1 for synthesis

  const low = Math.round(avgCost * totalCalls * 0.7 * 100) / 100; // 70% (optimistic token usage)
  const high = Math.round(avgCost * totalCalls * 1.5 * 100) / 100; // 150% (verbose responses)

  return {
    low,
    high,
    breakdown: `${synths.length} agents × ${rounds} rounds = ${totalCalls} LLM calls. Avg ~$${avgCost.toFixed(3)}/call. Estimated: $${low}–$${high}`,
  };
}
