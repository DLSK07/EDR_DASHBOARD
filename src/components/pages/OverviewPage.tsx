"use client";

import React from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import ChartCard from "@/components/ui/ChartCard";
import KpiCard from "@/components/ui/KpiCard";
import EmptyState from "@/components/ui/EmptyState";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer, CartesianGrid, AreaChart, Area
} from "recharts";
import { ResponsiveHeatMap } from "@nivo/heatmap";
import { ResponsiveSankey } from "@nivo/sankey";
import { Shield, AlertTriangle, Monitor, Percent, AlertCircle, MapPin, Lightbulb } from "lucide-react";
import {
  countBy, topN, getDetectionsByDay, generateInsightText,
  getTotalDetections, getActiveThreats, getUnresolvedIncidents,
  getAgentCoverage, getDistinctSites
} from "@/lib/analytics";
import { formatNumber } from "@/lib/utils";
import { eachDayOfInterval, format, getDay } from "date-fns";

const COLORS = {
  purple: "#8B5CF6", emerald: "#10B981", cyan: "#06B6D4",
  amber: "#F59E0B", red: "#EF4444", pink: "#EC4899",
  indigo: "#6366F1", teal: "#14B8A6",
};

const CONFIDENCE_COLORS: Record<string, string> = {
  Critical: COLORS.red, High: COLORS.amber, Medium: COLORS.cyan,
  Low: COLORS.emerald, Suspicious: COLORS.purple,
};

const PIE_COLORS = [COLORS.purple, COLORS.cyan, COLORS.emerald, COLORS.amber, COLORS.red, COLORS.pink, COLORS.indigo, COLORS.teal];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg px-3 py-2 text-xs shadow-xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
      <p className="font-medium mb-1" style={{ color: "var(--text-primary)" }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color || p.fill }}>
          {p.name}: {formatNumber(p.value)}
        </p>
      ))}
    </div>
  );
};

export default function OverviewPage() {
  const { scope, csv3Data, csv4Data, hasData } = useDashboard();

  if (!hasData) return <EmptyState />;

  const m1Count = getTotalDetections(scope.m1);
  const m2Count = getTotalDetections(scope.m2);
  const m3Count = getTotalDetections(scope.m3);
  const activeThreatCount = getActiveThreats(scope.m3);
  const endpointsProtected = csv4Data.length;
  const coverage = getAgentCoverage(csv3Data, csv4Data);
  const unresolvedCount = getUnresolvedIncidents(scope.m3);
  const sitesMonitored = getDistinctSites(csv4Data);

  // Classification distribution (M3)
  const classificationCounts = countBy(scope.m3.detections, d => d.classification);
  const classificationData = Object.entries(classificationCounts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Analyst Verdict distribution (M3)
  const verdictCounts = countBy(scope.m3.detections, d => d.analystVerdict);
  const verdictData = Object.entries(verdictCounts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Confidence levels stacked bar
  const confidenceData = [scope.m1, scope.m2, scope.m3].map(m => {
    const counts = countBy(m.detections, d => d.confidenceLevel);
    return {
      month: m.shortLabel,
      Critical: counts["Critical"] || 0,
      High: counts["High"] || 0,
      Medium: counts["Medium"] || 0,
      Low: counts["Low"] || 0,
      Suspicious: counts["Suspicious"] || 0,
    };
  });

  // Top 5 detecting engines (M3)
  const engineCounts = countBy(scope.m3.detections, d => d.detectingEngine);
  const topEngines = topN(engineCounts, 5);

  // Activity heatmap data
  const allDetections = [...scope.m1.detections, ...scope.m2.detections, ...scope.m3.detections];
  const dailyCounts = getDetectionsByDay(allDetections, scope.m1.startDate, scope.m3.endDate);

  // Build heatmap data for nivo - calendar style
  const weeks: { id: string; data: { x: string; y: number }[] }[] = [];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
    const dayData = dailyCounts
      .filter(d => d.dayOfWeek === dayOfWeek)
      .map(d => ({ x: d.date, y: d.count }));
    weeks.push({ id: dayNames[dayOfWeek], data: dayData });
  }

  // Sankey data
  const sankeyNodes: { id: string }[] = [];
  const sankeyLinks: { source: string; target: string; value: number }[] = [];
  const nodeSet = new Set<string>();

  // Classification -> Verdict -> Incident Status
  const classVerdictCounts: Record<string, Record<string, number>> = {};
  const verdictStatusCounts: Record<string, Record<string, number>> = {};

  scope.m3.detections.forEach(d => {
    const cls = d.classification || "Unknown";
    const verdict = d.analystVerdict || "Undefined";
    const status = d.incidentStatus || "Unknown";

    if (!classVerdictCounts[cls]) classVerdictCounts[cls] = {};
    classVerdictCounts[cls][verdict] = (classVerdictCounts[cls][verdict] || 0) + 1;

    if (!verdictStatusCounts[verdict]) verdictStatusCounts[verdict] = {};
    verdictStatusCounts[verdict][status] = (verdictStatusCounts[verdict][status] || 0) + 1;
  });

  Object.entries(classVerdictCounts).forEach(([cls, verdicts]) => {
    if (!nodeSet.has(cls)) { sankeyNodes.push({ id: cls }); nodeSet.add(cls); }
    Object.entries(verdicts).forEach(([verdict, count]) => {
      const verdictId = `${verdict} `;
      if (!nodeSet.has(verdictId)) { sankeyNodes.push({ id: verdictId }); nodeSet.add(verdictId); }
      if (count > 0) sankeyLinks.push({ source: cls, target: verdictId, value: count });
    });
  });

  Object.entries(verdictStatusCounts).forEach(([verdict, statuses]) => {
    const verdictId = `${verdict} `;
    Object.entries(statuses).forEach(([status, count]) => {
      const statusId = `${status}  `;
      if (!nodeSet.has(statusId)) { sankeyNodes.push({ id: statusId }); nodeSet.add(statusId); }
      if (count > 0) sankeyLinks.push({ source: verdictId, target: statusId, value: count });
    });
  });

  const insightText = generateInsightText(scope);

  const renderDonutLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    if (percent < 0.05) return null;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * Math.PI / 180);
    const y = cy + radius * Math.sin(-midAngle * Math.PI / 180);
    return (
      <text x={x} y={y} fill="#FFFFFF" textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={700}>
        {(percent * 100).toFixed(0)}%
      </text>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>Executive Summary</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Overview of EDR performance for {scope.m3.label}
        </p>
      </div>

      {/* KPI Cards */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", width: "100%" }}>
        <KpiCard title="Total Detections" value={m3Count} previousValue={m2Count}
          sparklineData={[{ value: m1Count }, { value: m2Count }, { value: m3Count }]}
          color={COLORS.purple} icon={<Shield size={18} />} />
        <KpiCard title="Active Threats" value={activeThreatCount}
          color={COLORS.red} icon={<AlertTriangle size={18} />} />
        <KpiCard title="Endpoints Protected" value={endpointsProtected}
          color={COLORS.cyan} icon={<Monitor size={18} />} />
        <KpiCard title="Agent Coverage" value={Math.round(coverage)} suffix="%"
          color={coverage >= 90 ? COLORS.emerald : coverage >= 70 ? COLORS.amber : COLORS.red}
          icon={<Percent size={18} />} />
        <KpiCard title="Unresolved Incidents" value={unresolvedCount}
          color={COLORS.amber} icon={<AlertCircle size={18} />} />
        <KpiCard title="Sites Monitored" value={sitesMonitored}
          color={COLORS.teal} icon={<MapPin size={18} />} />
      </div>

      {/* Insight Box */}
      <div style={{ width: "100%", boxSizing: "border-box", background: "var(--bg-surface)", borderLeft: "3px solid var(--color-accent)", borderRadius: "0 8px 8px 0", padding: "10px 14px", margin: "10px 0 16px 0", display: "flex", alignItems: "flex-start", gap: "12px" }}>
        <Lightbulb size={18} className="flex-shrink-0 mt-0.5" style={{ color: "var(--color-accent)" }} />
        <p style={{ fontSize: "13px", color: "#8A9BB0", whiteSpace: "normal", overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", margin: 0 }}>
          {insightText}
        </p>
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full box-border">
        {/* Activity Heatmap */}
        <ChartCard title="Activity Calendar" subtitle="Detection density across 3 months" className="lg:col-span-2">
        <div style={{ width: "100%", overflowX: "auto", paddingBottom: "8px" }}>
          <div style={{ minWidth: "800px", height: 230 }}>
            <ResponsiveHeatMap
              data={weeks}
              margin={{ top: 20, right: 30, bottom: 60, left: 50 }}
              axisTop={null}
              axisBottom={{
                tickSize: 0,
                tickPadding: 10,
                tickRotation: -55,
                // Show only every-3rd date to prevent label collision
                format: (v: unknown) => {
                  const s = String(v ?? "").substring(5); // strip year: "2026-03-14" → "03-14"
                  return s;
                },
                // Nivo heatmap renders all ticks; we hide extras via a custom tick filter
                // by returning an empty string for ticks we don't want shown
                legendOffset: 46,
              }}
              axisLeft={{ tickSize: 0, tickPadding: 5 }}
              colors={{ type: "sequential", colors: ["#2B2F42", "#9B68FA"] }}
              emptyColor="#1A1D27"
              borderRadius={3}
              borderWidth={1}
              borderColor="var(--bg-surface)"
              theme={{
                text: { fill: "var(--text-muted)", fontSize: 10 },
                tooltip: { container: { background: "var(--bg-elevated)", color: "var(--text-primary)", fontSize: 12, borderRadius: 8, border: "1px solid var(--color-accent)" } },
              }}
            />
          </div>
        </div>
        </ChartCard>

        {/* Classification Donut */}
        <ChartCard title="Detections by Classification" subtitle={scope.m3.shortLabel}>
          <div style={{ width: "100%", overflow: "hidden", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={classificationData} cx="50%" cy="50%"
                  innerRadius={60} outerRadius={95} paddingAngle={3}
                  dataKey="value" label={renderDonutLabel} labelLine={false}>
                  {classificationData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--text-secondary)" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Analyst Verdict Donut */}
        <ChartCard title="Analyst Verdict Distribution" subtitle={scope.m3.shortLabel}>
          <div style={{ width: "100%", overflow: "hidden", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={verdictData} cx="50%" cy="50%"
                  innerRadius={60} outerRadius={95} paddingAngle={3}
                  dataKey="value" label={renderDonutLabel} labelLine={false}>
                  {verdictData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--text-secondary)" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full box-border">
        {/* Confidence Levels Stacked Bar */}
        <ChartCard title="Detection Confidence Levels" subtitle="Month-over-month comparison">
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={confidenceData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" tick={{ fill: "#8B949E", fontSize: 11 }} />
                <YAxis type="category" dataKey="month" tick={{ fill: "#8B949E", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {Object.entries(CONFIDENCE_COLORS).map(([key, color]) => (
                  <Bar key={key} dataKey={key} stackId="a" fill={color} radius={0} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Top 5 Detecting Engines */}
        <ChartCard title="Top 5 Detecting Engines" subtitle={scope.m3.shortLabel}>
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topEngines} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" tick={{ fill: "#8B949E", fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fill: "#8B949E", fontSize: 11 }} width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill={COLORS.purple} radius={[0, 4, 4, 0]}>
                  {topEngines.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Sankey */}
      <ChartCard title="Detection Flow" subtitle="Classification → Analyst Verdict → Incident Status">
        <div style={{ width: "100%", overflowX: "auto", paddingBottom: "8px" }}>
          {/* Left margin 120px gives source labels (Classifications) room to render fully */}
          <div style={{ minWidth: "800px", height: 380 }}>
            {sankeyLinks.length > 0 ? (
              <ResponsiveSankey
                data={{ nodes: sankeyNodes, links: sankeyLinks }}
                margin={{ top: 20, right: 160, bottom: 20, left: 120 }}
                align="justify"
                colors={{ scheme: "purple_orange" }}
                nodeOpacity={1}
                nodeHoverOthersOpacity={0.35}
                nodeThickness={14}
                nodeSpacing={16}
                nodeBorderWidth={0}
                linkOpacity={0.4}
                linkHoverOthersOpacity={0.1}
                linkContract={1}
                enableLinkGradient={true}
                labelPosition="outside"
                labelOrientation="horizontal"
                labelPadding={14}
                labelTextColor={{ from: "color", modifiers: [["brighter", 1]] }}
                theme={{
                  text: { fill: "#8B949E", fontSize: 11 },
                  tooltip: { container: { background: "var(--bg-elevated)", color: "var(--text-primary)", fontSize: 12, borderRadius: 8 } },
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-sm" style={{ color: "var(--text-muted)" }}>
                Insufficient data for Sankey diagram
              </div>
            )}
          </div>
        </div>
      </ChartCard>
    </div>
  );
}
