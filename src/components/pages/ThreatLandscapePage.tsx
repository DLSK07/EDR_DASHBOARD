"use client";

import React, { useState } from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import ChartCard from "@/components/ui/ChartCard";
import EmptyState from "@/components/ui/EmptyState";
import {
  Treemap, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, Legend,
  ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, BarChart, Bar
} from "recharts";
import { ResponsiveHeatMap } from "@nivo/heatmap";
import { countBy, topN, getThreatWeeklyHeatmap } from "@/lib/analytics";
import { formatNumber } from "@/lib/utils";
import { ArrowUp, ArrowDown, Minus } from "lucide-react";

const COLORS = {
  purple: "#8B5CF6", emerald: "#10B981", cyan: "#06B6D4",
  amber: "#F59E0B", red: "#EF4444", pink: "#EC4899",
  indigo: "#6366F1", teal: "#14B8A6",
};
const PIE_COLORS = [COLORS.purple, COLORS.cyan, COLORS.emerald, COLORS.amber, COLORS.red, COLORS.pink, COLORS.indigo, COLORS.teal];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg px-3 py-2 text-xs shadow-xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
      <p className="font-medium mb-1" style={{ color: "var(--text-primary)" }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color || p.fill || p.stroke }}>{p.name}: {typeof p.value === 'number' ? formatNumber(p.value) : p.value}</p>
      ))}
    </div>
  );
};

const CustomTreemapContent = (props: any) => {
  const { x, y, width, height, name, fill } = props;
  const clipId = `clip-${x}-${y}`;

  // Estimate how many characters fit: (available width - 16px padding) / ~7.5px per char
  const maxChars = Math.floor((width - 16) / 7.5);
  const fontSize = width < 90 ? 11 : 13;
  const displayName =
    typeof name === "string" && maxChars > 2 && name.length > maxChars
      ? name.substring(0, maxChars - 1) + "\u2026"
      : name;

  const showLabel = width > 40 && height > 24 && maxChars > 2;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={y} width={width} height={height} />
        </clipPath>
      </defs>
      <rect
        x={x} y={y} width={width} height={height}
        style={{ fill, stroke: "var(--bg-app)", strokeWidth: 1 }}
      />
      {showLabel && (
        <text
          x={x + width / 2}
          y={y + height / 2}
          textAnchor="middle"
          dominantBaseline="central"
          clipPath={`url(#${clipId})`}
          style={{
            fill: "#FFFFFF",
            fontSize,
            fontWeight: 700,
            pointerEvents: "none",
            textShadow: "0 1px 3px rgba(0,0,0,0.6)",
          }}
        >
          {displayName}
        </text>
      )}
    </g>
  );
};

export default function ThreatLandscapePage() {
  const { scope, hasData } = useDashboard();
  const [sortKey, setSortKey] = useState<string>("m3");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  if (!hasData) return <EmptyState />;

  const allDetections = [...scope.m1.detections, ...scope.m2.detections, ...scope.m3.detections];

  // Treemap data
  const classificationCounts = countBy(scope.m3.detections, d => d.classification);
  const treemapData = Object.entries(classificationCounts).map(([name, size], i) => ({
    name, size, fill: PIE_COLORS[i % PIE_COLORS.length],
  }));

  // Radar chart data
  const allCategories = [...new Set(allDetections.map(d => d.classification).filter(Boolean))];
  const radarData = allCategories.map(cat => ({
    category: cat,
    [scope.m1.shortLabel]: scope.m1.detections.filter(d => d.classification === cat).length,
    [scope.m2.shortLabel]: scope.m2.detections.filter(d => d.classification === cat).length,
    [scope.m3.shortLabel]: scope.m3.detections.filter(d => d.classification === cat).length,
  }));

  // Bubble chart data
  const allThreats = [...new Set(allDetections.map(d => d.threatDetails).filter(Boolean))];
  const bubbleData = allThreats.map(threat => {
    const m2Count = scope.m2.detections.filter(d => d.threatDetails === threat).length;
    const m3Count = scope.m3.detections.filter(d => d.threatDetails === threat).length;
    const total = allDetections.filter(d => d.threatDetails === threat).length;
    const cls = allDetections.find(d => d.threatDetails === threat)?.classification || "";
    return { name: threat, m2: m2Count, m3: m3Count, total, classification: cls };
  }).filter(d => d.total > 0).sort((a, b) => b.total - a.total).slice(0, 15);

  // Top threats heatmap — sanitise all IDs and x-values to safe non-empty strings
  const heatmapResult = getThreatWeeklyHeatmap(allDetections, scope, 15);
  const heatmapData = heatmapResult.threats
    .map((threat, i) => {
      const safeId = typeof threat === "string" && threat.trim()
        ? (threat.length > 25 ? threat.substring(0, 25) + "\u2026" : threat)
        : `Threat ${i + 1}`;
      return {
        id: safeId,
        data: heatmapResult.weeks.map((week, j) => ({
          x: typeof week === "string" && week.trim() ? week : `W${j + 1}`,
          y: typeof heatmapResult.data[i]?.[j] === "number" ? (heatmapResult.data[i][j] ?? 0) : 0,
        })),
      };
    })
    .filter((row) => row.data.length > 0);

  // Top 10 threats table
  const threatsByMonth = allThreats.map(threat => {
    const m1 = scope.m1.detections.filter(d => d.threatDetails === threat).length;
    const m2 = scope.m2.detections.filter(d => d.threatDetails === threat).length;
    const m3 = scope.m3.detections.filter(d => d.threatDetails === threat).length;
    const cls = allDetections.find(d => d.threatDetails === threat)?.classification || "";
    const conf = allDetections.find(d => d.threatDetails === threat)?.confidenceLevel || "";
    const change = m2 > 0 ? ((m3 - m2) / m2 * 100) : m3 > 0 ? 100 : 0;
    return { name: threat, classification: cls, confidence: conf, m1, m2, m3, change };
  }).sort((a, b) => (b.m1 + b.m2 + b.m3) - (a.m1 + a.m2 + a.m3)).slice(0, 10);

  const sortedThreats = [...threatsByMonth].sort((a, b) => {
    const aVal = (a as any)[sortKey]; const bVal = (b as any)[sortKey];
    if (typeof aVal === "string") return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    return sortDir === "asc" ? aVal - bVal : bVal - aVal;
  });

  const handleSort = (key: string) => {
    if (sortKey === key) setSortDir(p => p === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  };

  // Failed vs Completed Actions
  const categories = [...new Set(allDetections.map(d => d.classification).filter(Boolean))];
  const actionsData = categories.map(cat => {
    const catDets = scope.m3.detections.filter(d => d.classification === cat);
    return {
      name: cat,
      Completed: catDets.filter(d => d.completedActions && d.completedActions !== "None").length,
      Failed: catDets.filter(d => d.failedActions && d.failedActions !== "").length,
    };
  });

  // Mitigated Preemptively
  const preemptive = scope.m3.detections.filter(d => d.mitigatedPreemptively === "Yes").length;
  const postDetection = scope.m3.detections.length - preemptive;
  const mitigationData = [
    { name: "Preemptive", value: preemptive },
    { name: "Post-Detection", value: postDetection },
  ];

  const classColorMap: Record<string, string> = {};
  allCategories.forEach((c, i) => { classColorMap[c] = PIE_COLORS[i % PIE_COLORS.length]; });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>Threat Landscape</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Threat categories, patterns, and evolution</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full box-border">
        {/* Treemap */}
        <ChartCard title="Threat Categories" subtitle={`${scope.m3.shortLabel} — sized by detection count`}>
          <div style={{ width: "100%", overflow: "hidden", height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <Treemap data={treemapData} dataKey="size" aspectRatio={4 / 3}
                content={<CustomTreemapContent />}
              />
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Radar */}
        <ChartCard title="Threat Category Spread" subtitle="3-month comparison">
          <div style={{ width: "100%", overflow: "hidden", height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="var(--border-subtle)" />
                <PolarAngleAxis dataKey="category" tick={{ fill: "var(--text-secondary)", fontSize: 10 }} />
                <PolarRadiusAxis tick={{ fill: "var(--text-secondary)", fontSize: 9 }} />
                <Radar name={scope.m1.shortLabel} dataKey={scope.m1.shortLabel} stroke={COLORS.purple} fill={COLORS.purple} fillOpacity={0.3} dot={{ r: 4 }} />
                <Radar name={scope.m2.shortLabel} dataKey={scope.m2.shortLabel} stroke={COLORS.cyan} fill={COLORS.cyan} fillOpacity={0.3} dot={{ r: 4 }} />
                <Radar name={scope.m3.shortLabel} dataKey={scope.m3.shortLabel} stroke={COLORS.emerald} fill={COLORS.emerald} fillOpacity={0.3} dot={{ r: 4 }} />
                <Legend wrapperStyle={{ fontSize: 11, color: "var(--text-secondary)" }} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Bubble chart */}
      <ChartCard title="Threat Frequency Comparison" subtitle="M2 vs M3 — bubble size = total occurrences">
        <div style={{ width: "100%", overflow: "hidden", height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis type="number" dataKey="m2" name={`${scope.m2.shortLabel} Count`} tick={{ fill: "var(--text-secondary)", fontSize: 11 }} label={{ value: scope.m2.shortLabel, position: "bottom", fill: "var(--text-secondary)", fontSize: 11 }} />
              <YAxis type="number" dataKey="m3" name={`${scope.m3.shortLabel} Count`} tick={{ fill: "var(--text-secondary)", fontSize: 11 }} label={{ value: scope.m3.shortLabel, angle: -90, position: "left", fill: "var(--text-secondary)", fontSize: 11 }} />
              <ZAxis type="number" dataKey="total" range={[50, 400]} />
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="rounded-lg px-3 py-2 text-xs shadow-xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
                    <p className="font-medium" style={{ color: "var(--text-primary)" }}>{d.name}</p>
                    <p style={{ color: "var(--text-secondary)" }}>{scope.m2.shortLabel}: {d.m2} | {scope.m3.shortLabel}: {d.m3} | Total: {d.total}</p>
                  </div>
                );
              }} />
              <Scatter data={bubbleData} fill={COLORS.purple}>
                {bubbleData.map((d, i) => (
                  <Cell key={i} fill={classColorMap[d.classification] || COLORS.purple} fillOpacity={0.7} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Weekly threat heatmap */}
      <ChartCard title="Top Detection Threats — Weekly Breakdown" subtitle="12-week heatmap across M1–M3">
        <div style={{ width: "100%", overflowX: "auto", paddingBottom: "8px" }}>
          <div style={{ minWidth: "800px", height: Math.max(300, heatmapData.length * 28 + 60) }}>
            {heatmapData.length > 0 ? (
              <ResponsiveHeatMap
                data={heatmapData}
                margin={{ top: 40, right: 30, bottom: 10, left: 160 }}
                axisTop={{
                  tickSize: 0,
                  tickPadding: 5,
                  tickRotation: -45,
                  format: (v) => {
                    const s = typeof v === "string" ? v : String(v ?? "");
                    return s.replace(/^\d{4}-/, "");
                  },
                }}
                axisBottom={null}
                axisLeft={{ tickSize: 0, tickPadding: 5 }}
                colors={{ type: "sequential", colors: ["#2B2F42", "#9B68FA"] }}
                emptyColor="#1A1D27"
                borderRadius={2}
                borderWidth={1}
                borderColor="#080A11"
                theme={{
                  text: { fill: "#8B949E", fontSize: 10 },
                  tooltip: { container: { background: "#161925", color: "#FFFFFF", fontSize: 12, borderRadius: 8 } },
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-sm" style={{ color: "var(--text-muted)" }}>No data</div>
            )}
          </div>
        </div>
      </ChartCard>

      {/* Top 10 threats table */}
      <ChartCard title="Top 10 Threats">
        <div className="overflow-auto">
          <table className="data-table" style={{ tableLayout: "fixed", width: "100%" }}>
            <thead className="bg-[var(--bg-elevated)]">
              <tr>
                {[
                  { key: "name", label: "Threat Name" }, { key: "classification", label: "Classification" },
                  { key: "confidence", label: "Confidence" },
                  { key: "m1", label: scope.m1.shortLabel }, { key: "m2", label: scope.m2.shortLabel },
                  { key: "m3", label: scope.m3.shortLabel }, { key: "change", label: "Trend" },
                ].map(col => (
                  <th key={col.key} onClick={() => handleSort(col.key)} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {col.label} {sortKey === col.key ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedThreats.map((row, idx) => {
                const BADGES: Record<string, { bg: string, text: string, border: string }> = {
                  Malware: { bg: "#1A1A2E", text: "#7C83FF", border: "#3D3D8C" },
                  Trojan:  { bg: "#1A0D2E", text: "#A855F7", border: "#6B21A8" },
                  PUA:     { bg: "#0D2218", text: "#00E57A", border: "#00704A" },
                  Exploit: { bg: "#2E1A0D", text: "#FF9900", border: "#8C4A00" }
                };
                const badge = BADGES[row.classification] || { bg: "var(--bg-elevated)", text: "var(--text-secondary)", border: "var(--border-subtle)" };

                return (
                <tr key={row.name}>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} className="font-medium text-xs">{row.name}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <span className="status-badge" style={{ background: badge.bg, color: badge.text, border: `1px solid ${badge.border}` }}>
                      {row.classification}
                    </span>
                  </td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} className="text-xs">{row.confidence}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.m1}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.m2}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} className="font-semibold">{row.m3}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <span className={`inline-flex items-center gap-1 text-[12px] font-bold ${row.change > 0 ? "text-[var(--success)]" : row.change < 0 ? "text-[var(--danger)]" : "text-slate-400"}`}>
                      {row.change > 0 ? <ArrowUp size={10} /> : row.change < 0 ? <ArrowDown size={10} /> : <Minus size={10} />}
                      {Math.abs(row.change).toFixed(0)}%
                    </span>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {/* Bottom charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full box-border">
        <ChartCard title="Failed vs Completed Actions" subtitle={scope.m3.shortLabel}>
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={actionsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: "#8B949E", fontSize: 10 }} />
                <YAxis tick={{ fill: "#8B949E", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Completed" fill={COLORS.emerald} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Failed" fill={COLORS.red} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Mitigated Preemptively vs Post-Detection" subtitle={scope.m3.shortLabel}>
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={mitigationData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value"
                  label={({ name, percent }: any) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                  <Cell fill={COLORS.emerald} /><Cell fill={COLORS.amber} />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
