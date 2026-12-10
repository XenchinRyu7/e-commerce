import React from "react";

type Variant = "primary" | "outline" | "danger" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  compact?: boolean;
}

const variants: Record<Variant, string> = {
  primary: "bg-slate-900 text-white hover:bg-slate-800 active:bg-slate-950",
  outline: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 active:bg-slate-200",
  danger: "border border-red-300 bg-red-50 text-red-800 hover:bg-red-100 active:bg-red-200",
  ghost: "text-slate-700 hover:bg-slate-100 hover:text-slate-950",
};

export function Button({
  variant = "primary",
  compact = false,
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:opacity-45 ${
        compact ? "min-h-11 sm:min-h-8 px-2.5 py-1 text-xs" : "min-h-11 sm:min-h-9 px-3.5 py-1.5 text-sm"
      } ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`rounded-md border border-slate-200 bg-white ${className}`}>{children}</div>;
}

export function StatusTag({
  children,
  tone = "slate",
}: {
  children: React.ReactNode;
  tone?: "slate" | "blue" | "amber" | "red";
}) {
  const styles = {
    slate: "border-slate-300 bg-slate-100 text-slate-700",
    blue: "border-blue-300 bg-blue-50 text-blue-800",
    amber: "border-amber-300 bg-amber-50 text-amber-800",
    red: "border-red-300 bg-red-50 text-red-800",
  };
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium ${styles[tone]}`}>
      {children}
    </span>
  );
}

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`flex min-h-11 sm:min-h-9 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-500 disabled:bg-slate-100 ${className}`}
      {...props}
    />
  );
}
