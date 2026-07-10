/**
 * Consensus Engine — Trace-Level Synthesis
 *
 * Implements the Beyond Consensus (arXiv 2605.29116) approach:
 * operates on REASONING TRACES not final stances.
 * Builds an inference graph across agents.
 * Synthesizes from supported inference chains (2.4x recovery over voting).
 */

import type {
  AgentResponse, ConsensusResult, AlignmentStats,
  DecisionQuadrant, RankedIdea, ReasoningStep,
} from '@/types';
import { callLLMWithFallback } from '@/lib/llm/adapter';
import { getSynthById } from '@/lib/synths/personas';

// ============ Inference Graph ============

interface InferenceNode {
  id: string;
  agentId: string;
  step: ReasoningStep;
  embedding?: number[];
}

interface InferenceEdge {
  from: string;
  to: string;
  type: 'SUPPORTS' | 'CONFLICTS' | 'RELATED';
  weight: number; // 0-1 semantic similarity
}

interface InferenceGraph {
  nodes: InferenceNode[];
  edges: InferenceEdge[];
}

// ============ Stage 1: Build Inference Graph from Reasoning Traces ============

function buildInferenceGraph(responses: AgentResponse[]): InferenceGraph {
  const nodes: InferenceNode[] = [];
  const edges: InferenceEdge[] = [];

  // Extract all reasoning steps as graph nodes
  for (const response of responses) {
    for (const step of response.reasoningSteps) {
      nodes.push({
        id: `${response.synthId}-${nodes.length}`,
        agentId: response.synthId,
        step,
      });
    }
  }

  // Connect semantically similar nodes
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const sim = simpleSemanticSimilarity(nodes[i].step, nodes[j].step);

      if (sim > 0.7) {
        // Same conclusion direction → SUPPORTS
        if (nodes[i].step.conclusion === nodes[j].step.conclusion ||
            areConclusionsAligned(nodes[i].step.conclusion, nodes[j].step.conclusion)) {
          edges.push({
            from: nodes[i].id,
            to: nodes[j].id,
            type: 'SUPPORTS',
            weight: sim,
          });
        } else {
          edges.push({
            from: nodes[i].id,
            to: nodes[j].id,
            type: 'CONFLICTS',
            weight: sim,
          });
        }
      } else if (sim > 0.4) {
        edges.push({
          from: nodes[i].id,
          to: nodes[j].id,
          type: 'RELATED',
          weight: sim,
        });
      }
    }
  }

  return { nodes, edges };
}

// ============ Stage 2: Find Supported Inferences ============

interface InferenceCluster {
  nodes: InferenceNode[];
  uniqueAgents: string[];
  supportType: 'CONSENSUS' | 'MAJORITY' | 'CONTENTIOUS' | 'ISOLATED';
}

function findInferenceClusters(graph: InferenceGraph): InferenceCluster[] {
  const clusters: InferenceCluster[] = [];
  const visited = new Set<string>();

  for (const node of graph.nodes) {
    if (visited.has(node.id)) continue;

    // BFS to find connected component via SUPPORTS edges
    const cluster = bfsSupports(node.id, graph, visited);
    const uniqueAgents = [...new Set(cluster.map(n => n.agentId))];

    let supportType: InferenceCluster['supportType'];
    if (uniqueAgents.length >= 3) supportType = 'CONSENSUS';
    else if (uniqueAgents.length >= 2) supportType = 'MAJORITY';
    else {
      // Check if it has CONFLICTS edges from multiple agents
      const conflictAgents = new Set<string>();
      for (const edge of graph.edges) {
        if (edge.type === 'CONFLICTS') {
          for (const n of cluster) {
            if (edge.from === n.id || edge.to === n.id) {
              const otherNode = graph.nodes.find(x =>
                x.id === (edge.from === n.id ? edge.to : edge.from)
              );
              if (otherNode) conflictAgents.add(otherNode.agentId);
            }
          }
        }
      }
      supportType = conflictAgents.size >= 2 ? 'CONTENTIOUS' : 'ISOLATED';
    }

    clusters.push({ nodes: cluster, uniqueAgents, supportType });
  }

  // Sort: consensus first, isolated last
  const order = { CONSENSUS: 0, MAJORITY: 1, CONTENTIOUS: 2, ISOLATED: 3 };
  clusters.sort((a, b) => order[a.supportType] - order[b.supportType]);

  return clusters;
}

function bfsSupports(
  startId: string,
  graph: InferenceGraph,
  visited: Set<string>
): InferenceNode[] {
  const component: InferenceNode[] = [];
  const queue = [startId];
  visited.add(startId);

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const node = graph.nodes.find(n => n.id === currentId);
    if (node) component.push(node);

    for (const edge of graph.edges) {
      if (edge.type !== 'SUPPORTS' && edge.type !== 'RELATED') continue;

      const neighborId = edge.from === currentId ? edge.to
        : edge.to === currentId ? edge.from : null;
      if (neighborId && !visited.has(neighborId)) {
        visited.add(neighborId);
        queue.push(neighborId);
      }
    }
  }

  return component;
}

// ============ Stage 3: Extract Minority Report ============

function extractMinorityReport(
  clusters: InferenceCluster[],
  responses: AgentResponse[]
): string {
  const isolated = clusters.filter(c => c.supportType === 'ISOLATED' || c.supportType === 'CONTENTIOUS');

  if (isolated.length === 0) return 'No significant minority positions detected.';

  const minorityPoints = isolated.map(cluster => {
    const agents = cluster.uniqueAgents.map(id => {
      const synth = getSynthById(id);
      return synth?.name || id;
    });

    const seen = new Set<string>();
    const inferences = cluster.nodes
      .map(n => `${n.step.premise} → ${n.step.conclusion}`)
      .filter(text => {
        const key = text.toLowerCase().trim();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .join('; ');

    return `**${agents.join(', ')}**: ${inferences}`;
  });

  return minorityPoints.join('\n\n');
}

// ============ Stage 4: Trace-Level Synthesis (LLM) ============

interface SynthesisOutput {
  recommendation: string;
  confidence: number; // 0-100
  key_findings: string[];
  areas_of_agreement: string[];
  areas_of_disagreement: string[];
  ranked_ideas: Array<{ idea: string; score: number; supporters: string[]; detractors: string[] }>;
  minority_viewpoints: string;
  blindspots: string;
}

async function synthesizeFromGraph(
  question: string,
  graph: InferenceGraph,
  clusters: InferenceCluster[],
  responses: AgentResponse[]
): Promise<SynthesisOutput> {
  // Build a structured summary of the inference graph for the synthesis LLM
  const supportedInferences = clusters
    .filter(c => c.supportType === 'CONSENSUS' || c.supportType === 'MAJORITY')
    .flatMap(c => c.nodes.map(n =>
      `[${c.uniqueAgents.length} agents agree] ${n.step.premise} → ${n.step.conclusion}`
    ));

  const contestedInferences = clusters
    .filter(c => c.supportType === 'CONTENTIOUS')
    .flatMap(c => c.nodes.map(n =>
      `[DISPUTED — ${c.uniqueAgents.join(', ')}] ${n.step.premise} → ${n.step.conclusion}`
    ));

  const isolatedInferences = clusters
    .filter(c => c.supportType === 'ISOLATED')
    .flatMap(c => c.nodes.map(n =>
      `[${c.uniqueAgents[0] || 'Unknown'} alone] ${n.step.premise} → ${n.step.conclusion}`
    ));

  const agentPositions = responses.map(r => {
    const synth = getSynthById(r.synthId);
    return `${synth?.name || r.synthId} (${synth?.role || 'Unknown'}): ${r.position} [confidence: ${r.confidence}%]`;
  });

  const synthesisPrompt = `You are a DECISION SYNTHESIZER. Your job is to read a structured debate and produce the best possible recommendation by synthesizing the strongest REASONING from all participants — regardless of which side they were on.

You operate on REASONING TRACES, not votes. An inference supported by 2 agents with strong evidence may be more valuable than one supported by 4 agents with weak evidence.

=== ORIGINAL QUESTION ===
${question}

=== AGENT POSITIONS ===
${agentPositions.join('\n')}

=== SUPPORTED INFERENCES (agreed by 2+ agents) ===
${supportedInferences.join('\n') || 'None identified'}

=== CONTESTED INFERENCES (disputed across agents) ===
${contestedInferences.join('\n') || 'None identified'}

=== ISOLATED INFERENCES (single agent) ===
${isolatedInferences.join('\n') || 'None identified'}

=== YOUR TASK ===
1. Synthesize the BEST recommendation that incorporates the strongest reasoning from all sides
2. Identify genuine areas of agreement (not superficial — real alignment on facts, logic, or values)
3. Identify productive disagreements that the decision-maker needs to understand
4. Rank the key ideas by their evidentiary support and reasoning quality
5. Flag what's MISSING — assumptions everyone made, perspectives not represented, data gaps

Respond in JSON:
{
  "recommendation": "Your synthesized recommendation (2-3 paragraphs)",
  "confidence": <number 0-100>,
  "key_findings": ["finding 1", "finding 2", ...],
  "areas_of_agreement": ["agreement 1", "agreement 2", ...],
  "areas_of_disagreement": ["disagreement 1", "disagreement 2", ...],
  "ranked_ideas": [
    {"idea": "...", "score": <0-100>, "supporters": ["Agent Name"], "detractors": ["Agent Name"]}
  ],
  "minority_viewpoints": "Summary of minority positions that deserve consideration",
  "blindspots": "What's missing? What assumptions is everyone making?"
}`;

  // Use the strongest Groq model for synthesis
  const { response } = await callLLMWithFallback(
    [
      { model: 'meta-llama/llama-4-scout-17b-16e-instruct', provider: 'groq' },
      { model: 'llama-3.1-8b-instant', provider: 'groq' },
    ],
    'You are a world-class decision synthesizer. You produce clear, actionable recommendations grounded in evidence and reasoning quality, not majority opinion.',
    [{ role: 'user', content: synthesisPrompt }],
    'json',
    1024
  );

  return (response.structuredOutput || {
    recommendation: 'Synthesis failed. Please review the individual agent responses.',
    confidence: 0,
    key_findings: [],
    areas_of_agreement: [],
    areas_of_disagreement: [],
    ranked_ideas: [],
    minority_viewpoints: 'N/A',
    blindspots: 'N/A',
  }) as unknown as SynthesisOutput;
}

// ============ Stage 5: Model-Diverse Fresh Eyes Validation ============

async function runFreshEyesValidation(
  question: string,
  recommendation: string,
  debateModelFamilies: string[]
): Promise<{ blindspots: string; validatorModelFamily: string }> {
  // Select a validator model from a DIFFERENT family than any debate participant
  const validatorModels = [
    { model: 'meta-llama/llama-4-scout-17b-16e-instruct', provider: 'groq', family: 'llama-4' },
    { model: 'meta-llama/llama-4-scout-17b-16e-instruct', provider: 'groq', family: 'llama-4' },
    { model: 'llama-3.1-8b-instant', provider: 'groq', family: 'llama-3.x-fast' },
  ];

  const validator = validatorModels.find(v => !debateModelFamilies.includes(v.family))
    || validatorModels[0];

  const validatorPrompt = `You are an independent validator. You did NOT participate in the debate. You see ONLY the original question and the final recommendation. Your job is constructive validation — not error hunting, but forward-looking improvement.

=== ORIGINAL QUESTION ===
${question}

=== FINAL RECOMMENDATION ===
${recommendation}

=== YOUR TASK ===
1. What assumptions is everyone making that might not hold?
2. What alternative framing of the problem was missed?
3. What could go wrong with this recommendation — specifically, what scenario would cause it to fail?
4. What additional information would increase confidence in this recommendation?

Be specific. Be constructive. Your goal is to make a good recommendation better, not to tear it down.`;

  try {
    const { response } = await callLLMWithFallback(
      [{ model: validator.model, provider: validator.provider }],
      'You are an independent decision validator. You provide constructive, forward-looking critique.',
      [{ role: 'user', content: validatorPrompt }],
      'text',
      768
    );

    return {
      blindspots: response.content,
      validatorModelFamily: validator.family,
    };
  } catch {
    return {
      blindspots: 'Fresh Eyes validation unavailable.',
      validatorModelFamily: 'unknown',
    };
  }
}

// ============ Alignment Stats (supplementary visualization) ============

function computeAlignmentStats(
  responses: AgentResponse[],
  clusters: InferenceCluster[]
): AlignmentStats {
  const agreeCount = clusters.filter(c =>
    c.supportType === 'CONSENSUS' || c.supportType === 'MAJORITY'
  ).length;

  const clashCount = clusters.filter(c =>
    c.supportType === 'CONTENTIOUS'
  ).length;

  const totalClaims = clusters.length;
  const agreementPct = totalClaims > 0
    ? Math.round((agreeCount / (agreeCount + clashCount || 1)) * 100)
    : 0;

  return {
    agreeCount,
    clashCount,
    claimCount: totalClaims,
    agreementPct,
  };
}

// ============ Quadrant Classification (deterministic, not LLM self-reported) ============

/**
 * The synthesis LLM used to self-report `quadrant` in the same JSON call as `confidence` —
 * two independent fields with no cross-check, so a fast/small model could (and did) return
 * confidence=85 alongside quadrant="insufficient_info", which is a direct contradiction of
 * the classification rule it was given. Classify deterministically from the two numbers the
 * pipeline already computes, per the classify_quadrant(consensus_depth, confidence) design
 * in PLAN.md §6.1 — thresholds are a starting point, re-tune from the §13.2 benchmark harness.
 */
function classifyQuadrant(agreementPct: number, confidence: number): DecisionQuadrant {
  const highAgreement = agreementPct >= 60;
  const highConfidence = confidence >= 60;
  if (highAgreement && highConfidence) return 'strong_signal';
  if (highAgreement && !highConfidence) return 'superficial';
  if (!highAgreement && highConfidence) return 'strategic_fork';
  return 'insufficient_info';
}

// ============ Main Consensus Pipeline ============

export async function runConsensus(
  question: string,
  debateResponses: AgentResponse[],
  debateModelFamilies: string[]
): Promise<ConsensusResult> {
  // Stage 1-2: Build inference graph and find clusters
  const graph = buildInferenceGraph(debateResponses);
  const clusters = findInferenceClusters(graph);

  // Stage 3: Extract minority report
  const minorityReport = extractMinorityReport(clusters, debateResponses);

  // Stage 4: Trace-level synthesis
  const synthesis = await synthesizeFromGraph(question, graph, clusters, debateResponses);

  // Stage 5: Model-diverse Fresh Eyes validation
  const validation = await runFreshEyesValidation(question, synthesis.recommendation, debateModelFamilies);

  // Compute alignment stats (supplementary visualization, not the synthesis itself)
  const alignmentStats = computeAlignmentStats(debateResponses, clusters);

  // Build ranked ideas
  const rankedIdeas: RankedIdea[] = (synthesis.ranked_ideas || []).map(idea => ({
    text: idea.idea,
    score: idea.score,
    supportingAgents: idea.supporters || [],
    opposingAgents: idea.detractors || [],
  }));

  return {
    id: `consensus-${Date.now()}`,
    sessionId: '', // Set by caller
    recommendation: synthesis.recommendation,
    confidence: synthesis.confidence,
    supportedInferenceCount: clusters.filter(c =>
      c.supportType === 'CONSENSUS' || c.supportType === 'MAJORITY'
    ).length,
    contestedInferenceCount: clusters.filter(c =>
      c.supportType === 'CONTENTIOUS'
    ).length,
    alignmentStats,
    quadrant: classifyQuadrant(alignmentStats.agreementPct, synthesis.confidence),
    rankedIdeas,
    minorityReport: synthesis.minority_viewpoints || minorityReport,
    blindspots: validation.blindspots || synthesis.blindspots || 'No blindspots identified.',
    validatorModelFamily: validation.validatorModelFamily,
    createdAt: new Date(),
  };
}

// ============ Plain-English Interpretation ============

export function interpretConsensus(result: ConsensusResult): string {
  const { quadrant, alignmentStats, confidence } = result;

  const quadrantInterpretations: Record<DecisionQuadrant, string> = {
    strong_signal: `The board shows strong agreement (${alignmentStats.agreementPct}%) with high confidence (${confidence}%). This is a robust recommendation. Proceed with conviction, but monitor the key assumptions flagged below.`,
    superficial: `The board appears aligned (${alignmentStats.agreementPct}% agreement) but confidence is low (${confidence}%). This may be superficial agreement — agents agree on direction but not on specifics or evidence quality. Consider running a focused follow-up session on the most uncertain aspects before committing.`,
    strategic_fork: `The board has low agreement (${alignmentStats.agreementPct}%) but individual agents are confident in their positions. This represents a genuine strategic fork — there are fundamentally different approaches, each supported by strong reasoning. The right path likely depends on an assumption that needs empirical validation. Run an Arena mode session to directly compare the top two approaches.`,
    insufficient_info: `The board shows neither agreement nor confidence. The question likely needs decomposition into smaller, more answerable questions, or additional data/context needs to be gathered before a meaningful recommendation can be made. Consider what information would most reduce uncertainty.`,
  };

  return quadrantInterpretations[quadrant] || 'Consensus analysis complete. Review the detailed breakdown below.';
}

// ============ Helpers ============

function simpleSemanticSimilarity(a: ReasoningStep, b: ReasoningStep): number {
  // Simplified: keyword overlap + conclusion alignment
  // Production: use embeddings (pgvector) for cosine similarity
  const aWords = new Set(
    `${a.premise} ${a.inference} ${a.conclusion}`.toLowerCase().split(/\W+/)
  );
  const bWords = new Set(
    `${b.premise} ${b.inference} ${b.conclusion}`.toLowerCase().split(/\W+/)
  );

  const intersection = [...aWords].filter(w => bWords.has(w)).length;
  const union = new Set([...aWords, ...bWords]).size;

  const keywordSim = union > 0 ? intersection / union : 0;

  // Boost if conclusions align
  const conclusionBoost = areConclusionsAligned(a.conclusion, b.conclusion) ? 0.3 : 0;

  return Math.min(keywordSim + conclusionBoost, 1.0);
}

function areConclusionsAligned(a: string, b: string): boolean {
  // Check for shared key terms in conclusions
  const aTerms = a.toLowerCase().split(/\W+/).filter(w => w.length > 3);
  const bTerms = b.toLowerCase().split(/\W+/).filter(w => w.length > 3);
  const overlap = aTerms.filter(t => bTerms.includes(t)).length;
  return overlap >= Math.min(aTerms.length, bTerms.length) * 0.3;
}
