# manojmanivannan.github.io

My personal site — a single zero-build static page covering work history,
generalized architecture field notes, figures from published and public
projects, capability domains, and contact details.

- **Site:** [manojmanivannan.github.io](https://manojmanivannan.github.io)
- **GitHub:** [github.com/manojmanivannan](https://github.com/manojmanivannan)
- **LinkedIn:** [linkedin.com/in/manojmanivannan](https://www.linkedin.com/in/manojmanivannan/)

There is no build step, bundler, CSS preprocessor, or frontend framework. The
published site is hand-written HTML, one stylesheet, and one small progressive-
enhancement script; what is in the repository is what is served.

## Stack

| File / Directory        | What it does                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `index.html`            | The whole page: semantic sections, inline SVG Career Trace, inline SVG architecture plates, and Field Notes.  |
| `styles.css`            | All styling. Paired light/dark design tokens live in `:root`; everything else is component-scoped + print.    |
| `main.js`               | Progressive enhancement only — every controller degrades cleanly without JavaScript.                          |
| `images/`               | Only assets actively referenced by the page (the MDPI Energies HVAC plots, Open Graph social card, and the favicon). |
| `_config.yml`           | GitHub Pages configuration (excludes dev-only test tooling and internal docs from deployment).                |
| `tests/`, `package.json`| Dev-only Playwright verification suite (zero runtime or build dependencies for the published site).           |

Fonts are Newsreader and IBM Plex Mono, loaded from Google Fonts.

### `main.js`

Everything in `main.js` is optional; the page reads, expands disclosures, jumps
to anchors, and posts the contact form without it.

- **Career trace draw-in.** Arms the SVG lanes once when the figure enters the
  viewport via `IntersectionObserver`. Bails out under
  `prefers-reduced-motion: reduce` or without `IntersectionObserver`.
- **Career trace interactivity.** Hovering or focusing a milestone highlights
  its lane segment and updates the polite `aria-live` readout; clicking or
  pressing Enter scrolls smoothly to the matching entry and briefly highlights
  it (instant scroll under reduced motion). On narrow viewports, a vertical
  hairline `<ol class="trace__list">` replaces the horizontal SVG.
- **Section indicator.** Sets `aria-current="true"` on the masthead link for
  the section currently in view.
- **Architecture plate execution stepper.** Reveals the 14-stage trace toolbar
  under Fig. 1 (AgentGraph Studio) so readers can preview on hover, pin stages
  by click or keyboard (`ArrowLeft`/`ArrowRight`, `Home`/`End`, `Escape` to
  reset via `focusgroup` with a roving-tabindex fallback), and read a polite
  status caption. Without JS the toolbar stays hidden and the full SVG renders
  in its resting state.
- **Multi-plate figure lightbox.** Opens both inline SVG plates (cloned with
  rewritten unique IDs) and raster plots inside a native `<dialog>` with
  Previous/Next controls, `ArrowLeft`/`ArrowRight` wrap-around navigation, a
  plate counter, backdrop light-dismiss, scroll locking, and focus restoration.
- **Theme toggle.** Cycles Auto, Light, and Dark in the masthead and persists
  the choice in `localStorage`. A tiny inline `<head>` script applies a stored
  choice before first paint, and `main.js` keeps both `theme-color` metas in
  step with the active scheme.
- **Print / Save CV trigger.** Wires the hero `[data-print-trigger]` button to
  `window.print()`, paired with `@media print` light ink-on-paper rules that
  hide interactive chrome.
- **Declarative copy-to-clipboard.** Uses Invoker Commands (`command="--copy"`
  / `commandfor="contact-email"`) with a click fallback to copy the email
  address, show a transient `Copied` / `Copy failed` state, and announce the
  result in a polite live region. Hidden automatically under
  `@media (scripting: none)`.
- **Async contact form.** Progressively enhances the Formspree HTML `POST` to
  submit JSON via `fetch`, lock against duplicate submissions while pending,
  announce inline status updates, and preserve the visitor's draft with a
  direct `mailto:` link if delivery fails.

## Running it locally

Open `index.html` directly, or serve the directory to match the deployed
origin:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Verification (Playwright)

Browser verification uses a dev-only Playwright harness against a local
`python3 -m http.server` instance (excluded from GitHub Pages in
`_config.yml`):

```sh
npm install
npx playwright install chromium
npm test
```

Pass `PORT=<port>` to avoid port collisions when running against a custom port
(default `4173`), or `npm run test:headed` to inspect tests visually:

```sh
PORT=4173 npm test
```

## Deployment

Pushed to `develop` and served by GitHub Pages from the repository root. No CI
build step and no compiled artefacts to commit — a push is a deploy.

## Editing notes

- **Colour and type.** Change the custom properties at the top of `styles.css`.
  Every token is written once as `light-dark(light, dark)` and follows
  `color-scheme` (with `data-theme` on `<html>` pinning Light or Dark, and
  `@media print` forcing light ink-on-paper). `--signal` (oxide red) is
  deliberately scarce: it marks the present moment, active/focus redlines,
  active diagram paths, and hover underlines only.
- **Inline SVG plates & raster figures.** Fig. 1 (AgentGraph Studio) and Fig. 3
  (Multi-agent telecom signalling investigation, sanitized pattern) are
  theme-aware inline SVGs drawn directly in the page's `--paper`, `--ink`,
  `--rule`, and `--signal` tokens; Fig. 1's stepper highlights elements via
  `data-arch-step`, `data-nodes`, and `data-arch-node`. Fig. 2 frames the
  published MDPI Energies HVAC raster plots inside `.plate--pair.plate--journal`
  with sub-figure captions. Wrap any plate's `<img>` or `<svg>` inside
  `<button class="plate__button" data-caption="…">` and the lightbox discovers
  it automatically. Always set `width`, `height`, and `alt` on raster images.
- **Architecture Field Notes.** Generalized, NDA-safe engineering trade-offs
  live beneath Work as native `<details class="field-note">` / `<summary>`
  disclosures so they expand with zero JavaScript and expand cleanly for
  printing.
- **The career trace.** An inline SVG on a linear scale of 76 user units per
  year from 2014 (`x=24`, Politecnico di Milano) to 2026 (`x=936`, current
  role). Line textures carry meaning — dotted is study, solid is paid work,
  dashed is service — decoded by the visible `.trace__legend`. Keep the SVG
  `<desc>`, interactive milestone attributes, and `<ol class="trace__list">`
  vertical mobile trace in step with Work, Education, and Service entries.
- **Contact & privacy.** The form posts to Formspree (`action` on
  `form.form`). Public contact channels are intentionally limited to email,
  LinkedIn, and GitHub — no personal phone number or public PDF resume file is
  committed to the repository.

## Credits

Fonts: [Newsreader](https://fonts.google.com/specimen/Newsreader) and
[IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono), both under the
SIL Open Font License.
