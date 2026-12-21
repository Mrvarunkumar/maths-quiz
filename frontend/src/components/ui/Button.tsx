import { forwardRef, type ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "ghost" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  full?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-gradient-to-r from-violet to-violet-light text-white hover:brightness-110",
  ghost: "border border-white/10 text-white hover:border-cyan/60",
  danger: "bg-red-500/90 text-white hover:bg-red-500",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", full = false, className = "", disabled, children, ...rest }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-body text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          VARIANT_CLASSES[variant]
        } ${full ? "w-full" : ""} ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
