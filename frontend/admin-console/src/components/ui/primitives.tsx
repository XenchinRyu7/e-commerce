import React from "react";
import type { Tone } from "../../utils/labels";

type Variant = "primary" | "outline" | "danger" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  compact?: boolean;
}

const variants: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-[#26262d]",
  outline: "border border-line-strong bg-surface text-ink-2 hover:bg-subtle hover:text-ink",
  danger: "border border-line-strong bg-surface text-danger hover:border-[#f0b4b0] hover:bg-[#fdf3f2]",
  ghost: "text-muted hover:bg-subtle hover:text-ink",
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
      className={`inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-40 ${
        compact ? "h-7 px-2.5 text-[12px]" : "h-8 px-3 text-[13px]"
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
  return <div className={`rounded-lg border border-line bg-surface ${className}`}>{children}</div>;
}

const LEGACY_TONE: Record<string, Tone> = {
  slate: "neutral",
  blue: "info",
  amber: "warn",
  red: "danger",
  green: "ok",
};

const DOT: Record<Tone, string> = {
  neutral: "bg-faint",
  info: "bg-info",
  warn: "bg-warn",
  danger: "bg-danger",
  ok: "bg-ok",
};

const TEXT: Record<Tone, string> = {
  neutral: "text-muted",
  info: "text-ink-2",
  warn: "text-warn",
  danger: "text-danger",
  ok: "text-ok",
};

/** Dot + label status indicator. Accepts semantic tones or legacy color names. */
export function StatusTag({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: Tone | "slate" | "blue" | "amber" | "red" | "green";
}) {
  const t: Tone = (LEGACY_TONE[tone] as Tone | undefined) ?? (tone as Tone);
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap ${TEXT[t]}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT[t]}`} />
      {children}
    </span>
  );
}

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`flex h-8 w-full rounded-md border border-line-strong bg-surface px-2.5 text-[13px] text-ink placeholder:text-faint transition-colors focus:border-ink focus:outline-none disabled:bg-subtle disabled:text-muted ${className}`}
      {...props}
    />
  );
}

export function Select({ className = "", children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`h-8 rounded-md border border-line-strong bg-surface px-2 text-[13px] text-ink focus:border-ink focus:outline-none ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[12px] font-medium text-ink-2">
        {label}
      </label>
      {children}
    </div>
  );
}
