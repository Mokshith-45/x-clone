// Defines the shared button primitive and its standard action variants.
import { cva, type VariantProps } from "class-variance-authority";
const button = cva(
  "rounded-full px-4 py-1.5 font-bold transition-colors disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white",
        solid: "bg-text text-bg",
        outline: "border border-line hover:bg-surface",
        destructive: "bg-red-600 text-white hover:bg-red-700",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);
// Renders a shared button primitive with the project's visual variants.
export function Button({
  variant,
  className,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof button>) {
  return <button className={button({ variant, className })} {...props} />;
}
