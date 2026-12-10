import React from "react";

type ButtonVariant = "primary" | "outline" | "secondary" | "destructive" | "ghost";
type ButtonSize = "default" | "sm" | "icon";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-emerald-700 text-white hover:bg-emerald-800 active:bg-emerald-900",
  outline: "border border-stone-300 bg-white text-stone-800 hover:bg-stone-100 active:bg-stone-200",
  secondary: "bg-stone-200 text-stone-900 hover:bg-stone-300 active:bg-stone-400/50",
  destructive: "bg-red-700 text-white hover:bg-red-800 active:bg-red-900",
  ghost: "text-stone-700 hover:bg-stone-100 hover:text-stone-950 active:bg-stone-200",
};

const sizeClasses: Record<ButtonSize, string> = {
  default: "min-h-11 sm:min-h-10 px-4 py-2 text-sm",
  sm: "min-h-11 sm:min-h-9 px-3.5 py-1.5 text-xs",
  icon: "h-11 w-11 sm:h-9 sm:w-9",
};

export function Button({
  variant = "primary",
  size = "default",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    />
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-stone-200 bg-white text-stone-900 ${className}`}>
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = "neutral",
}: {
  children: React.ReactNode;
  variant?: "neutral" | "success" | "warning" | "destructive";
}) {
  const styles = {
    neutral: "border border-stone-300 bg-stone-100 text-stone-700",
    success: "border border-emerald-300 bg-emerald-50 text-emerald-800",
    warning: "border border-amber-300 bg-amber-50 text-amber-800",
    destructive: "border border-red-300 bg-red-50 text-red-800",
  };
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${styles[variant]}`}>
      {children}
    </span>
  );
}

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`flex min-h-11 sm:min-h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-500 disabled:bg-stone-100 disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}
