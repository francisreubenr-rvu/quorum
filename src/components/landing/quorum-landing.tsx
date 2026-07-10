'use client';

import { EB_Garamond } from 'next/font/google';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SYSTEM_SYNTHS } from '@/lib/synths/personas';
import { initPageMotion } from '@/lib/landing/motion';
import type { DecisionQuadrant } from '@/types';

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const QUADRANTS: Record<DecisionQuadrant, { label: string; confidence: number; agree: string }> = {
  strong_signal: { label: 'STRONG SIGNAL', confidence: 82, agree: '5/6 agents aligned' },
  superficial: { label: 'SUPERFICIAL AGREEMENT', confidence: 64, agree: '4/6 agents aligned' },
  strategic_fork: { label: 'STRATEGIC FORK', confidence: 51, agree: '3/6 agents aligned' },
  insufficient_info: { label: 'INSUFFICIENT INFO', confidence: 28, agree: '2/6 agents aligned' },
};

const TEASER_IDS = ['synth-strategist', 'synth-skeptic', 'synth-cfo', 'synth-operator', 'synth-lawyer', 'synth-devil'];
const SYNTHS_TEASER = TEASER_IDS.map((id) => SYSTEM_SYNTHS.find((s) => s.id === id))
  .filter((s): s is (typeof SYSTEM_SYNTHS)[number] => Boolean(s))
  .map((s) => ({
    name: s.name,
    role: s.role,
    framework: s.framework.replace(/_/g, ' '),
  }));

const VOICES = [
  { quote: 'Your CAC assumption is fantasy. Show me cohort data.', by: 'THE SKEPTIC' },
  { quote: 'Model the downside before the upside.', by: 'THE CFO' },
  { quote: 'Speed is a strategy only when direction is settled.', by: 'THE STRATEGIST' },
  { quote: 'What would make this plan fail in ninety days?', by: "THE DEVIL'S ADVOCATE" },
  { quote: 'Precedent cuts against you here.', by: 'THE LAWYER' },
  { quote: 'Ship the smallest test that could change your mind.', by: 'THE OPERATOR' },
];

const HOW_STEPS = [
  {
    title: 'Frame',
    body: "State the decision you're facing. Quorum suggests the right session mode.",
    icon: (
      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
    ),
  },
  {
    title: 'Assemble',
    body: 'Pick synths for your panel, or auto-select a balanced team across frameworks.',
    icon: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2" />
        <path d="M17 3.13a4 4 0 0 1 0 7.75" />
        <path d="M21 21v-2a4 4 0 0 0-3-3.85" />
      </>
    ),
  },
  {
    title: 'Debate',
    body: 'The board runs structured rounds. Agents disagree, cite evidence, and update positions.',
    icon: <path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4z" />,
  },
  {
    title: 'Consensus',
    body: 'A confidence score, a ranked recommendation, and the minority report, equally visible.',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
  },
];

const MODES = [
  {
    name: 'The Boardroom',
    body: 'Collaborative multi-perspective advice from your full team.',
    example: '"Should we raise a Series A now or wait?"',
    spec: '4–6 agents · 3 rounds',
    icon: <path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4z" />,
  },
  {
    name: 'The Arena',
    body: 'Structured debate with clear for/against and scoring.',
    example: '"Should we pivot from B2C to B2B?"',
    spec: '2 Pro + 2 Con + 1 Judge',
    icon: (
      <>
        <path d="M8 3L4 7l4 4" />
        <path d="M4 7h16" />
        <path d="M16 21l4-4-4-4" />
        <path d="M20 17H4" />
      </>
    ),
  },
  {
    name: 'Shark Tank',
    body: 'Ruthless interrogation that exposes every weakness.',
    example: '"Here is our plan. Tear it apart."',
    spec: '1 Presenter + 3 Interrogators',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.3" fill="#C1502B" stroke="none" />
      </>
    ),
  },
  {
    name: 'War Room',
    body: 'Crisis management with rapid triage.',
    example: '"Our biggest client just churned."',
    spec: '3–4 agents · 2 rounds',
    icon: <path d="M13 2 3 14h7l-1 8 10-12h-7z" />,
  },
  {
    name: 'Idea Lab',
    body: 'Divergent brainstorming with creative prompts.',
    example: '"Ten unconventional growth channels?"',
    spec: '3–5 creative personas',
    icon: (
      <>
        <path d="M9 18h6" />
        <path d="M10 22h4" />
        <path d="M12 2a7 7 0 0 0-4 12.7c.5.4.8 1 .8 1.6V17h6.4v-.7c0-.6.3-1.2.8-1.6A7 7 0 0 0 12 2z" />
      </>
    ),
  },
];

const RECORD = [
  { name: 'The Strategist', framework: 'systems thinking', vote: 'Aye', dissent: false },
  { name: 'The Skeptic', framework: 'red team', vote: 'Aye', dissent: false },
  { name: 'The CFO', framework: 'bayesian', vote: 'Nay', dissent: true },
  { name: 'The Operator', framework: 'first principles', vote: 'Aye', dissent: false },
  { name: 'The Lawyer', framework: 'red team', vote: 'Aye', dissent: false },
  { name: "The Devil's Advocate", framework: 'red team', vote: 'Aye', dissent: false },
];

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="qn-navlink" style={{ fontFamily: "'EB Garamond', Georgia, serif", fontStyle: 'italic', fontSize: 15, color: '#5B5445', transition: 'color .18s' }}>
      {children}
    </Link>
  );
}

export default function QuorumLanding() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [quadrantKey] = useState<DecisionQuadrant>('strong_signal');
  const quadrant = QUADRANTS[quadrantKey];

  useEffect(() => {
    if (!rootRef.current) return;
    const cleanup = initPageMotion(rootRef.current);
    return cleanup;
  }, []);

  return (
    <div ref={rootRef} className={ebGaramond.className} style={{ position: 'relative' }}>
      <style>{`
        @keyframes quorum-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }
        @keyframes quorum-ticker { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes quorum-orbit-a { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes quorum-orbit-a-counter { from { transform: translate(-50%,-50%) translateX(38vw) rotate(0deg); } to { transform: translate(-50%,-50%) translateX(38vw) rotate(-360deg); } }
        @keyframes quorum-orbit-b { from { transform: rotate(0deg); } to { transform: rotate(-360deg); } }
        @keyframes quorum-orbit-b-counter { from { transform: translate(-50%,-50%) translateY(-32vh) translateX(4vw) rotate(0deg); } to { transform: translate(-50%,-50%) translateY(-32vh) translateX(4vw) rotate(360deg); } }
        .qn-root * { box-sizing: border-box; }
        .qn-root { scroll-behavior: smooth; margin: 0; background-color: #F3EFE4; background-image: repeating-linear-gradient(to right, rgba(33,29,20,0.05) 0, rgba(33,29,20,0.05) 1px, transparent 1px, transparent 48px), repeating-linear-gradient(to bottom, rgba(33,29,20,0.05) 0, rgba(33,29,20,0.05) 1px, transparent 1px, transparent 48px); color: #211D14; }
        .qn-root ::selection { background: #EAD0BE; color: #211D14; }
        .qn-root a { color: #C1502B; text-decoration: none; }
        .qn-navlink:hover { color: #C1502B !important; }
        .qn-ticker-row:hover { animation-play-state: paused; }
        .qn-cta:hover { transform: translateY(-2px); }
        @media (max-width: 680px) {
          .qn-nav-links > .qn-navlink { display: none; }
        }
        @media (max-width: 760px) {
          .qn-hero-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 700px) {
          .qn-mode-row { grid-template-columns: 1fr !important; row-gap: 12px !important; }
          .qn-mode-spec { justify-self: start !important; white-space: normal !important; }
        }
      `}</style>

      <div className="qn-root" style={{ position: 'relative' }}>
        <div aria-hidden="true" style={{ position: 'fixed', top: '50%', left: '50%', width: 0, height: 0, pointerEvents: 'none', zIndex: 1, animation: 'quorum-orbit-a 52s linear infinite' }}>
          <pre style={{ position: 'absolute', top: 0, left: 0, margin: 0, fontFamily: "'Courier New',monospace", fontSize: 16, lineHeight: 1.1, color: 'rgba(193,80,43,0.28)', animation: 'quorum-orbit-a-counter 52s linear infinite' }}>{'┌─────┐\n│     │\n│     │\n├─────┤\n╨     ╨'}</pre>
        </div>
        <div aria-hidden="true" style={{ position: 'fixed', top: '50%', left: '50%', width: 0, height: 0, pointerEvents: 'none', zIndex: 1, animation: 'quorum-orbit-b 68s linear infinite' }}>
          <pre style={{ position: 'absolute', top: 0, left: 0, margin: 0, fontFamily: "'Courier New',monospace", fontSize: 14, lineHeight: 1.1, color: 'rgba(33,29,20,0.18)', animation: 'quorum-orbit-b-counter 68s linear infinite' }}>{'┌──┐\n│  │\n│  ├───┐\n│  │   │\n╨  ╨   ╨'}</pre>
        </div>

        <div style={{ position: 'relative', zIndex: 2 }}>
          {/* NAV */}
          <nav style={{ position: 'sticky', top: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 clamp(20px,4vw,48px)', height: 72, background: 'rgba(243,239,228,0.94)', backdropFilter: 'blur(8px)', borderBottom: '1px solid #D9D2C0' }}>
            <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 20, letterSpacing: '0.06em', color: '#211D14' }}>QUORUM</span>
            <div className="qn-nav-links" style={{ display: 'flex', alignItems: 'center', gap: 'clamp(16px,2.6vw,32px)' }}>
              <NavLink href="#how">How it works</NavLink>
              <NavLink href="/modes">Modes</NavLink>
              <NavLink href="/synths">Synths</NavLink>
              <NavLink href="/about">About</NavLink>
              <Link href="/app" style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 15, color: '#F3EFE4', background: '#211D14', padding: '9px 20px', borderRadius: 2, whiteSpace: 'nowrap' }}>Assemble board</Link>
            </div>
          </nav>

          {/* HERO */}
          <section className="qn-hero-grid" style={{ padding: 'clamp(64px,10vh,110px) clamp(20px,6vw,48px) clamp(72px,11vh,120px)', maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: 'clamp(32px,5vw,64px)', alignItems: 'center' }}>
            <div>
              <div data-reveal="true" style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 24 }}>
                <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 14, color: '#C1502B' }}>Preface</span>
                <span data-rule="true" style={{ width: 32, height: 1, background: '#C1502B', display: 'inline-block' }} />
                <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 14, letterSpacing: '0.02em', color: '#6B6354' }}>Multi-agent AI deliberation</span>
              </div>
              <div style={{ position: 'relative', width: 'fit-content', margin: '0 0 28px' }}>
                <div aria-hidden="true" style={{ position: 'absolute', top: 10, left: 10, width: '100%', height: '100%', background: '#C1502B' }} />
                <div data-curtain="true" style={{ position: 'relative', display: 'block', background: '#211D14', padding: 'clamp(22px,3.6vw,36px) clamp(26px,4vw,40px)', overflow: 'hidden' }}>
                  <h1 style={{ position: 'relative', zIndex: 1, fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 'clamp(2.4rem,5vw,3.6rem)', lineHeight: 1.15, letterSpacing: '-0.01em', color: '#F3EFE4', margin: 0, maxWidth: '15ch' }}>The board that tells you what you need to hear.</h1>
                  <span data-curtain-panel="left" style={{ position: 'absolute', top: 0, left: 0, width: '50%', height: '100%', background: '#C1502B', zIndex: 2 }} />
                  <span data-curtain-panel="right" style={{ position: 'absolute', top: 0, right: 0, width: '50%', height: '100%', background: '#C1502B', zIndex: 2 }} />
                </div>
              </div>
              <p data-reveal="true" style={{ fontSize: 'clamp(1.05rem,1.3vw,1.2rem)', lineHeight: 1.65, color: '#4A4436', maxWidth: '46ch', margin: '0 0 36px' }}>Quorum assembles a panel of AI advisors built from sharply different frameworks. They debate in structured rounds, disagree on the record, and hand you a verdict: a confidence score, a ranked recommendation, and the dissent that mattered.</p>
              <div data-reveal="true" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}>
                <Link href="/app" className="qn-cta" style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 16, color: '#F3EFE4', background: '#C1502B', padding: '14px 28px', borderRadius: 2, transition: 'transform .18s cubic-bezier(.34,1.56,.64,1)', display: 'inline-block' }}>Assemble your board</Link>
                <a href="#how" style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 16, color: '#211D14', borderBottom: '1px solid #211D14', paddingBottom: 2 }}>See how it works</a>
              </div>
            </div>

            <div data-reveal="true">
              <div style={{ position: 'relative', border: '1px solid #211D14', overflow: 'hidden', background: '#EFE9DE', aspectRatio: '4/3', filter: 'saturate(0.85) contrast(0.97)', boxShadow: '8px 8px 0 #EAE2CF' }}>
                <iframe title="Boardroom conference room, 3D preview" loading="lazy" style={{ width: '100%', height: '100%', display: 'block', border: 0 }} allow="autoplay; fullscreen; xr-spatial-tracking" allowFullScreen src="https://sketchfab.com/models/bdaa8e9990884bba9a0b0a9479e83612/embed?autostart=1&ui_theme=dark" />
              </div>
              <p style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 13, color: '#6B6354', margin: '12px 4px 0', textAlign: 'center' }}>Fig. 01 · Live 3D boardroom, drag to orbit. Model by <a href="https://sketchfab.com/3d-models/conference-room-3d-bdaa8e9990884bba9a0b0a9479e83612" style={{ color: '#6B6354' }}>astroboy73</a>, via Sketchfab.</p>
            </div>
          </section>

          {/* VOICES TICKER */}
          <section aria-label="Voices from the board" style={{ borderTop: '1px solid #211D14', borderBottom: '1px solid #211D14', overflow: 'hidden', background: '#EAE2CF' }}>
            <div className="qn-ticker-row" style={{ display: 'flex', width: 'max-content', animation: 'quorum-ticker 70s linear infinite' }}>
              {[0, 1].map((rep) => (
                <div key={rep} aria-hidden={rep === 1} style={{ display: 'flex', gap: 56, padding: '13px 28px', alignItems: 'baseline' }}>
                  {VOICES.map((v) => (
                    <span key={v.by} style={{ whiteSpace: 'nowrap', fontFamily: "'EB Garamond',Georgia,serif", fontSize: 15, color: '#211D14' }}>
                      <em>&quot;{v.quote}&quot;</em>&nbsp;&nbsp;<span style={{ fontStyle: 'normal', fontSize: 12.5, letterSpacing: '0.06em', color: '#9C3F21' }}>{v.by}</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </section>

          {/* HOW IT WORKS */}
          <section id="how" style={{ padding: 'clamp(64px,10vh,120px) clamp(20px,6vw,48px)', maxWidth: 1200, margin: '0 auto', borderTop: '1px solid #D9D2C0' }}>
            <div data-reveal="true" style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 20 }}>
              <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 15, color: '#C1502B' }}>01</span>
              <span data-rule="true" style={{ width: 28, height: 1, background: '#C1502B', display: 'inline-block' }} />
              <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 15, letterSpacing: '0.02em', color: '#6B6354' }}>How it works</span>
            </div>
            <div data-reveal="true" style={{ display: 'inline-block', background: '#EAE2CF', border: '1px solid #211D14', boxShadow: '5px 5px 0 rgba(193,80,43,0.85)', padding: '10px 18px', margin: '0 0 52px' }}>
              <h2 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 'clamp(1.8rem,3.4vw,2.6rem)', letterSpacing: '-0.01em', color: '#211D14', margin: 0, maxWidth: '20ch' }}>Four steps from question to verdict.</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))' }}>
              {HOW_STEPS.map((step, i) => (
                <div key={step.title} data-reveal="true" style={{ borderTop: '1px solid #D9D2C0', padding: `26px ${i === HOW_STEPS.length - 1 ? '0' : '24px'} 0 ${i === 0 ? '0' : '24px'}` }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C1502B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{step.icon}</svg>
                  <h3 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: '1.2rem', color: '#211D14', margin: '18px 0 10px' }}>{step.title}</h3>
                  <p style={{ fontSize: 14.5, lineHeight: 1.6, color: '#5B5445', margin: 0 }}>{step.body}</p>
                </div>
              ))}
            </div>
          </section>

          {/* MODES */}
          <section style={{ padding: 'clamp(64px,10vh,120px) clamp(20px,6vw,48px)', maxWidth: 1200, margin: '0 auto', borderTop: '1px solid #D9D2C0' }}>
            <div data-reveal="true" style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 20 }}>
              <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 15, color: '#C1502B' }}>02</span>
              <span data-rule="true" style={{ width: 28, height: 1, background: '#C1502B', display: 'inline-block' }} />
              <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 15, letterSpacing: '0.02em', color: '#6B6354' }}>Session modes</span>
            </div>
            <div data-reveal="true" style={{ display: 'inline-block', background: '#EAE2CF', border: '1px solid #211D14', boxShadow: '5px 5px 0 rgba(193,80,43,0.85)', padding: '10px 18px', margin: '0 0 16px' }}>
              <h2 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 'clamp(1.8rem,3.4vw,2.6rem)', letterSpacing: '-0.01em', color: '#211D14', margin: 0, maxWidth: '22ch' }}>Five ways to put a question in front of the board.</h2>
            </div>
            <p data-reveal="true" style={{ fontSize: 15, lineHeight: 1.6, color: '#5B5445', margin: '0 0 52px', maxWidth: '58ch' }}>Every session is structured differently depending on the shape of your decision.</p>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {MODES.map((mode, i) => (
                <div key={mode.name} data-reveal="true" className="qn-mode-row" style={{ borderTop: '1px solid #D9D2C0', borderBottom: i === MODES.length - 1 ? '1px solid #D9D2C0' : undefined, padding: '28px 0', display: 'grid', gridTemplateColumns: '200px 1fr auto', gap: 24, alignItems: 'start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C1502B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{mode.icon}</svg>
                    <h3 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: '1.25rem', color: '#211D14', margin: 0 }}>{mode.name}</h3>
                  </div>
                  <div>
                    <p style={{ fontSize: 14.5, lineHeight: 1.55, color: '#4A4436', margin: '0 0 8px' }}>{mode.body}</p>
                    <p style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 13.5, color: '#6B6354', margin: 0 }}>{mode.example}</p>
                  </div>
                  <span className="qn-mode-spec" style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 13, color: '#9C3F21', borderBottom: '1px solid #C1502B', whiteSpace: 'nowrap' }}>{mode.spec}</span>
                </div>
              ))}
            </div>
            <Link href="/modes" style={{ display: 'inline-block', marginTop: 28, fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 15, color: '#C1502B', borderBottom: '1px solid #C1502B' }}>Explore all modes</Link>
          </section>

          {/* SYNTHS TEASER */}
          <section style={{ padding: 'clamp(64px,10vh,120px) clamp(20px,6vw,48px)', maxWidth: 1200, margin: '0 auto', borderTop: '1px solid #D9D2C0' }}>
            <div data-reveal="true" style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 20 }}>
              <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 15, color: '#C1502B' }}>03</span>
              <span data-rule="true" style={{ width: 28, height: 1, background: '#C1502B', display: 'inline-block' }} />
              <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 15, letterSpacing: '0.02em', color: '#6B6354' }}>The panel</span>
            </div>
            <div data-reveal="true" style={{ display: 'inline-block', background: '#EAE2CF', border: '1px solid #211D14', boxShadow: '5px 5px 0 rgba(193,80,43,0.85)', padding: '10px 18px', margin: '0 0 52px' }}>
              <h2 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 'clamp(1.8rem,3.4vw,2.6rem)', letterSpacing: '-0.01em', color: '#211D14', margin: 0, maxWidth: '22ch' }}>Twelve synths, twelve ways of arguing.</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))' }}>
              {SYNTHS_TEASER.map((synth) => (
                <div key={synth.name} data-reveal="true" style={{ borderTop: '1px solid #D9D2C0', padding: '22px 20px 22px 0' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C1502B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a8 8 0 0 1 16 0v1" /></svg>
                  <h3 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: '1.1rem', color: '#211D14', margin: '14px 0 4px' }}>{synth.name}</h3>
                  <p style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 12.5, color: '#C1502B', margin: '0 0 10px' }}>{synth.role}</p>
                  <span style={{ fontSize: 11.5, color: '#6A6249' }}>{synth.framework}</span>
                </div>
              ))}
            </div>
            <Link href="/synths" style={{ display: 'inline-block', marginTop: 28, fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 15, color: '#C1502B', borderBottom: '1px solid #C1502B' }}>View full roster</Link>
          </section>

          {/* CONSENSUS */}
          <section style={{ padding: 'clamp(64px,10vh,120px) clamp(20px,6vw,48px)', maxWidth: 820, margin: '0 auto', borderTop: '1px solid #D9D2C0' }}>
            <div data-reveal="true" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 14, marginBottom: 20 }}>
              <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 15, color: '#C1502B' }}>04</span>
              <span data-rule="true" style={{ width: 28, height: 1, background: '#C1502B', display: 'inline-block' }} />
              <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 15, letterSpacing: '0.02em', color: '#6B6354' }}>Sample session output</span>
            </div>
            <div data-reveal="true" style={{ display: 'table', background: '#EAE2CF', border: '1px solid #211D14', boxShadow: '5px 5px 0 rgba(193,80,43,0.85)', padding: '10px 18px', margin: '0 auto 52px', textAlign: 'center' }}>
              <h2 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 'clamp(1.8rem,3.4vw,2.6rem)', letterSpacing: '-0.01em', color: '#211D14', margin: 0 }}>Evidence in, verdict out.</h2>
            </div>

            <div data-reveal="true" style={{ borderTop: '1px solid #211D14', borderBottom: '1px solid #211D14' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 4px', borderBottom: '1px solid #D9D2C0' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 14, color: '#211D14' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#3B8A5A', display: 'inline-block', animation: 'quorum-pulse 2s ease-in-out infinite' }} />
                  Session complete
                </span>
                <span style={{ fontSize: 12.5, color: '#6A6249', fontVariantNumeric: 'tabular-nums' }}>6 agents · 3 rounds · 04:12</span>
              </div>

              <div style={{ padding: '36px 4px', textAlign: 'center', borderBottom: '1px solid #D9D2C0' }}>
                <p style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 14, letterSpacing: '0.02em', color: '#9C3F21', margin: '0 0 14px' }}>{quadrant.label}</p>
                <div data-countup={quadrant.confidence} data-countup-suffix="%" style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 'clamp(3.2rem,7vw,4.8rem)', lineHeight: 1, color: '#C1502B', fontVariantNumeric: 'tabular-nums' }}>0%</div>
                <p style={{ fontSize: 13.5, color: '#6B6354', margin: '14px 0 0' }}>{quadrant.agree}</p>
              </div>

              <div style={{ padding: '24px 4px', borderBottom: '1px solid #D9D2C0' }}>
                <h3 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 14, color: '#6A6249', margin: '0 0 10px' }}>The record</h3>
                {RECORD.map((r) => (
                  <div key={r.name} data-reveal="true" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '7px 0', borderTop: '1px solid #EAE2CF' }}>
                    <span style={{ fontSize: 14, color: '#211D14' }}>{r.name}&nbsp;&nbsp;<em style={{ fontFamily: "'EB Garamond',Georgia,serif", fontSize: 12.5, color: '#6A6249' }}>{r.framework}</em></span>
                    <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontWeight: r.dissent ? 600 : 400, fontSize: 14.5, color: r.dissent ? '#C1502B' : '#211D14' }}>{r.vote}</span>
                  </div>
                ))}
              </div>

              <div style={{ padding: '28px 4px', borderBottom: '1px solid #D9D2C0' }}>
                <h3 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 14, color: '#6A6249', margin: '0 0 12px' }}>Recommendation</h3>
                <p style={{ fontSize: 16, lineHeight: 1.65, color: '#211D14', margin: 0 }}>Raise now. Your growth curve and competitive timing outweigh the marginal terms improvement from waiting six months. Waiting risks a cooling window and forces you to raise from need rather than strength.</p>
              </div>

              <div style={{ padding: '28px 4px', borderLeft: '2px solid #C1502B', paddingLeft: 22 }}>
                <h3 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 14, color: '#9C3F21', margin: '0 0 12px' }}>Minority report</h3>
                <p style={{ fontSize: 15, lineHeight: 1.65, color: '#4A4436', margin: 0 }}>The CFO dissents: your runway model assumes flat burn through the raise process, which historically slips 2–3 months. Model the downside before committing to a number.</p>
              </div>
            </div>
          </section>

          {/* CTA */}
          <section id="cta" style={{ padding: 'clamp(90px,14vh,160px) clamp(20px,6vw,48px)', maxWidth: 800, margin: '0 auto', textAlign: 'center', borderTop: '1px solid #D9D2C0' }}>
            <div data-reveal="true" style={{ display: 'inline-block', background: '#EAE2CF', border: '1px solid #211D14', boxShadow: '5px 5px 0 rgba(193,80,43,0.85)', padding: '12px 20px', margin: '0 0 22px' }}>
              <h2 style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 'clamp(2.1rem,5vw,3.4rem)', letterSpacing: '-0.01em', color: '#211D14', margin: 0 }}>Bring your hardest decision to the table.</h2>
            </div>
            <p data-reveal="true" style={{ fontSize: 16, lineHeight: 1.6, color: '#5B5445', margin: '0 0 38px', maxWidth: '46ch', marginLeft: 'auto', marginRight: 'auto' }}>Free and open-source under AGPL-3.0. No tier gates: every mode, every synth, every feature.</p>
            <Link data-reveal="true" href="/app" className="qn-cta" style={{ display: 'inline-block', fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 16.5, color: '#F3EFE4', background: '#C1502B', padding: '16px 36px', borderRadius: 2, transition: 'transform .18s cubic-bezier(.34,1.56,.64,1)' }}>Assemble your board</Link>
          </section>

          {/* FOOTER */}
          <footer style={{ borderTop: '1px solid #D9D2C0', padding: '40px clamp(20px,6vw,48px)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 20, maxWidth: 1200, margin: '0 auto' }}>
            <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontWeight: 600, fontSize: 16, letterSpacing: '0.05em', color: '#211D14' }}>QUORUM</span>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
              <Link href="/modes" style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 13.5, color: '#6B6354' }}>Modes</Link>
              <Link href="/synths" style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 13.5, color: '#6B6354' }}>Synths</Link>
              <Link href="/about" style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 13.5, color: '#6B6354' }}>About</Link>
            </div>
            <span style={{ fontFamily: "'EB Garamond',Georgia,serif", fontStyle: 'italic', fontSize: 13.5, color: '#6A6249' }}>AGPL-3.0 · Free forever</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
