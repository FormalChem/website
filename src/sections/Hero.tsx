import { Rich } from "../components/Rich"
import { CopyButton } from "../components/CopyButton"
import { ButtonLink } from "../components/ui/button"
import { useLang } from "../components/LangContext"
import { AGENT_PROMPT } from "../lib/agentPrompt"
import { DATA } from "../lib/data"
import { fmt } from "../lib/utils"

export function Hero() {
  const { t } = useLang()
  const s = DATA.stats

  return (
    <section className="hero wrap" id="top">
      <p className="kicker">
        <span>{DATA.license}</span>
        <span className="dot">·</span>
        <span>
          Lean <span>{DATA.lean}</span>
        </span>
        <span className="dot">·</span>
        <span>Mathlib v{DATA.lean}</span>
        <span className="dot">·</span>
        <span>
          <Rich text={t("kicker.zero")} />
        </span>
      </p>

      <h1>{t("hero.title")}</h1>
      <p className="lede">{t("hero.lede")}</p>

      <div className="cta-row">
        <ButtonLink variant="solid" href="#join">
          {t("cta.start")}
        </ButtonLink>
        {(s.companion_pdfs ?? 0) > 0 && (
          <ButtonLink variant="outline" href="#papers">
            {t("cta.papers", { n: s.companion_pdfs ?? 0 })}
          </ButtonLink>
        )}
        <ButtonLink variant="outline" href="#catalog">
          {t("cta.browse")}
        </ButtonLink>
        <CopyButton variant="quiet" value={AGENT_PROMPT} label={t("cta.copy")} />
      </div>

      <dl className="figures" aria-label={t("aria.projectStatus")}>
        <div className="figure">
          <dt>{t("fig.theorems")}</dt>
          <dd>{fmt(s.theorems)}</dd>
        </div>
        <div className="figure">
          <dt>{t("fig.entries")}</dt>
          <dd>{fmt(s.entries)}</dd>
        </div>
        <div className="figure">
          <dt>{t("fig.domains")}</dt>
          <dd>
            {s.scientific_live}
            <span className="of"> / {s.scientific_domains}</span>
          </dd>
        </div>
        <div className="figure">
          <dt>
            <Rich text={t("fig.axioms")} />
          </dt>
          <dd>{s.extra_axioms ?? 0}</dd>
        </div>
      </dl>

      <p className="figure-note">
        <Rich text={t("fig.note", { commit: DATA.source_commit, generated: DATA.generated })} />
      </p>
    </section>
  )
}
