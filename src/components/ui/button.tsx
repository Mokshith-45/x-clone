// Defines the shared button primitive and its standard action variants.
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-full px-4 py-1.5 font-bold transition-colors disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white hover:bg-brand-hover",
        solid: "bg-text text-bg hover:opacity-90",
        outline: "border border-line hover:bg-surface",
        destructive: "bg-danger text-white hover:opacity-90",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof button> & { asChild?: boolean };

// Renders a shared button primitive with the project's visual variants.
export function Button({
  variant,
  className,
  asChild = false,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(button({ variant }), className)} {...props} />;
}
