import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils"

const buttonVariants = cva("btn", {
  variants: {
    variant: {
      solid: "btn-solid",
      outline: "btn-outline",
      quiet: "btn-quiet",
    },
  },
  defaultVariants: { variant: "solid" },
})

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }

export function Button({ className, variant, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button"
  return <Comp className={cn(buttonVariants({ variant }), className)} {...props} />
}

/** Anchor styled as a button, so a link never pretends to be a button semantically. */
export function ButtonLink({
  className,
  variant,
  ...props
}: React.ComponentProps<"a"> & VariantProps<typeof buttonVariants>) {
  return <a className={cn(buttonVariants({ variant }), className)} {...props} />
}
