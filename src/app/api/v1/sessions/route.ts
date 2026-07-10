/**
 * POST /api/v1/sessions — Create and run a debate session
 * SynthBoard-compatible endpoint
 */

import { NextRequest, NextResponse } from 'next/server';
import { runDebate, estimateDebateCost } from '@/lib/debate/engine';
import { runConsensus } from '@/lib/consensus/scoring';
import { getDiversePanel } from '@/lib/synths/personas';
import { getSessionCost } from '@/lib/llm/adapter';
import type { SessionMode } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      question,
      mode = 'boardroom',
      synths: requestedSynths,
      auto_select = true,
      auto_select_count = 5,
      refined_question,
      context_documents,
    } = body;

    if (!question || typeof question !== 'string' || question.length < 10) {
      return NextResponse.json(
        { error: 'Question must be at least 10 characters' },
        { status: 400 }
      );
    }

    // Auto-select diverse panel or use requested synths
    const synthIds = requestedSynths && requestedSynths.length > 0
      ? requestedSynths
      : auto_select
        ? getDiversePanel(auto_select_count).map(s => s.id)
        : getDiversePanel(5).map(s => s.id);

    // Cost estimation (returned to user before running)
    const costEstimate = estimateDebateCost(synthIds, mode as SessionMode);

    // Run the debate
    const sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const debateResult = await runDebate(
      sessionId,
      question,
      synthIds,
      mode as SessionMode,
      {
        refinedQuestion: refined_question,
        contextDocuments: context_documents,
      }
    );

    // Run consensus synthesis
    const allResponses = debateResult.rounds.flatMap(r => r.responses);
    const debateModelFamilies = ['claude', 'gpt', 'gemini', 'mistral']; // Track actual families used

    const consensus = await runConsensus(
      refined_question || question,
      allResponses,
      debateModelFamilies
    );
    consensus.sessionId = sessionId;

    const actualCost = getSessionCost();

    return NextResponse.json({
      id: sessionId,
      status: debateResult.status,
      question,
      refined_question: refined_question || null,
      mode,
      synths: synthIds,
      rounds: debateResult.rounds.map(r => ({
        round_number: r.roundNumber,
        response_count: r.responses.length,
        sycophancy_flags: r.sycophancyFlags,
      })),
      consensus: {
        recommendation: consensus.recommendation,
        confidence: consensus.confidence,
        alignment_stats: consensus.alignmentStats,
        quadrant: consensus.quadrant,
        ranked_ideas: consensus.rankedIdeas.slice(0, 5),
        minority_report: consensus.minorityReport,
        blindspots: consensus.blindspots,
        validator_model_family: consensus.validatorModelFamily,
      },
      sycophancy_score: debateResult.sycophancyScore,
      cost: {
        estimated: costEstimate,
        actual: actualCost,
      },
      duration_ms: debateResult.durationMs,
      completed_at: debateResult.completedAt.toISOString(),
    });
  } catch (error) {
    console.error('Session creation failed:', error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  // List sessions (simplified — production would query DB)
  return NextResponse.json({
    data: [],
    has_more: false,
    next_cursor: null,
  });
}
