# FormalChem portal

The public front door for [FormalChem](https://github.com/FormalChem/FormalChem):
progress across the 19 scientific domains, the full theorem catalog, open
conjectures, and a three-minute path for a human or an AI agent to make a first
contribution. English and Chinese.

Nothing on the page is typed by hand. Every count, declaration, domain state and
conjecture is generated from the library repository, so the site cannot drift
from `formalization.yaml`.

## Build

```bash
python3 -m pip install pyyaml
python3 -B build_catalog.py --source ../FormalChem   # reads formalization.yaml + Conjectures/ + git log
python3 -B build_site.py                             # inlines assets → dist/index.html
```

`dist/index.html` is a single self-contained file: open it from disk or publish
it to any static host.

When this folder sits inside a checkout of the library, `--source` defaults to
the parent directory and can be omitted.

## What comes from where

| Page element | Source |
| --- | --- |
| Theorem, entry and domain counts | `formalization.yaml` (`entries`, `verified_declarations`) |
| Domain tiles and their live/open state | `formalization.yaml` (`domains`) |
| Theorem catalog and search index | `formalization.yaml` (`verified_declarations`) |
| Open conjecture cards | `Conjectures/README.md` (candidate backlog) |
| Recent work | `git log` of the library repository |
| Commit stamp in the hero and footer | `git -C <source> rev-parse --short HEAD` |

The build only reads the library: it never writes to it. A domain added to
`formalization.yaml` appears on the site without touching HTML; its one-line
scope blurb and display names live in the maps at the top of `build_catalog.py`
and fall back to the raw domain name when missing.

## Layout

| Path | Role |
| --- | --- |
| `build_catalog.py` | Extracts and normalises the catalog into `assets/catalog.data.js` |
| `build_site.py` | Inlines CSS, copy, data and JS into `dist/index.html` |
| `index.html` | Page shell and English editorial copy |
| `assets/i18n.js` | Chinese copy, applied on demand; English strings mirror the markup |
| `assets/site.css` | Design tokens, layout, components (light and dark) |
| `assets/app.js` | Rendering, search, filters, language switch, copy-to-clipboard |
| `.github/workflows/deploy.yml` | Builds from the library's `main` and deploys to GitHub Pages |

## Deployment

`.github/workflows/deploy.yml` checks out this repository plus the library,
rebuilds the catalog from the library's `main`, and publishes `dist/` to GitHub
Pages. It runs on every push to `main`, nightly on a schedule, and on manual
dispatch — so library progress appears on the site without touching this
repository.

One-time setup: in the repository settings, set **Pages → Build and deployment →
Source** to *GitHub Actions*.

## Editorial rules

Same standards as the library: no internal paths or hostnames, no endorsement of
unreproduced work, and no invented numbers. Conjecture statements are kept in the
repository's language (English) rather than re-translated on the site.

## License

Apache-2.0, matching the library.
