import type { ReactNode } from "react"

/* Inline math for conjecture text. The input is plain text, so the output is a
   React node tree rather than an HTML string: nothing here can inject markup.
   Only the substitutions below happen, and every unknown command is emitted
   verbatim so a missing glyph degrades to readable text. */

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", zeta: "ζ",
  eta: "η", theta: "θ", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ",
  rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Sigma: "Σ", Phi: "Φ",
  Psi: "Ψ", Omega: "Ω",
  sum: "∑", prod: "∏", int: "∫", infty: "∞", partial: "∂", nabla: "∇",
}

/** Render one TeX fragment to a sequence of strings and <sub>/<sup> nodes. */
export function tex(expr: string): ReactNode[] {
  const out: ReactNode[] = []
  let buffer = ""
  let key = 0

  const flush = () => {
    if (buffer) {
      out.push(buffer)
      buffer = ""
    }
  }

  const s = expr
    .replace(/\\mathrm\{([^{}]*)\}/g, "$1")
    .replace(/\\text\{([^{}]*)\}/g, "$1")
    .replace(/\\([A-Za-z]+)/g, (_match, name: string) => GREEK[name] ?? name)

  // Walk the string so script segments become elements instead of raw markup.
  const re = /\^\{([^{}]*)\}|_\{([^{}]*)\}|\^([A-Za-z0-9])|_([A-Za-z0-9])/g
  let last = 0
  for (const m of s.matchAll(re)) {
    buffer += s.slice(last, m.index)
    flush()
    const body = m[1] ?? m[2] ?? m[3] ?? m[4]
    const Tag = m[1] !== undefined || m[3] !== undefined ? "sup" : "sub"
    out.push(Tag === "sup" ? <sup key={key++}>{body}</sup> : <sub key={key++}>{body}</sub>)
    last = (m.index ?? 0) + m[0].length
  }
  buffer += s.slice(last)
  flush()
  return out
}

/** Render prose that may contain $…$ inline math. */
export function prose(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let key = 0
  for (const m of text.matchAll(/\$([^$]+)\$/g)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(
      <span className="math" key={key++}>
        {tex(m[1])}
      </span>,
    )
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
