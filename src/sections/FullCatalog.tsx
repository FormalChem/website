import * as React from "react"
import { useLang, labelOf } from "../components/LangContext"
import { Chip } from "../components/ui/chip"
import { DATA } from "../lib/data"
import { claimURL } from "../lib/issue"
import { fmt } from "../lib/utils"

/* Layer numbers are a property of the library's own catalog files. The portal
   only decides which presentation group each layer reads as. */
const LAYER_GROUP: Record<number, string> = {
  1: "foundations",
  2: "physical",
  3: "subdisciplines",
  4: "applied",
}

export function FullCatalog() {
  const { lang, t } = useLang()
  const catalog = DATA.catalog
  const [layer, setLayer] = React.useState("all")

  if (!catalog.available) return null

  const rows = catalog.entries.filter(
    (e) => layer === "all" || String(e.layer) === layer,
  )

  const byLayer = new Map<number | null, typeof rows>()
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
            <Chip
              active={layer === "all"}
              count={catalog.entries.length}
              onClick={() => setLayer("all")}
            >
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

        <div className="full-list">
          {ordered.map(([layerKey, group]) => {
            const byDomain = new Map<string, typeof rows>()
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
                            <li key={r.id}>
                              <span className="full-title">{r.title}</span>
                              <span className="full-meta">
                                <span className={`diff ${r.difficulty.toLowerCase()}`}>
                                  {r.difficulty}
                                </span>
                                {r.key_theorems_count > 0 && (
                                  <span>
                                    {fmt(r.key_theorems_count)} {t("full.theorems")}
                                  </span>
                                )}
                                {r.reference && <span>{r.reference}</span>}
                              </span>
                              <a
                                className="claim-inline"
                                href={claimURL({
                                  id: r.id,
                                  title: r.title,
                                  kind: "core_library",
                                  status: "planned",
                                  domain: r.domain,
                                  path: r.target_path,
                                })}
                                target="_blank"
                                rel="noopener"
                              >
                                {t("full.claim")} ↗
                              </a>
                            </li>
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
