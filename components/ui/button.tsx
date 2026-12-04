import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap text-xs uppercase tracking-[0.14em] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-mira-ink-primary disabled:pointer-events-none disabled:opacity-50 rounded-[2px]",
  {
    variants: {
      variant: {
        default:
          "bg-mira-ink-primary text-mira-canvas hover:bg-black active:bg-mira-ink-primary/90",
        destructive:
          "bg-mira-danger text-white hover:bg-mira-danger/90",
        outline:
          "border border-mira-ink-primary bg-transparent text-mira-ink-primary hover:bg-mira-surface",
        secondary:
          "bg-mira-surface text-mira-ink-primary border border-mira-border hover:bg-mira-border/50",
        ghost: "hover:bg-mira-surface text-mira-ink-primary",
        link: "text-mira-ink-primary underline-offset-4 hover:underline normal-case tracking-normal",
      },
      size: {
        default: "h-11 px-6 py-2.5",
        sm: "h-9 px-4 text-[11px]",
        lg: "h-12 px-8 text-xs",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
