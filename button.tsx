"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

type Variant = "default" | "secondary" | "ghost" | "danger";

export function Button({
  className,
  variant = "default",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const base =
    "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed";
  const variants: Record<Variant, string> = {
    default: "bg-zinc-900 text-white hover:bg-zinc-800",
    secondary:
      "bg-white text-zinc-900 border border-zinc-200 hover:bg-zinc-50",
    ghost: "bg-transparent hover:bg-zinc-100 text-zinc-900",
    danger: "bg-red-600 text-white hover:bg-red-500",
  };

  return (
    <button className={cn(base, variants[variant], className)} {...props} />
  );
}
