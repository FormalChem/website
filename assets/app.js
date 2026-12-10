/* FormalChem portal — renders everything from window.FORMALCHE (generated from formalization.yaml).
   All event listeners are delegated and bound once; render* functions only replace markup. */

const DATA = window.FORMALCHE || null;
const I18N = window.FORMALCHE_I18N || { en: {} };
const REPO = "https://github.com/FormalChem/FormalChem";
const PAGE = 12;
const LANG_KEY = "formalchem-lang";

const AGENT_PROMPT = `You are contributing to FormalChem, an Apache-2.0 Lean 4 library that formalizes
the mathematical foundations of chemistry on Mathlib (${REPO}).

Objective: deliver one zero-\`sorry\` contribution that passes the repository's kernel audit.

1. Build the baseline before changing anything.
   git clone ${REPO} && cd FormalChem
   lake exe cache get
   bash scripts/build_all.sh
   python3 -m pip install pyyaml
   python3 -B scripts/check_repo.py
   Do not write code until this exits clean.

2. Pick exactly one target.
   Read CONTRIBUTING.md, AI-POLICY.md, and the domain section of ROADMAP.md.
   Choose either an item in Conjectures/README.md marked \`candidate\`, or a domain
   with no verified module in formalization.yaml. Open a GitHub issue naming the
   target before you start. One target per pull request.

3. Write the module.
   Core library: ChemPaperLib/<Domain>/<Module>.lean
   Conjecture statement: Conjectures/<ProblemSlug>.lean
   Paper formalization: Papers/<PaperSlug>/
   Physical approximations must be explicit typed hypotheses, never baked into
   definitions. Core-library imports stay inside Mathlib and ChemPaperLib; paper
   folders may also import the vendored, audited GACPersistence modules.
   No sorry, admit, axiom, native_decide, @[extern], \`import all\`, or automation
   attributes on axioms.

4. Register and verify.
   Add the entry to formalization.yaml (verified_declarations). Conjecture, paper and
   comparator entries must also be registered in STATEMENTS.md, and every proved
   declaration indexed in PROOFS.md. Then run \`python3 -B scripts/check_repo.py\`
   until it is clean; it performs the Lean kernel axiom audit itself.

5. Report.
   Return the exact declaration names, the final check_repo.py output, and the
   pull request link. State plainly anything you could not complete.`;

const state = { tier: "proved", group: "all", domain: "all", query: "", page: 1, lang: "en" };
const copyTimers = new WeakMap();

/* ---------- helpers ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function fmt(n) {
  return n.toLocaleString("en-US");
}

function t(key, vars) {
  const dict = I18N[state.lang] || I18N.en || {};
  let text = dict[key] ?? (I18N.en || {})[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.split(`{${k}}`).join(String(v));
    }
  }
  return text;
}

const GREEK = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", zeta: "ζ",
  eta: "η", theta: "θ", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ",
  rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Sigma: "Σ", Phi: "Φ",
  Psi: "Ψ", Omega: "Ω",
  sum: "∑", prod: "∏", int: "∫", infty: "∞", partial: "∂", nabla: "∇",
};

/* Minimal TeX → Unicode/HTML for inline math in conjecture text. Input is
   already HTML-escaped, so only whitelisted substitutions happen here. */
function tex(expr) {
  let s = expr
    .replace(/\\mathrm\{([^{}]*)\}/g, "$1")
    .replace(/\\text\{([^{}]*)\}/g, "$1")
    .replace(/\\([A-Za-z]+)/g, (m, name) => GREEK[name] ?? name)
    .replace(/\\sum_\{?([A-Za-z0-9])\}?/g, "∑<sub>$1</sub>")
    .replace(/\^\{([^{}]*)\}/g, "<sup>$1</sup>")
    .replace(/_\{([^{}]*)\}/g, "<sub>$1</sub>")
    .replace(/\^([A-Za-z0-9])/g, "<sup>$1</sup>")
    .replace(/_([A-Za-z0-9])/g, "<sub>$1</sub>");
  return `<span class="math">${s}</span>`;
}

function prose(text) {
  return esc(text).replace(/\$([^$]+)\$/g, (m, expr) => tex(expr));
}

/* ---------- language ---------- */

function detectLang() {
  const url = new URLSearchParams(location.search).get("lang");
  if (url === "en" || url === "zh") return url;
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "zh") return saved;
  } catch { /* storage blocked: fall through to the browser locale */ }
  return (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
}

function storeLang(lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch { /* private mode: switching still works for this page view */ }
}

function applyI18n() {
  document.documentElement.lang = t("html.lang");
  document.title = t("meta.title");
  const desc = $('meta[name="description"]');
  if (desc) desc.setAttribute("content", t("meta.description"));

  $$("[data-i18n]").forEach((node) => {
    const text = t(node.dataset.i18n);
    if (text !== node.dataset.i18n) node.innerHTML = text;
  });

  const toggle = $("#lang-toggle");
  if (toggle) {
    toggle.textContent = t("mast.lang");
    toggle.setAttribute("aria-label", state.lang === "en" ? "切换到中文" : "Switch to English");
  }
  const skip = $(".skip");
  if (skip) skip.textContent = t("skip");

  const note = $("#figure-note");
  if (note && DATA) {
    note.innerHTML = t("fig.note", { commit: DATA.source_commit, generated: DATA.generated });
  }
  const fine = $("#foot-fine1");
  if (fine && DATA) fine.innerHTML = t("foot.fine1", { commit: DATA.source_commit });

  const search = $("#search");
  if (search && DATA) {
    search.placeholder = t("cat.search", { n: fmt(DATA.stats.theorems) });
    search.setAttribute("aria-label", t("cat.searchLabel"));
  }
  const prompt = $("#agent-prompt");
  if (prompt) prompt.setAttribute("aria-label", t("join.promptLabel"));
}

function setLang(lang) {
  state.lang = lang;
  storeLang(lang);
  applyI18n();
  renderBinds();
  renderDomains();
  renderChips();
  renderTiers();
  renderCatalog();
  renderConjectures();
  renderActivity();
  renderRoadmap();
  renderFullCatalog();
}

/* ---------- binds ---------- */

function renderBinds() {
  const s = DATA.stats;
  const values = {
    theorems: fmt(s.theorems),
    entries: fmt(s.entries),
    scientific_live: String(s.scientific_live),
    scientific_domains: String(s.scientific_domains),
    extra_axioms: String(s.extra_axioms ?? 0),
    lean: DATA.lean,
  };
  $$("[data-bind]").forEach((node) => {
    const key = node.dataset.bind;
    if (key in values) node.textContent = values[key];
  });
}

/* ---------- domain grid ---------- */

function domLabel(d) {
  return (state.lang === "zh" && d.label_zh) ? d.label_zh : d.label;
}

function domScope(d) {
  return (state.lang === "zh" && d.scope_zh) ? d.scope_zh : d.scope;
}

function domainLabel(name) {
  const d = DATA.domains.find((x) => x.name === name)
    || ((DATA.catalog && DATA.catalog.domains) || []).find((x) => x.name === name);
  return d ? (state.lang === "zh" && d.label_zh ? d.label_zh : d.label) : name;
}

function tileHTML(d) {
  const count = d.state === "open"
    ? `<span class="tile-open">${esc(t("tile.open"))}</span>`
    : `${fmt(d.theorems)}<small>${esc(t("tile.theorems"))} · ${d.entries} ${esc(d.entries === 1 ? t("tile.entry") : t("tile.entries"))}</small>`;
  return `
    <button class="tile${d.kind === "infrastructure" ? " is-infra" : ""}${d.state === "open" ? " is-open" : ""}"
            type="button" data-domain="${esc(d.name)}" title="${esc(domScope(d))}">
      <span class="mono-mark">${esc(d.monogram)}</span>
      <span class="tile-name">${esc(domLabel(d))}</span>
      <span class="tile-scope">${esc(domScope(d))}</span>
      <span class="tile-count">${count}</span>
    </button>`;
}

function renderDomains() {
  const grid = $("#domain-grid");
  if (!grid) return;
  const byName = Object.fromEntries(DATA.domains.map((d) => [d.name, d]));
  grid.innerHTML = (DATA.groups || []).map((g) => {
    const rows = g.members.map((m) => byName[m]).filter(Boolean);
    return `
      <section class="domain-group" data-group="${esc(g.id)}">
        <header class="group-head">
          <h3>${esc(t(`group.${g.id}`))}</h3>
          <span class="group-meta">${t("group.meta", {
            domains: g.domains,
            live: g.live,
            theorems: fmt(g.theorems),
          })}</span>
        </header>
        <div class="domain-row">${rows.map(tileHTML).join("")}</div>
      </section>`;
  }).join("");
}

/* ---------- catalog ---------- */

function entryMatches(entry, query) {
  if (!query) return true;
  const hay = [entry.id, entry.title, entry.domain, entry.path, entry.notes]
    .concat(entry.declarations.flatMap((block) => [block.module, ...block.declarations]))
    .join(" ").toLowerCase();
  return hay.includes(query);
}

function groupMembers() {
  if (state.group === "all") return null;
  const g = (DATA.groups || []).find((x) => x.id === state.group);
  return g ? new Set(g.members) : null;
}

function visibleEntries() {
  const q = state.query.trim().toLowerCase();
  const members = groupMembers();
  return DATA.entries.filter((e) =>
    (e.board || "proved") === state.tier
    && (state.domain === "all" || e.domain === state.domain)
    && (!members || members.has(e.domain))
    && entryMatches(e, q)
  );
}

function highlight(text, query) {
  if (!query) return esc(text);
  const idx = text.toLowerCase().indexOf(query);
  if (idx < 0) return esc(text);
  return esc(text.slice(0, idx)) + "<mark>" + esc(text.slice(idx, idx + query.length)) + "</mark>" + esc(text.slice(idx + query.length));
}

function renderChips() {
  const wrap = $("#domain-chips");
  if (!wrap) return;
  const chips = [`<button class="chip" type="button" data-group="all" aria-pressed="${state.group === "all" && state.domain === "all"}">${esc(t("cat.all"))}<span class="n">${DATA.stats.entries}</span></button>`];
  for (const g of DATA.groups || []) {
    const active = state.group === g.id && state.domain === "all";
    chips.push(`<button class="chip" type="button" data-group="${esc(g.id)}" aria-pressed="${active}">${esc(t(`group.${g.id}`))}<span class="n">${g.entries}</span></button>`);
  }
  wrap.innerHTML = chips.join("");
}

/* Tiers only appear once the catalog actually holds them: today the whole
   catalog is proved, so the row stays out of the page until a planned brick or
   a statement-audited challenge lands. */
function renderTiers() {
  const wrap = $("#tier-chips");
  if (!wrap) return;
  const tiers = (DATA.boards || []).filter((b) => b.entries > 0 && b.group === "foundation");
  if (tiers.length < 2) {
    wrap.innerHTML = "";
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  wrap.innerHTML = tiers.map((b) =>
    `<button class="chip tier" type="button" data-tier="${esc(b.id)}" aria-pressed="${state.tier === b.id}">${esc(t(`tier.${b.id}`))}<span class="n">${b.entries}</span></button>`
  ).join("");
}

function syncTiers() {
  $$("#tier-chips .chip").forEach((chip) => {
    chip.setAttribute("aria-pressed", String(chip.dataset.tier === state.tier));
  });
}

function setTier(tier) {
  state.tier = tier;
  state.group = "all";
  state.domain = "all";
  state.page = 1;
  syncTiers();
  syncChips();
  renderCatalog();
}

function syncChips() {
  $$("#domain-chips .chip").forEach((chip) => {
    const active = chip.dataset.group === state.group && state.domain === "all";
    chip.setAttribute("aria-pressed", String(active));
  });
}

function setGroup(group) {
  state.group = group;
  state.domain = "all";
  state.page = 1;
  syncChips();
  renderCatalog();
}

function setDomain(domain) {
  state.group = "all";
  state.domain = domain;
  state.page = 1;
  syncChips();
  renderCatalog();
}

function entryHTML(entry, query) {
  const plural = entry.theorems === 1 ? t("cat.theorem") : t("cat.theorems");
  const blocks = entry.declarations.map((block) => `
    <div class="decl-block">
      <p class="decl-module">${esc(block.module)}</p>
      <ul class="decl-list">${block.declarations.map((n) =>
        `<li>${highlight(n, query)}</li>`).join("")}</ul>
    </div>`).join("");

  const countCell = entry.proved
    ? `<span class="entry-count"><b>${fmt(entry.theorems)}</b>${esc(plural)}</span>`
    : `<span class="entry-count is-claimable">${esc(t(`state.${entry.board}`))}</span>`;
  const claim = entry.proved ? "" : `
        <p class="entry-links"><a class="claim-inline" href="${claimURL(entry)}" target="_blank" rel="noopener">${esc(t(`claim.${entry.board}`))} ↗</a></p>`;

  return `
    <article class="entry" data-open="false">
      <button class="entry-head" type="button" aria-expanded="false">
        <span>
          <span class="entry-title">${highlight(entry.title, query)}</span>
          <span class="entry-meta">
            <span>${esc(entry.id)}</span><span class="sep">/</span>
            <span>${esc(domainLabel(entry.domain))}</span><span class="sep">/</span>
            <span>${esc(t(`kind.${entry.kind}`))}</span><span class="sep">/</span>
            <span>${esc(entry.status)}${entry.axioms ? ` · ${esc(entry.axioms)}` : ""}</span>
          </span>
        </span>
        ${countCell}
      </button>
      <div class="entry-body">
        ${entry.notes ? `<p class="entry-notes">${esc(entry.notes)}</p>` : ""}
        <p class="entry-links">
          <a href="${esc(entry.url)}" target="_blank" rel="noopener">${esc(entry.path)} ↗</a>
        </p>
        ${claim}
        ${blocks}
      </div>
    </article>`;
}

function claimURL(entry) {
  const body = [
    "## Target",
    entry.title,
    "",
    `Entry: \`${entry.id}\` · kind \`${entry.kind}\` · status \`${entry.status}\``,
    `Domain: \`${entry.domain}\``,
    `Path: \`${entry.path}\``,
    "",
    "## Plan",
    "- [ ] Read the module or challenge statement in full",
    "- [ ] Write the Lean 4 statement with explicit `ModelAssumptions`",
    "- [ ] Run the kernel audit until clean",
    "- [ ] Register in `formalization.yaml` and `STATEMENTS.md`",
    "- [ ] Open a pull request",
  ].join("\n");
  return `${REPO}/issues/new?title=${encodeURIComponent(`Claim: ${entry.id}`)}&body=${encodeURIComponent(body)}`;
}

function renderCatalog() {
  const list = $("#catalog-list");
  const line = $("#result-line");
  const more = $("#more");
  if (!list) return;

  const q = state.query.trim().toLowerCase();
  const entries = visibleEntries();
  const shown = entries.slice(0, state.page * PAGE);
  const scope = state.domain !== "all"
    ? domainLabel(state.domain)
    : (state.group === "all" ? t("cat.scopeAll") : t(`group.${state.group}`));
  const theoremCount = entries.reduce((sum, e) => sum + e.theorems, 0);

  list.innerHTML = shown.map((e) => entryHTML(e, q)).join("");

  if (!entries.length) {
    const clear = `<button class="body-more" type="button" id="reset">${esc(t("cat.clear"))}</button>`;
    list.innerHTML = `<p class="empty">${q
      ? t("cat.empty", { query: esc(state.query), scope: state.domain === "all" ? "" : t("cat.emptyScope", { domain: esc(scope) }), clear })
      : t("cat.emptyDomain", { domain: esc(scope), clear })}</p>`;
    const reset = $("#reset");
    if (reset) reset.addEventListener("click", resetFilters);
  }

  line.innerHTML = entries.length
    ? t("cat.result", {
        shown: fmt(shown.length),
        total: fmt(entries.length),
        theorems: fmt(theoremCount),
        scope: esc(scope),
        query: q ? ` · “${esc(state.query)}”` : "",
      })
    : t("cat.resultNone", { scope: esc(scope) });

  more.hidden = shown.length >= entries.length;
}

function resetFilters() {
  state.query = "";
  state.group = "all";
  state.domain = "all";
  state.page = 1;
  const search = $("#search");
  if (search) search.value = "";
  syncChips();
  renderCatalog();
}

/* ---------- conjectures ---------- */

function conjectureURL(c) {
  const domains = c.domains || [c.domain];
  const body = [
    "## Target",
    c.title,
    "",
    `Domain: ${domains.map((d) => `\`${d}\``).join(", ")}`,
    `Backlog label: \`${c.label}\``,
    "",
    "## Statement",
    c.body,
    "",
    "## Plan",
    "- [ ] Draft the Lean 4 statement with explicit `ModelAssumptions`",
    "- [ ] Verify the open-problem status against the literature",
    "- [ ] Register in `formalization.yaml` and `STATEMENTS.md`",
    "- [ ] Open a pull request",
  ].join("\n");
  return `${REPO}/issues/new?title=${encodeURIComponent(`Claim: ${c.title}`)}&body=${encodeURIComponent(body)}&labels=conjecture`;
}

function renderConjectures() {
  const grid = $("#conj-grid");
  if (!grid) return;
  // Open problems come from two places: the curated backlog in the library's
  // Conjectures/README.md, and statement-audited entries in formalization.yaml.
  // Proved conjectures are ground, not problems, and stay out of this section.
  const fromCatalog = (DATA.entries || [])
    .filter((e) => e.board === "conjectures")
    .map((e) => ({
      title: e.title, body: e.notes || "", domain: e.domain, domains: [e.domain],
      label: e.status, claim: claimURL(e), id: e.id,
    }));
  const backlog = (DATA.conjectures || []).map((c) => Object.assign({}, c, { claim: conjectureURL(c) }));
  // Two evidence levels, kept apart on purpose: a statement that has been
  // written in Lean and passed semantic audit is not the same artefact as a
  // candidate noted from the literature. Mixing them overstates the weaker one.
  const isAudited = (label) => /audited|hashed|locked/i.test(label || "");
  const audited = fromCatalog.concat(backlog.filter((c) => isAudited(c.label)));
  const candidates = backlog.filter((c) => !isAudited(c.label));

  const cards = (list) => list.map((c) => `
    <article class="conj">
      <div class="conj-top">
        <span class="domain-tag">${esc((c.domains || [c.domain]).map(domainLabel).join(" · "))}</span>
        <span class="label-tag">${esc(c.label)}</span>
      </div>
      <h3>${prose(c.title)}</h3>
      <p class="clamp">${prose(c.body)}</p>
      <button class="body-more" type="button" aria-expanded="false">${esc(t("conj.read"))}</button>
      <a class="claim" href="${c.claim}" target="_blank" rel="noopener">${esc(t("conj.claim"))}</a>
    </article>`).join("");

  const block = (id, title, note, list) => list.length === 0 ? "" : `
    <section class="conj-block" data-block="${id}">
      <h3 class="conj-block-h">${esc(title)}<span class="n">${list.length}</span></h3>
      <p class="conj-block-note">${esc(note)}</p>
      <div class="conj-grid">${cards(list)}</div>
    </section>`;

  grid.innerHTML =
    block("audited", t("conj.audited.h"), t("conj.audited.note"), audited)
    + block("candidates", t("conj.candidates.h"), t("conj.candidates.note"), candidates);
}

/* ---------- activity ---------- */

function renderActivity() {
  const list = $("#activity-list");
  if (!list) return;
  list.innerHTML = (DATA.activity || []).map((c) => `
    <li>
      <time datetime="${esc(c.date)}">${esc(c.date)}</time>
      <span class="sha">${esc(c.sha)}</span>
      <span class="subj">${esc(c.subject)}</span>
    </li>`).join("");
}

/* ---------- roadmap ---------- */

function rangeText(pair) {
  if (!pair) return "—";
  return `${fmt(pair[0])}–${fmt(pair[1])}`;
}

function renderRoadmap() {
  const grid = $("#roadmap-grid");
  if (!grid) return;
  const tiers = DATA.roadmap || [];
  const s = DATA.stats;
  const openProblems = (DATA.conjectures || []).length
    + (DATA.entries || []).filter((e) => e.board === "conjectures").length;

  const measured = {
    tier1: { theorems: s.theorems, modules: s.entries },
    tier2: { theorems: s.theorems, modules: s.entries },
    tier3: { conjectures: openProblems },
  };

  grid.innerHTML = tiers.map((tier) => {
    const facts = [];
    if (tier.modules) facts.push(`<span><b>${rangeText(tier.modules)}</b> ${esc(t("road.modules"))}</span>`);
    if (tier.theorems) facts.push(`<span><b>${rangeText(tier.theorems)}</b> ${esc(t("road.theorems"))}</span>`);
    if (tier.conjectures) facts.push(`<span><b>${rangeText(tier.conjectures)}</b> ${esc(t("road.conjectures"))}</span>`);
    if (tier.per_domain) facts.push(`<span><b>${rangeText(tier.per_domain)}</b> ${esc(t("road.perDomain"))}</span>`);

    const now = measured[tier.id] || {};
    const currentLine = tier.conjectures
      ? t("road.nowConjectures", { n: fmt(now.conjectures || 0) })
      : t("road.nowTheorems", { theorems: fmt(now.theorems || 0), modules: fmt(now.modules || 0) });

    const pct = (tier.theorems && now.theorems)
      ? Math.min(100, (now.theorems / tier.theorems[0]) * 100)
      : null;
    const bar = pct === null ? "" : `
        <div class="bar" role="img" aria-label="${esc(t("road.bar", { pct: pct.toFixed(1) }))}">
          <i style="width:${pct.toFixed(1)}%"></i>
        </div>`;

    return `
      <article class="tier-card">
        <span class="tier-idx">${esc(t(`road.${tier.id}.tag`))}</span>
        <h3>${esc(t(`road.${tier.id}.h`))}</h3>
        <p class="tier-desc">${esc(t(`road.${tier.id}.p`))}</p>
        <p class="tier-facts">${facts.join("")}</p>
        ${bar}
        <p class="tier-now">${currentLine}</p>
      </article>`;
  }).join("");

  const note = $("#road-note");
  if (note) note.textContent = t("road.note", { commit: DATA.source_commit });
}

/* ---------- full-chemistry catalog ---------- */

const fullState = { layer: "all" };

function renderFullCatalog() {
  const section = $("#full-catalog");
  const list = $("#full-list");
  if (!section || !list) return;
  const cat = DATA.catalog || {};
  if (!cat.available) {
    section.hidden = true;
    return;
  }
  section.hidden = false;

  const layers = $("#full-layers");
  if (layers) {
    const chips = [`<button class="chip" type="button" data-layer="all" aria-pressed="${fullState.layer === "all"}">${esc(t("full.all"))}<span class="n">${(cat.entries || []).length}</span></button>`];
    for (const l of cat.layers || []) {
      chips.push(`<button class="chip" type="button" data-layer="${esc(String(l.layer))}" aria-pressed="${fullState.layer === String(l.layer)}">${esc(t(`group.${LAYER_GROUP[l.layer] || "foundations"}`))}<span class="n">${l.entries}</span></button>`);
    }
    layers.innerHTML = chips.join("");
    layers.hidden = (cat.layers || []).length < 2;
  }

  const rows = (cat.entries || []).filter((e) =>
    fullState.layer === "all" || String(e.layer) === fullState.layer);

  // A few hundred rows is too much to open at once, so each layer is a
  // collapsible section. Nothing here is paginated: a reader scanning for a
  // domain opens one layer instead of paging through a flat list.
  const byLayer = {};
  for (const r of rows) (byLayer[r.layer] = byLayer[r.layer] || []).push(r);

  list.innerHTML = Object.keys(byLayer).sort((a, b) => Number(a) - Number(b)).map((layerKey) => {
    const group = byLayer[layerKey];
    const byDomain = {};
    for (const r of group) (byDomain[r.domain] = byDomain[r.domain] || []).push(r);
    const open = fullState.layer !== "all" || Object.keys(byLayer).length === 1;
    return `
      <details class="full-layer"${open ? " open" : ""}>
        <summary>
          <span class="layer-name">${esc(t(`group.${LAYER_GROUP[layerKey] || "foundations"}`))}</span>
          <span class="layer-counts">${group.length} ${esc(t("full.modules"))} · ${Object.keys(byDomain).length} ${esc(t("full.domains"))}</span>
        </summary>
        <div class="full-domain-list">
          ${Object.keys(byDomain).map((domain) => {
            const src = ((cat.domains || []).find((x) => x.name === domain) || {}).url;
            return `
            <div class="full-domain">
              <h3>${esc(domainLabel(domain))}<span class="n">${byDomain[domain].length}</span>${src ? `<a class="full-src" href="${esc(src)}" target="_blank" rel="noopener">${esc(t("full.source"))} ↗</a>` : ""}</h3>
              <ul>${byDomain[domain].map((r) => `
                <li>
                  <span class="full-title">${esc(r.title)}</span>
                  <span class="full-meta">
                    <span class="diff ${esc(r.difficulty.toLowerCase())}">${esc(r.difficulty)}</span>
                    ${r.key_theorems_count ? `<span>${fmt(r.key_theorems_count)} ${esc(t("full.theorems"))}</span>` : ""}
                    ${r.reference ? `<span>${esc(r.reference)}</span>` : ""}
                  </span>
                  <a class="claim-inline" href="${claimURL({ id: r.id, title: r.title, kind: "core_library", status: "planned", domain: r.domain, path: r.target_path })}" target="_blank" rel="noopener">${esc(t("full.claim"))} ↗</a>
                </li>`).join("")}</ul>
            </div>`;
          }).join("")}
        </div>
      </details>`;
  }).join("");

  const line = $("#full-result");
  if (line) {
    line.textContent = t("full.result", {
      n: fmt(rows.length),
      domains: new Set(rows.map((r) => r.domain)).size,
    });
  }
}

const LAYER_GROUP = { 1: "foundations", 2: "physical", 3: "subdisciplines", 4: "applied" };

/* ---------- listeners, bound once ---------- */

function bindEvents() {
  /* Every binding tolerates a missing node: a section can be dropped or hidden
     without taking the rest of the page's behaviour down with it. */
  const on = (selector, type, handler) => {
    const node = $(selector);
    if (node) node.addEventListener(type, handler);
  };

  on("#domain-grid", "click", (event) => {
    const tile = event.target.closest(".tile");
    if (!tile) return;
    setDomain(tile.dataset.domain);
    const catalog = $("#catalog");
    if (catalog) catalog.scrollIntoView({ block: "start" });
  });

  on("#domain-chips", "click", (event) => {
    const chip = event.target.closest(".chip");
    if (chip) setGroup(chip.dataset.group);
  });

  on("#tier-chips", "click", (event) => {
    const chip = event.target.closest(".chip");
    if (chip) setTier(chip.dataset.tier);
  });

  on("#full-layers", "click", (event) => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    fullState.layer = chip.dataset.layer;
    renderFullCatalog();
  });

  on("#search", "input", (event) => {
    state.query = event.target.value;
    state.page = 1;
    renderCatalog();
  });

  on("#catalog-list", "click", (event) => {
    const head = event.target.closest(".entry-head");
    if (!head) return;
    const entry = head.closest(".entry");
    const open = entry.dataset.open === "true";
    entry.dataset.open = String(!open);
    head.setAttribute("aria-expanded", String(!open));
  });

  on("#more", "click", () => {
    state.page += 1;
    renderCatalog();
  });

  on("#conj-grid", "click", (event) => {
    const btn = event.target.closest(".body-more");
    if (!btn || btn.id === "reset") return;
    const p = btn.previousElementSibling;
    const clamped = p.classList.toggle("clamp");
    btn.textContent = clamped ? t("conj.read") : t("conj.collapse");
    btn.setAttribute("aria-expanded", String(!clamped));
  });

  on("#lang-toggle", "click", () => {
    setLang(state.lang === "en" ? "zh" : "en");
  });

  $$("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.copyTarget;
      const source = id === "agent-prompt"
        ? AGENT_PROMPT
        : ($(`#${id}`)?.innerText || "");
      try {
        await navigator.clipboard.writeText(source);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = source;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      clearTimeout(copyTimers.get(btn));
      btn.textContent = t("copy.done");
      copyTimers.set(btn, setTimeout(() => {
        btn.innerHTML = btn.dataset.i18n ? t(btn.dataset.i18n) : source;
      }, 1600));
    });
  });
}

/* ---------- boot ---------- */

function boot() {
  if (!DATA) {
    document.body.insertAdjacentHTML("afterbegin",
      '<p style="padding:1rem;background:#f4ecda;color:#5c3d0a">Catalog data missing. Run <code>python3 -B build_catalog.py</code>.</p>');
    return;
  }
  state.lang = detectLang();
  applyI18n();
  renderBinds();
  renderDomains();
  renderChips();
  renderTiers();
  renderCatalog();
  renderConjectures();
  renderActivity();
  renderRoadmap();
  renderFullCatalog();
  initPrompt();
  bindEvents();
}

function initPrompt() {
  const prompt = $("#agent-prompt code");
  if (prompt) prompt.textContent = AGENT_PROMPT;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
