import * as React from "react"
import { COPY, translate } from "../lib/i18n"
import { DATA } from "../lib/data"
import type { Lang } from "../lib/types"

const LANG_KEY = "formalchem-lang"

type LangValue = {
  lang: Lang
  t: (key: string, vars?: Record<string, string | number>) => string
  setLang: (lang: Lang) => void
}

const LangContext = React.createContext<LangValue | null>(null)

function detectLang(): Lang {
  const fromUrl = new URLSearchParams(location.search).get("lang")
  if (fromUrl === "en" || fromUrl === "zh") return fromUrl
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === "en" || saved === "zh") return saved
  } catch {
    /* storage blocked: fall through to the browser locale */
  }
  return (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en"
}

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Lang>(detectLang)

  const setLang = React.useCallback((next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem(LANG_KEY, next)
    } catch {
      /* private mode: switching still works for this page view */
    }
  }, [])

  const t = React.useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang],
  )

  // The document language and metadata follow the toggle, so the page is
  // announced and indexed in the language it actually shows.
  React.useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en"
    document.title = translate(lang, "meta.title")
    const desc = document.querySelector('meta[name="description"]')
    if (desc) {
      desc.setAttribute(
        "content",
        translate(lang, "meta.description", { n: DATA.stats.scientific_domains }),
      )
    }
  }, [lang])

  return <LangContext.Provider value={{ lang, t, setLang }}>{children}</LangContext.Provider>
}

export function useLang(): LangValue {
  const value = React.useContext(LangContext)
  if (!value) throw new Error("useLang must be used inside <LangProvider>")
  return value
}

/** Domain labels are carried by both data sources; prefer the record that has one. */
export function labelOf(record: { label: string; label_zh?: string } | null | undefined, lang: Lang): string {
  if (!record) return ""
  return lang === "zh" && record.label_zh ? record.label_zh : record.label
}

export { COPY }
