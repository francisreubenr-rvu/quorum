'use client';

import { create } from 'zustand';
import type { SynthPersona, SessionMode, AgentResponse, ConsensusResult } from '@/types';

type WizardStep = 'frame' | 'assemble' | 'debate' | 'consensus';

interface DebateStore {
  // Wizard state
  step: WizardStep;
  setStep: (step: WizardStep) => void;

  // Input state
  question: string;
  setQuestion: (q: string) => void;
  contextDocuments: string[];
  addContextDocument: (doc: string) => void;
  removeContextDocument: (index: number) => void;

  // Synth selection
  selectedSynthIds: string[];
  toggleSynth: (id: string) => void;
  setSynths: (ids: string[]) => void;
  mode: SessionMode;
  setMode: (mode: SessionMode) => void;

  // Debate state
  sessionId: string | null;
  setSessionId: (id: string) => void;
  isDebating: boolean;
  setIsDebating: (v: boolean) => void;
  currentRound: number;
  setCurrentRound: (r: number) => void;
  responses: AgentResponse[];
  addResponse: (r: AgentResponse) => void;
  streamingContent: Record<string, string>; // agentId → current streamed text
  setStreamingContent: (agentId: string, content: string) => void;

  // Consensus state
  consensus: ConsensusResult | null;
  setConsensus: (c: ConsensusResult) => void;

  // Error state
  error: string | null;
  setError: (e: string | null) => void;
  failedAgentIds: string[];
  addFailedAgent: (id: string) => void;
  sessionStatus: string | null; // 'completed' | 'degraded' | 'failed' | 'interrupted' from the engine
  setSessionStatus: (s: string | null) => void;

  // User stance (pre-debate)
  userStance: string;
  setUserStance: (s: string) => void;
  userConfidence: number;
  setUserConfidence: (c: number) => void;
  userArguments: string[];
  setUserArgument: (index: number, value: string) => void;

  // Cost
  estimatedCost: { low: number; high: number } | null;
  setEstimatedCost: (c: { low: number; high: number }) => void;
  actualCost: number | null;
  setActualCost: (c: number) => void;

  // Reset
  reset: () => void;
}

export const useDebateStore = create<DebateStore>((set) => ({
  step: 'frame',
  setStep: (step) => set({ step }),

  question: '',
  setQuestion: (question) => set({ question }),
  contextDocuments: [],
  addContextDocument: (doc) => set((s) => ({ contextDocuments: [...s.contextDocuments, doc] })),
  removeContextDocument: (index) => set((s) => ({
    contextDocuments: s.contextDocuments.filter((_, i) => i !== index)
  })),

  selectedSynthIds: [],
  toggleSynth: (id) => set((s) => ({
    selectedSynthIds: s.selectedSynthIds.includes(id)
      ? s.selectedSynthIds.filter(x => x !== id)
      : [...s.selectedSynthIds, id]
  })),
  setSynths: (ids) => set({ selectedSynthIds: ids }),
  mode: 'boardroom',
  setMode: (mode) => set({ mode }),

  sessionId: null,
  setSessionId: (sessionId) => set({ sessionId }),
  isDebating: false,
  setIsDebating: (isDebating) => set({ isDebating }),
  currentRound: 0,
  setCurrentRound: (currentRound) => set({ currentRound }),
  responses: [],
  addResponse: (response) => set((s) => ({ responses: [...s.responses, response] })),
  streamingContent: {},
  setStreamingContent: (agentId, content) => set((s) => ({
    streamingContent: { ...s.streamingContent, [agentId]: content }
  })),

  consensus: null,
  setConsensus: (consensus) => set({ consensus }),

  error: null,
  setError: (error) => set({ error }),
  failedAgentIds: [],
  addFailedAgent: (id) => set((s) => ({
    failedAgentIds: [...s.failedAgentIds, id]
  })),
  sessionStatus: null,
  setSessionStatus: (sessionStatus) => set({ sessionStatus }),

  userStance: '',
  setUserStance: (userStance) => set({ userStance }),
  userConfidence: 50,
  setUserConfidence: (userConfidence) => set({ userConfidence }),
  userArguments: ['', '', ''],
  setUserArgument: (index, value) => set((s) => {
    const next = [...s.userArguments];
    next[index] = value;
    return { userArguments: next };
  }),

  estimatedCost: null,
  setEstimatedCost: (estimatedCost) => set({ estimatedCost }),
  actualCost: null,
  setActualCost: (actualCost) => set({ actualCost }),

  reset: () => set({
    step: 'frame',
    question: '',
    contextDocuments: [],
    selectedSynthIds: [],
    mode: 'boardroom',
    sessionId: null,
    isDebating: false,
    currentRound: 0,
    responses: [],
    streamingContent: {},
    consensus: null,
    error: null,
    failedAgentIds: [],
    sessionStatus: null,
    userStance: '',
    userConfidence: 50,
    userArguments: ['', '', ''],
    estimatedCost: null,
    actualCost: null,
  }),
}));
