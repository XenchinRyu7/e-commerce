import React from "react";

type ButtonVariant = "primary" | "outline" | "secondary" | "destructive" | "ghost";
type ButtonSize = "default" | "sm" | "icon";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-[#00AA5B] text-white hover:bg-[#00924E] active:bg-[#007D42] shadow-[0_1px_2px_rgba(0,0,0,0.06)]",
  outline: "border border-[#D0D5DD] bg-white text-[#1F2937] hover:bg-[#F9FAFB] hover:border-[#98A2B3] active:bg-[#F3F4F6]",
  secondary: "bg-[#F2F4F7] text-[#111827] hover:bg-[#E4E7EC]",
  destructive: "bg-[#DC2626] text-white hover:bg-[#B91C1C]",
  ghost: "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]",
};

const sizeClasses: Record<ButtonSize, string> = {
  default: "h-10 px-4 text-sm",
  sm: "h-8.5 px-3 text-xs",
  icon: "h-9 w-9",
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
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-all duration-150 disabled:opacity-45 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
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
    <div className={`rounded-xl border border-[#E5E7EB] bg-white text-[#111827] shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${className}`}>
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
    neutral: "bg-[#F2F4F7] text-[#344054]",
    success: "bg-[#EBFBF3] text-[#008A48]",
    warning: "bg-[#FEF3C7] text-[#B45309]",
    destructive: "bg-[#FEE2E2] text-[#B91C1C]",
  };
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold tracking-tight ${styles[variant]}`}>
      {children}
    </span>
  );
}

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`flex h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#98A2B3] transition-colors focus:border-[#00AA5B] focus:outline-none disabled:bg-[#F3F4F6] disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}
