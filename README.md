# manojmanivannan.github.io

My personal site — a single static page covering work history, figures from
published and public projects, skills and contact details.

There is no build step and no framework. The page is hand-written HTML, one
stylesheet and one small script; what is in the repository is what is served.

## Stack

| File          | What it does                                                            |
| ------------- | ----------------------------------------------------------------------- |
| `index.html`  | The whole page. Semantic sections, inline SVG for the career trace. |
| `styles.css`  | All styling. Design tokens live in `:root`, each one a light/dark pair; everything else is component-scoped. |
| `main.js`     | Progressive enhancement only — see below. |
| `images/`     | Figures referenced by the page, plus the favicon. |
| `_config.yml` | GitHub Pages configuration. |

Fonts are Newsreader and IBM Plex Mono, loaded from Google Fonts.

### `main.js`

Everything in `main.js` is optional; the page reads fine without it.

- **Career trace draw-in.** Arms the SVG lanes and draws them once when the
  figure first scrolls into view. Bails out entirely under
  `prefers-reduced-motion: reduce` or without `IntersectionObserver`.
- **Section indicator.** Sets `aria-current` on the masthead link for the
  section currently under way.
- **Figure lightbox.** Opens the PNG figures full-size in a `<dialog>`. Falls
  back to nothing if `dialog.showModal` is unsupported.
- **Theme toggle.** Cycles Auto, Light and Dark in the masthead and stores the
  choice in `localStorage`. Without it the page follows the system; without JS
  the toggle keeps its initial label and the page stays on the system
  preference.

## Running it locally

Open `index.html` directly, or serve the directory to match the deployed
origin:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deployment

Pushed to `develop` and served by GitHub Pages from the repository root. No CI,
no build artefacts to commit — a push is a deploy.

## Editing notes

- **Colour and type.** Change the custom properties at the top of `styles.css`.
  `--signal` (oxide red) is deliberately scarce: it marks the present moment and
  redline rules only.
- **Light and dark.** Each token is written once as `light-dark(light, dark)` and
  the scheme is chosen by `color-scheme`: the system sets it, and a `data-theme`
  attribute on `<html>` pins one. A new section needs no theme work as long as it
  draws from the tokens. The one exception is the dimmed figure filter, which is
  numeric and therefore spelled out for both routes into dark. The two
  `theme-color` metas in `index.html` set the browser chrome to match; `main.js`
  rewrites them when a theme is pinned.
- **Adding a figure.** Wrap the image in an `<img>` inside
  `<button class="plate__button" data-caption="…">` within a `div.plate` for
  a single image (add `plate--pair` to sit two side by side); the lightbox
  picks up every `.plate__button` automatically. Always set `width`, `height`
  and `alt`.
- **The career trace.** It is an inline SVG with a hand-positioned timeline, on a
  linear scale of 76 user units per year from 2014 (x 24) to 2026 (x 936). The
  line textures carry meaning — dotted is study, solid is paid work, dashed is
  volunteering — but the caption is only the title, so the `<desc>` is the
  accessible version of that reading: keep it in step with the drawing
  and with the `<ol class="trace__list">` fallback underneath.
- **Contact form** posts to Formspree; the endpoint is the `action` on
  `form.form`.

## Credits

Fonts: [Newsreader](https://fonts.google.com/specimen/Newsreader) and
[IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono), both under the
SIL Open Font License.
