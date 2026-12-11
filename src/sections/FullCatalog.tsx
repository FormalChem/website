import * as React from "react"
import { useLang, labelOf } from "../components/LangContext"
import { Chip } from "../components/ui/chip"
import { DATA } from "../lib/data"
import { claimURL } from "../lib/issue"
import { MathText } from "../lib/mathText"
import type { CatalogRow, TargetStatements } from "../lib/types"
import { fmt } from "../lib/utils"

/* Layer numbers are a property of the library's own catalog files. The portal
   only decides which presentation group each layer reads as. */
const LAYER_GROUP: Record<number, string> = {
  1: "foundations",
  2: "physical",
  3: "subdisciplines",
  4: "applied",
}

// Three hundred kilobytes of statements that most readers never open, so they
// live in their own chunk and are fetched the first time a row expands.
let statementsPromise: Promise<Record<string, TargetStatements>> | null = null
function loadStatements() {
  statementsPromise ??= import("../data/statements.json").then(
    (mod) => mod.default as unknown as Record<string, TargetStatements>,
  )
  return statementsPromise
}

function TargetRow({ row }: { row: CatalogRow }) {
  const { lang, t } = useLang()
  const [open, setOpen] = React.useState(false)
  const [entry, setEntry] = React.useState<TargetStatements | null>(null)
  const [failed, setFailed] = React.useState(false)
  const [original, setOriginal] = React.useState(false)

  React.useEffect(() => {
    if (!open || entry) return
    let alive = true
    loadStatements()
      .then((all) => {
        if (alive) setEntry(all[row.id] ?? null)
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [open, entry, row.id])

  // A target shows its Chinese rendering only when a translation exists and
  // covers every statement; a partial translation would silently mix languages.
  const zhStatements = entry?.key_theorems_zh ?? []
  const translated =
    lang === "zh" && zhStatements.length > 0 && zhStatements.length === (entry?.key_theorems.length ?? 0)
  const showZh = translated && !original
  const statements = entry ? (showZh ? zhStatements : entry.key_theorems) : []
  const scope = entry ? (showZh && entry.scope_notes_zh ? entry.scope_notes_zh : entry.scope_notes) : ""

  return (
    <li className={open ? "is-open" : undefined}>
      <button className="full-row" type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="full-title">
          {lang === "zh" && row.title_zh ? row.title_zh : row.title}
        </span>
        <span className="full-meta">
          <span className={`diff ${row.difficulty.toLowerCase()}`}>{row.difficulty}</span>
          <span>
            {row.statements} {t("full.statements")}
          </span>
        </span>
      </button>

      {open && (
        <div className="full-body">
          {failed && <p className="full-scope">{t("full.loadFailed")}</p>}
          {!failed && !entry && <p className="full-scope">{t("full.loading")}</p>}
          {entry && (
            <>
              <ol className="full-theorems">
                {statements.map((statement, i) => (
                  <li key={i}>
                    <MathText text={statement} />
                  </li>
                ))}
              </ol>
              {scope && (
                <p className="full-scope">
                  <b>{t("full.scope")}</b> <MathText text={scope} />
                </p>
              )}
              {translated && (
                <button
                  className="full-orig-toggle"
                  type="button"
                  aria-pressed={original}
                  onClick={() => setOriginal((v) => !v)}
                >
                  {original ? t("full.showZh") : t("full.showOriginal")}
                </button>
              )}
              {entry.prerequisites.length > 0 && (
                <p className="full-prereq">
                  <b>{t("full.prereq")}</b> {entry.prerequisites.join(" · ")}
                </p>
              )}
            </>
          )}
          {row.reference && (
            <p className="full-prereq">
              <b>{t("full.reference")}</b> {row.reference}
            </p>
          )}
          <a
            className="claim-inline"
            href={claimURL({
              id: row.id,
              title: row.title,
              kind: "core_library",
              status: "planned",
              domain: row.domain,
              path: row.target_path,
            })}
            target="_blank"
            rel="noopener"
          >
            {t("full.claim")} ↗
          </a>
        </div>
      )}
    </li>
  )
}

export function FullCatalog() {
  const { lang, t } = useLang()
  const catalog = DATA.catalog
  const [layer, setLayer] = React.useState("all")

  if (!catalog.available) return null

  const rows = catalog.entries.filter((e) => layer === "all" || String(e.layer) === layer)

  const byLayer = new Map<number | null, CatalogRow[]>()
  for (const row of rows) {
    const bucket = byLayer.get(row.layer) ?? []
    bucket.push(row)
    byLayer.set(row.layer, bucket)
  }

  const ordered = [...byLayer.entries()].sort((a, b) => Number(a[0]) - Number(b[0]))
  const domainCount = new Set(rows.map((r) => r.domain)).size

  return (
    <section className="band" id="full-catalog">
      <div className="wrap">
        <div className="section-head">
          <h2>{t("full.h2")}</h2>
          <p>{t("full.p")}</p>
        </div>

        {catalog.layers.length >= 2 && (
          <div className="tiers" role="group" aria-label="Filter by layer">
            <Chip active={layer === "all"} count={catalog.entries.length} onClick={() => setLayer("all")}>
              {t("full.all")}
            </Chip>
            {catalog.layers.map((l) => (
              <Chip
                key={l.layer}
                active={layer === String(l.layer)}
                count={l.entries}
                onClick={() => setLayer(String(l.layer))}
              >
                {t(`group.${LAYER_GROUP[l.layer] ?? "foundations"}`)}
              </Chip>
            ))}
          </div>
        )}

        <p className="result-line" aria-live="polite">
          {t("full.result", { n: fmt(rows.length), domains: domainCount })}
        </p>

        <p className="diff-legend">
          {(["starter", "intermediate", "hard"] as const).map((level) => (
            <span key={level}>
              <i className={`diff ${level}`}>{t(`diff.${level}.tag`)}</i>
              {t(`diff.${level}.note`)}
            </span>
          ))}
        </p>

        <div className="full-list">
          {ordered.map(([layerKey, group]) => {
            const byDomain = new Map<string, CatalogRow[]>()
            for (const row of group) {
              const bucket = byDomain.get(row.domain) ?? []
              bucket.push(row)
              byDomain.set(row.domain, bucket)
            }
            // A layer is open unless the reader asked for all of them, in which
            // case only a single-layer catalog opens by default.
            const open = layer !== "all" || ordered.length === 1

            return (
              <details className="full-layer" key={String(layerKey)} open={open}>
                <summary>
                  <span className="layer-name">
                    {t(`group.${LAYER_GROUP[layerKey as number] ?? "foundations"}`)}
                  </span>
                  <span className="layer-counts">
                    {group.length} {t("full.modules")} · {byDomain.size} {t("full.domains")}
                  </span>
                </summary>

                <div className="full-domain-list">
                  {[...byDomain.entries()].map(([domain, domainRows]) => {
                    const source = catalog.domains.find((d) => d.name === domain)
                    return (
                      <div className="full-domain" key={domain}>
                        <h3>
                          {labelOf(source, lang) || domain}
                          <span className="n">{domainRows.length}</span>
                          {source?.url && (
                            <a className="full-src" href={source.url} target="_blank" rel="noopener">
                              {t("full.source")} ↗
                            </a>
                          )}
                        </h3>
                        <ul>
                          {domainRows.map((r) => (
                            <TargetRow key={r.id} row={r} />
                          ))}
                        </ul>
                      </div>
                    )
                  })}
                </div>
              </details>
            )
          })}
        </div>
      </div>
    </section>
  )
}
