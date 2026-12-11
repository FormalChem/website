import * as React from "react"
import { Button, type ButtonProps } from "./ui/button"
import { useLang } from "./LangContext"

type CopyButtonProps = Omit<ButtonProps, "onClick" | "children" | "value"> & {
  value: string
  label: string
}

/** Copy to the clipboard, then say so for a moment and go back to the label.
 *  Falls back to a hidden textarea where the async clipboard API is blocked. */
export function CopyButton({ value, label, ...props }: CopyButtonProps) {
  const { t } = useLang()
  const [done, setDone] = React.useState(false)
  const timer = React.useRef<number | undefined>(undefined)

  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    const text = value
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const area = document.createElement("textarea")
      area.value = text
      document.body.appendChild(area)
      area.select()
      document.execCommand("copy")
      area.remove()
    }
    setDone(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setDone(false), 1600)
  }

  return (
    <Button {...props} onClick={copy}>
      {done ? t("copy.done") : label}
    </Button>
  )
}
