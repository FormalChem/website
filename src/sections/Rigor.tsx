import { Rich } from "../components/Rich"
import { useLang } from "../components/LangContext"

const RULES = [1, 2, 3, 4, 5, 6] as const

export function Rigor() {
  const { t } = useLang()

  return (
    <section className="wrap section" id="standards">
      <div className="section-head">
        <h2>{t("rigor.h2")}</h2>
        <p>{t("rigor.p")}</p>
      </div>

      <div className="rules">
        {RULES.map((n) => (
          <article className="rule" key={n}>
            <h3>
              <Rich text={t(`rule.${n}.h`)} />
            </h3>
            <p>
              <Rich text={t(`rule.${n}.p`)} />
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}
