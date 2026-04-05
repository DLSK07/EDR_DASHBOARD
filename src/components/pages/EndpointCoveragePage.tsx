"use client";

import React from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import ChartCard from "@/components/ui/ChartCard";
import EmptyState from "@/components/ui/EmptyState";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  CartesianGrid, PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis
} from "recharts";
import { ResponsiveHeatMap } from "@nivo/heatmap";
import { countBy, topN, getEndpointWeeklyHeatmap, getAgentCoverage } from "@/lib/analytics";
import { formatNumber, formatPercent } from "@/lib/utils";

const COLORS = {
  purple: "#8B5CF6", emerald: "#10B981", cyan: "#06B6D4",
  amber: "#F59E0B", red: "#EF4444", pink: "#EC4899",
  indigo: "#6366F1", teal: "#14B8A6", slate: "#64748B",
};
const PIE_COLORS = [COLORS.purple, COLORS.cyan, COLORS.emerald, COLORS.amber, COLORS.red, COLORS.pink, COLORS.indigo, COLORS.teal];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg px-3 py-2 text-xs shadow-xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
      <p className="font-medium mb-1" style={{ color: "var(--text-primary)" }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color || p.fill }}>{p.name}: {typeof p.value === 'number' ? formatNumber(p.value) : p.value}</p>
      ))}
    </div>
  );
};

export default function EndpointCoveragePage() {
  const { scope, csv3Data, csv4Data, hasData } = useDashboard();

  if (!hasData) return <EmptyState />;

  const coverage = getAgentCoverage(csv3Data, csv4Data);
  const coverageColor = "var(--color-accent)";

  // Coverage by site
  const sites = [...new Set([...csv3Data.map(a => a.site), ...csv4Data.map(e => e.site)].filter(Boolean))];
  const siteCoverage = sites.map(site => {
    const assets = csv3Data.filter(a => a.site === site).length;
    const agents = csv4Data.filter(e => e.site === site).length;
    return { site, assets, agents, coverage: assets > 0 ? (agents / assets * 100) : 0 };
  });

  // Health status by site
  const healthStatuses = ["Healthy", "Warning", "Disconnected", "Inactive"];
  const healthColors: Record<string, string> = { Healthy: "var(--color-accent)", Warning: "var(--color-accent-dim)", Disconnected: "var(--danger)", Inactive: "var(--text-muted)" };
  const healthData = sites.map(site => {
    const siteEndpoints = csv4Data.filter(e => e.site === site);
    const counts = countBy(siteEndpoints, e => e.healthStatus);
    return { site, ...Object.fromEntries(healthStatuses.map(s => [s, counts[s] || 0])) };
  });

  // OS distribution
  const osCounts = countBy(csv4Data, e => e.os);
  const osData = Object.entries(osCounts).map(([name, value]) => ({ name: name || "Unknown", value })).sort((a, b) => b.value - a.value);

  // Device type
  const deviceCounts = countBy(csv4Data, e => e.deviceType);
  const deviceData = Object.entries(deviceCounts).map(([name, value]) => ({ name: name || "Unknown", value })).sort((a, b) => b.value - a.value);

  // Agent version compliance
  const latestVersion = csv4Data.map(e => e.agentVersion).filter(Boolean).sort().pop() || "Unknown";
  const versionCompliance = sites.map(site => {
    const siteAgents = csv4Data.filter(e => e.site === site);
    const outdated = siteAgents.filter(e => e.agentVersion && e.agentVersion !== latestVersion).length;
    return {
      site, total: siteAgents.length, latestVersion,
      outdated, compliant: siteAgents.length > 0 ? ((siteAgents.length - outdated) / siteAgents.length * 100) : 0,
    };
  });

  // Endpoint weekly heatmap
  const allDetections = [...scope.m1.detections, ...scope.m2.detections, ...scope.m3.detections];
  const epHeatmap = getEndpointWeeklyHeatmap(allDetections, scope, 5);
  const epHeatmapData = epHeatmap.endpoints.map((ep, i) => ({
    id: ep.length > 20 ? ep.substring(0, 20) + "…" : ep,
    data: epHeatmap.weeks.map((week, j) => ({ x: week, y: epHeatmap.data[i]?.[j] || 0 })),
  }));

  // Network status
  const networkStatuses = ["Connected", "Disconnected", "Unknown"];
  const networkColors: Record<string, string> = { Connected: "var(--color-accent)", Disconnected: "var(--danger)", Unknown: "var(--text-muted)" };
  const networkData = sites.map(site => {
    const siteEps = csv4Data.filter(e => e.site === site);
    const counts = countBy(siteEps, e => e.networkStatus);
    return { site, ...Object.fromEntries(networkStatuses.map(s => [s, counts[s] || 0])) };
  });

  // Reboot required
  const rebootData = sites.map(site => {
    const count = csv4Data.filter(e => e.site === site && e.rebootRequiredDueToThreat === "Yes").length;
    return { site, count };
  });

  // Scatter: Last Active vs Agent Version
  const scatterData = csv4Data.slice(0, 100).map(e => {
    const lastActive = e.lastActive ? Math.floor((Date.now() - new Date(e.lastActive).getTime()) / 86400000) : 0;
    const versionNum = e.agentVersion ? parseFloat(e.agentVersion.replace(/\./g, "").substring(0, 4)) / 100 : 0;
    return { name: e.endpointName, daysSinceActive: Math.max(0, lastActive), version: versionNum, health: e.healthStatus, site: e.site };
  }).filter(d => d.version > 0);

  const healthColorMap: Record<string, string> = { Healthy: "var(--color-accent)", Warning: "var(--color-accent-dim)", Disconnected: "var(--danger)", Inactive: "var(--text-muted)" };

  // Gauge SVG
  const gaugeAngle = (coverage / 100) * 270;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>Endpoint Coverage</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Agent deployment and health analysis</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full box-border">
        {/* Coverage Gauge */}
        <ChartCard title="Agent Coverage" className="flex flex-col items-center">
          <div className="flex flex-col items-center py-4">
            <svg width="180" height="160" viewBox="0 0 180 160">
              {/* Background arc */}
              <path d={describeArc(90, 100, 65, -135, 135)} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" strokeLinecap="round" />
              {/* Value arc */}
              <path d={describeArc(90, 100, 65, -135, -135 + gaugeAngle)} fill="none" stroke={coverageColor} strokeWidth="14" strokeLinecap="round"
                style={{ transition: "stroke-dasharray 1s ease" }} />
              <text x="90" y="95" textAnchor="middle" className="text-3xl font-bold" fill="var(--text-primary)" fontSize="32">{Math.round(coverage)}%</text>
              <text x="90" y="118" textAnchor="middle" fill="var(--text-secondary)" fontSize="11">Coverage</text>
            </svg>
            <div className="flex gap-4 text-xs mt-2" style={{ color: "var(--text-secondary)" }}>
              <span>{csv4Data.length} agents</span>
              <span>|</span>
              <span>{csv3Data.length} assets</span>
            </div>
          </div>
        </ChartCard>

        {/* OS Distribution */}
        <ChartCard title="OS Distribution">
          <div style={{ width: "100%", overflow: "hidden", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={osData}
                  cx="50%"
                  cy="42%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ percent }: any) => (percent ?? 0) > 0.05 ? `${((percent ?? 0) * 100).toFixed(0)}%` : ""}
                  labelLine={false}
                >
                  {osData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Device Type */}
        <ChartCard title="Device Type Breakdown">
          <div style={{ width: "100%", overflow: "hidden", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={deviceData}
                  cx="50%"
                  cy="42%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ percent }: any) => (percent ?? 0) > 0.05 ? `${((percent ?? 0) * 100).toFixed(0)}%` : ""}
                  labelLine={false}
                >
                  {deviceData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Coverage by site */}
      <ChartCard title="Coverage by Site" subtitle="Assets vs Agents per site">
        <div style={{ width: "100%", overflow: "hidden", height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={siteCoverage}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="site" tick={{ fill: "#8B949E", fontSize: 11 }} />
              <YAxis tick={{ fill: "#8B949E", fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="assets" name="Infrastructure Assets" fill={COLORS.amber} radius={[4, 4, 0, 0]} />
              <Bar dataKey="agents" name="EDR Agents" fill={COLORS.emerald} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full box-border">
        {/* Health Status */}
        <ChartCard title="Endpoint Health Status by Site">
          <div style={{ width: "100%", overflow: "hidden", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={healthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="site" tick={{ fill: "#8B949E", fontSize: 10 }} />
                <YAxis tick={{ fill: "#8B949E", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                {healthStatuses.map(s => <Bar key={s} dataKey={s} stackId="a" fill={healthColors[s]} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Network Status */}
        <ChartCard title="Network Status by Site">
          <div style={{ width: "100%", overflow: "hidden", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={networkData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="site" tick={{ fill: "#8B949E", fontSize: 10 }} />
                <YAxis tick={{ fill: "#8B949E", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                {networkStatuses.map(s => <Bar key={s} dataKey={s} stackId="a" fill={networkColors[s]} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Agent Version Compliance */}
      <ChartCard title="Agent Version Compliance">
        <div className="overflow-auto">
          <table className="data-table" style={{ tableLayout: "fixed", width: "100%" }}>
            <thead className="bg-[var(--bg-elevated)]">
              <tr>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Site</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Total Agents</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Latest Version</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Outdated</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>% Compliant</th>
              </tr>
            </thead>
            <tbody>
              {versionCompliance.map(row => (
                <tr key={row.site}>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} className="font-medium">{row.site}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.total}</td>
                  <td className="text-xs" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-muted)" }}>{row.latestVersion}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><span className={row.outdated > 0 ? "font-semibold" : "text-emerald-400"} style={{ color: row.outdated > 0 ? "#FF4C4C" : "var(--success)" }}>{row.outdated}</span></td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><span className="font-semibold" style={{ color: row.compliant >= 90 ? "var(--color-accent)" : "var(--color-accent-dim)" }}>
                    {formatPercent(row.compliant)}
                  </span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {/* Endpoint weekly heatmap */}
      <ChartCard title="Top 5 Endpoints — Weekly Detection Heatmap" subtitle="12-week breakdown across M1–M3">
        <div style={{ width: "100%", overflowX: "auto", paddingBottom: "8px" }}>
          <div style={{ minWidth: "800px", height: 220 }}>
            {epHeatmapData.length > 0 ? (
              <ResponsiveHeatMap
                data={epHeatmapData}
                margin={{ top: 30, right: 30, bottom: 30, left: 140 }}
                axisTop={{ tickSize: 0, tickPadding: 5 }}
                axisBottom={null}
                axisLeft={{ tickSize: 0, tickPadding: 5 }}
                colors={{ type: "sequential", colors: ["#2B2F42", "#9B68FA"] }}
                emptyColor="var(--border-subtle)"
                borderRadius={3}
                borderWidth={1}
                borderColor="var(--bg-surface)"
                theme={{ text: { fill: "var(--text-secondary)", fontSize: 10 }, tooltip: { container: { background: "var(--bg-elevated)", color: "var(--text-primary)", fontSize: 12, borderRadius: 8, border: "1px solid var(--border-subtle)" } } }}
              />
            ) : <div className="flex items-center justify-center h-full text-sm" style={{ color: "var(--text-muted)" }}>No data</div>}
          </div>
        </div>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full box-border">
        {/* Reboot Required */}
        <ChartCard title="Reboot Required by Site">
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rebootData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="site" tick={{ fill: "#8B949E", fontSize: 11 }} />
                <YAxis tick={{ fill: "#8B949E", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Reboot Required" fill={COLORS.amber} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Scatter Plot */}
        <ChartCard title="Last Active vs Agent Version" subtitle="Color = health status">
          <div style={{ width: "100%", overflow: "hidden", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" dataKey="daysSinceActive" name="Days Since Active" tick={{ fill: "#8B949E", fontSize: 10 }} label={{ value: "Days Since Active", position: "bottom", fill: "#8B949E", fontSize: 10 }} />
                <YAxis type="number" dataKey="version" name="Version" tick={{ fill: "#8B949E", fontSize: 10 }} />
                <Tooltip content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="rounded-lg px-3 py-2 text-xs shadow-xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
                      <p className="font-medium mb-1" style={{ color: "var(--text-primary)" }}>{d.name}</p>
                      <p style={{ color: "#8B949E" }}>{d.daysSinceActive}d inactive | {d.health} | {d.site}</p>
                    </div>
                  );
                }} />
                <Scatter data={scatterData} fill={COLORS.purple}>
                  {scatterData.map((d, i) => <Cell key={i} fill={healthColorMap[d.health] || COLORS.slate} />)}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}

// SVG arc helper
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const angleRad = (angleDeg - 90) * Math.PI / 180;
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}
