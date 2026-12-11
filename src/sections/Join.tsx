import { Rich } from "../components/Rich"
import { CopyButton } from "../components/CopyButton"
import { useLang } from "../components/LangContext"
import { AGENT_PROMPT, QUICKSTART } from "../lib/agentPrompt"

const STEPS = [1, 2, 3, 4] as const

export function Join() {
  const { t } = useLang()

  return (
    <section className="band" id="join">
      <div className="wrap">
        <div className="section-head">
          <h2>{t("join.h2")}</h2>
          <p>
            <Rich text={t("join.p")} />
          </p>
        </div>

        <div className="join-grid">
          <div className="join-col">
            <h3 className="col-title">{t("join.run")}</h3>
            <pre className="code">
              <code>{QUICKSTART}</code>
            </pre>
            <CopyButton variant="quiet" value={QUICKSTART} label={t("join.copyCommands")} />
            <p className="fine">
              <Rich text={t("join.fine1")} />
            </p>
          </div>

          <div className="join-col">
            <h3 className="col-title">{t("join.agent")}</h3>
            <p className="fine">{t("join.agentNote")}</p>
            <pre className="code prompt" aria-label={t("join.promptLabel")}>
              <code>{AGENT_PROMPT}</code>
            </pre>
            <CopyButton variant="solid" value={AGENT_PROMPT} label={t("join.copyPrompt")} />
          </div>
        </div>

        <div className="join-steps">
          {STEPS.map((n) => (
            <div className="join-step" key={n}>
              <h4>
                <Rich text={t(`join.step${n}`)} />
              </h4>
              <p>
                <Rich text={t(`join.step${n}p`)} />
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
