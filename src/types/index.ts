// Core type definitions for debate-board
// Mirrors the database schema in docs/planning/plan.md Section 9

// ============ Synth Personas ============

export interface ModelChainEntry {
  model: string;   // "claude-sonnet-4-5"
  provider: string; // "groq" (all models served via Groq API)
}

export interface OceanProfile {
  openness: number;
  conscientiousness: number;
  extraversion: number;
  agreeableness: number;
  neuroticism: number;
}

export interface BehavioralProfile {
  pushback: number;
  evidenceRigor: number;
  timeHorizon: number;
  riskTolerance: number;
  creativity: number;
  collaboration: number;
  domainExpertise: number;
}

export interface SynthExample {
  question: string;
  response: string;
}

export interface SynthPersona {
  id: string;
  name: string;
  role: string;
  modelChain: ModelChainEntry[];
  systemPrompt: string;
  examples: SynthExample[];
  oceanProfile: OceanProfile;
  behavioralProfile: BehavioralProfile;
  framework: string;
  domains: string[];
  isSystem: boolean;
}

// ============ Sessions & Rounds ============

export type SessionStatus =
  | 'assembling'
  | 'framing'
  | 'debating'
  | 'consensus'
  | 'completed'
  | 'failed'
  | 'interrupted'
  | 'degraded';

export type RoundStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'partial';

export type SessionMode = 'boardroom' | 'arena' | 'sharktank' | 'warroom' | 'idealab';

export interface UserPreDebateStance {
  position: string;
  confidence: number;
  arguments: string[];
}

export interface SessionConfig {
  mode: SessionMode;
  synthIds: string[];
  maxRounds: number;
  webSearchEnabled: boolean;
  contextDocuments?: string[];
}

export interface DebateSession {
  id: string;
  clientId: string;
  userId?: string;
  question: string;
  refinedQuestion?: string;
  userPreDebateStance?: UserPreDebateStance;
  mode: SessionMode;
  status: SessionStatus;
  synths: string[];
  config: SessionConfig;
  sycophancyScore?: number;
  createdAt: Date;
  completedAt?: Date;
}

// ============ Responses ============

export interface ReasoningStep {
  premise: string;
  inference: string;
  conclusion: string;
}

export interface Evidence {
  source: string;
  quote: string;
  relevance: string;
}

export interface AgentResponse {
  id: string;
  roundId: string;
  synthId: string;
  modelUsed: string;
  fallbackUsed: boolean;
  position: string;
  confidence: number; // 0-100
  reasoningSteps: ReasoningStep[];
  evidence: Evidence[];
  embedding?: number[]; // 1536-dim vector for divergence detection
  stanceChanged: boolean;
  flaggedForSycophancy: boolean;
  createdAt: Date;
}

// ============ Consensus ============

export interface AlignmentStats {
  agreeCount: number;
  clashCount: number;
  claimCount: number;
  agreementPct: number;
}

export type DecisionQuadrant =
  | 'strong_signal'      // HIGH consensus, HIGH confidence
  | 'superficial'        // HIGH consensus, LOW confidence
  | 'strategic_fork'     // LOW consensus, HIGH confidence
  | 'insufficient_info'; // LOW consensus, LOW confidence

export interface RankedIdea {
  text: string;
  score: number;
  supportingAgents: string[];
  opposingAgents: string[];
}

export interface ConsensusResult {
  id: string;
  sessionId: string;
  recommendation: string;
  confidence: number;
  supportedInferenceCount: number;
  contestedInferenceCount: number;
  alignmentStats: AlignmentStats;
  quadrant: DecisionQuadrant;
  rankedIdeas: RankedIdea[];
  minorityReport: string;
  blindspots: string;
  validatorModelFamily: string;
  createdAt: Date;
}

// ============ Credibility ============

export interface DomainCredibility {
  domain: string;
  brierScore: number;
  accuracyRate: number;
  discrimination: number;
  calibrationSlope: number;
  totalDecisions: number;
}

export interface AgentCredibility {
  synthId: string;
  userId: string;
  domains: DomainCredibility[];
}

// ============ Streaming ============

export interface AgentStreamEvent {
  type: 'text_delta' | 'tool_call' | 'tool_result' | 'step_start' | 'step_finish' | 'error';
  agentId: string;
  agentName: string;
  roundNumber: number;
  content?: string;
  timestamp: number;
}

// ============ Templates ============

export interface DecisionTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  suggestedQuestion: string;
  contextPrompts: string[];
  recommendedMode: SessionMode;
  recommendedSynths: string[];
  suggestedDocuments: string[];
}

// ============ LLM Adapter ============

export interface LLMRequest {
  model: string;
  provider: string;
  systemPrompt: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  responseFormat?: 'text' | 'json';
  maxTokens?: number;
  temperature?: number;
}

export interface LLMResponse {
  content: string;
  structuredOutput?: Record<string, unknown>;
  model: string;
  provider: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    cost: number;
  };
  durationMs: number;
}

export interface LLMProviderStatus {
  provider: string;
  model: string;
  available: boolean;
  circuitBreakerOpen: boolean;
  lastError?: string;
  rpmLimit: number;
  rpmUsed: number;
}
