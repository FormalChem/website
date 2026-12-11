import type { ReactNode } from "react"

/* The catalog writes mathematics in plain ASCII: `k_B`, `(s_y/y)^2`,
   `gamma_pm`, `sqrt(I)`, `Delta H_sol`, `tau^(1/2)`. There is no LaTeX in the
   source, so this renders that notation rather than pretending to be a TeX
   engine: Greek names become letters, sqrt becomes √, and `_`/`^` become real
   sub- and superscripts. Anything it does not recognise stays as typed. */

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", zeta: "ζ",
  eta: "η", theta: "θ", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ",
  pi: "π", rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", chi: "χ", psi: "ψ",
  omega: "ω", Delta: "Δ", Gamma: "Γ", Sigma: "Σ", Omega: "Ω", Lambda: "Λ",
  Theta: "Θ", Phi: "Φ", Psi: "Ψ", Xi: "Ξ", Pi: "Π", nabla: "∇", infty: "∞",
}

const GREEK_WORDS = Object.keys(GREEK).sort((a, b) => b.length - a.length).join("|")
const GREEK_RE = new RegExp(`(?<![A-Za-z])(${GREEK_WORDS})(?![A-Za-z])`, "g")

function greek(text: string): string {
  return text.replace(GREEK_RE, (word) => GREEK[word] ?? word)
}

// A symbol base: a short alphanumeric run, an already-substituted Greek letter,
// or a closing bracket carrying a script.
const BASE = "[A-Za-z0-9\\u0370-\\u03ff]{1,6}|[\\)\\]]"
// Exponents may be parenthesised expressions, including one level of nesting:
// `tau^(1/2)` and `(k1/k2)^(k2/(k2 - k1))` both occur in the catalog.
const GROUP = "\\{[^{}]*\\}|\\([^()]*(?:\\([^()]*\\)[^()]*)*\\)|[A-Za-z0-9+\\-]+"
// A base followed by one or more scripts, so `P_i^sat` and `d_p^2` both work.
const RUN = new RegExp(`(${BASE})((?:[\\^_](?:${GROUP}))+)`, "g")
const SCRIPT_RE = new RegExp(`_(${GROUP})|\\^(${GROUP})`, "g")

export function mathNodes(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let key = 0

  const prepared = text.replace(/sqrt\(([^()]*)\)/g, (_m, inner: string) => `√(${inner})`)

  const emitScripts = (run: string) => {
    for (const s of run.matchAll(SCRIPT_RE)) {
      // Group 1 is a subscript body, group 2 a superscript body. A body may
      // itself contain scripts, as in `^(1/(nu_+ + nu_-))`.
      const sub = s[1] !== undefined
      const body = s[1] ?? s[2] ?? ""
      nodes.push(
        sub
          ? <sub key={key++}>{mathNodes(body)}</sub>
          : <sup key={key++}>{mathNodes(body)}</sup>,
      )
    }
  }

  let last = 0
  for (const m of prepared.matchAll(RUN)) {
    const index = m.index ?? 0
    if (index > last) nodes.push(greek(prepared.slice(last, index)))
    nodes.push(greek(m[1]))
    emitScripts(m[2])
    last = index + m[0].length
  }
  if (last < prepared.length) nodes.push(greek(prepared.slice(last)))
  return nodes
}

/** Render one catalog statement. */
export function MathText({ text }: { text: string }) {
  return <>{mathNodes(text)}</>
}
