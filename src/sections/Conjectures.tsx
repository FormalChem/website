import * as React from "react"
import { useLang } from "../components/LangContext"
import { DATA } from "../lib/data"
import { claimURL, conjectureURL } from "../lib/issue"
import { prose } from "../lib/tex"
import type { Conjecture } from "../lib/types"

type Card = {
  title: string
  body: string
  domains: string[]
  label: string
  claim: string
  id?: string
}

function domainLabel(name: string): string {
  const d =
    DATA.domains.find((x) => x.name === name) ??
    DATA.catalog.domains.find((x) => x.name === name)
  return d ? d.label : name
}

function ConjectureCard({ card }: { card: Card }) {
  const { t } = useLang()
  const [open, setOpen] = React.useState(false)

  return (
    <article className="conj">
      <div className="conj-top">
        <span className="domain-tag">{card.domains.map(domainLabel).join(" · ")}</span>
        <span className="label-tag">{card.label}</span>
      </div>
      <h3>{prose(card.title)}</h3>
      <p className={open ? undefined : "clamp"}>{prose(card.body)}</p>
      <button
        className="body-more"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? t("conj.collapse") : t("conj.read")}
      </button>
      <a className="claim" href={card.claim} target="_blank" rel="noopener">
        {t("conj.claim")}
      </a>
    </article>
  )
}

export function Conjectures() {
  const { t } = useLang()

  // Open problems arrive from two places: the curated backlog in the library's
  // Conjectures/README.md, and statement-audited entries in formalization.yaml.
  // Proved conjectures are ground, not problems, and stay out of this section.
  const fromCatalog: Card[] = DATA.entries
    .filter((e) => e.board === "conjectures")
    .map((e) => ({
      title: e.title,
      body: e.notes || "",
      domains: [e.domain],
      label: e.status,
      claim: claimURL(e),
      id: e.id,
    }))

  const backlog: Card[] = (DATA.conjectures || []).map((c: Conjecture) => ({
    title: c.title,
    body: c.body,
    domains: c.domains?.length ? c.domains : [c.domain],
    label: c.label,
    claim: conjectureURL(c),
  }))

  // Two evidence levels, kept apart on purpose: a statement written in Lean and
  // passed a semantic audit is not the same artefact as a candidate noted from
  // the literature. Mixing them would overstate the weaker one.
  const isAudited = (label: string) => /audited|hashed|locked/i.test(label || "")
  const audited = [...fromCatalog, ...backlog.filter((c) => isAudited(c.label))]
  const candidates = backlog.filter((c) => !isAudited(c.label))

  const blocks = [
    { id: "audited", list: audited, h: "conj.audited.h", note: "conj.audited.note" },
    { id: "candidates", list: candidates, h: "conj.candidates.h", note: "conj.candidates.note" },
  ].filter((b) => b.list.length > 0)

  return (
    <section className="wrap section" id="conjectures">
      <div className="section-head">
        <h2>{t("conj.h2")}</h2>
        <p>{t("conj.p")}</p>
      </div>

      <div className="conj-blocks">
        {blocks.map((block) => (
          <section className="conj-block" data-block={block.id} key={block.id}>
            <h3 className="conj-block-h">
              {t(block.h)}
              <span className="n">{block.list.length}</span>
            </h3>
            <p className="conj-block-note">{t(block.note)}</p>
            <div className="conj-grid">
              {block.list.map((card) => (
                <ConjectureCard card={card} key={card.id ?? card.title} />
              ))}
            </div>
          </section>
        ))}
      </div>

      <p className="conj-foot">
        <span dangerouslySetInnerHTML={{ __html: t("conj.foot") }} />
      </p>
    </section>
  )
}
