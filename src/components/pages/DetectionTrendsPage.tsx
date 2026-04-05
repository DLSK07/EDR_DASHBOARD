"use client";

import React, { useState } from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import ChartCard from "@/components/ui/ChartCard";
import EmptyState from "@/components/ui/EmptyState";
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis,
  Tooltip, Legend, ResponsiveContainer, CartesianGrid, Cell
} from "recharts";
import { countBy, topN, getDetectionsByDayOfMonth, getCumulativeDetections, getMoMComparison } from "@/lib/analytics";
import { formatNumber } from "@/lib/utils";
import { ArrowUp, ArrowDown, Minus } from "lucide-react";

const COLORS = {
  purple: "#8B5CF6", emerald: "#10B981", cyan: "#06B6D4",
  amber: "#F59E0B", red: "#EF4444", pink: "#EC4899",
  slate: "#64748B", indigo: "#6366F1",
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg px-3 py-2 text-xs shadow-xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
      <p className="font-medium mb-1" style={{ color: "var(--text-primary)" }}>Day {label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color || p.stroke }}>{p.name}: {formatNumber(p.value)}</p>
      ))}
    </div>
  );
};

export default function DetectionTrendsPage() {
  const { scope, hasData } = useDashboard();
  const [sortKey, setSortKey] = useState<string>("m3");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  if (!hasData) return <EmptyState />;

  // MoM area chart data
  const m1Daily = getDetectionsByDayOfMonth(scope.m1.detections);
  const m2Daily = getDetectionsByDayOfMonth(scope.m2.detections);
  const m3Daily = getDetectionsByDayOfMonth(scope.m3.detections);

  const areaData = Array.from({ length: 31 }, (_, i) => ({
    day: i + 1,
    [scope.m1.shortLabel]: m1Daily[i]?.count || 0,
    [scope.m2.shortLabel]: m2Daily[i]?.count || 0,
    [scope.m3.shortLabel]: m3Daily[i]?.count || 0,
  }));

  // Cumulative
  const m1Cum = getCumulativeDetections(scope.m1.detections);
  const m2Cum = getCumulativeDetections(scope.m2.detections);
  const m3Cum = getCumulativeDetections(scope.m3.detections);
  const cumulativeData = Array.from({ length: 31 }, (_, i) => ({
    day: i + 1,
    [scope.m1.shortLabel]: m1Cum[i]?.count || 0,
    [scope.m2.shortLabel]: m2Cum[i]?.count || 0,
    [scope.m3.shortLabel]: m3Cum[i]?.count || 0,
  }));

  // MoM comparison table
  const momData = getMoMComparison(scope);
  const sortedMom = [...momData].sort((a, b) => {
    const aVal = sortKey === "category" ? a.category : sortKey === "m1" ? a.m1 : sortKey === "m2" ? a.m2 : sortKey === "m3" ? a.m3 : a.change;
    const bVal = sortKey === "category" ? b.category : sortKey === "m1" ? b.m1 : sortKey === "m2" ? b.m2 : sortKey === "m3" ? b.m3 : b.change;
    if (typeof aVal === "string" && typeof bVal === "string") return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    return sortDir === "asc" ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });

  const handleSort = (key: string) => {
    if (sortKey === key) setSortDir(prev => prev === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  };

  // Incident status per month
  const incidentStatuses = ["Resolved", "Open", "In Progress", "Unresolved"];
  const incidentData = [scope.m1, scope.m2, scope.m3].map(m => {
    const counts = countBy(m.detections, d => d.incidentStatus);
    return { month: m.shortLabel, ...Object.fromEntries(incidentStatuses.map(s => [s, counts[s] || 0])) };
  });

  // Initiated By breakdown
  const initiators = ["System", "User", "Automated", "Policy"];
  const initiatedData = initiators.map(init => ({
    name: init,
    [scope.m1.shortLabel]: scope.m1.detections.filter(d => d.initiatedBy === init).length,
    [scope.m2.shortLabel]: scope.m2.detections.filter(d => d.initiatedBy === init).length,
    [scope.m3.shortLabel]: scope.m3.detections.filter(d => d.initiatedBy === init).length,
  }));

  // Confidence trend
  const confidenceLevels = ["Critical", "High", "Medium", "Low"];
  const confidenceColors: Record<string, string> = { Critical: COLORS.red, High: COLORS.amber, Medium: COLORS.cyan, Low: COLORS.emerald };
  const confidenceTrend = [scope.m1, scope.m2, scope.m3].map(m => {
    const counts = countBy(m.detections, d => d.confidenceLevel);
    return { month: m.shortLabel, ...Object.fromEntries(confidenceLevels.map(l => [l, counts[l] || 0])) };
  });

  // Waterfall
  const waterfallData = [
    { name: scope.m1.shortLabel, value: scope.m1.detections.length, fill: COLORS.purple },
    { name: `${scope.m1.shortLabel}→${scope.m2.shortLabel}`, value: scope.m2.detections.length - scope.m1.detections.length, fill: scope.m2.detections.length >= scope.m1.detections.length ? COLORS.red : COLORS.emerald },
    { name: scope.m2.shortLabel, value: scope.m2.detections.length, fill: COLORS.cyan },
    { name: `${scope.m2.shortLabel}→${scope.m3.shortLabel}`, value: scope.m3.detections.length - scope.m2.detections.length, fill: scope.m3.detections.length >= scope.m2.detections.length ? COLORS.red : COLORS.emerald },
    { name: scope.m3.shortLabel, value: scope.m3.detections.length, fill: COLORS.emerald },
  ];

  // Monthly highlights
  const getHighlights = (m: typeof scope.m1) => {
    const threats = countBy(m.detections, d => d.threatDetails);
    const topThreat = topN(threats, 1)[0];
    const endpoints = countBy(m.detections, d => d.endpoints);
    const topEndpoint = topN(endpoints, 1)[0];
    const classifications = countBy(m.detections, d => d.classification);
    const topClass = topN(classifications, 1)[0];
    return { total: m.detections.length, topThreat, topEndpoint, topClass };
  };

  const incidentColors: Record<string, string> = {
    Resolved: COLORS.emerald, Open: COLORS.red, "In Progress": COLORS.amber, Unresolved: COLORS.slate,
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>Detection Trends</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Month-over-month detection analysis</p>
      </div>

      {/* Main area chart */}
      <ChartCard title="Month-over-Month Comparison" subtitle="Daily detection counts across 3 months">
        <div style={{ width: "100%", overflow: "hidden", height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={areaData}>
              <defs>
                <linearGradient id="gradM1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={COLORS.purple} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={COLORS.purple} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradM2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={COLORS.cyan} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={COLORS.cyan} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradM3" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={COLORS.emerald} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={COLORS.emerald} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis dataKey="day" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
              <YAxis tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: "var(--text-secondary)" }} />
              <Area type="monotone" dataKey={scope.m1.shortLabel} stroke={COLORS.purple} fill="url(#gradM1)" strokeWidth={2} dot={{ r: 4, stroke: "#FFFFFF", strokeWidth: 2, fill: COLORS.purple }} />
              <Area type="monotone" dataKey={scope.m2.shortLabel} stroke={COLORS.cyan} fill="url(#gradM2)" strokeWidth={2} dot={{ r: 4, stroke: "#FFFFFF", strokeWidth: 2, fill: COLORS.cyan }} />
              <Area type="monotone" dataKey={scope.m3.shortLabel} stroke={COLORS.emerald} fill="url(#gradM3)" strokeWidth={2} dot={{ r: 4, stroke: "#FFFFFF", strokeWidth: 2, fill: COLORS.emerald }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full box-border">
        {/* Cumulative */}
        <ChartCard title="Cumulative Detection Growth">
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cumulativeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="day" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                <YAxis tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--text-secondary)" }} />
                <Line type="monotone" dataKey={scope.m1.shortLabel} stroke={COLORS.purple} strokeWidth={2} dot={false} style={{ filter: `drop-shadow(0 0 4px ${COLORS.purple})` }} />
                <Line type="monotone" dataKey={scope.m2.shortLabel} stroke={COLORS.cyan} strokeWidth={2} dot={false} style={{ filter: `drop-shadow(0 0 4px ${COLORS.cyan})` }} />
                <Line type="monotone" dataKey={scope.m3.shortLabel} stroke={COLORS.emerald} strokeWidth={2} dot={false} style={{ filter: `drop-shadow(0 0 4px ${COLORS.emerald})` }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Waterfall */}
        <ChartCard title="Detection Delta (Waterfall)">
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterfallData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" tick={{ fill: "var(--text-secondary)", fontSize: 10 }} />
                <YAxis tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {waterfallData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* MoM Table */}
      <ChartCard title="Month-over-Month Threat Category Comparison">
        <div className="overflow-auto">
          <table className="data-table">
            <thead>
              <tr>
                {[
                  { key: "category", label: "Threat Category" },
                  { key: "m1", label: scope.m1.shortLabel },
                  { key: "m2", label: scope.m2.shortLabel },
                  { key: "m3", label: scope.m3.shortLabel },
                  { key: "change", label: "M2→M3 Change" },
                ].map(col => (
                  <th key={col.key} onClick={() => handleSort(col.key)}>
                    {col.label} {sortKey === col.key ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedMom.map(row => (
                <tr key={row.category}>
                  <td className="font-medium">{row.category}</td>
                  <td>{formatNumber(row.m1)}</td>
                  <td>{formatNumber(row.m2)}</td>
                  <td className="font-semibold">{formatNumber(row.m3)}</td>
                  <td>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      row.change > 0 ? "bg-red-500/10 text-red-400" :
                      row.change < 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-500/10 text-slate-400"
                    }`}>
                      {row.change > 0 ? <ArrowUp size={10} /> : row.change < 0 ? <ArrowDown size={10} /> : <Minus size={10} />}
                      {Math.abs(row.change).toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {/* Monthly Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full box-border">
        {[scope.m1, scope.m2, scope.m3].map((m, i) => {
          const h = getHighlights(m);
          return (
            <div key={m.label} className="glass-card" style={{ minWidth: 0, overflow: "hidden", padding: "20px" }}>
              <h3 className="text-[14px] font-bold mb-4" style={{ color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.label}</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minWidth: 0 }}>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flexShrink: 1 }}>Total Detections</span>
                  <span style={{ fontSize: "14px", fontWeight: "bold", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginLeft: "8px", flexShrink: 0 }}>{formatNumber(h.total)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minWidth: 0 }}>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flexShrink: 1 }}>Top Threat</span>
                  <span style={{ fontSize: "12px", fontWeight: 600, color: "#FFFFFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginLeft: "8px", flexShrink: 0, maxWidth: "60%" }}>{h.topThreat?.name || "—"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minWidth: 0 }}>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flexShrink: 1 }}>Most Affected</span>
                  <span style={{ fontSize: "12px", color: "var(--color-accent)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginLeft: "8px", flexShrink: 0, maxWidth: "60%" }}>{h.topEndpoint?.name || "—"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minWidth: 0 }}>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flexShrink: 1 }}>Top Classification</span>
                  <span style={{ fontSize: "11px", color: h.topClass?.name === "Malware" ? "#FF4C4C" : "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginLeft: "8px", flexShrink: 0 }}>{h.topClass?.name || "—"}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full box-border">
        {/* Incident Status */}
        <ChartCard title="Incident Status per Month">
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incidentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="month" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                <YAxis tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {incidentStatuses.map(status => (
                  <Bar key={status} dataKey={status} stackId="a" fill={incidentColors[status]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Initiated By */}
        <ChartCard title="Initiated By Breakdown">
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={initiatedData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                <YAxis tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey={scope.m1.shortLabel} fill={COLORS.purple} />
                <Bar dataKey={scope.m2.shortLabel} fill={COLORS.cyan} />
                <Bar dataKey={scope.m3.shortLabel} fill={COLORS.emerald} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Confidence Trend */}
        <ChartCard title="Detection Confidence Trend" className="lg:col-span-2">
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={confidenceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="month" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                <YAxis tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {confidenceLevels.map(level => (
                  <Line key={level} type="monotone" dataKey={level} stroke={confidenceColors[level]} strokeWidth={2} dot={{ r: 4 }} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
