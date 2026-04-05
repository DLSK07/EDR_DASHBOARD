"use client";

import React, { useState } from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import ChartCard from "@/components/ui/ChartCard";
import EmptyState from "@/components/ui/EmptyState";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  CartesianGrid, PieChart, Pie, Cell
} from "recharts";
import { getReconciliation, countBy } from "@/lib/analytics";
import { formatNumber, formatPercent } from "@/lib/utils";
import { CheckCircle, XCircle, Ghost, Download } from "lucide-react";
import Papa from "papaparse";

const COLORS = {
  purple: "#8B5CF6", emerald: "#10B981", cyan: "#06B6D4",
  amber: "#F59E0B", red: "#EF4444", slate: "#64748B",
  pink: "#EC4899", indigo: "#6366F1", teal: "#14B8A6",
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

export default function ReconciliationPage() {
  const { csv3Data, csv4Data, hasData } = useDashboard();
  const [unprotectedPage, setUnprotectedPage] = useState(0);
  const [ghostPage, setGhostPage] = useState(0);
  const pageSize = 10;

  if (!hasData) return <EmptyState />;

  const recon = getReconciliation(csv3Data, csv4Data);
  const total = recon.matchedCount + recon.unprotectedCount + recon.ghostCount;

  // Venn donut
  const vennData = [
    { name: "Protected", value: recon.matchedCount },
    { name: "Unprotected", value: recon.unprotectedCount },
    { name: "Ghost Agents", value: recon.ghostCount },
  ];
  const vennColors = [COLORS.emerald, COLORS.red, COLORS.purple];

  // Department coverage
  const departments = [...new Set(csv3Data.map(a => a.userDepartment).filter(Boolean))];
  const deptCoverage = departments.map(dept => {
    const deptAssets = csv3Data.filter(a => a.userDepartment === dept);
    const deptSerials = new Set(deptAssets.map(a => a.serialNumber));
    const matched = csv4Data.filter(e => deptSerials.has(e.serialNumber)).length;
    return { department: dept, coverage: deptAssets.length > 0 ? (matched / deptAssets.length * 100) : 0 };
  }).sort((a, b) => a.coverage - b.coverage);

  // Product type breakdown
  const productCounts = countBy(csv3Data, a => a.productType);
  const productData = Object.entries(productCounts).map(([name, value]) => ({
    name: name || "Unknown", value
  })).sort((a, b) => b.value - a.value);

  // Missing permissions
  const missingPerms = csv4Data.filter(e => e.missingPermissions && e.missingPermissions.trim() !== "");
  const permsBySite: Record<string, typeof missingPerms> = {};
  missingPerms.forEach(e => {
    if (!permsBySite[e.site]) permsBySite[e.site] = [];
    permsBySite[e.site].push(e);
  });

  // Pagination
  const unprotectedPages = Math.ceil(recon.unprotectedAssets.length / pageSize);
  const ghostPages = Math.ceil(recon.ghostEndpoints.length / pageSize);
  const pagedUnprotected = recon.unprotectedAssets.slice(unprotectedPage * pageSize, (unprotectedPage + 1) * pageSize);
  const pagedGhosts = recon.ghostEndpoints.slice(ghostPage * pageSize, (ghostPage + 1) * pageSize);

  const exportUnprotectedCSV = () => {
    const csv = Papa.unparse(recon.unprotectedAssets.map(a => ({
      AssetTag: a.assetTag, "Serial Number": a.serialNumber, Site: a.site,
      Department: a.userDepartment, "Last User": a.lastLoggedInUser, "Product Type": a.productType,
    })));
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "unprotected_endpoints.csv"; link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>Infra ↔ EDR Reconciliation</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Matching infrastructure assets with EDR agents by serial number</p>
      </div>

      {/* Resolution Progress */}
      <div className="w-full h-2 rounded-full overflow-hidden mb-6" style={{ background: "var(--border-subtle)" }}>
        <div className="h-full" style={{ background: "var(--color-accent)", width: `${total > 0 ? (recon.matchedCount / total) * 100 : 0}%` }}></div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 w-full box-border">
        <div className="glass-card flex flex-col justify-center" style={{ borderLeft: `4px solid ${COLORS.emerald}`, padding: "var(--metric-card-padding)", gap: "var(--metric-card-gap)" }}>
          <div className="flex items-center gap-2"><CheckCircle size={20} className="text-emerald-400" /><span className="text-[13px] font-semibold" style={{ color: "var(--text-secondary)" }}>Matched (Protected)</span></div>
          <div className="text-[24px] font-bold leading-none" style={{ color: "var(--text-primary)" }}>{formatNumber(recon.matchedCount)}</div>
          <div className="text-xs leading-tight" style={{ color: "var(--text-muted)" }}>{total > 0 ? formatPercent(recon.matchedCount / total * 100) : "0%"} of total</div>
        </div>
        <div className="glass-card flex flex-col justify-center" style={{ borderLeft: `4px solid ${COLORS.red}`, padding: "var(--metric-card-padding)", gap: "var(--metric-card-gap)" }}>
          <div className="flex items-center gap-2"><XCircle size={20} className="text-red-400" /><span className="text-[13px] font-semibold" style={{ color: "var(--text-secondary)" }}>Unprotected</span></div>
          <div className="text-[24px] font-bold leading-none" style={{ color: "var(--text-primary)" }}>{formatNumber(recon.unprotectedCount)}</div>
          <div className="text-xs leading-tight" style={{ color: "var(--text-muted)" }}>Assets without EDR agent</div>
        </div>
        <div className="glass-card flex flex-col justify-center" style={{ borderLeft: `4px solid ${COLORS.purple}`, padding: "var(--metric-card-padding)", gap: "var(--metric-card-gap)" }}>
          <div className="flex items-center gap-2"><Ghost size={20} style={{ color: COLORS.purple }} /><span className="text-[13px] font-semibold" style={{ color: "var(--text-secondary)" }}>Ghost Agents</span></div>
          <div className="text-[24px] font-bold leading-none" style={{ color: "var(--text-primary)" }}>{formatNumber(recon.ghostCount)}</div>
          <div className="text-xs leading-tight" style={{ color: "var(--text-muted)" }}>Agents without infra record</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full box-border">
        {/* Venn donut */}
        <ChartCard title="Reconciliation Overview">
          <div style={{ width: "100%", overflow: "hidden", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={vennData} cx="50%" cy="50%" innerRadius={60} outerRadius={95} paddingAngle={4} dataKey="value"
                  label={({ name, percent }: any) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                  {vennData.map((_, i) => <Cell key={i} fill={vennColors[i]} />)}
                </Pie>
                <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Product type breakdown */}
        <ChartCard title="Asset Product Type Distribution">
          <div style={{ width: "100%", overflow: "hidden", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={productData} cx="50%" cy="50%" innerRadius={60} outerRadius={95} paddingAngle={3} dataKey="value"
                  label={({ name, percent }: any) => (percent ?? 0) > 0.05 ? `${((percent ?? 0) * 100).toFixed(0)}%` : ""} labelLine={false}>
                  {productData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip /><Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Unprotected endpoints table */}
      <ChartCard title={`Unprotected Endpoints (${recon.unprotectedCount})`}>
        <div className="flex justify-between items-center mb-3">
          <input type="text" placeholder="Search..." className="text-[13px] px-3 py-1.5 rounded-md outline-none" style={{ background: "var(--bg-app)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }} />
          <button onClick={exportUnprotectedCSV} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all opacity-90 hover:opacity-100" style={{ background: "var(--color-accent)", color: "#FFFFFF" }}>
            <Download size={12} /> Export CSV
          </button>
        </div>
        <div className="overflow-auto">
          <table className="data-table" style={{ tableLayout: "fixed", width: "100%" }}>
            <thead className="bg-[var(--bg-elevated)]">
              <tr>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Asset Tag</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Serial</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Site</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Department</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Last User</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Type</th>
              </tr>
            </thead>
            <tbody>
              {pagedUnprotected.map((a, i) => (
                <tr key={i}>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.assetTag}</td>
                  <td className="text-[13px] font-mono" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-secondary)" }}>{a.serialNumber}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.site}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.userDepartment}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.lastLoggedInUser}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.productType}</td>
                </tr>
              ))}
              {pagedUnprotected.length === 0 && <tr><td colSpan={6} className="text-center py-4 text-[13px]" style={{ color: "var(--text-muted)" }}>No unprotected assets found ✓</td></tr>}
            </tbody>
          </table>
        </div>
        {unprotectedPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-3">
            <button disabled={unprotectedPage === 0} onClick={() => setUnprotectedPage(p => p - 1)} className="px-2 py-1 rounded text-xs" style={{ color: "var(--text-secondary)" }}>← Prev</button>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>{unprotectedPage + 1} / {unprotectedPages}</span>
            <button disabled={unprotectedPage >= unprotectedPages - 1} onClick={() => setUnprotectedPage(p => p + 1)} className="px-2 py-1 rounded text-xs" style={{ color: "var(--text-secondary)" }}>Next →</button>
          </div>
        )}
      </ChartCard>

      {/* Ghost agents table */}
      <ChartCard title={`Ghost Agents (${recon.ghostCount})`}>
        <div className="overflow-auto">
          <table className="data-table" style={{ tableLayout: "fixed", width: "100%" }}>
            <thead className="bg-[var(--bg-elevated)]">
              <tr>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Endpoint Name</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Site</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Group</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Last Active</th>
                <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Agent Version</th>
              </tr>
            </thead>
            <tbody>
              {pagedGhosts.map((e, i) => (
                <tr key={i}>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.endpointName}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.site}</td>
                  <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.group}</td>
                  <td className="text-[13px]" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-secondary)" }}>{e.lastActive}</td>
                  <td className="text-[13px]" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-secondary)" }}>{e.agentVersion}</td>
                </tr>
              ))}
              {pagedGhosts.length === 0 && <tr><td colSpan={5} className="text-center py-4 text-[13px]" style={{ color: "var(--text-muted)" }}>No ghost agents found ✓</td></tr>}
            </tbody>
          </table>
        </div>
        {ghostPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-3">
            <button disabled={ghostPage === 0} onClick={() => setGhostPage(p => p - 1)} className="px-2 py-1 rounded text-xs" style={{ color: "var(--text-secondary)" }}>← Prev</button>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>{ghostPage + 1} / {ghostPages}</span>
            <button disabled={ghostPage >= ghostPages - 1} onClick={() => setGhostPage(p => p + 1)} className="px-2 py-1 rounded text-xs" style={{ color: "var(--text-secondary)" }}>Next →</button>
          </div>
        )}
      </ChartCard>

      {/* Department coverage */}
      <ChartCard title="Department Coverage" subtitle="EDR agent coverage by department">
        <div style={{ width: "100%", overflow: "hidden", height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptCoverage}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="department" tick={{ fill: "#8B949E", fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fill: "#8B949E", fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="coverage" name="Coverage %" radius={[4, 4, 0, 0]}>
                {deptCoverage.map((d, i) => (
                  <Cell key={i} fill={d.coverage >= 90 ? COLORS.emerald : d.coverage >= 70 ? COLORS.amber : COLORS.red} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Missing permissions */}
      {missingPerms.length > 0 && (
        <ChartCard title="Missing Permissions Alert" subtitle="Endpoints with incomplete permissions">
          <div className="overflow-auto">
            <table className="data-table" style={{ tableLayout: "fixed", width: "100%" }}>
              <thead className="bg-[var(--bg-elevated)]">
                <tr>
                  <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Endpoint Name</th>
                  <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Site</th>
                  <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Missing Permission</th>
                  <th style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Health Status</th>
                </tr>
              </thead>
              <tbody>
                {missingPerms.map((e, i) => (
                  <tr key={i}>
                    <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.endpointName}</td>
                    <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.site}</td>
                    <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><span className="status-badge" style={{ background: "rgba(163, 204, 0, 0.2)", color: "#A3CC00", border: "1px solid #A3CC00" }}>{e.missingPermissions}</span></td>
                    <td style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><span className="status-badge" style={{ color: e.healthStatus === "Healthy" ? "var(--success)" : e.healthStatus === "Warning" ? "var(--warning)" : "var(--danger)", background: "transparent" }}>{e.healthStatus}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      )}
    </div>
  );
}
