# Product

## Register

product

## Users

Founders making consequential decisions alone at night. Common folks facing life choices without a board of advisors. Experienced operators who know the shape of a good decision and need real pushback, not validation. The common thread: people who need honest counsel they cannot get from employees, investors, or friends. They come here because the board tells them what they need to hear, not what they want to hear.

Physical context: laptop at midnight, coffee shop between meetings, second monitor during a research deep-dive. The interface is visited during moments of genuine uncertainty. It is not a casual browsing surface.

## Product Purpose

Deliver the truth, bitter or sweet. Multi-agent AI debate that produces better decisions than any single advisor could. The product exists because real advisory boards cost $50K/year and most people never get one. Success is measured in decision quality, not session count. A user who runs one session and makes a better choice is more valuable than one who runs fifty and confirms their biases.

## Brand Personality

Three words: **candid, rigorous, unstinting.**

The product speaks like the one person in the room willing to say "I think you're wrong, and here's exactly why." It does not hedge, soften, or wrap dissent in compliments. The minority report is displayed more prominently than the majority consensus. The interface earned the right to be blunt by being right more often than not.

Voice: direct, evidence-backed, unafraid of disagreement. Never cheerful. Never faux-friendly. Never "Great question!" Precision over warmth. Clarity over comfort.

## Anti-references

- **ChatGPT's friendly-chatbot aesthetic** — rounded corners, purple gradients, "How can I help you today?" tone. This is not an assistant. It is a board of directors.
- **Generic SaaS dashboards** — sidebar nav, stat cards, blue CTAs, predictable grids. The interface should feel like a deliberative space, not a metrics console.
- **Vibe coding / AI slop** — generated-looking layouts, default component styles, uncustomized shadcn/ui, the "AI made this" fingerprint. Every element must feel intentionally designed.
- **Faux-enterprise coldness** — gray-on-gray data tables, IBM-style austerity. Truth-telling does not mean sterile. Warmth and rigor coexist.
- **Gamified decision-making** — no points, streaks, badges, or engagement tricks. Decisions are serious. The interface respects that.

## Design Principles

1. **Truth over comfort.** The minority report is more prominent than the consensus. Dissent is surfaced, not buried. The interface says "4 agree, 1 strongly disagrees" louder than "5 agree."

2. **Deliberation, not chat.** This is a boardroom, not a chatbot. Agents have fixed positions, structured rounds, and a gavel moment. The spatial metaphor matters: seating positions, round transitions, a final verdict.

3. **Evidence-first.** Every claim displayed with its supporting reasoning chain. Agent confidence scores are visible. The user can trace any recommendation back to the inference that produced it. No black boxes.

4. **Weight that matches stakes.** The visual density and deliberate pace should make the user feel the weight of the decision. Animations are purposeful (a gavel, a round transition, a verdict stamp), not decorative. Motion signals importance.

5. **Craft as credibility.** The interface must look like it was built by people who care about detail, because it gives advice on decisions that matter. No default component styles. No uncustomized shadcn. Every element considered.

## Accessibility & Inclusion

- WCAG 2.1 AA minimum. High-contrast mode for the evidence view.
- All animation respects `prefers-reduced-motion`. Anime.js and Three.js have fallbacks.
- Color is never the sole channel for meaning. Consensus scores have numeric + shape + position cues.
- Fonts optimized for long-form reading. Users spend minutes reading agent reasoning, not seconds scanning.
