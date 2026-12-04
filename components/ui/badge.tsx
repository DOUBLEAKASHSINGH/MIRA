import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-mira-warm-black text-mira-off-white shadow hover:bg-mira-black",
        secondary:
          "border-transparent bg-mira-sand text-mira-warm-black hover:bg-mira-taupe-light",
        destructive:
          "border-transparent bg-red-100 text-red-800 border-red-200",
        outline: "text-mira-warm-black border-mira-taupe-light",
        accent: "border-transparent bg-mira-terracotta/10 text-mira-terracotta border-mira-terracotta/20",
        olive: "border-transparent bg-mira-olive/10 text-mira-olive border-mira-olive/20",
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
