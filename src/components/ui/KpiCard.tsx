"use client";

import React from "react";
import { AreaChart, Area, ResponsiveContainer } from "recharts";
import { formatNumber } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface KpiCardProps {
  title: string;
  value: number;
  previousValue?: number;
  sparklineData?: { value: number }[];
  suffix?: string;
  color?: string;
  icon?: React.ReactNode;
}

export default function KpiCard({
  title, value, previousValue, sparklineData, suffix = "", color = "var(--color-accent)", icon
}: KpiCardProps) {
  const change = previousValue !== undefined && previousValue > 0
    ? ((value - previousValue) / previousValue * 100)
    : 0;
  const isPositive = change > 0;
  const isNegative = change < 0;

  // Specific value colors mapped from prompt string matches
  let finalValueColor = "var(--text-primary)";
  const tLower = title.toLowerCase();
  if (tLower.includes("active threat")) finalValueColor = "var(--danger)";
  if (tLower.includes("coverage")) finalValueColor = "var(--color-accent)";
  if (tLower.includes("unprotected") || tLower.includes("unresolved")) finalValueColor = "var(--warning)";

  return (
    <div className="kpi-card glass-card relative overflow-hidden" 
         style={{ 
           flex: "1 1 0",
           minWidth: "140px",
           padding: "var(--kpi-padding)",
           boxSizing: "border-box"
         }}>
      <div className="flex items-start justify-between mb-3">
        <span style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--text-secondary)", letterSpacing: "0.07em", fontWeight: 600 }}>
          {title}
        </span>
        {icon && <div style={{ color: "var(--text-muted)" }}>{icon}</div>}
      </div>

      <div className="flex items-end justify-between">
        <div>
          <div style={{ fontSize: "32px", fontWeight: 700, color: finalValueColor, lineHeight: 1 }}>
            {formatNumber(value)}{suffix}
          </div>
          {previousValue !== undefined && (
            <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "8px" }}>
              {isPositive ? (
                <TrendingUp size={11} style={{ color: "var(--success)" }} />
              ) : isNegative ? (
                <TrendingDown size={11} style={{ color: "var(--danger)" }} />
              ) : (
                <Minus size={11} style={{ color: "var(--text-muted)" }} />
              )}
              <span style={{ fontSize: "11px", color: isPositive ? "var(--success)" : isNegative ? "var(--danger)" : "var(--text-muted)" }}>
                {isPositive ? "↑" : isNegative ? "↓" : ""}{Math.abs(change).toFixed(1)}%
              </span>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>vs prev</span>
            </div>
          )}
        </div>

        {sparklineData && sparklineData.length > 0 && (
          <div className="w-20 h-10">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparklineData}>
                <defs>
                  <linearGradient id={`spark-${title}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={color}
                  strokeWidth={1.5}
                  fill={`url(#spark-${title})`}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
