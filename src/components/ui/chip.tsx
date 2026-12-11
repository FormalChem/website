import * as React from "react"
import { cn } from "../../lib/utils"

type ChipProps = React.ComponentProps<"button"> & {
  active: boolean
  count?: number
}

/** A filter pill. aria-pressed carries the state so the CSS and screen readers
 *  agree, and so the caller never needs a parallel "selected" class. */
export function Chip({ active, count, className, children, ...props }: ChipProps) {
  return (
    <button type="button" className={cn("chip", className)} aria-pressed={active} {...props}>
      {children}
      {count !== undefined && <span className="n">{count}</span>}
    </button>
  )
}
