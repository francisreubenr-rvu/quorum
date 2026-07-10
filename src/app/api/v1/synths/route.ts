/**
 * GET /api/v1/synths — List available Synth personas
 * SynthBoard-compatible endpoint
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getSystemSynths,
  getSynthsByDomain,
  getDiversePanel,
} from '@/lib/synths/personas';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search')?.toLowerCase();
  const domain = searchParams.get('domain');
  const panel = searchParams.get('panel'); // 'diverse' to get a diverse panel
  const count = parseInt(searchParams.get('count') || '5', 10);

  let synths = getSystemSynths();

  // Filter by search
  if (search) {
    synths = synths.filter(s =>
      s.name.toLowerCase().includes(search) ||
      s.role.toLowerCase().includes(search) ||
      s.domains.some(d => d.includes(search))
    );
  }

  // Filter by domain
  if (domain) {
    synths = getSynthsByDomain(domain);
  }

  // Return diverse panel
  if (panel === 'diverse') {
    synths = getDiversePanel(Math.min(count, synths.length), domain ? [domain] : []);
  }

  const data = synths.map(s => ({
    id: s.id,
    name: s.name,
    role: s.role,
    framework: s.framework,
    domains: s.domains,
    model_family: s.modelChain[0]?.provider || 'groq',
    ocean_profile: s.oceanProfile,
    behavioral_profile: s.behavioralProfile,
    preview: s.examples[0]?.response?.slice(0, 200) || null,
  }));

  return NextResponse.json({
    data,
    total: data.length,
  });
}
