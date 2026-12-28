# Personal Portfolio & Profile Redesign PRD

## Problem Statement

The current personal portfolio already has a distinctive, minimalist technical-monograph aesthetic (editorial serif and monospace typography, mineral paper/ink light-and-dark palette, scarce oxide-red signal accent, zero-framework static architecture, and an inline SVG career trace). However, several gaps prevent it from performing as a world-class Principal / Research & Innovation Lead Engineer portfolio:

1. **The Career Trace is inert and disappears too early.** The signature timing diagram only plays a one-time draw-in animation. Visitors cannot interact with milestones to jump to corresponding roles, there is no visible legend decoding the three line textures (study, paid work, volunteering), and the diagram is hidden entirely below `1000px` viewport width — excluding tablets and half-screen desktop windows.
2. **The Figures / Projects section visually clashes with the site and dilutes perceived seniority.** The primary architecture diagram is a bright, multi-colored raster export on stark white that breaks the editorial visual system and requires dark-mode dimming workarounds. Meanwhile, one-third of the showcase is a beginner UCI Bike Sharing notebook whose correlation heatmap has clipped axis labels — undercutting a decade of production telecom, ML, and agentic AI leadership.
3. **NDA-covered work is treated as a dead-end footnote instead of a strength.** A single disclaimer notes that current work is under NDA, missing the opportunity to demonstrate architectural judgment, systems thinking, and real-world engineering trade-offs without disclosing proprietary IP.
4. **Key outcomes and capabilities are hard to scan in ten seconds.** Headline metrics (`$2M` STIR/SHAKEN revenue impact, `20–30%` call-failure triage reduction, Virgin Media O2 anomaly-detection PoC, peer-reviewed MDPI publication) are buried in dense bullets, roles lack quick technology/impact signifiers, and the Skills list reads like a flat junior-to-mid resume table (including table-stakes items like operating systems).
5. **Small craft, UX, and forge-readiness gaps undermine polish.** Sticky-header anchor links scroll headings partly under the masthead due to missing scroll margins, the contact form redirects away to a third-party confirmation page instead of confirming inline, the lightbox lacks keyboard navigation between figures, social sharing has no editorial preview image or structured schema, and the public repository on Tangled contains unused legacy images, a public PDF resume, an exposed personal phone number, and minor factual discrepancies against the resume.

## Solution

Elevate the existing static, zero-framework personal portfolio from a clean minimalist resume page into an **interactive, monograph-grade engineering portfolio** while preserving its exact visual restraint, speed, accessibility, and progressive enhancement:

- **Upgrade the Career Trace into an interactive navigation instrument** with a visible texture legend, hover/focus milestone readouts, click-to-jump section navigation with subtle target highlighting, wider horizontal responsiveness, and a matching vertical hairline trace on narrow mobile viewports.
- **Redesign the Figures / Projects showcase around unified, theme-aware editorial plates:** replace the raster AgentGraph Studio flowchart with a bespoke inline SVG architecture diagram in the site's ink/paper/oxide-red system (complete with interactive step-through tracing), retire the UCI Bike Sharing notebook in favor of a sanitized conceptual architecture plate representing multi-agent telecom fault investigation, and refine the presentation of the published MDPI HVAC forecasting figures.
- **Introduce expandable "Architecture Field Notes"** that turn the NDA constraint into concrete demonstrations of architectural reasoning (durable execution leases, LLM code sandboxing, deterministic RFC verification alongside agentic reasoning) using pure HTML disclosure elements.
- **Sharpen hero, work, and skills scannability** by surfacing quantified proof cleanly, adding compact per-role stack/outcome metadata, reframing Skills as a domain-oriented capability map, and exposing a `Print / Save CV` trigger that activates the existing print stylesheet.
- **Eliminate UX friction and ready the repo for Tangled** via proper anchor scroll margins, inline asynchronous form submission with no-JS fallback, one-click email copy, keyboard-navigable lightbox, social metadata (`og:image` + `Person` JSON-LD), Tangled profile integration, privacy-conscious contact defaults, and repository hygiene.

## User Stories

### First-Time Visitor & Executive / Hiring Leader (10-Second Scan)
1. As a VP of Engineering or CTO landing on the page, I want to immediately see the author's role, domain focus, and quantified impact headlines above or near the fold, so that I can assess seniority within ten seconds.
2. As a hiring leader evaluating an architect, I want each work entry to surface its core technical stack and headline outcomes at a glance without cluttering the prose, so that I can scan career progression quickly and read deeper where relevant.
3. As a recruiter or hiring manager, I want a subtle "Print / Save CV" action that produces a clean, ink-on-paper layout, so that I can save or share a PDF copy directly from the portfolio without requesting a separate document.
4. As a visitor evaluating technical breadth, I want the Skills section organized by engineering capability domains rather than generic resume buckets, so that I understand what systems the author can architect and lead.
5. As a visitor arriving from a shared link on LinkedIn, Bluesky, Tangled, or Slack, I want to see a crisp, custom-designed preview card with the author's name, role, and visual motif, so that the link feels authoritative before I even click.

### Interactive Career Trace
6. As a desktop or tablet visitor, I want to see a small legend explaining what dotted, solid, and dashed lines mean on the career trace, so that I can decode study, paid work, and volunteering immediately without guessing.
7. As a visitor exploring the timeline, I want hovering or focusing any node on the career trace to highlight its corresponding time segment and display a concise role/impact summary, so that the diagram rewards curiosity without visual noise.
8. As a visitor interested in a specific period, I want clicking or pressing Enter on a career-trace node to smoothly scroll to the matching entry in Work, Education, or Service and momentarily highlight it, so that the trace serves as functional navigation.
9. As a tablet or half-screen desktop visitor (between `760px` and `1000px`), I want the horizontal career trace to remain visible and legible rather than disappearing, so that I still experience the site's signature graphic.
10. As a mobile visitor, I want the narrow-screen career fallback to preserve the same dotted/solid/dashed and oxide-red present-moment visual grammar in a vertical layout, so that the mobile experience feels designed rather than degraded.
11. As a visitor who has enabled `prefers-reduced-motion: reduce`, I want the career trace to render immediately in its completed state with instant anchor jumps, so that motion never causes discomfort.

### Figures, Architecture Plates & NDA Field Notes
12. As a technical peer reviewing `Fig. 1 (AgentGraph Studio)`, I want the architecture diagram to be rendered as crisp, theme-aware vector art matching the site's typography and ink/paper palette, so that it looks cohesive in both light and dark modes without washed-out raster boxes.
13. As an engineer studying the `AgentGraph Studio` durable-run architecture, I want to step through or hover the numbered stages (`1 → 14`) to highlight the active path between UI, FastAPI, worker, DSPy loop, Docker sandbox, and storage, so that I can follow the execution flow effortlessly.
14. As a senior engineering leader evaluating portfolio work, I want every featured figure to reflect lead/architect-level depth rather than introductory dataset tutorials, so that the showcase reinforces rather than dilutes seniority.
15. As a prospective employer or collaborator interested in NDA-covered telecom AI work, I want to inspect a sanitized, conceptual multi-agent telecom fault-investigation architecture plate, so that I can see how the author structures agent orchestration, RFC checks, and code sandboxing without breaching confidentiality.
16. As a reader wanting to understand how the author thinks, I want 2–3 concise, expandable Architecture Field Notes covering real trade-offs (durable execution leases, code sandboxing, deterministic vs. LLM verification), so that I can evaluate architectural judgment beyond bulleted job titles.
17. As a reader viewing `Fig. 2 (HVAC Energy Forecasting)`, I want the published MDPI journal plots framed harmoniously against the page sheet with headline accuracy and smart-grid savings highlighted in the caption, so that the research impact is immediately clear.
18. As a visitor inspecting figures in the enlarged lightbox, I want to cycle between figures using left/right arrow keys or subtle prev/next controls and see my position (e.g., `1 / 3`), so that I do not have to close and reopen the modal for each plate.

### Navigation, Contact & Everyday Usability
19. As a visitor clicking any section link in the sticky masthead (`Work`, `Figures`, `Skills`, `Contact`), I want the target section heading to land cleanly below the masthead with breathing room, so that the header never obscures the section title.
20. As a visitor wanting to email the author directly, I want a one-click "Copy email" control beside the email address with subtle inline confirmation, so that I can paste it into my preferred mail client without triggering a desktop mail app.
21. As a visitor submitting the contact form, I want the form to submit asynchronously and display an inline confirmation or clear error state on the page, so that I am not redirected away to a third-party thank-you page.
22. As a visitor browsing with JavaScript disabled, I want all content, Architecture Field Notes, SVG diagrams, contact links, and standard HTTP form submission to remain completely usable, so that progressive enhancement is strictly preserved.
23. As a keyboard-only or screen-reader user, I want every interactive career-trace node, diagram step control, disclosure note, lightbox control, and form status message to expose proper ARIA attributes, focus rings, and live-region announcements, so that the site is fully accessible.

### Tangled Profile, Privacy & Maintainability
24. As a visitor discovering the portfolio via Tangled, I want the site's navigation/contact links and repository README to reflect Tangled as a first-class home alongside GitHub and LinkedIn, so that the repo and live site feel unified.
25. As the site owner, I want personal contact privacy protected (e.g., removing raw mobile phone numbers and public PDF resume files from the repository if desired) and unused legacy images pruned, so that the public Tangled repository is clean and deliberate.
26. As the site owner maintaining the site without a build pipeline, I want all new components to consume the existing design tokens and stay cleanly separated across semantic HTML, token-driven CSS, and small progressive-enhancement JS modules, so that editing remains effortless.

## Implementation Decisions

### Architectural Principles
- **Zero-build, progressive-enhancement architecture:** Remain strictly hand-written static HTML, CSS, and vanilla JavaScript with no framework, bundler, or runtime dependencies. Every feature must degrade gracefully when JavaScript is unavailable or `prefers-reduced-motion: reduce` is active.
- **Design-token fidelity:** All new visual elements (including inline SVG plates, vertical mobile trace, interactive states, field notes, and form feedback) must derive exclusively from the existing `light-dark()` color tokens (`--paper`, `--paper-lift`, `--ink`, `--ink-2`, `--ink-3`, `--rule`, `--rule-2`, `--signal`, `--scrim`) and typography tokens (`--serif`, `--mono`). `--signal` (oxide red) stays strictly reserved for the present moment, active/focus redlines, and hover underlines.
- **No NDA leakage:** Conceptual architecture diagrams and Architecture Field Notes must depict generalized engineering patterns and trade-offs only, using zero proprietary employer internals, customer topologies, or confidential datasets.

### Modules to Build or Modify

1. **Career Trace Controller (Interactive Timeline Module)**
   - **Responsibility:** Encapsulates trace draw-in animation, interactive milestone selection/hover state, live readout updates, and anchor-jump target highlighting.
   - **Interface:** Initializes against a trace container element; reads declarative `data-target`, `data-span`, and `data-summary` attributes on SVG nodes and mobile list items; emits clean state transitions (`active` node/segment, live readout text update, temporary highlight class on the scrolled target entry).
   - **Markup & Layout Contract:** Adds a 3-item texture legend (`Study`, `Paid work`, `Service`), converts milestone nodes into focusable interactive elements with accessible labels, lowers the horizontal-to-vertical breakpoint from `1000px` to ~`760px`, and replaces the plain narrow-screen list with a styled vertical hairline trace sharing the same line textures and oxide-red current marker.

2. **Editorial Vector Plate System (Interactive Architecture Diagrams)**
   - **Responsibility:** Renders architecture diagrams as semantic, theme-aware inline SVGs styled with the page's hairline strokes, monospace labels, and oxide-red active path highlights.
   - **Interactive Stepper Interface:** Optional lightweight controller attached via declarative data attributes (`data-diagram`, `data-step`) allowing visitors to select or cycle steps (e.g., `All` or `1..14` on AgentGraph Studio) to emphasize active nodes and edges while dimming inactive paths. Works cleanly without JS by showing the complete diagram in its default resting state.
   - **Content Scope:**
     - **Fig. 1:** Inline SVG redraw of `AgentGraph Studio` (14-step durable-run execution loop).
     - **Fig. 2:** Refined presentation of the published MDPI `Energies` HVAC forecasting figures with improved dark/light mounting and outcome-led caption.
     - **Fig. 3:** Sanitized inline SVG plate of a **Multi-Agent Telecom Signalling Investigation Pattern** (replacing the UCI Bike Sharing figures).

3. **Architecture Field Notes Component (Pure HTML/CSS Disclosure)**
   - **Responsibility:** Presents 2–3 concise, opinionated architectural trade-off essays directly below the Work section (upgrading the current single-line NDA footnote).
   - **Interface:** Native `<details>` / `<summary>` elements styled with hairline rules, monospace indices, and smooth restrained affordances — zero JavaScript required.

4. **Hero, Work & Skills Editorial Refinements**
   - **Hero & Proof Strip:** Keep the asymmetric hero grid; surface 3–4 crisp quantified signals (e.g., `10+ yrs`, `$2M`, `20–30%`, `MDPI`) in a hairline ledger or refined metadata block, plus a subtle `Print / Save CV` trigger wired to `window.print()`.
   - **Work Entries:** Add a subtle monospace stack/outcome strip per role (`role__tags` or `role__summary`) and bold key quantitative anchors sparingly so 10-second scanning works without breaking the editorial tone.
   - **Skills Capability Map:** Restructure the definition list into 4 domain-centered capability rows (`Agentic AI & Orchestration`, `ML & Telecom Analytics`, `Data & Platform Engineering`, `Architecture & Delivery`), removing generic OS listings.

5. **Enhanced Lightbox Controller**
   - **Responsibility:** Extends the existing `<dialog>` lightbox to support gallery traversal (`Previous` / `Next` controls, `ArrowLeft` / `ArrowRight` keyboard shortcuts, `1 / N` index readout) and support for inspecting both raster figures and inline SVG plates cleanly.
   - **Interface:** Discovers all figure triggers declaratively; manages focus restoration to the triggering button upon close.

6. **Contact & Utility Micro-Interactions Module**
   - **Async Form Controller:** Intercepts form submission via `fetch` with `Accept: application/json` against the Formspree endpoint, showing clean inline pending, success, and error states inside an `aria-live="polite"` status region. Falls back to standard HTML `POST` when JS is absent.
   - **Copy-to-Clipboard Utility:** Declarative button (`data-copy`) next to the email address that copies via the Clipboard API and briefly updates its label to `Copied` before resetting.
   - **Anchor Offset & Smooth Scroll:** Apply `scroll-margin-top` matching masthead height plus spacing to all anchored sections and role articles, with smooth scrolling scoped strictly to `@media (prefers-reduced-motion: no-preference)`.

7. **Metadata, Social Card & Forge Hygiene**
   - **Structured Data & Open Graph:** Add `Person` JSON-LD metadata and a bespoke static `og:image` editorial card matching the site's light mineral paper, Newsreader title, and career trace motif.
   - **Tangled Integration & Cleanup:** Include Tangled profile link alongside GitHub/LinkedIn, update repository documentation to reflect Tangled, prune unused legacy assets, and reconcile personal contact details / resume facts per owner decisions.

## Testing Decisions

### What Makes a Good Test Here
Because this is a zero-build static site, good tests verify **externally observable user behavior, visual fidelity, and accessibility contracts** — never internal CSS selectors or private JS helper functions.

### Verification Plan & Modules Under Test
There is currently no automated test suite in this repository (prior art: none). Verification will combine lightweight headless-browser checks (e.g., Playwright or local HTTP server inspection) with a repeatable manual QA checklist across the following modules:

1. **Career Trace Controller:**
   - Verify legend is visible and legible in Light and Dark themes.
   - Verify hovering/focusing each milestone updates the readout text and highlights the corresponding segment; clicking/activating scrolls the target section/article into view unobstructed by the sticky masthead.
   - Verify horizontal SVG renders cleanly at `1280px`, `900px`, and `768px`, and switches cleanly to the vertical hairline trace at `375px` mobile width.
   - Verify `prefers-reduced-motion: reduce` displays the trace immediately without animation.
2. **Editorial Vector Plates & Lightbox Controller:**
   - Verify Fig. 1 and Fig. 3 inline SVGs render sharply with legible text and proper contrast in both Light and Dark themes (no clipping, no overlapping labels).
   - Verify Fig. 1 step-through highlights the intended path and resets cleanly to full view.
   - Verify lightbox opens from each figure, cycles via mouse and `ArrowLeft`/`ArrowRight`, closes via `Escape`, close button, and backdrop click, and restores keyboard focus to the triggering element.
3. **Architecture Field Notes & No-JS Degradation:**
   - Verify the full page — including Career Trace, inline SVG plates, `<details>` Field Notes, theme defaults, and contact form — remains fully readable and operable with JavaScript disabled.
4. **Contact & Copy-to-Clipboard Module:**
   - Verify `Copy` copies the email address and announces confirmation.
   - Verify form submission displays inline loading, success (mocked `200 OK`), and error (mocked `500` / network failure) states cleanly without page navigation.
5. **Print / PDF & Accessibility Audit:**
   - Verify Print Preview (`@media print`) forces light ink-on-paper styling, hides interactive chrome, renders the completed career trace and diagrams cleanly, and avoids awkward page splits inside roles or figures.
   - Verify full keyboard tabbing order, visible focus outlines, semantic heading hierarchy, and WCAG AA contrast across both Light and Dark schemes.

## Out of Scope

- Introducing a frontend framework (React, Vue, Astro, Next.js), CSS preprocessor, bundler, or Node build pipeline.
- Building a dynamic backend, CMS, database, or multi-page blog engine.
- Adding third-party analytics scripts, cookie banners, chat widgets, or heavy WebGL/canvas animations that contradict the editorial monograph aesthetic.
- Publishing confidential employer architectures, proprietary benchmarks, customer network traces, or any NDA-restricted material.
- Rewriting or redesigning external project repositories (such as AgentGraph Studio itself).

## Further Notes

### Open Owner Decisions to Confirm Before Implementation
1. **Contact privacy:** Should the personal mobile phone number (`+44 7341 230742`) and the public PDF resume file be removed from the public site/repository?
2. **Factual reconciliation (Site vs. Resume PDF):**
   - Empirix / Infovista Italy location: site currently says **Milan**, while the resume PDF says **Modena, Italy**. Which should be canonical?
   - Current role dates: site lists `AI/ML Engineer (Mar 2023 – May 2026)` and `Research & Innovation Lead Engineer (May 2026 – present)`, whereas the resume PDF lists `Solution Architect (May 2023 to Present)`. Confirm the exact timeline to keep both in sync.
3. **Tangled profile link:** Provide the exact Tangled profile URL/handle to feature alongside GitHub and LinkedIn (and whether Tangled should replace or sit next to GitHub in the masthead).
4. **UCI Bike Sharing project:** Confirm whether to remove Fig. 3 completely or keep a subtle text link in an archive/notes line.
5. **Optional career origin note:** Confirm whether to mention the earlier mechanical/combustion engineering role (`ElektroThermalKinetics / IIT Madras, 2013–2014`) or keep the career trace starting cleanly at `2014` (Politecnico di Milano).

### Recommended Phased Delivery
- **Pass 1 (Core Craft & Interactivity):** Interactive Career Trace + legend + vertical mobile trace, `scroll-margin-top` fix, hero proof signals + `Print / Save CV`, per-role metadata, upgraded Skills capability map, inline Formspree submit, copy-email button, and keyboard-navigable lightbox.
- **Pass 2 (Visual Centerpiece & Architectural Depth):** Theme-aware interactive inline SVG for `Fig. 1 (AgentGraph Studio)`, sanitized inline SVG for `Fig. 3 (Telecom Multi-Agent Fault Investigation)`, refined `Fig. 2` framing, and expandable `Architecture Field Notes`.
- **Pass 3 (Social Presence & Tangled Hygiene):** Bespoke `og:image` editorial card, `Person` JSON-LD schema, updated Tangled-native README, and cleanup of unused legacy images/files.
