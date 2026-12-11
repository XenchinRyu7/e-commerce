import React from "react";

type Variant = "primary" | "outline" | "danger" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  compact?: boolean;
}

const variants: Record<Variant, string> = {
  primary: "bg-[#111827] text-white hover:bg-[#1F2937] active:bg-black shadow-[0_1px_2px_rgba(16,24,40,0.08)]",
  outline: "border border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F9FAFB] hover:border-[#98A2B3]",
  danger: "border border-[#FDA29B] bg-[#FEF3F2] text-[#B42318] hover:bg-[#FEE4E2]",
  ghost: "text-[#475467] hover:bg-[#F2F4F7] hover:text-[#101828]",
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
        compact ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm"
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
  return (
    <div className={`rounded-lg border border-[#E4E7EC] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03)] ${className}`}>
      {children}
    </div>
  );
}

export function StatusTag({
  children,
  tone = "slate",
}: {
  children: React.ReactNode;
  tone?: "slate" | "blue" | "amber" | "red";
}) {
  const styles = {
    slate: "bg-[#F2F4F7] text-[#344054] ring-1 ring-inset ring-[#E4E7EC]",
    blue: "bg-[#EFF8FF] text-[#175CD3] ring-1 ring-inset ring-[#B2DDFF]",
    amber: "bg-[#FFFAEB] text-[#B54708] ring-1 ring-inset ring-[#FEDF89]",
    red: "bg-[#FEF3F2] text-[#B42318] ring-1 ring-inset ring-[#FECDCA]",
  };
  return (
    <span className={`inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[11px] font-medium ${styles[tone]}`}>
      {children}
    </span>
  );
}

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`flex h-9 w-full rounded-md border border-[#D0D5DD] bg-white px-3 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#101828] focus:outline-none disabled:bg-[#F2F4F7] ${className}`}
      {...props}
    />
  );
}
