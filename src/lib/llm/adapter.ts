/**
 * LLM adapter — Groq API (OpenAI-compatible).
 * Circuit breakers, fallback chains, cost tracking, rate limiting.
 *
 * Groq free tier: ~30 RPM, 6K-30K TPM, 14.4K req/day.
 * Developer tier (add card): ~10x limits + 25% discount.
 */

import type { LLMRequest, LLMResponse, LLMProviderStatus, ModelChainEntry } from '@/types';

// ============ Config ============

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1/chat/completions';

function getApiKey(): string {
  return process.env.GROQ_API_KEY || '';
}

// ============ Circuit Breaker ============

interface CircuitState {
  failures: number;
  lastFailureTime: number;
  open: boolean;
  halfOpenAfter: number;
}

const circuits = new Map<string, CircuitState>();
const FAILURE_THRESHOLD = 5; // Lenient for free tier rate limits
const COOLDOWN_MS = 30_000;

function getCircuitKey(model: string): string {
  return `groq:${model}`;
}

function getCircuit(key: string): CircuitState {
  if (!circuits.has(key)) {
    circuits.set(key, { failures: 0, lastFailureTime: 0, open: false, halfOpenAfter: COOLDOWN_MS });
  }
  return circuits.get(key)!;
}

function isCircuitOpen(model: string): boolean {
  const circuit = getCircuit(getCircuitKey(model));
  if (!circuit.open) return false;
  if (Date.now() - circuit.lastFailureTime > circuit.halfOpenAfter) {
    circuit.open = false;
    circuit.failures = 0;
    return false;
  }
  return true;
}

function recordSuccess(model: string): void {
  const circuit = getCircuit(getCircuitKey(model));
  circuit.failures = 0;
  circuit.open = false;
}

function recordFailure(model: string): void {
  const circuit = getCircuit(getCircuitKey(model));
  circuit.failures++;
  circuit.lastFailureTime = Date.now();
  if (circuit.failures >= FAILURE_THRESHOLD) {
    circuit.open = true;
  }
}

// ============ Rate Limiter (Token Bucket) ============

interface TokenBucket {
  tokens: number;
  maxTokens: number;
  refillRate: number;
  lastRefill: number;
}

const buckets = new Map<string, TokenBucket>();

// Groq free tier: 30 RPM. Developer tier: ~300 RPM.
const GROQ_RPM = 30;

function getBucket(model: string): TokenBucket {
  const key = `groq:${model}`;
  if (!buckets.has(key)) {
    buckets.set(key, {
      tokens: GROQ_RPM,
      maxTokens: GROQ_RPM,
      refillRate: GROQ_RPM / 60_000,
      lastRefill: Date.now(),
    });
  }
  return buckets.get(key)!;
}

function refillBucket(bucket: TokenBucket): void {
  const now = Date.now();
  const elapsed = now - bucket.lastRefill;
  bucket.tokens = Math.min(bucket.maxTokens, bucket.tokens + elapsed * bucket.refillRate);
  bucket.lastRefill = now;
}

async function acquireToken(model: string): Promise<void> {
  const bucket = getBucket(model);
  refillBucket(bucket);

  if (bucket.tokens >= 1) {
    bucket.tokens--;
    return;
  }

  const waitMs = Math.ceil((1 - bucket.tokens) / bucket.refillRate);
  await new Promise(resolve => setTimeout(resolve, Math.min(waitMs, 30_000)));
  refillBucket(bucket);
  bucket.tokens--;
}

// ============ Cost Tracking ============

interface CostEntry {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  timestamp: number;
}

const costLog: CostEntry[] = [];

// Groq pricing per 1M tokens (USD) — on-demand rates
const COST_TABLE: Record<string, { input: number; output: number }> = {
  'llama-3.3-70b-versatile':          { input: 0.59, output: 0.79 },
  'llama-3.1-8b-instant':             { input: 0.05, output: 0.08 },
  'meta-llama/llama-4-maverick-17b-128e-instruct': { input: 0.20, output: 0.60 },
  'meta-llama/llama-4-scout-17b-16e-instruct':     { input: 0.11, output: 0.34 },
  'qwen/qwen3-32b':                   { input: 0.29, output: 0.59 },
  'moonshotai/kimi-k2-instruct-0905': { input: 1.00, output: 3.00 },
};

function estimateCost(model: string, inputTokens: number, outputTokens: number): number {
  const rates = COST_TABLE[model];
  if (!rates) return 0;
  return (inputTokens / 1_000_000) * rates.input + (outputTokens / 1_000_000) * rates.output;
}

function getTotalSessionCost(): number {
  return costLog.reduce((sum, entry) => sum + entry.cost, 0);
}

// ============ Main Adapter ============

export async function callLLM(request: LLMRequest): Promise<LLMResponse> {
  const startTime = Date.now();
  return callWithRetry(request, 0, startTime);
}

async function callWithRetry(
  request: LLMRequest,
  attempt: number,
  startTime: number,
  maxRetries = 2
): Promise<LLMResponse> {
  if (isCircuitOpen(request.model)) {
    throw new Error(`Circuit breaker open for groq:${request.model}`);
  }

  await acquireToken(request.model);

  try {
    const response = await executeGroqCall(request);
    recordSuccess(request.model);

    const cost = estimateCost(response.model, response.usage.inputTokens, response.usage.outputTokens);
    costLog.push({
      model: response.model,
      inputTokens: response.usage.inputTokens,
      outputTokens: response.usage.outputTokens,
      cost,
      timestamp: Date.now(),
    });

    return {
      ...response,
      usage: { ...response.usage, cost },
      durationMs: Date.now() - startTime,
    };
  } catch (error) {
    recordFailure(request.model);

    if (attempt < maxRetries) {
      const backoffMs = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 1000, 8000);
      await new Promise(resolve => setTimeout(resolve, backoffMs));
      return callWithRetry(request, attempt + 1, startTime, maxRetries);
    }

    throw error;
  }
}

async function executeGroqCall(request: LLMRequest): Promise<LLMResponse> {
  const apiKey = getApiKey();

  if (!apiKey) {
    throw new Error('No API key configured. Set GROQ_API_KEY in .env.local.');
  }

  const messages = [
    { role: 'system' as const, content: request.systemPrompt },
    ...request.messages,
  ];

  const body: Record<string, unknown> = {
    model: request.model,
    messages,
    max_completion_tokens: request.maxTokens || 384,  // Tight for free tier TPM limits
    temperature: request.temperature ?? 0.7,
  };

  // JSON mode: only llama-3.x and llama-4 support it on Groq
  // qwen, gpt-oss, and others need text mode with JSON parsing
  const jsonCapableModels = ['llama-3.3', 'llama-3.1', 'llama-4', 'llama-guard'];
  const supportsJsonMode = jsonCapableModels.some(m => request.model.includes(m));
  if (request.responseFormat === 'json' && supportsJsonMode) {
    body.response_format = { type: 'json_object' };
  }
  // For non-JSON-capable models, we append "Respond in JSON" to the prompt instead
  // (handled in the debate engine's system prompt)

  const response = await fetch(GROQ_BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Groq call failed: ${response.status} ${errorText.slice(0, 200)}`);
  }

  const data = await response.json();
  const choice = data.choices?.[0];
  const content = choice?.message?.content || '';

  let structuredOutput: Record<string, unknown> | undefined;
  if (request.responseFormat === 'json') {
    try {
      structuredOutput = JSON.parse(content);
    } catch {
      // Raw content if JSON parse fails
    }
  }

  return {
    content,
    structuredOutput,
    model: data.model || request.model,
    provider: 'groq',
    usage: {
      inputTokens: data.usage?.prompt_tokens || 0,
      outputTokens: data.usage?.completion_tokens || 0,
      cost: 0,
    },
    durationMs: 0,
  };
}

// ============ Fallback Chain Execution ============

export async function callLLMWithFallback(
  modelChain: ModelChainEntry[],
  systemPrompt: string,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  responseFormat?: 'text' | 'json',
  maxTokens?: number
): Promise<{ response: LLMResponse; fallbackUsed: boolean }> {
  for (let i = 0; i < modelChain.length; i++) {
    const entry = modelChain[i];
    try {
      const response = await callLLM({
        model: entry.model,
        provider: 'groq',
        systemPrompt,
        messages,
        responseFormat,
        maxTokens,
      });
      return { response, fallbackUsed: i > 0 };
    } catch (error) {
      console.warn(`Model ${entry.model} failed:`, (error as Error).message);
      if (i === modelChain.length - 1) {
        throw new Error(`All models in chain failed. Last error: ${(error as Error).message}`);
      }
    }
  }
  throw new Error('Unreachable: model chain exhausted');
}

// ============ Status & Diagnostics ============

export function getProviderStatus(): LLMProviderStatus[] {
  const status: LLMProviderStatus[] = [];
  for (const [key, circuit] of circuits) {
    const model = key.replace('groq:', '');
    const bucket = buckets.get(model);
    status.push({
      provider: 'groq',
      model,
      available: !circuit.open,
      circuitBreakerOpen: circuit.open,
      lastError: circuit.lastFailureTime ? new Date(circuit.lastFailureTime).toISOString() : undefined,
      rpmLimit: bucket?.maxTokens || 0,
      rpmUsed: bucket ? bucket.maxTokens - bucket.tokens : 0,
    });
  }
  return status;
}

export function getSessionCost(): number {
  return getTotalSessionCost();
}

export function resetSessionCost(): void {
  costLog.length = 0;
}
