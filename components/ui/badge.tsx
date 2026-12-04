import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-mira-ink-primary text-mira-canvas",
        secondary:
          "border-mira-border bg-mira-surface text-mira-ink-primary",
        destructive:
          "border-red-200 bg-red-50 text-mira-danger",
        outline: "text-mira-ink-primary border-mira-border",
        accent: "border-mira-bronze/30 bg-mira-bronze/10 text-mira-bronze",
        success: "border-mira-success/30 bg-mira-success/10 text-mira-success",
        warning: "border-mira-warning/30 bg-mira-warning/10 text-mira-warning",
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
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
