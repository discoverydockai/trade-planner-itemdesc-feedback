import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-none border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-surface-border bg-white text-text-primary",
        blue: "border-transparent bg-fedex-blue text-text-inverse",
        strong: "bg-confidence-strong/10 text-confidence-strong border-confidence-strong/20",
        ok: "bg-confidence-ok/10 text-confidence-ok border-confidence-ok/20",
        weak: "bg-confidence-weak/10 text-confidence-weak border-confidence-weak/20",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
