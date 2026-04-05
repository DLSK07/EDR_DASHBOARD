"use client";

import React from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import ChartCard from "@/components/ui/ChartCard";
import EmptyState from "@/components/ui/EmptyState";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid, Cell
} from "recharts";
import { ResponsiveHeatMap } from "@nivo/heatmap";
import { countBy, getSiteRiskScores } from "@/lib/analytics";
import { formatNumber, formatPercent } from "@/lib/utils";
import { AlertTriangle, CheckCircle, ShieldAlert } from "lucide-react";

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

export default function RegionalPage() {
  const { scope, csv3Data, csv4Data, hasData } = useDashboard();

  if (!hasData) return <EmptyState />;

  const allDetections = [...scope.m1.detections, ...scope.m2.detections, ...scope.m3.detections];
  const sites = [...new Set([...csv3Data.map(a => a.site), ...csv4Data.map(e => e.site), ...allDetections.map(d => d.site)].filter(Boolean))];

  // Site comparison M2 vs M3
  const siteComparison = sites.map(site => {
    const m2 = scope.m2.detections.filter(d => d.site === site).length;
    const m3 = scope.m3.detections.filter(d => d.site === site).length;
    const delta = m2 > 0 ? ((m3 - m2) / m2 * 100) : 0;
    return { site, [scope.m2.shortLabel]: m2, [scope.m3.shortLabel]: m3, delta };
  });

  // Site-threat heatmap
  const threatCategories = [...new Set(allDetections.map(d => d.classification).filter(Boolean))];
  const siteHeatmapData = sites.map(site => ({
    id: site,
    data: threatCategories.map(cat => ({
      x: cat,
      y: scope.m3.detections.filter(d => d.site === site && d.classification === cat).length,
    })),
  }));

  // Top threats per site stacked bar
  const topThreatsBySite = sites.map(site => {
    const siteDetections = scope.m3.detections.filter(d => d.site === site);
    const counts = countBy(siteDetections, d => d.classification);
    return { site, ...counts };
  });

  // Risk scores
  const riskScores = getSiteRiskScores(scope.m3.detections, csv4Data);

  // Infra vs EDR per site
  const infraVsEdr = sites.map(site => ({
    site,
    Assets: csv3Data.filter(a => a.site === site).length,
    Agents: csv4Data.filter(e => e.site === site).length,
  }));

  // Coverage gap table
  const coverageGap = sites.map(site => {
    const assets = csv3Data.filter(a => a.site === site).length;
    const agents = csv4Data.filter(e => e.site === site).length;
    const cov = assets > 0 ? (agents / assets * 100) : 0;
    return { site, assets, agents, coverage: cov, status: cov >= 90 ? "Good" : cov >= 70 ? "Warning" : "Critical" };
  }).sort((a, b) => a.coverage - b.coverage);

  // Department coverage
  const departments = [...new Set(csv3Data.map(a => a.userDepartment).filter(Boolean))];
  const deptCoverage = departments.map(dept => {
    const deptAssets = csv3Data.filter(a => a.userDepartment === dept);
    const deptSerials = new Set(deptAssets.map(a => a.serialNumber));
    const matched = csv4Data.filter(e => deptSerials.has(e.serialNumber)).length;
    return { department: dept, coverage: deptAssets.length > 0 ? (matched / deptAssets.length * 100) : 0 };
  }).sort((a, b) => a.coverage - b.coverage);

  const statusColors: Record<string, string> = { Good: "var(--success)", Warning: "var(--warning)", Critical: "var(--danger)" };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>Regional Distribution</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Site-level analysis and comparison</p>
      </div>

      {/* Site comparison */}
      <ChartCard title="Site vs Site Comparison" subtitle={`${scope.m2.shortLabel} vs ${scope.m3.shortLabel} detections`}>
        <div style={{ width: "100%", overflow: "hidden", height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={siteComparison}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="site" tick={{ fill: "#8B949E", fontSize: 11 }} />
              <YAxis tick={{ fill: "#8B949E", fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey={scope.m2.shortLabel} fill={COLORS.cyan} radius={[4, 4, 0, 0]} />
              <Bar dataKey={scope.m3.shortLabel} fill={COLORS.purple} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Site-threat heatmap */}
      <ChartCard title="Site-Threat Category Heatmap" subtitle="Detection intensity by site and category">
        <div style={{ width: "100%", overflowX: "auto", paddingBottom: "8px" }}>
          <div style={{ minWidth: "800px", height: Math.max(200, siteHeatmapData.length * 40 + 60) }}>
            {siteHeatmapData.length > 0 ? (
              <ResponsiveHeatMap
                data={siteHeatmapData}
                margin={{ top: 30, right: 30, bottom: 30, left: 100 }}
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

      {/* Risk score cards */}
      <div>
        <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--text-primary)" }}>Site Risk Scores</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
          {riskScores.map((site, i) => {
            const riskColor = site.score > 3 ? "var(--danger)" : site.score > 1.5 ? "var(--warning)" : "var(--success)";
            const Icon = site.score > 3 ? ShieldAlert : site.score > 1.5 ? AlertTriangle : CheckCircle;
            return (
              <div key={site.site} className="glass-card flex flex-col justify-center" style={{ padding: "var(--metric-card-padding)", gap: "var(--metric-card-gap)" }}>
                <div className="flex items-center gap-2">
                  <Icon size={14} style={{ color: riskColor }} />
                  <span className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>{site.site}</span>
                </div>
                <div className="text-xl font-bold leading-none" style={{ color: riskColor }}>{site.score.toFixed(1)}</div>
                <div className="text-[10px] leading-tight" style={{ color: "var(--text-muted)" }}>
                  {site.detections} detections · {site.endpoints} endpoints
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full box-border">
        {/* Infra vs EDR */}
        <ChartCard title="Infrastructure vs EDR Agents" subtitle="Per site gap analysis">
          <div style={{ width: "100%", overflow: "hidden", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={infraVsEdr}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="site" tick={{ fill: "#8B949E", fontSize: 10 }} />
                <YAxis tick={{ fill: "#8B949E", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Assets" fill={COLORS.amber} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Agents" fill={COLORS.emerald} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Department coverage */}
        <ChartCard title="Department-Level Coverage" subtitle="From infrastructure assets">
          <div style={{ width: "100%", overflow: "hidden", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptCoverage} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: "#8B949E", fontSize: 11 }} />
                <YAxis type="category" dataKey="department" tick={{ fill: "#8B949E", fontSize: 10 }} width={90} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="coverage" name="Coverage %" radius={[0, 4, 4, 0]}>
                  {deptCoverage.map((d, i) => (
                    <Cell key={i} fill={d.coverage >= 90 ? COLORS.emerald : d.coverage >= 70 ? COLORS.amber : COLORS.red} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Coverage gap table */}
      <ChartCard title="Coverage Gap Analysis">
        <div className="overflow-auto">
          <table className="data-table" style={{ tableLayout: "fixed", width: "100%" }}>
            <thead className="bg-[var(--bg-elevated)]">
              <tr>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Site</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Assets</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Agents</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Coverage %</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {coverageGap.map(row => (
                <tr key={row.site} style={{ background: row.coverage < 90 ? "rgba(239, 68, 68, 0.03)" : "transparent" }}>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} className="font-medium">{row.site}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.assets}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.agents}</td>
                  <td className="font-semibold" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: statusColors[row.status] }}>{formatPercent(row.coverage)}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><span className="status-badge" style={{ background: `${statusColors[row.status]}20`, color: statusColors[row.status] }}>{row.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
