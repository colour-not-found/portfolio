# colour_not_found — Design Portfolio

A lightweight, static design portfolio showcasing web/UI design, visual identities, and self-initiated interactive experiments.

**Live site:** https://colour-not-found.github.io/portfolio/index.html

## Highlights

- **Zero build step & no third-party dependencies** — plain HTML, CSS, and vanilla JS with self-hosted fonts for fast page loads.
- **Bilingual (PL / EN)** — Polish default at root (`/`), English mirrored under `/en/`, switched via static page pairs with no flash of untranslated text.
- **Selected works (`Projekty` / `Projects`)** — responsive `16:9` project cards with dominant-colour ambient glow, full-card clickability, dedicated case-study pages with a native `<dialog>` lightbox, and an NDA placeholder card.
- **Self-initiated experiments (`Szuflada` / `Playground`)** — interactive web tools ([Klangform](https://klangform.colournotfound.workers.dev/), [Kinetype](https://kinetype.colournotfound.workers.dev/)), contest work (Klika.Pro), and a photography gallery (`Photo dump`).
- **Signature micro-interactions** — animated 10-typeface logo, custom teardrop pointer with trailing circle on fine pointers, `0.2s` page-wipe transitions, sticky mobile auto-hide header, and a quick-copy contact popout (`colournotfound@proton.me`). Respects `prefers-reduced-motion`.

## Project structure

```text
├── index.html                   # Selected works (PL, default)
├── playground.html              # Szuflada — experiments & side projects (PL)
├── about.html                   # About & experience (PL)
├── projects/                    # Project case studies (PL)
│   ├── kosmiczny-zakatek.html
│   ├── planet-aqua.html
│   ├── ftbl-zone.html
│   └── fundacja-podlasie.html
├── playground/                  # Szuflada subpages (PL)
│   ├── klika-pro.html
│   └── photo-dump.html
├── en/                          # English mirror of all pages & subpages
├── css/                         # Shared design tokens (site.css) + per-page styles
├── js/                          # Logo, nav/contact, custom cursor, colour glow, lightbox
├── fonts/                       # Self-hosted Inter + subsetted logo typefaces
├── assets/
│   ├── projects/                # Case-study thumbnails, screens & NDA graphic
│   └── playground/              # Playground thumbnails, cover art & photo dump
└── tools/serve.ps1              # Local static preview server (Windows PowerShell)
```

## Run locally

Serve the repository folder over HTTP (colour extraction requires `http://` rather than `file://`):

```powershell
powershell -NoProfile -File tools\serve.ps1
```

Then open `http://localhost:5173/`. Any other static server (e.g. VS Code Live Server, `npx serve`, `python -m http.server`) works too.

## Deployment

Hosted directly on **GitHub Pages** as static files (`.nojekyll` is included so no Jekyll processing runs).
