import { Rich } from "../components/Rich"
import { useLang } from "../components/LangContext"
import { DATA } from "../lib/data"

export function Activity() {
  const { t } = useLang()

  return (
    <section className="band" id="activity">
      <div className="wrap">
        <div className="section-head">
          <h2>{t("act.h2")}</h2>
          <p>
            <Rich text={t("act.p")} />
          </p>
        </div>

        <ol className="activity">
          {DATA.activity.map((item) => (
            <li key={item.sha}>
              <time dateTime={item.date}>{item.date}</time>
              <span className="sha">{item.sha}</span>
              <span className="subj">{item.subject}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
