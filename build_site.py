#!/usr/bin/env python3
"""Assemble a self-contained index.html from the portal sources.

Inlines the stylesheet, bilingual copy, catalog payload and script so the page
opens from disk, deploys to any static host, and needs no build step at request
time.

Usage:  python3 -B build_catalog.py --source ../FormalChem && python3 -B build_site.py
Output: dist/index.html
"""

from pathlib import Path

BASE = Path(__file__).resolve().parent
DIST = BASE / "dist"


def main() -> None:
    html = (BASE / "index.html").read_text(encoding="utf-8")
    css = (BASE / "assets" / "site.css").read_text(encoding="utf-8")
    i18n = (BASE / "assets" / "i18n.js").read_text(encoding="utf-8")
    data = (BASE / "assets" / "catalog.data.js").read_text(encoding="utf-8")
    app = (BASE / "assets" / "app.js").read_text(encoding="utf-8")

    replacements = [
        ('<link rel="stylesheet" href="assets/site.css">', f"<style>\n{css}</style>"),
        ('<script src="assets/i18n.js"></script>', f"<script>\n{i18n}</script>"),
        ('<script src="assets/catalog.data.js"></script>', f"<script>\n{data}</script>"),
        ('<script src="assets/app.js"></script>', f"<script>\n{app}</script>"),
    ]
    for marker, block in replacements:
        # Fail loudly instead of shipping a page with an unresolved asset reference.
        if marker not in html:
            raise SystemExit(f"marker not found in index.html: {marker}")
        html = html.replace(marker, block, 1)

    if "</script>" in data:
        raise SystemExit("catalog payload contains a literal </script>; rebuild the catalog")

    DIST.mkdir(parents=True, exist_ok=True)
    target = DIST / "index.html"
    target.write_text(html, encoding="utf-8")
    print(f"wrote {target} ({target.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
