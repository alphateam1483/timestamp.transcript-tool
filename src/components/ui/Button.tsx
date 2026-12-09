"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
export type ButtonSize = "xs" | "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconOnly?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-ink hover:bg-accent-hover shadow-sm font-semibold border border-transparent",
  secondary:
    "bg-elevated text-ink hover:bg-hover border border-line hover:border-line-strong font-medium",
  outline:
    "bg-transparent text-ink hover:bg-elevated border border-line-strong font-medium",
  ghost:
    "bg-transparent text-ink-muted hover:text-ink hover:bg-elevated border border-transparent font-medium",
  danger:
    "bg-err-soft text-err hover:bg-err/20 border border-err/30 font-medium",
};

const sizeClasses: Record<ButtonSize, string> = {
  xs: "h-7 px-2.5 text-xs rounded-lg gap-1.5",
  sm: "h-8 px-3 text-xs sm:text-sm rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-xl gap-2",
  lg: "h-12 px-5 text-sm sm:text-base rounded-xl gap-2",
};

const iconOnlySizes: Record<ButtonSize, string> = {
  xs: "h-7 w-7 p-0 rounded-lg",
  sm: "h-8 w-8 p-0 rounded-lg",
  md: "h-10 w-10 p-0 rounded-xl",
  lg: "h-12 w-12 p-0 rounded-xl",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "secondary",
      size = "md",
      loading = false,
      iconOnly = false,
      disabled,
      className = "",
      type = "button",
      children,
      ...rest
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={`inline-flex items-center justify-center whitespace-nowrap transition-[background-color,border-color,color,transform,box-shadow] duration-200 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.98] ${
          variantClasses[variant]
        } ${iconOnly ? iconOnlySizes[size] : sizeClasses[size]} ${className}`}
        {...rest}
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
