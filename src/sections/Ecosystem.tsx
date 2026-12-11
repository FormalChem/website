import { useLang } from "../components/LangContext"
import { DATA } from "../lib/data"
import { fmt } from "../lib/utils"

export function Ecosystem() {
  const { t } = useLang()

  return (
    <section className="wrap section" id="ecosystem">
      <div className="section-head">
        <h2>{t("eco.h2")}</h2>
        <p>{t("eco.p")}</p>
      </div>

      <div className="eco-grid">
        <article className="eco">
          <div className="eco-top">
            <span className="eco-name">{DATA.repo.replace("https://github.com/", "")}</span>
            <span className="eco-state live">{t("eco.base.state")}</span>
          </div>
          <p className="eco-role">{t("eco.base.role")}</p>
          <p className="eco-facts">
            <span>
              <b>{fmt(DATA.stats.theorems)}</b> {t("eco.fact.theorems")}
            </span>
            <span>{DATA.license}</span>
            <span>Mathlib v{DATA.lean}</span>
          </p>
          <a className="eco-link" href={DATA.repo} target="_blank" rel="noopener">
            {t("eco.open")} ↗
          </a>
        </article>

        <article className="eco">
          <div className="eco-top">
            <span className="eco-name">FormalChem/FormalChemGen</span>
            <span className="eco-state skeleton">{t("eco.gen.state")}</span>
          </div>
          <p className="eco-role">{t("eco.gen.role")}</p>
          <p className="eco-facts">
            <span>{DATA.license}</span>
            <span>{t("eco.gen.fact")}</span>
          </p>
          <a
            className="eco-link"
            href="https://github.com/FormalChem/FormalChemGen"
            target="_blank"
            rel="noopener"
          >
            {t("eco.open")} ↗
          </a>
        </article>
      </div>
    </section>
  )
}
