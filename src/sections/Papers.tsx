import { useLang, labelOf } from "../components/LangContext"
import { ButtonLink } from "../components/ui/button"
import { DATA } from "../lib/data"
import { fmt } from "../lib/utils"

function domainRecord(name: string) {
  return (
    DATA.domains.find((d) => d.name === name) ??
    (DATA.catalog.domains || []).find((d) => d.name === name) ??
    null
  )
}

export function Papers() {
  const { lang, t } = useLang()

  const featured = DATA.entries
    .filter((e) => e.proved && (e.paper_pdf_url || e.paper_doi_url || e.derivation_url))
    .slice()
    .sort((a, b) => {
      const aPdf = a.paper_pdf_url ? 1 : 0
      const bPdf = b.paper_pdf_url ? 1 : 0
      if (aPdf !== bPdf) return bPdf - aPdf
      if (a.theorems !== b.theorems) return b.theorems - a.theorems
      return a.id.localeCompare(b.id)
    })

  if (!featured.length) return null

  const pdfEntries = featured.filter((e) => Boolean(e.paper_pdf_url))
  const pdfCount = pdfEntries.length
  const totalPages = pdfEntries.reduce((sum, e) => sum + (e.paper_pages ?? 0), 0)
  const derivCount = featured.filter((e) => Boolean(e.derivation_url)).length
  const doiCount = featured.filter((e) => Boolean(e.paper_doi_url)).length

  return (
    <section className="band" id="papers">
      <div className="wrap">
        <div className="section-head">
          <h2>{t("papers.h2")}</h2>
          <p>
            {t("papers.p", {
              dois: fmt(doiCount),
              pages: fmt(totalPages),
              derivs: fmt(derivCount),
            })}
          </p>
        </div>

        <div className="papers-bar">
          <p className="papers-summary">
            {t("papers.summary", {
              pdfs: fmt(pdfCount),
              pages: fmt(totalPages),
              dois: fmt(doiCount),
              derivs: fmt(derivCount),
            })}
          </p>
          {DATA.papers_release_url && (
            <ButtonLink
              variant="outline"
              className="papers-release"
              href={DATA.papers_release_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("papers.release", {
                pdfs: fmt(pdfCount),
                pages: fmt(totalPages),
              })}{" "}
              <span aria-hidden="true">↗</span>
            </ButtonLink>
          )}
        </div>

        <div className="papers-grid">
          {featured.map((entry) => {
            const domain = domainRecord(entry.domain)
            const title = lang === "zh" && entry.title_zh ? entry.title_zh : entry.title

            return (
              <article className="paper-card" key={entry.id}>
                <div className="paper-top">
                  <span className="paper-domain">{labelOf(domain, lang) || entry.domain}</span>
                  <span className="paper-theorems">
                    {fmt(entry.theorems)} {t(entry.theorems === 1 ? "cat.theorem" : "cat.theorems")}
                  </span>
                </div>

                <h3 className="paper-title">{title}</h3>

                <div className="paper-actions">
                  {entry.paper_pdf_url && (
                    <a
                      className="resource-link is-primary"
                      href={entry.paper_pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${entry.paper_pages ? t("cat.readPdf", { pages: entry.paper_pages }) : t("cat.readPdfNoPages")} — ${title}`}
                    >
                      {entry.paper_pages
                        ? t("cat.readPdf", { pages: entry.paper_pages })
                        : t("cat.readPdfNoPages")}{" "}
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  {entry.derivation_url && (
                    <a
                      className={entry.paper_pdf_url ? "resource-link" : "resource-link is-primary"}
                      href={entry.derivation_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${t("cat.readDerivation")} — ${title}`}
                    >
                      {t("cat.readDerivation")} <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  {entry.paper_doi_url && (
                    <a
                      className={
                        entry.paper_pdf_url || entry.derivation_url
                          ? "resource-link"
                          : "resource-link is-primary"
                      }
                      href={entry.paper_doi_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${t("cat.doiLink", { doi: entry.paper_doi ?? "" })} — ${title}`}
                    >
                      {t("cat.doiLink", { doi: entry.paper_doi ?? "" })}{" "}
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  {entry.paper_tex_url && (
                    <a
                      className="resource-link"
                      href={entry.paper_tex_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${t("cat.readTex")} — ${title}`}
                    >
                      {t("cat.readTex")} <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  <a
                    className="resource-link"
                    href={entry.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${t("papers.leanSource")} — ${title}`}
                  >
                    {t("papers.leanSource")} <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
