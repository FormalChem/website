#!/usr/bin/env python3
"""Generate the static data payload for the FormalChem portal.

Single source of truth: formalization.yaml, Conjectures/README.md and the git
history of the library repository. Nothing is typed by hand, so the site cannot
drift from the catalog.

The script lives in the site repository and reads the library repository from
--source (default: the parent directory, which is the layout when this folder is
checked out inside the library). In CI, pass a checkout of FormalChem/FormalChem.

Usage:  python3 -B build_catalog.py --source ../FormalChem [--out assets/catalog.data.js]
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path

import yaml

BASE = Path(__file__).resolve().parent          # site root = this repository
SRC = BASE.parent                                # library checkout, overridden by --source
REPO_URL = "https://github.com/FormalChem/FormalChem"

INFRASTRUCTURE = {"Megatheorems", "Meta"}

# Long-range coverage targets. These are commitments, not measurements: the
# site renders them as targets and always shows the measured position next to
# them, so a reader can tell what exists from what is planned.
ROADMAP = [
    {
        "id": "tier1",
        "modules": [600, 800],
        "theorems": [8000, 12000],
        "per_domain": [30, 40],
        "sources": "Atkins, McQuarrie, Szabo–Ostlund, Chandler, Feinberg, Bard–Faulkner, Cotton, Rubinstein–Colby, Fogler",
    },
    {
        "id": "tier2",
        "modules": [1500, 2500],
        "theorems": [20000, 40000],
        "per_domain": [80, 150],
        "sources": "",
    },
    {
        "id": "tier3",
        "modules": None,
        "theorems": None,
        "conjectures": [50, 150],
        "per_domain": None,
        "sources": "",
    },
]

# Presentation grouping of the 21 namespaces into four layers. The Lean
# namespaces and the catalog enumeration stay untouched; this only orders the
# portal's domain overview.
GROUPS = {
    "foundations": ["Foundations", "Dynamics", "Megatheorems", "Meta"],
    "physical": [
        "Structure", "QuantumChemistry", "Thermodynamics", "StatisticalMechanics",
        "Kinetics", "SpectroscopyAndPhotochemistry",
    ],
    "subdisciplines": [
        "OrganicAndInorganic", "AnalyticalChemistry", "Biochemistry",
        "NuclearAndRadiochemistry", "ComputationalChemistry",
    ],
    "applied": [
        "SurfaceAndCatalysis", "Electrochemistry", "MaterialsAndSolidState",
        "PolymerAndSoftMatter", "ChemicalEngineering", "EnvironmentalAndGeochemistry",
    ],
}

# One-line scope blurbs, taken from the directory annotations in README.md.
DOMAIN_SCOPE = {
    "Foundations": "Stoichiometry, conservation laws, SI and CODATA units",
    "Structure": "Molecular graphs, bonding, stereochemistry, point and space groups",
    "QuantumChemistry": "Born–Oppenheimer bridges, orbital symmetry, DFT/RDM interface bounds",
    "Thermodynamics": "Axiomatic entropy, state functions, phase rule, dissipation",
    "StatisticalMechanics": "Ensembles, partition functions, Legendre duality, rate theory",
    "Kinetics": "Reaction network theory, mass action, persistence and reduction",
    "SurfaceAndCatalysis": "Adsorption isotherms, coverage simplices, microkinetics",
    "Electrochemistry": "Nernst, Butler–Volmer, Marcus theory, electrocatalytic networks",
    "MaterialsAndSolidState": "Lattices, band theory, convex-hull stability, transport",
    "OrganicAndInorganic": "Ligand field theory, electron counting, supramolecular chemistry",
    "Biochemistry": "Flux balance analysis, elementary modes, metabolic control, PK/PD",
    "Dynamics": "Positive-orthant invariance, Lyapunov, LaSalle and Chetaev tools",
    "AnalyticalChemistry": "Acid–base equilibria, Beer–Lambert, chromatography, chemometrics",
    "PolymerAndSoftMatter": "Step growth, Flory–Stockmayer gelation, Flory–Huggins",
    "ChemicalEngineering": "Reactors, transport, separations, process safety, green metrics",
    "SpectroscopyAndPhotochemistry": "Selection rules, vibronic spectra, lineshapes, photophysics",
    "NuclearAndRadiochemistry": "Bateman decay chains, nuclear stability, isotope effects",
    "ComputationalChemistry": "Equivariant potentials, symplectic integrators, basis sets",
    "EnvironmentalAndGeochemistry": "Pourbaix diagrams, carbonate equilibria, box models",
    "Megatheorems": "Audited textbook axioms pending discharge",
    "Meta": "Typed proof-status tags and formalization metadata",
}

# Human-readable labels for long compound domain names.
DISPLAY = {
    "QuantumChemistry": "Quantum Chemistry",
    "StatisticalMechanics": "Statistical Mechanics",
    "SurfaceAndCatalysis": "Surface & Catalysis",
    "MaterialsAndSolidState": "Materials & Solid State",
    "OrganicAndInorganic": "Organic & Inorganic",
    "AnalyticalChemistry": "Analytical Chemistry",
    "PolymerAndSoftMatter": "Polymer & Soft Matter",
    "ChemicalEngineering": "Chemical Engineering",
    "SpectroscopyAndPhotochemistry": "Spectroscopy & Photochemistry",
    "NuclearAndRadiochemistry": "Nuclear & Radiochemistry",
    "ComputationalChemistry": "Computational Chemistry",
    "EnvironmentalAndGeochemistry": "Environmental & Geochemistry",
}

LABEL_ZH = {
    "Foundations": "基础", "Structure": "结构", "QuantumChemistry": "量子化学",
    "Thermodynamics": "热力学", "StatisticalMechanics": "统计力学", "Kinetics": "动力学",
    "SurfaceAndCatalysis": "表面与催化", "Electrochemistry": "电化学",
    "MaterialsAndSolidState": "材料与固体", "OrganicAndInorganic": "有机与无机",
    "Biochemistry": "生物化学", "Dynamics": "动力系统", "AnalyticalChemistry": "分析化学",
    "PolymerAndSoftMatter": "高分子与软物质", "ChemicalEngineering": "化学工程",
    "SpectroscopyAndPhotochemistry": "光谱与光化学", "NuclearAndRadiochemistry": "核与放射化学",
    "ComputationalChemistry": "计算化学", "EnvironmentalAndGeochemistry": "环境与地球化学",
    "Composition": "机制组合",
    "Megatheorems": "Megatheorems", "Meta": "元数据",
}

SCOPE_ZH = {
    "Foundations": "化学计量、守恒律、SI 与 CODATA 单位",
    "Structure": "分子图、成键、立体化学、点群与空间群",
    "QuantumChemistry": "Born–Oppenheimer 桥接、轨道对称性、DFT/RDM 接口界",
    "Thermodynamics": "公理化熵、状态函数、相律、耗散",
    "StatisticalMechanics": "系综、配分函数、Legendre 对偶、速率理论",
    "Kinetics": "反应网络理论、质量作用、持久性与降维",
    "SurfaceAndCatalysis": "吸附等温线、覆盖度单纯形、微观动力学",
    "Electrochemistry": "Nernst、Butler–Volmer、Marcus 理论、电催化网络",
    "MaterialsAndSolidState": "晶格、能带理论、凸包稳定性、输运",
    "OrganicAndInorganic": "配体场理论、电子计数、超分子化学",
    "Biochemistry": "通量平衡分析、基本通量模式、代谢控制、PK/PD",
    "Dynamics": "正象限不变性、Lyapunov、LaSalle 与 Chetaev 工具",
    "AnalyticalChemistry": "酸碱平衡、Beer–Lambert、色谱、化学计量学",
    "PolymerAndSoftMatter": "逐步聚合、Flory–Stockmayer 凝胶化、Flory–Huggins",
    "ChemicalEngineering": "反应器、传递、分离、过程安全与绿色指标",
    "SpectroscopyAndPhotochemistry": "选择定则、电子振动光谱、线型、光物理",
    "NuclearAndRadiochemistry": "Bateman 衰变链、核稳定性、同位素效应",
    "ComputationalChemistry": "等变势能面、辛积分器、基组",
    "EnvironmentalAndGeochemistry": "Pourbaix 图、碳酸盐平衡、箱式模型",
    "Megatheorems": "待消解的、经审计的教科书公理",
    "Meta": "带类型的证明状态标签与形式化元数据",
}

MONOGRAM = {
    "Foundations": "Fo", "Structure": "St", "QuantumChemistry": "Qc",
    "Thermodynamics": "Td", "StatisticalMechanics": "Sm", "Kinetics": "Ki",
    "SurfaceAndCatalysis": "Su", "Electrochemistry": "El", "MaterialsAndSolidState": "Ma",
    "OrganicAndInorganic": "Oi", "Biochemistry": "Bi", "Dynamics": "Dy",
    "AnalyticalChemistry": "Ac", "PolymerAndSoftMatter": "Po", "ChemicalEngineering": "Ce",
    "SpectroscopyAndPhotochemistry": "Sp", "NuclearAndRadiochemistry": "Nu",
    "ComputationalChemistry": "Cc", "EnvironmentalAndGeochemistry": "Eg",
    "Megatheorems": "Mg", "Meta": "Me",
}


def git(*args: str) -> str:
    try:
        return subprocess.run(
            ["git", *args], cwd=SRC, capture_output=True, text=True, check=True
        ).stdout.strip()
    except (subprocess.CalledProcessError, FileNotFoundError):
        return ""


def load_domain_catalog() -> dict:
    """Read catalog/domains/<Domain>.yaml when the library ships them.

    These files describe the full-chemistry target: modules that are specified
    but not yet claimed. They are a separate data source from formalization.yaml
    on purpose, so an unclaimed module can never be mistaken for a proved one.
    """
    base = SRC / "catalog" / "domains"
    empty = {"available": False, "entries": [], "domains": [], "layers": []}
    if not base.is_dir():
        return empty

    rows = []
    sources = {}
    layer_names = {}
    for path in sorted(base.glob("*.yaml")):
        try:
            doc = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        except yaml.YAMLError:
            continue
        if not isinstance(doc, dict):
            continue
        domain = doc.get("domain") or path.stem
        sources[domain] = f"{REPO_URL}/blob/main/catalog/domains/{path.name}"
        layer = doc.get("layer")
        layer_name = doc.get("layer_name", "")
        layer_names[domain] = layer_name
        for item in doc.get("entries") or []:
            if not isinstance(item, dict):
                continue
            # Only what the board renders. The catalog files carry the full
            # statement of each target, but shipping all of it would triple the
            # page for text no reader sees here; the file link on the domain
            # heading is where a claimer goes for the detail.
            rows.append(
                {
                    "id": item.get("id", ""),
                    "title": item.get("title", ""),
                    "domain": domain,
                    "layer": layer,
                    "difficulty": item.get("difficulty", ""),
                    "target_path": item.get("target_path", ""),
                    "reference": item.get("primary_reference", ""),
                    "key_theorems_count": len(item.get("key_theorems") or []),
                }
            )

    domains = []
    for name in sorted({r["domain"] for r in rows}):
        group = [r for r in rows if r["domain"] == name]
        domains.append(
            {
                "name": name,
                "label": DISPLAY.get(name, name),
                "label_zh": LABEL_ZH.get(name, name),
                "layer": group[0]["layer"],
                "layer_name": layer_names.get(name, ""),
                "entries": len(group),
                "url": sources.get(name, ""),
            }
        )
    layers = []
    for key in sorted({r["layer"] for r in rows if r["layer"] is not None}):
        group = [r for r in rows if r["layer"] == key]
        layers.append(
            {
                "layer": key,
                "name": layer_names.get(group[0]["domain"], ""),
                "entries": len(group),
                "domains": len({r["domain"] for r in group}),
            }
        )
    return {
        "available": bool(rows),
        "entries": rows,
        "domains": domains,
        "layers": layers,
    }


def load_catalog() -> dict:
    data = yaml.safe_load((SRC / "formalization.yaml").read_text(encoding="utf-8"))
    declared = list(data["domains"])
    entries = []
    for raw in data["entries"]:
        decls = []
        count = 0
        for block in raw.get("verified_declarations", []):
            names = list(block.get("declarations", []))
            count += len(names)
            decls.append({"module": block.get("module", ""), "declarations": names})
        path = raw["path"]
        kind = raw["kind"]
        status = raw["status"]
        proved = status == "proved"
        # Two boards, four buckets. The foundation holds what is already
        # understood as solid ground: the proved base, the core modules nobody
        # has claimed yet, and classic theorems that were never formalized.
        # Unresolved chemistry conjectures are problems, not ground, and are
        # rendered separately so the two are never mixed.
        if proved:
            board = "proved"
        elif kind == "core_library" and status == "planned":
            board = "bricks"
        elif kind == "comparator" and status == "statement_audited":
            board = "challenges"
        elif kind == "conjecture" and status == "statement_audited":
            board = "conjectures"
        else:
            board = "other"
        entries.append(
            {
                "id": raw["id"],
                "title": raw["title"],
                "domain": raw["domain"],
                "kind": kind,
                "path": path,
                "status": status,
                "axioms": raw["axioms"],
                "notes": raw.get("notes", ""),
                "proved": proved,
                "board": board,
                # Only status: proved entries carry audited declarations; anything
                # planned or in progress must never inflate the counters.
                "theorems": count if proved else 0,
                "declarations": decls if proved else [],
                "url": f"{REPO_URL}/{'tree' if '.' not in path.rsplit('/', 1)[-1] else 'blob'}/main/{path}",
            }
        )

    domain_rows = []
    for name in declared:
        rows = [e for e in entries if e["domain"] == name]
        proved_rows = [e for e in rows if e["proved"]]
        domain_rows.append(
            {
                "name": name,
                "label": DISPLAY.get(name, name),
                "label_zh": LABEL_ZH.get(name, name),
                "scope": DOMAIN_SCOPE.get(name, ""),
                "scope_zh": SCOPE_ZH.get(name, ""),
                "monogram": MONOGRAM.get(name, name[:2]),
                "kind": "infrastructure" if name in INFRASTRUCTURE else "scientific",
                "entries": len(proved_rows),
                "theorems": sum(e["theorems"] for e in proved_rows),
                "state": "live" if proved_rows else "open",
            }
        )

    declarations = [
        {
            "name": n,
            "short": n.rsplit(".", 1)[-1],
            "module": block["module"],
            "entry": e["id"],
            "domain": e["domain"],
            "kind": e["kind"],
        }
        for e in entries if e["proved"]
        for block in e["declarations"]
        for n in block["declarations"]
    ]

    by_name = {d["name"]: d for d in domain_rows}
    groups = []
    for gid, members in GROUPS.items():
        rows = [by_name[m] for m in members if m in by_name]
        groups.append(
            {
                "id": gid,
                "members": [d["name"] for d in rows],
                "domains": len(rows),
                "theorems": sum(d["theorems"] for d in rows),
                "entries": sum(d["entries"] for d in rows),
                "live": sum(1 for d in rows if d["state"] == "live"),
            }
        )

    scientific = [d for d in domain_rows if d["kind"] == "scientific"]
    boards = []
    for bid, bucket, group in (
        ("proved", "proved", "foundation"),
        ("bricks", "bricks", "foundation"),
        ("challenges", "challenges", "foundation"),
        ("conjectures", "conjectures", "problems"),
    ):
        rows = [e for e in entries if e["board"] == bucket]
        boards.append(
            {
                "id": bid,
                "group": group,
                "entries": len(rows),
                "theorems": sum(e["theorems"] for e in rows),
                "domains": len({e["domain"] for e in rows}),
            }
        )
    return {
        "project": data.get("project", "FormalChem"),
        "library": data.get("core_library", "ChemPaperLib"),
        "license": data.get("license", "Apache-2.0"),
        "lean": data.get("lean_version", ""),
        "toolchain": data.get("toolchain", ""),
        "repo": REPO_URL,
        "entries": entries,
        "domains": domain_rows,
        "groups": groups,
        "boards": boards,
        "roadmap": ROADMAP,
        "catalog": load_domain_catalog(),
        "declarations": declarations,
        "stats": {
            "theorems": sum(e["theorems"] for e in entries),
            "entries": sum(1 for e in entries if e["proved"]),
            "all_entries": len(entries),
            "domains": len(domain_rows),
            "scientific_domains": len(scientific),
            "scientific_live": sum(1 for d in scientific if d["state"] == "live"),
            "planned_scientific": sum(1 for d in scientific if d["state"] == "open"),
            "paper_entries": sum(1 for e in entries if e["kind"] == "paper" and e["proved"]),
            "extra_axioms": undisclosed_axioms(),
            "bricks": sum(1 for e in entries if e["board"] == "bricks"),
            "challenges": sum(1 for e in entries if e["board"] == "challenges"),
            "open_conjectures": sum(1 for e in entries if e["board"] == "conjectures"),
        },
    }


def undisclosed_axioms() -> int:
    """Axioms in the megatheorem registry that are still waiting to be discharged."""
    registry = SRC / "ChemPaperLib" / "Megatheorems" / "registry.yaml"
    if not registry.is_file():
        return 0
    try:
        data = yaml.safe_load(registry.read_text(encoding="utf-8")) or {}
    except yaml.YAMLError:
        return 0
    items = data.get("megatheorems") or []
    pending = 0
    for item in items:
        if not isinstance(item, dict):
            continue
        state = str(item.get("discharge_status", item.get("status", ""))).lower()
        if state not in {"discharged", "proved", "closed"}:
            pending += 1
    return pending


def parse_conjectures() -> list[dict]:
    text = (SRC / "Conjectures" / "README.md").read_text(encoding="utf-8")
    items: list[dict] = []
    domain = ""
    in_backlog = False
    for line in text.splitlines():
        if line.startswith("## "):
            in_backlog = "Candidate Conjecture Backlog" in line
            continue
        if not in_backlog:
            continue
        heading = re.match(r"^###\s+(.*)$", line)
        if heading:
            raw = heading.group(1)
            labels = re.findall(r"`([A-Za-z]+)`", raw)
            domains = labels or [re.sub(r"`", "", raw).split("—")[0].strip()]
            continue
        bullet = re.match(r"^-\s+\*\*(.+?)\*\*\s*(?:\(`([^`]+)`\))?\s*:?\s*(.*)$", line)
        if bullet:
            title, label, body = bullet.groups()
            items.append(
                {
                    "title": re.sub(r"[`*]", "", title).strip(),
                    "domain": domains[0],
                    "domains": domains,
                    "label": (label or "candidate").strip(),
                    "body": re.sub(r"[`*]", "", body).strip(),
                }
            )
            continue
        # continuation lines of the previous bullet
        if items and line.startswith("  ") and line.strip():
            items[-1]["body"] = (items[-1]["body"] + " " + line.strip()).strip()
    return items


def parse_activity(limit: int = 8) -> list[dict]:
    raw = git("log", f"-{limit}", "--date=short", "--pretty=format:%ad|%h|%s")
    out = []
    for line in raw.splitlines():
        parts = line.split("|", 2)
        if len(parts) == 3:
            out.append({"date": parts[0], "sha": parts[1], "subject": parts[2]})
    return out


def main() -> None:
    global SRC
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=SRC,
                        help="checkout of the FormalChem library repository")
    parser.add_argument("--out", type=Path, default=BASE / "assets" / "catalog.data.js",
                        help="output payload (default: assets/catalog.data.js)")
    args = parser.parse_args()

    SRC = args.source.resolve()
    if not (SRC / "formalization.yaml").is_file():
        parser.error(f"no formalization.yaml in {SRC}; pass --source <library checkout>")

    catalog = load_catalog()
    catalog["conjectures"] = parse_conjectures()
    catalog["activity"] = parse_activity()
    catalog["source_commit"] = git("rev-parse", "--short", "HEAD")
    catalog["generated"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    payload = json.dumps(catalog, ensure_ascii=False, separators=(",", ":"))
    # The payload is inlined into a <script> block, so no raw "<" may survive:
    # a "</script>" inside a commit message or a note would close the block early.
    payload = payload.replace("<", "\\u003c")
    target = args.out
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(
        "/* Generated by build_catalog.py from formalization.yaml. Do not edit. */\n"
        f"window.FORMALCHE = {payload};\n",
        encoding="utf-8",
    )
    s = catalog["stats"]
    print(
        f"wrote {target}  "
        f"theorems={s['theorems']} entries={s['entries']} "
        f"domains={s['scientific_live']}/{s['scientific_domains']} live, "
        f"conjectures={len(catalog['conjectures'])} "
        f"({target.stat().st_size / 1024:.1f} KB)"
    )


if __name__ == "__main__":
    main()
