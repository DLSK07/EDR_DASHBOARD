import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

export function formatPercent(n: number, decimals = 1): string {
  return `${n.toFixed(decimals)}%`;
}

export function getChangeIndicator(change: number): { arrow: string; color: string } {
  if (change > 0) return { arrow: "↑", color: "text-red-400" };
  if (change < 0) return { arrow: "↓", color: "text-emerald-400" };
  return { arrow: "→", color: "text-slate-400" };
}
