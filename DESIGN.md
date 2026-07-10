---
name: debate-board
description: The Editorial Chamber. Multi-agent AI deliberation with the weight of print and the precision of a well-set page.
colors:
  editorial-amber: "#b85c00"
  editorial-amber-deep: "#7a3b00"
  editorial-amber-pale: "#faf3e8"
  deep-slate: "#1a1815"
  warm-slate: "#2d2a25"
  paper-cream: "#f7f4ed"
  paper-warm: "#ede6d8"
  ink-soft: "#4a4540"
  dissent-cool: "#3d5a6e"
typography:
  display:
    fontFamily: "Cormorant Garamond, Georgia, Times New Roman, serif"
    fontSize: "clamp(2rem, 5vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Cormorant Garamond, Georgia, Times New Roman, serif"
    fontSize: "clamp(1.25rem, 3vw, 1.75rem)"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "normal"
  title:
    fontFamily: "Cormorant Garamond, Georgia, Times New Roman, serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.35
  body:
    fontFamily: "Georgia, Times New Roman, serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "JetBrains Mono, IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.04em"
  evidence:
    fontFamily: "JetBrains Mono, IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  none: "0"
  sm: "2px"
  md: "4px"
  lg: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  xxl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.editorial-amber}"
    textColor: "{colors.paper-cream}"
    rounded: "{rounded.none}"
    padding: "14px 36px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.editorial-amber-deep}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.none}"
    padding: "14px 36px"
  chip-consensus:
    backgroundColor: "{colors.editorial-amber-pale}"
    textColor: "{colors.editorial-amber-deep}"
    rounded: "{rounded.none}"
  chip-dissent:
    backgroundColor: "{colors.dissent-cool}"
    textColor: "{colors.paper-cream}"
    rounded: "{rounded.none}"
  card-agent:
    backgroundColor: "{colors.warm-slate}"
    textColor: "{colors.paper-warm}"
    rounded: "{rounded.none}"
---

# Design System: debate-board

## 1. Overview: The Editorial Chamber

**Creative North Star: "The Editorial Chamber"**

This is not a chat interface. It is a published verdict. The design system treats every agent response as set type, every consensus as a headline, every minority report as a sidebar that demands to be read. The interface feels like a well-printed broadsheet from 1972: authoritative, accountable, unafraid of saying something difficult in large type.

The Editorial Chamber operates on three principles drawn from print design. First, **hierarchy is moral**: the minority report is set in larger type than the majority agreement because dissent carries more weight than consensus. Second, **space is punctuation**: generous whitespace around hard truths gives the reader room to absorb them. Third, **the gavel is real**: every interaction ends with a verdict that feels permanent, not ephemeral. The consensus view is a stamped document, not a streaming token.

This system explicitly rejects the friendly-chatbot aesthetic (no rounded corners larger than 8px, no gradient avatars, no "How can I help?" tone). It rejects generic SaaS dashboards (no sidebar navigation, no stat cards, no blue CTAs). It rejects AI slop (no uncustomized shadcn defaults, no generated-looking layouts, no decorative blobs or glass cards). Every element must look like it was set by a human who cared about the decision being made.

**Key Characteristics:**
- Amber carries 30-40% of the visual weight as the committed accent; deep warm slate is the structural ground.
- Serif display type (Cormorant Garamond) for hierarchy; JetBrains Mono for evidence and data.
- Flat surfaces with zero border-radius on primary elements. The editorial voice is sharp, not soft.
- Spatial motion via anime.js: round transitions, agent seating, consensus assembly. Motion tells the story of deliberation.
- Light-on-dark editorial base with paper-cream reading surfaces for long-form text.

## 2. Colors: The Amber Verdict Palette

One committed accent against a deep slate ground, with warm paper surfaces for reading. Every color has a semantic role in the debate flow.

### Primary
- **Editorial Amber** (#b85c00 / oklch(58% 0.18 55)): The verdict color. Used for the consensus gauge, the Launch Session button, the final recommendation header, and the gavel icon. This is the only color that carries decision authority. It appears on 30-40% of any given screen by design: the committed strategy means amber is structural, not decorative.

- **Editorial Amber Deep** (#7a3b00 / oklch(42% 0.14 48)): Hover states for primary actions. The deepening signals commitment: pressing this button matters.

- **Editorial Amber Pale** (#faf3e8 / oklch(96% 0.015 65)): The reading surface for consensus text, ranked ideas, and the recommendation block. The palest tint of amber, nearly paper, creates a warm but neutral reading experience.

### Neutral
- **Deep Slate** (#1a1815 / oklch(16% 0.004 70)): The structural ground. The boardroom background, the frame that holds the deliberation. Slightly warm, never pure black. Chroma 0.004 toward amber keeps it from feeling cold.

- **Warm Slate** (#2d2a25 / oklch(25% 0.006 70)): Agent card backgrounds, mode selector cards. A half-step lighter than Deep Slate, creating tonal layering without shadows.

- **Paper Cream** (#f7f4ed / oklch(96% 0.007 85)): Text on dark backgrounds, foreground elements that need maximum contrast against Deep Slate. The primary light surface.

- **Paper Warm** (#ede6d8 / oklch(92% 0.01 85)): Secondary light surface. Used for input backgrounds, template chips, and the framing step textarea. Slightly warmer than Paper Cream for depth.

- **Ink Soft** (#4a4540 / oklch(38% 0.004 70)): Body text on light surfaces. Not full black; soft enough for comfortable reading but dark enough for WCAG AA at body sizes.

### Accent
- **Dissent Cool** (#3d5a6e / oklch(44% 0.06 240)): The minority report color. A cool, muted blue-slate used exclusively for the dissent panel. It is the visual opposite of amber: where amber says "this is the answer," dissent-cool says "but consider this." Used in exactly one place: the minority report card.

### Named Rules
**The Gavel Rule.** Only Editorial Amber may appear on decision-affirming elements (consensus score, final recommendation header, launch button). If another element uses amber, it must have a semantic claim to do so. Decorative amber is forbidden.

**The Slate Temperature Rule.** Every neutral must carry chroma between 0.004 and 0.01 toward the amber hue (55-85 degrees in OKLCH). Pure gray (chroma 0) is cold and algorithmic; warm gray is human. Never use `oklch(N 0 0)` anywhere.

## 3. Typography: The Wisdom-Meets-Precision Pairing

**Display Font:** Cormorant Garamond (with Georgia, Times New Roman fallbacks)
**Body Font:** Georgia (with Times New Roman, serif fallbacks)
**Mono Font:** JetBrains Mono (with IBM Plex Mono, ui-monospace fallbacks)

**Character:** The serif carries authority: it says "this has been considered." The mono carries precision: it says "here is the evidence." Together they create the editorial voice: a newspaper's front-page headline backed by the reporter's notes. The pairing is deliberately anachronistic in a world of sans-serif SaaS. That is the point.

### Hierarchy
- **Display** (600, clamp(2rem, 5vw, 3.5rem), 1.15): The consensus verdict. The "78% Confidence" headline. Used exactly once per session: the final number. Nothing else uses this weight.

- **Headline** (600, clamp(1.25rem, 3vw, 1.75rem), 1.25): Section headers: Recommendation, Minority Report, Top Ranked Ideas. Agent names in the boardroom view.

- **Title** (500, 1.125rem, 1.35): Agent position statements, mode names, step labels in the wizard. The workhorse of information hierarchy.

- **Body** (400, 1rem, 1.6, max-width: 68ch): Agent reasoning text, evidence paragraphs, the recommendation body. Every long-form text block uses this. The 68ch cap keeps reading comfortable.

- **Label** (500, 0.75rem, 1.4, letter-spacing: 0.04em, uppercase): UI labels, step indicators, mode badges, synth role tags. JetBrains Mono. All-caps by default.

- **Evidence** (400, 0.8125rem, 1.55): Reasoning chains, source citations, confidence scores. JetBrains Mono. Smaller than body but comfortable to scan. The evidence font is monospaced because data is monospaced.

### Named Rules
**The Verdict Weight Rule.** Display weight (600) is reserved for the consensus verdict. No other element uses display size. If everything is a headline, nothing is.

**The Evidence Gap Rule.** Evidence text (mono) must be separated from reasoning text (serif) by at least one line-height of whitespace. The visual gap signals the epistemic gap: evidence is not opinion.

## 4. Elevation: Tonal Layering, Not Shadows

This system does not use drop shadows. Depth is conveyed through tonal layering: Deep Slate (background) → Warm Slate (cards, sections) → Paper surfaces (reading areas). The boardroom has spatial position, not simulated z-height. This is consistent with the editorial metaphor: a printed page has no shadows. A well-lit boardroom table has position, not depth.

When motion is present (spatial choreography via anime.js), depth is conveyed through movement: agent cards shift in z-space during round transitions, the consensus view assembles from its components, the gavel descends. Depth is kinetic, not cosmetic. At rest, the interface is flat and calm.

If a shadow must appear (focus rings, hover states for accessibility), it is a tight 2px offset in Editorial Amber at 20% opacity with no blur. Sharp. Intentional. Not a glow.

### Named Rules
**The Flat-By-Default Rule.** Surfaces are flat at rest. Depth is conveyed through tonal layering (the warm slate family) and spatial motion (anime.js z-transforms). Drop shadows are prohibited outside of focus-visible indicators.

## 5. Components

Every component leads with its editorial character, then specifies the technical values.

### Buttons
- **Shape:** Zero border-radius. Sharp corners. The editorial voice does not soften its edges.
- **Primary:** Editorial Amber background (#b85c00), Paper Cream text (#f7f4ed), Label typography (JetBrains Mono, 0.75rem, 500, uppercase, 0.04em tracking). Padding: 14px 36px. The primary button is a commitment, not a suggestion. It says "LAUNCH SESSION" in all caps.
- **Hover:** Editorial Amber Deep (#7a3b00). The deepening color signals increasing commitment. Transition: background-color 150ms ease-out.
- **Focus-visible:** 2px solid Editorial Amber outline at 2px offset. Sharp, not blurred.
- **Secondary:** Transparent background, Ink Soft text, 1px Ink Soft border at 30% opacity. Padding: 14px 36px. For "Back," "Clear," and secondary actions. The border should feel like a rule line in print: present but understated.

### Chips / Tags
- **Consensus Chip:** Editorial Amber Pale background, Editorial Amber Deep text. Zero radius. Used for agreement indicators, mode badges, confidence scores. The sharp rectangle says "this is a classification, not a decoration."
- **Dissent Chip:** Dissent Cool background, Paper Cream text. Zero radius. Used for the minority report indicator. Visually distinct from consensus chips; the cool tone signals "this is different."
- **Agent Status Chip:** Warm Slate background, Paper Cream text. Small, 0.625rem, used inline with agent names to show "thinking..." or "complete."

### Cards / Containers
- **Agent Card:** Warm Slate background (#2d2a25), Paper Warm text. Zero radius. Internal padding: 20px. The agent card is a nameplate, not a bubble. Fixed width with a structured layout: name (Headline), role (Label), reasoning excerpt (Body), model badge (Chip). No shadows. No borders.
- **Mode Selector Card:** Same as Agent Card but with a left-positioned mode icon (the unicode character) set in Editorial Amber. The amber icon is the only color accent on the card.
- **Consensus Panel:** Editorial Amber Pale background, full width. The recommendation text is set in Body serif, in a single column, with generous margins. This is the most important text on the page; it should read like an editorial, not a card.

### Inputs / Fields
- **Question Textarea:** Paper Warm background (#ede6d8), no border, Ink Soft text in Body serif. Padding: 20px. The textarea should feel like writing on paper, not filling a form. Focus state: a single 1px Editorial Amber bottom border. Nothing else changes.
- **Template Suggestion:** Transparent background, 1px Paper Warm border. Hover: border shifts to Editorial Amber at 40% opacity. Small, tight, clickable but understated.

### Navigation
- **Wizard Stepper:** Horizontal rule line (1px, Paper Warm at 30% opacity) with step labels above in Label typography. Current step in Editorial Amber. Completed steps in Ink Soft. Future steps at 40% opacity. No dots, no circles, no progress bars. Just a line and words. The editorial voice does not decorate progress; it states it.
- **Mode Picker:** Vertical list of Mode Selector Cards (see Cards). The selected mode has an Editorial Amber left-positioned bar (2px wide, full height). Note: this is not a side-stripe border for decoration. It is a functional indicator that uses the structural role of the amber accent. Width is exactly 2px, positioned as a pseudo-element, not a border property.

### Signature Component: The Gavel
A Three.js-rendered low-poly gavel model that appears in the consensus view. Rendered at ~120px height, Editorial Amber material, subtle ambient occlusion. The gavel descends from the top of the viewport via anime.js spatial animation when the consensus result loads. It is the punctuation mark on the deliberation. It does not bounce. It does not spin. It descends, stops, and stays. The weight of the decision, rendered in 3D.

## 6. Do's and Don'ts

### Do:
- **Do** use Editorial Amber exclusively for decision-affirming elements: the consensus gauge, the launch button, the gavel, the final recommendation header.
- **Do** set the minority report in larger type than the agreement statistics. "4 agree, 1 strongly dissents" must be read before "78% consensus."
- **Do** use JetBrains Mono for all evidence, source citations, confidence scores, and reasoning chains. Monospace signals: this is data, not opinion.
- **Do** use tonal layering (Deep Slate → Warm Slate → Paper surfaces) to create depth. No drop shadows.
- **Do** animate round transitions, agent seating, and the gavel descent with anime.js. Motion tells the story of deliberation unfolding.
- **Do** keep every neutral at chroma 0.004–0.01 toward amber. Pure gray is prohibited.
- **Do** use zero border-radius on buttons, chips, and containers. The editorial voice is sharp.

### Don't:
- **Don't** use rounded corners larger than 8px anywhere. The system is editorial, not friendly-chatbot. Rounded-lg (8px) is the absolute ceiling for cards and inputs only. Buttons and chips are always at zero.
- **Don't** use ChatGPT's friendly-chatbot aesthetic: no gradient avatars, no purple accents, no "How can I help you today?" tone, no bouncing dots during thinking states.
- **Don't** use the generic SaaS dashboard pattern: no sidebar navigation, no stat cards with big numbers, no blue CTAs, no dashboard grid layouts.
- **Don't** use AI slop defaults: no uncustomized shadcn/ui styles, no generated-looking card grids, no decorative blobs or glass cards, no gradient text.
- **Don't** use cold enterprise gray-on-gray. If a surface lacks the warm-slate tint, it will feel like an IBM data table.
- **Don't** use side-stripe borders greater than 1px as colored accents. Functional indicators (mode selection, focus states) may use precisely 2px solid lines via pseudo-elements, never border-left/right properties.
- **Don't** use drop shadows outside of focus-visible indicators. The flat-by-default rule prohibits decorative depth.
- **Don't** gamify decisions: no points, no streaks, no badges, no engagement tricks. The interface respects the stakes.
