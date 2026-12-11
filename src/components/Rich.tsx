import type { ReactNode } from "react"

/* The bilingual copy carries a little inline markup so a translator sees the
   whole sentence in one string. Rather than trust it as HTML, this renders
   exactly four tags and treats everything else as text — enough for <code>,
   <em>, <strong> and the two links in the conjecture footer, and it cannot
   produce a script tag or an event handler. */

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
}

function decode(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m)
}

const TOKEN = /<(code|em|strong)>([\s\S]*?)<\/\1>|<a\s+[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g

export function richNodes(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  let key = 0

  for (const m of text.matchAll(TOKEN)) {
    const index = m.index ?? 0
    if (index > last) nodes.push(decode(text.slice(last, index)))

    if (m[1]) {
      const Tag = m[1] as "code" | "em" | "strong"
      nodes.push(<Tag key={key++}>{decode(m[2])}</Tag>)
    } else {
      nodes.push(
        <a key={key++} href={m[3]} target="_blank" rel="noopener">
          {decode(m[4])}
        </a>,
      )
    }
    last = index + m[0].length
  }

  if (last < text.length) nodes.push(decode(text.slice(last)))
  return nodes
}

/** Render a copy string that may contain inline markup. */
export function Rich({ text }: { text: string }) {
  return <>{richNodes(text)}</>
}
