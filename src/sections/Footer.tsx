import { Rich } from "../components/Rich"
import { useLang } from "../components/LangContext"
import { DATA } from "../lib/data"

const REPO_LINKS = [
  { href: DATA.repo, key: "foot.repo" },
  { href: `${DATA.repo}/blob/main/CONTRIBUTING.md`, key: "foot.contr" },
  { href: `${DATA.repo}/blob/main/AI-POLICY.md`, key: "foot.ai" },
  { href: `${DATA.repo}/blob/main/ROADMAP.md`, key: "foot.road" },
  ...(DATA.papers_release_url ? [{ href: DATA.papers_release_url, key: "foot.papers" }] : []),
  { href: `${DATA.repo}/blob/main/CITATION.cff`, key: "foot.cite" },
]

export function Footer() {
  const { t } = useLang()

  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div className="footer-brand">
          <strong>{DATA.project}</strong>
          <p>{t("foot.tag")}</p>
        </div>
        <nav className="footer-nav" aria-label={t("aria.repoLinks")}>
          {REPO_LINKS.map((link) => (
            <a key={link.key} href={link.href} target="_blank" rel="noopener">
              {t(link.key)}
            </a>
          ))}
        </nav>
      </div>

      <div className="wrap footer-fine">
        <span>
          <Rich text={t("foot.fine1", { commit: DATA.source_commit })} />
        </span>
        <span>{t("foot.fine2")}</span>
      </div>
    </footer>
  )
}
