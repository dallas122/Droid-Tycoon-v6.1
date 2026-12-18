import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-sm font-sans text-sm font-medium transition-[background-color,color,opacity,transform] duration-100 ease-out active:scale-[0.96] active:opacity-80 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-steel",
  {
    variants: {
      variant: {
        primary: "bg-paper text-ink hover:bg-steel",
        quiet: "border border-line bg-raised text-paper hover:bg-panel",
        danger: "border border-rust bg-transparent text-rust hover:bg-raised",
        ghost: "bg-transparent text-mute hover:text-paper",
      },
      size: {
        md: "min-h-11 px-4",
        sm: "min-h-11 px-3 text-xs",
      },
    },
    defaultVariants: { variant: "quiet", size: "md" },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp className={cn(buttonVariants({ variant, size }), className)} type={type} {...props} />
  );
}
