import { Rich } from "../components/Rich"
import { useLang } from "../components/LangContext"

const STEPS = [1, 2, 3, 4, 5] as const

export function Pipeline() {
  const { t } = useLang()

  return (
    <section className="band" id="pipeline">
      <div className="wrap">
        <div className="section-head">
          <h2>{t("pipe.h2")}</h2>
          <p>
            <Rich text={t("pipe.p")} />
          </p>
        </div>

        <ol className="pipeline">
          {STEPS.map((n) => (
            <li key={n}>
              <span className="step">{String(n).padStart(2, "0")}</span>
              <h3>{t(`pipe.${n}.h`)}</h3>
              <p>
                <Rich text={t(`pipe.${n}.p`)} />
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
