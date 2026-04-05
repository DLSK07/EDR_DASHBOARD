"use client";

import React, { CSSProperties } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  AreaChart, Area, PieChart, Pie, Cell,
} from "recharts";
import { PDF, COLORS, CHART_PALETTE, CONFIDENCE_COLORS, CONFIDENCE_BG } from "./pdfStyles";
import type { DateScope, InfraAsset, EDREndpoint } from "@/types";
import { formatNumber, formatPercent } from "@/lib/utils";

// ─── Prop Types ─────────────────────────────────────────────────────────────

export interface ReportDocumentProps {
  scope: DateScope;
  csv3Data: InfraAsset[];
  csv4Data: EDREndpoint[];
  m1Count: number;
  m2Count: number;
  m3Count: number;
  coverage: number;
  activeThreatCount: number;
  unresolvedCount: number;
  sitesCount: number;
  insightText: string;
  momData: { category: string; m1: number; m2: number; m3: number; change: number }[];
  recon: { matchedCount: number; unprotectedCount: number; ghostCount: number; unprotectedAssets: InfraAsset[]; ghostEndpoints: EDREndpoint[] };
  topThreats: { name: string; count: number }[];
  topEngines: { name: string; count: number }[];
  classificationCounts: Record<string, number>;
  weeklyData: { week: string; weekNum: number; month: string; count: number }[];
  siteRiskData: { site: string; score: number; detections: number; endpoints: number }[];
  generatedDate: string;
}

// ─── Shared Layout Primitives ────────────────────────────────────────────────

function PageShell({ children, style }: { children: React.ReactNode; style?: CSSProperties }) {
  return (
    <div className="pdf-page" style={{
      width: PDF.PAGE_W, height: PDF.PAGE_H, position: "relative", overflow: "hidden",
      background: COLORS.PAGE, fontFamily: "'Inter', system-ui, sans-serif",
      boxSizing: "border-box", flexShrink: 0,
      ...style,
    }}>
      {children}
    </div>
  );
}

function PageHeader({ reportTitle, section }: { reportTitle: string; section: string }) {
  return (
    <div style={{
      position: "absolute", top: 0, left: 0, right: 0, height: PDF.HEADER_H,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: `0 ${PDF.MARGIN}px`,
      borderBottom: `1px solid ${COLORS.RULE}`,
    }}>
      <span style={{ fontSize: 9, color: COLORS.INK_DIM, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.08em" }}>
        {reportTitle}
      </span>
      <span style={{ fontSize: 9, color: COLORS.ACCENT_LIGHT, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {section}
      </span>
    </div>
  );
}

function PageFooter({ page, total }: { page: number; total: number }) {
  return (
    <div style={{
      position: "absolute", bottom: 0, left: 0, right: 0, height: PDF.FOOTER_H,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: `0 ${PDF.MARGIN}px`,
      borderTop: `1px solid ${COLORS.RULE}`,
    }}>
      <span style={{ fontSize: 8, color: COLORS.INK_DIM }}>
        CONFIDENTIAL — EDR Security Operations
      </span>
      <span style={{ fontSize: 8, color: COLORS.INK_DIM }}>
        Page {page} of {total}
      </span>
    </div>
  );
}

function Content({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      position: "absolute",
      top: PDF.HEADER_H + 24,
      bottom: PDF.FOOTER_H + 16,
      left: PDF.MARGIN,
      right: PDF.MARGIN,
      overflow: "hidden",
    }}>
      {children}
    </div>
  );
}

function SectionTitle({ number, title, subtitle }: { number: string; title: string; subtitle?: string }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 9, color: COLORS.ACCENT_LIGHT, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 6 }}>
        {number} —
      </div>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{ width: 4, height: 32, background: COLORS.ACCENT, borderRadius: 2, flexShrink: 0, marginTop: 3 }} />
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: COLORS.INK, margin: 0, lineHeight: 1.15 }}>{title}</h1>
          {subtitle && <p style={{ fontSize: 12, color: COLORS.INK_MUTED, margin: "5px 0 0", lineHeight: 1.5 }}>{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 style={{ fontSize: 13, fontWeight: 700, color: COLORS.INK, margin: "20px 0 10px", borderBottom: `1px solid ${COLORS.RULE}`, paddingBottom: 6 }}>{children}</h2>;
}

function FigureCaption({ n, text }: { n: number; text: string }) {
  return (
    <p style={{ fontSize: 9, color: COLORS.INK_MUTED, fontStyle: "italic", marginTop: 6, textAlign: "center" }}>
      Figure {n}: {text}
    </p>
  );
}

function CalloutBox({ edge, bg, label, children }: { edge: string; bg: string; label: string; children: React.ReactNode }) {
  return (
    <div style={{ borderLeft: `3px solid ${edge}`, background: bg, borderRadius: "0 6px 6px 0", padding: "10px 14px", marginBottom: 12 }}>
      <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: edge, marginBottom: 5 }}>{label}</div>
      <div style={{ fontSize: 11, color: COLORS.INK_MUTED, lineHeight: 1.6 }}>{children}</div>
    </div>
  );
}

function MetricTile({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div style={{ background: COLORS.SURFACE, border: `1px solid ${COLORS.RULE}`, borderRadius: 8, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ fontSize: 9, color: COLORS.INK_DIM, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: accent, lineHeight: 1.1 }}>{value}</div>
    </div>
  );
}

function ConfidenceBadge({ level }: { level: string }) {
  return (
    <span style={{
      display: "inline-block", fontSize: 8, fontWeight: 700, padding: "2px 7px",
      borderRadius: 999, letterSpacing: "0.05em",
      background: CONFIDENCE_BG[level] ?? "rgba(148,163,184,0.15)",
      color: CONFIDENCE_COLORS[level] ?? COLORS.INK_DIM,
    }}>{level}</span>
  );
}

function TableHeader({ cols }: { cols: { label: string; width?: number | string; align?: string }[] }) {
  return (
    <div style={{ display: "flex", background: COLORS.SURFACE_DEEP, borderBottom: `2px solid ${COLORS.RULE_STRONG}`, paddingBottom: 6, paddingTop: 6 }}>
      {cols.map((c, i) => (
        <div key={i} style={{ flex: c.width ?? 1, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: COLORS.INK_MUTED, textAlign: (c.align as any) ?? "left", paddingLeft: i === 0 ? 10 : 4, paddingRight: 4 }}>
          {c.label}
        </div>
      ))}
    </div>
  );
}

function TableRow({ cols, even }: { cols: string[]; even: boolean }) {
  return (
    <div style={{ display: "flex", background: even ? COLORS.SURFACE : COLORS.PAGE, borderBottom: `1px solid ${COLORS.RULE}`, padding: "6px 0" }}>
      {cols.map((c, i) => (
        <div key={i} style={{ flex: 1, fontSize: 10, color: COLORS.INK, paddingLeft: i === 0 ? 10 : 4, paddingRight: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c}</div>
      ))}
    </div>
  );
}

// ─── Page 1 — Cover ──────────────────────────────────────────────────────────

function CoverPage({ reportTitle, monthLabel, generatedDate, scope }: {
  reportTitle: string; monthLabel: string; generatedDate: string;
  scope: DateScope;
}) {
  return (
    <PageShell style={{ background: COLORS.COVER_BG }}>
      {/* Background radial glow */}
      <div style={{ position: "absolute", top: -100, left: "50%", transform: "translateX(-50%)", width: 600, height: 600, background: `radial-gradient(ellipse, rgba(124,58,237,0.18) 0%, transparent 70%)`, pointerEvents: "none" }} />

      {/* Top accent bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: `linear-gradient(90deg, ${COLORS.ACCENT}, ${COLORS.ACCENT_LIGHT}, transparent)` }} />

      {/* CONFIDENTIAL badge */}
      <div style={{ position: "absolute", top: 28, left: PDF.MARGIN }}>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: COLORS.ACCENT_LIGHT, background: "rgba(124,58,237,0.12)", border: `1px solid rgba(124,58,237,0.3)`, borderRadius: 4, padding: "4px 10px" }}>Confidential</span>
      </div>
      <div style={{ position: "absolute", top: 28, right: PDF.MARGIN }}>
        <span style={{ fontSize: 9, color: COLORS.SNOW_DIM }}>{generatedDate}</span>
      </div>

      {/* Shield icon (SVG) */}
      <div style={{ position: "absolute", top: 80, left: "50%", transform: "translateX(-50%)" }}>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L3 7V12C3 16.5 7 20.7 12 22C17 20.7 21 16.5 21 12V7L12 2Z" stroke="rgba(124,58,237,0.6)" strokeWidth="1.5" fill="rgba(124,58,237,0.08)" />
          <path d="M9 12L11 14L15 10" stroke={COLORS.ACCENT_LIGHT} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {/* Main title block */}
      <div style={{ position: "absolute", top: 168, left: PDF.MARGIN, right: PDF.MARGIN, textAlign: "center" }}>
        <h1 style={{ fontSize: 46, fontWeight: 900, color: COLORS.SNOW, margin: 0, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
          EDR Monthly
        </h1>
        <h1 style={{ fontSize: 46, fontWeight: 900, color: COLORS.SNOW, margin: 0, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
          Security Report
        </h1>
        {/* Accent rule */}
        <div style={{ width: 80, height: 3, background: `linear-gradient(90deg, ${COLORS.ACCENT}, ${COLORS.ACCENT_LIGHT})`, borderRadius: 2, margin: "22px auto" }} />
        <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.ACCENT_LIGHT, marginBottom: 10 }}>{monthLabel}</div>
        <div style={{ fontSize: 12, color: COLORS.SNOW_DIM, letterSpacing: "0.04em" }}>
          Endpoint Detection &amp; Response — 3-Month Threat Summary
        </div>
        <div style={{ fontSize: 11, color: COLORS.SNOW_DIM, marginTop: 6 }}>
          {scope.m1.shortLabel} – {scope.m3.shortLabel} {scope.m3.year}
        </div>
      </div>

      {/* Decorative grid lines */}
      <svg style={{ position: "absolute", bottom: 0, left: 0, right: 0, opacity: 0.06 }} width={794} height={300} viewBox="0 0 794 300">
        {[0,1,2,3,4,5,6,7,8,9,10].map(i => <line key={i} x1={i * 80} y1={0} x2={i * 80} y2={300} stroke={COLORS.ACCENT_LIGHT} strokeWidth={1} />)}
        {[0,1,2,3,4,5,6].map(i => <line key={i} x1={0} y1={i * 50} x2={794} y2={i * 50} stroke={COLORS.ACCENT_LIGHT} strokeWidth={1} />)}
      </svg>

      {/* Bottom info */}
      <div style={{ position: "absolute", bottom: 48, left: PDF.MARGIN, right: PDF.MARGIN, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <div style={{ fontSize: 10, color: COLORS.SNOW_DIM, marginBottom: 3 }}>Prepared by</div>
          <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.SNOW }}>Security Operations Team</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 10, color: COLORS.SNOW_DIM, marginBottom: 3 }}>Classification</div>
          <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.SNOW }}>Internal — Restricted</div>
        </div>
      </div>
    </PageShell>
  );
}

// ─── Page 2 — Table of Contents ──────────────────────────────────────────────

const TOC_ITEMS = [
  { num: "03", title: "Executive Summary",              page: 3 },
  { num: "04", title: "Detection Trends",               page: 4 },
  { num: "05", title: "Threat Landscape",               page: 5 },
  { num: "06", title: "Endpoint Coverage",              page: 6 },
  { num: "07", title: "Regional Distribution",          page: 7 },
  { num: "08", title: "Infra ↔ EDR Reconciliation",    page: 8 },
  { num: "09", title: "Methodology & Data Sources",     page: 9 },
  { num: "10", title: "Appendix",                       page: 10 },
];

function TOCPage({ reportTitle }: { reportTitle: string }) {
  return (
    <PageShell>
      <PageHeader reportTitle={reportTitle} section="Table of Contents" />
      <Content>
        <SectionTitle number="—" title="Table of Contents" />
        <div style={{ marginTop: 12 }}>
          {TOC_ITEMS.map((item) => (
            <div key={item.page} style={{ display: "flex", alignItems: "center", marginBottom: 14, gap: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: COLORS.ACCENT_LIGHT, width: 28, flexShrink: 0 }}>{item.num}</div>
              <div style={{ fontSize: 13, fontWeight: 500, color: COLORS.INK }}>{item.title}</div>
              <div style={{ flex: 1, borderBottom: `1px dotted ${COLORS.RULE_STRONG}`, margin: "0 8px", height: 1, alignSelf: "center", marginTop: 4 }} />
              <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.INK_MUTED, flexShrink: 0 }}>{item.page}</div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 40, background: COLORS.SURFACE, borderRadius: 8, padding: "16px 20px", border: `1px solid ${COLORS.RULE}` }}>
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: COLORS.INK_DIM, marginBottom: 8 }}>About this report</div>
          <p style={{ fontSize: 11, color: COLORS.INK_MUTED, lineHeight: 1.65, margin: 0 }}>
            This report provides a comprehensive monthly analysis of Endpoint Detection &amp; Response (EDR) activity across the monitored environment. Data is sourced directly from detection logs, infrastructure asset inventory, and EDR endpoint telemetry. All figures reflect the reporting period unless otherwise stated.
          </p>
        </div>
      </Content>
      <PageFooter page={2} total={10} />
    </PageShell>
  );
}

// ─── Page 3 — Executive Summary ──────────────────────────────────────────────

function ExecSummaryPage({ reportTitle, m1Count, m2Count, m3Count, coverage, activeThreatCount, unresolvedCount, sitesCount, csv3Data, csv4Data, insightText, classificationCounts, scope }: ReportDocumentProps & { reportTitle: string }) {
  const kpis = [
    { label: "Total Detections", value: formatNumber(m3Count), accent: COLORS.ACCENT },
    { label: "Active Threats",   value: formatNumber(activeThreatCount), accent: COLORS.CRITICAL },
    { label: "Endpoints Protected", value: formatNumber(csv4Data.length), accent: COLORS.MEDIUM },
    { label: "Agent Coverage",   value: formatPercent(coverage), accent: coverage >= 90 ? COLORS.LOW : coverage >= 70 ? COLORS.HIGH : COLORS.CRITICAL },
    { label: "Unresolved Incidents", value: formatNumber(unresolvedCount), accent: COLORS.HIGH },
    { label: "Sites Monitored", value: formatNumber(sitesCount), accent: COLORS.MATCHED },
  ];

  const classSorted = Object.entries(classificationCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const mom = m2Count > 0 ? ((m3Count - m2Count) / m2Count * 100) : 0;

  return (
    <PageShell>
      <PageHeader reportTitle={reportTitle} section="Executive Summary" />
      <Content>
        <SectionTitle number="03" title="Executive Summary" subtitle={`Reporting period: ${scope.m1.label} – ${scope.m3.label}`} />

        {/* KPI Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
          {kpis.map((k) => <MetricTile key={k.label} {...k} />)}
        </div>

        {/* Insight callout */}
        <CalloutBox edge={COLORS.FIND_EDGE} bg={COLORS.FIND_BG} label="Key Insight">
          {insightText}
        </CalloutBox>

        {/* MoM delta callout */}
        <CalloutBox edge={mom > 0 ? COLORS.WARN_EDGE : COLORS.REC_EDGE} bg={mom > 0 ? COLORS.WARN_BG : COLORS.REC_BG} label="Month-over-Month">
          Detections {mom > 0 ? "increased" : "decreased"} by {Math.abs(mom).toFixed(1)}% from {scope.m2.shortLabel} ({formatNumber(m2Count)}) to {scope.m3.shortLabel} ({formatNumber(m3Count)}).
          {" "}Prior month ({scope.m1.shortLabel}): {formatNumber(m1Count)} detections.
        </CalloutBox>

        {/* Classification breakdown */}
        <H2>Detection Classification — {scope.m3.shortLabel}</H2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {classSorted.map(([name, count]) => {
            const pct = m3Count > 0 ? (count / m3Count) * 100 : 0;
            return (
              <div key={name} style={{ display: "flex", alignItems: "center", gap: 8, background: COLORS.SURFACE, borderRadius: 6, padding: "6px 10px" }}>
                <ConfidenceBadge level={name} />
                <div style={{ flex: 1, height: 4, background: COLORS.RULE, borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: CONFIDENCE_COLORS[name] ?? COLORS.ACCENT, borderRadius: 2 }} />
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: COLORS.INK, minWidth: 30, textAlign: "right" }}>{formatNumber(count)}</div>
              </div>
            );
          })}
        </div>

        <CalloutBox edge={COLORS.REC_EDGE} bg={COLORS.REC_BG} label="Recommendations">
          Review all Critical and High-confidence detections for escalation. Validate agent coverage for sites below 80%. Ensure unresolved incidents are triaged within 24 hours per SLA.
        </CalloutBox>
      </Content>
      <PageFooter page={3} total={10} />
    </PageShell>
  );
}

// ─── Page 4 — Detection Trends ───────────────────────────────────────────────

function DetectionTrendsPage({ reportTitle, momData, scope, m1Count, m2Count, m3Count }: ReportDocumentProps & { reportTitle: string }) {
  const confidenceData = [scope.m1, scope.m2, scope.m3].map((m) => {
    const byLevel: Record<string, number> = { Critical: 0, High: 0, Medium: 0, Low: 0, Suspicious: 0 };
    m.detections.forEach((d) => { if (byLevel[d.confidenceLevel] !== undefined) byLevel[d.confidenceLevel]++; });
    return { month: m.shortLabel, ...byLevel };
  });

  return (
    <PageShell>
      <PageHeader reportTitle={reportTitle} section="Detection Trends" />
      <Content>
        <SectionTitle number="04" title="Detection Trends" subtitle="Month-over-month detection volume and confidence-level breakdown" />

        <H2>Month-over-Month Comparison by Classification</H2>
        {/* Table header */}
        <TableHeader cols={[
          { label: "Category", width: 3 },
          { label: scope.m1.shortLabel, width: 1, align: "right" },
          { label: scope.m2.shortLabel, width: 1, align: "right" },
          { label: scope.m3.shortLabel, width: 1, align: "right" },
          { label: "Change", width: 1.2, align: "right" },
        ]} />
        {momData.slice(0, 8).map((row, i) => (
          <div key={i} style={{ display: "flex", background: i % 2 === 0 ? COLORS.SURFACE : COLORS.PAGE, borderBottom: `1px solid ${COLORS.RULE}`, padding: "7px 0" }}>
            <div style={{ flex: 3, fontSize: 10, color: COLORS.INK, paddingLeft: 10 }}>{row.category}</div>
            <div style={{ flex: 1, fontSize: 10, color: COLORS.INK_MUTED, textAlign: "right", paddingRight: 8 }}>{formatNumber(row.m1)}</div>
            <div style={{ flex: 1, fontSize: 10, color: COLORS.INK_MUTED, textAlign: "right", paddingRight: 8 }}>{formatNumber(row.m2)}</div>
            <div style={{ flex: 1, fontSize: 10, color: COLORS.INK, fontWeight: 600, textAlign: "right", paddingRight: 8 }}>{formatNumber(row.m3)}</div>
            <div style={{ flex: 1.2, fontSize: 10, fontWeight: 700, color: row.change > 0 ? COLORS.CRITICAL : row.change < 0 ? COLORS.LOW : COLORS.INK_MUTED, textAlign: "right", paddingRight: 8 }}>
              {row.change > 0 ? "+" : ""}{row.change.toFixed(1)}%
            </div>
          </div>
        ))}

        <H2>Detection Confidence Levels — 3-Month Comparison</H2>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <BarChart width={PDF.CONTENT_W} height={220} data={confidenceData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={COLORS.RULE} />
            <XAxis dataKey="month" tick={{ fontSize: 10, fill: COLORS.INK_MUTED }} />
            <YAxis tick={{ fontSize: 10, fill: COLORS.INK_MUTED }} />
            <Tooltip contentStyle={{ fontSize: 11, background: "#fff", border: `1px solid ${COLORS.RULE}` }} />
            <Legend wrapperStyle={{ fontSize: 10 }} />
            {Object.entries(CONFIDENCE_COLORS).map(([key, color]) => (
              <Bar key={key} dataKey={key} stackId="a" fill={color} />
            ))}
          </BarChart>
        </div>
        <FigureCaption n={1} text="Stacked detection count by confidence level across the 3-month reporting window" />
      </Content>
      <PageFooter page={4} total={10} />
    </PageShell>
  );
}

// ─── Page 5 — Threat Landscape ───────────────────────────────────────────────

function ThreatLandscapePage({ reportTitle, topThreats, topEngines, scope }: ReportDocumentProps & { reportTitle: string }) {
  return (
    <PageShell>
      <PageHeader reportTitle={reportTitle} section="Threat Landscape" />
      <Content>
        <SectionTitle number="05" title="Threat Landscape" subtitle={`Top threats and detecting engines — ${scope.m3.label}`} />

        <H2>Top 10 Detected Threats</H2>
        <TableHeader cols={[
          { label: "#", width: 0.4 },
          { label: "Threat Name", width: 5 },
          { label: "Classification", width: 2 },
          { label: "Count", width: 1, align: "right" },
        ]} />
        {topThreats.slice(0, 10).map((t, i) => {
          const cls = scope.m3.detections.find((d) => d.threatDetails === t.name)?.classification ?? "";
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", background: i % 2 === 0 ? COLORS.SURFACE : COLORS.PAGE, borderBottom: `1px solid ${COLORS.RULE}`, padding: "6px 0" }}>
              <div style={{ flex: 0.4, fontSize: 9, color: COLORS.INK_DIM, paddingLeft: 10 }}>{i + 1}</div>
              <div style={{ flex: 5, fontSize: 10, color: COLORS.INK, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</div>
              <div style={{ flex: 2 }}>{cls && <ConfidenceBadge level={cls} />}</div>
              <div style={{ flex: 1, fontSize: 10, fontWeight: 700, color: COLORS.ACCENT, textAlign: "right", paddingRight: 8 }}>{formatNumber(t.count)}</div>
            </div>
          );
        })}

        <H2>Top 5 Detecting Engines</H2>
        {topEngines.slice(0, 5).map((e, i) => {
          const maxCount = topEngines[0]?.count ?? 1;
          const pct = (e.count / maxCount) * 100;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <div style={{ fontSize: 10, color: COLORS.INK, minWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</div>
              <div style={{ flex: 1, height: 10, background: COLORS.RULE, borderRadius: 5, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: CHART_PALETTE[i], borderRadius: 5 }} />
              </div>
              <div style={{ fontSize: 10, fontWeight: 700, color: COLORS.INK, minWidth: 40, textAlign: "right" }}>{formatNumber(e.count)}</div>
            </div>
          );
        })}
        <FigureCaption n={2} text="Detection count by engine for the most recent reporting month" />
      </Content>
      <PageFooter page={5} total={10} />
    </PageShell>
  );
}

// ─── Page 6 — Endpoint Coverage ──────────────────────────────────────────────

function EndpointCoveragePage({ reportTitle, coverage, csv3Data, csv4Data, topEngines, scope }: ReportDocumentProps & { reportTitle: string }) {
  const coverageColor = coverage >= 90 ? COLORS.LOW : coverage >= 70 ? COLORS.HIGH : COLORS.CRITICAL;
  const osCounts: Record<string, number> = {};
  csv4Data.forEach((e) => {
    const key = e.os ? e.os.split(" ")[0] : "Unknown";
    osCounts[key] = (osCounts[key] || 0) + 1;
  });
  const osData = Object.entries(osCounts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, value]) => ({ name, value }));
  const maxOS = osData[0]?.value ?? 1;

  return (
    <PageShell>
      <PageHeader reportTitle={reportTitle} section="Endpoint Coverage" />
      <Content>
        <SectionTitle number="06" title="Endpoint Coverage" subtitle="Agent deployment status and infrastructure alignment" />

        {/* Large coverage stat */}
        <div style={{ display: "flex", gap: 16, marginBottom: 20 }}>
          <div style={{ background: COLORS.SURFACE, border: `1px solid ${COLORS.RULE}`, borderRadius: 10, padding: "20px 28px", textAlign: "center", minWidth: 160 }}>
            <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: COLORS.INK_DIM, marginBottom: 6 }}>Agent Coverage</div>
            <div style={{ fontSize: 48, fontWeight: 900, color: coverageColor, lineHeight: 1 }}>{Math.round(coverage)}<span style={{ fontSize: 20 }}>%</span></div>
          </div>
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <MetricTile label="EDR Endpoints" value={formatNumber(csv4Data.length)} accent={COLORS.MEDIUM} />
            <MetricTile label="Infra Assets" value={formatNumber(csv3Data.length)} accent={COLORS.ACCENT} />
            <MetricTile label="Gap (Unprotected)" value={formatNumber(Math.max(0, csv3Data.length - csv4Data.length))} accent={COLORS.CRITICAL} />
            <MetricTile label="Coverage Status" value={coverage >= 90 ? "Good" : coverage >= 70 ? "Fair" : "Critical"} accent={coverageColor} />
          </div>
        </div>

        <H2>OS Distribution — EDR Endpoints</H2>
        {osData.map((os, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <div style={{ fontSize: 10, color: COLORS.INK, minWidth: 90, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{os.name}</div>
            <div style={{ flex: 1, height: 10, background: COLORS.RULE, borderRadius: 5, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${(os.value / maxOS) * 100}%`, background: CHART_PALETTE[i % CHART_PALETTE.length], borderRadius: 5 }} />
            </div>
            <div style={{ fontSize: 10, fontWeight: 600, color: COLORS.INK, minWidth: 40, textAlign: "right" }}>{formatNumber(os.value)}</div>
          </div>
        ))}
        <FigureCaption n={3} text="Operating system distribution across all EDR-enrolled endpoints" />

        <CalloutBox edge={coverage >= 90 ? COLORS.REC_EDGE : COLORS.WARN_EDGE} bg={coverage >= 90 ? COLORS.REC_BG : COLORS.WARN_BG} label={coverage >= 90 ? "Coverage Assessment" : "Coverage Warning"}>
          {coverage >= 90
            ? `Agent coverage is strong at ${Math.round(coverage)}%. Continue to monitor new asset onboarding to maintain this level.`
            : `Agent coverage of ${Math.round(coverage)}% is below the 90% target. ${Math.max(0, csv3Data.length - csv4Data.length)} assets are currently unprotected. Immediate remediation is recommended.`}
        </CalloutBox>
      </Content>
      <PageFooter page={6} total={10} />
    </PageShell>
  );
}

// ─── Page 7 — Regional Distribution ─────────────────────────────────────────

function RegionalPage({ reportTitle, siteRiskData, scope, csv4Data }: ReportDocumentProps & { reportTitle: string }) {
  const maxScore = siteRiskData[0]?.score ?? 1;
  return (
    <PageShell>
      <PageHeader reportTitle={reportTitle} section="Regional Distribution" />
      <Content>
        <SectionTitle number="07" title="Regional Distribution" subtitle="Per-site detection volume, endpoint count, and composite risk score" />

        <TableHeader cols={[
          { label: "Site", width: 3 },
          { label: scope.m2.shortLabel, width: 1, align: "right" },
          { label: scope.m3.shortLabel, width: 1, align: "right" },
          { label: "Change", width: 1.2, align: "right" },
          { label: "Endpoints", width: 1, align: "right" },
          { label: "Risk Score", width: 2 },
        ]} />
        {siteRiskData.slice(0, 12).map((row, i) => {
          const m2c = scope.m2.detections.filter((d) => d.site === row.site).length;
          const m3c = scope.m3.detections.filter((d) => d.site === row.site).length;
          const change = m2c > 0 ? ((m3c - m2c) / m2c) * 100 : 0;
          const eps = csv4Data.filter((e) => e.site === row.site).length;
          const riskPct = maxScore > 0 ? (row.score / maxScore) * 100 : 0;
          const riskColor = row.score > maxScore * 0.7 ? COLORS.CRITICAL : row.score > maxScore * 0.4 ? COLORS.HIGH : COLORS.LOW;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", background: i % 2 === 0 ? COLORS.SURFACE : COLORS.PAGE, borderBottom: `1px solid ${COLORS.RULE}`, padding: "7px 0" }}>
              <div style={{ flex: 3, fontSize: 10, color: COLORS.INK, paddingLeft: 10, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.site}</div>
              <div style={{ flex: 1, fontSize: 10, color: COLORS.INK_MUTED, textAlign: "right", paddingRight: 6 }}>{formatNumber(m2c)}</div>
              <div style={{ flex: 1, fontSize: 10, fontWeight: 600, color: COLORS.INK, textAlign: "right", paddingRight: 6 }}>{formatNumber(m3c)}</div>
              <div style={{ flex: 1.2, fontSize: 10, fontWeight: 700, color: change > 0 ? COLORS.CRITICAL : COLORS.LOW, textAlign: "right", paddingRight: 6 }}>{change > 0 ? "+" : ""}{change.toFixed(1)}%</div>
              <div style={{ flex: 1, fontSize: 10, color: COLORS.INK_MUTED, textAlign: "right", paddingRight: 6 }}>{formatNumber(eps)}</div>
              <div style={{ flex: 2, paddingLeft: 8, paddingRight: 8 }}>
                <div style={{ height: 8, background: COLORS.RULE, borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${riskPct}%`, background: riskColor, borderRadius: 4 }} />
                </div>
              </div>
            </div>
          );
        })}

        <H2>Weekly Detection Activity — 12-Week View</H2>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <BarChart width={PDF.CONTENT_W} height={180} data={[]} /* filled below */ margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={COLORS.RULE} />
            <XAxis dataKey="week" tick={{ fontSize: 8, fill: COLORS.INK_DIM }} interval={1} />
            <YAxis tick={{ fontSize: 9, fill: COLORS.INK_DIM }} />
            <Tooltip contentStyle={{ fontSize: 10, background: "#fff", border: `1px solid ${COLORS.RULE}` }} />
            <Bar dataKey="count" fill={COLORS.ACCENT} radius={[3, 3, 0, 0]} />
          </BarChart>
        </div>
      </Content>
      <PageFooter page={7} total={10} />
    </PageShell>
  );
}

function RegionalPageWithData({ reportTitle, siteRiskData, scope, csv4Data, weeklyData, ...rest }: ReportDocumentProps & { reportTitle: string }) {
  const maxScore = siteRiskData[0]?.score ?? 1;
  return (
    <PageShell>
      <PageHeader reportTitle={reportTitle} section="Regional Distribution" />
      <Content>
        <SectionTitle number="07" title="Regional Distribution" subtitle="Per-site detection volume, endpoint count, and composite risk score" />

        <TableHeader cols={[
          { label: "Site", width: 3 },
          { label: scope.m2.shortLabel, width: 1, align: "right" },
          { label: scope.m3.shortLabel, width: 1, align: "right" },
          { label: "Change", width: 1.2, align: "right" },
          { label: "Endpoints", width: 1, align: "right" },
          { label: "Risk Score", width: 2 },
        ]} />
        {siteRiskData.slice(0, 10).map((row, i) => {
          const m2c = scope.m2.detections.filter((d) => d.site === row.site).length;
          const m3c = scope.m3.detections.filter((d) => d.site === row.site).length;
          const change = m2c > 0 ? ((m3c - m2c) / m2c) * 100 : 0;
          const eps = csv4Data.filter((e) => e.site === row.site).length;
          const riskPct = maxScore > 0 ? (row.score / maxScore) * 100 : 0;
          const riskColor = row.score > maxScore * 0.7 ? COLORS.CRITICAL : row.score > maxScore * 0.4 ? COLORS.HIGH : COLORS.LOW;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", background: i % 2 === 0 ? COLORS.SURFACE : COLORS.PAGE, borderBottom: `1px solid ${COLORS.RULE}`, padding: "7px 0" }}>
              <div style={{ flex: 3, fontSize: 10, color: COLORS.INK, paddingLeft: 10, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.site}</div>
              <div style={{ flex: 1, fontSize: 10, color: COLORS.INK_MUTED, textAlign: "right", paddingRight: 6 }}>{formatNumber(m2c)}</div>
              <div style={{ flex: 1, fontSize: 10, fontWeight: 600, color: COLORS.INK, textAlign: "right", paddingRight: 6 }}>{formatNumber(m3c)}</div>
              <div style={{ flex: 1.2, fontSize: 10, fontWeight: 700, color: change > 0 ? COLORS.CRITICAL : COLORS.LOW, textAlign: "right", paddingRight: 6 }}>{change > 0 ? "+" : ""}{change.toFixed(1)}%</div>
              <div style={{ flex: 1, fontSize: 10, color: COLORS.INK_MUTED, textAlign: "right", paddingRight: 6 }}>{formatNumber(eps)}</div>
              <div style={{ flex: 2, paddingLeft: 8, paddingRight: 8 }}>
                <div style={{ height: 8, background: COLORS.RULE, borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${riskPct}%`, background: riskColor, borderRadius: 4 }} />
                </div>
              </div>
            </div>
          );
        })}

        <H2>12-Week Detection Activity</H2>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <BarChart width={PDF.CONTENT_W} height={190} data={weeklyData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={COLORS.RULE} />
            <XAxis dataKey="week" tick={{ fontSize: 8, fill: COLORS.INK_DIM }} interval={1} />
            <YAxis tick={{ fontSize: 9, fill: COLORS.INK_DIM }} />
            <Tooltip contentStyle={{ fontSize: 10, background: "#fff", border: `1px solid ${COLORS.RULE}` }} />
            <Bar dataKey="count" fill={COLORS.ACCENT} radius={[3, 3, 0, 0]} />
          </BarChart>
        </div>
        <FigureCaption n={4} text="Weekly detection count across the full 12-week reporting window" />
      </Content>
      <PageFooter page={7} total={10} />
    </PageShell>
  );
}

// ─── Page 8 — Reconciliation ─────────────────────────────────────────────────

function ReconciliationPage({ reportTitle, recon, csv3Data, csv4Data }: ReportDocumentProps & { reportTitle: string }) {
  const total = csv3Data.length;
  const matchedPct = total > 0 ? (recon.matchedCount / total) * 100 : 0;
  const unprotPct = total > 0 ? (recon.unprotectedCount / total) * 100 : 0;

  return (
    <PageShell>
      <PageHeader reportTitle={reportTitle} section="Infra ↔ EDR Reconciliation" />
      <Content>
        <SectionTitle number="08" title="Infra ↔ EDR Reconciliation" subtitle="Cross-referencing infrastructure asset inventory with EDR agent deployment" />

        {/* 3 KPI tiles */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
          <div style={{ background: "rgba(5,150,105,0.07)", border: `1px solid ${COLORS.MATCHED}`, borderRadius: 10, padding: "16px 18px" }}>
            <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: COLORS.MATCHED, marginBottom: 6 }}>Protected (Matched)</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: COLORS.MATCHED }}>{formatNumber(recon.matchedCount)}</div>
            <div style={{ fontSize: 10, color: COLORS.INK_MUTED, marginTop: 4 }}>{matchedPct.toFixed(1)}% of infra assets</div>
          </div>
          <div style={{ background: "rgba(220,38,38,0.07)", border: `1px solid ${COLORS.UNPROTECTED}`, borderRadius: 10, padding: "16px 18px" }}>
            <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: COLORS.UNPROTECTED, marginBottom: 6 }}>Unprotected Assets</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: COLORS.UNPROTECTED }}>{formatNumber(recon.unprotectedCount)}</div>
            <div style={{ fontSize: 10, color: COLORS.INK_MUTED, marginTop: 4 }}>{unprotPct.toFixed(1)}% of infra assets</div>
          </div>
          <div style={{ background: "rgba(99,102,241,0.07)", border: `1px solid ${COLORS.GHOST}`, borderRadius: 10, padding: "16px 18px" }}>
            <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: COLORS.GHOST, marginBottom: 6 }}>Ghost Agents</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: COLORS.GHOST }}>{formatNumber(recon.ghostCount)}</div>
            <div style={{ fontSize: 10, color: COLORS.INK_MUTED, marginTop: 4 }}>Agents with no matching asset</div>
          </div>
        </div>

        {recon.unprotectedCount > 0 && (
          <>
            <CalloutBox edge={COLORS.WARN_EDGE} bg={COLORS.WARN_BG} label="Action Required">
              {recon.unprotectedCount} infrastructure assets have no corresponding EDR agent. These endpoints represent a blind spot in your security coverage and should be remediated immediately.
            </CalloutBox>

            <H2>Unprotected Assets — Top 10</H2>
            <TableHeader cols={[
              { label: "Asset Tag", width: 2 },
              { label: "Serial", width: 2 },
              { label: "Site", width: 2 },
              { label: "Department", width: 2 },
              { label: "Type", width: 1.5 },
            ]} />
            {recon.unprotectedAssets.slice(0, 10).map((a, i) => (
              <div key={i} style={{ display: "flex", background: i % 2 === 0 ? COLORS.SURFACE : COLORS.PAGE, borderBottom: `1px solid ${COLORS.RULE}`, padding: "6px 0" }}>
                <div style={{ flex: 2, fontSize: 9, color: COLORS.INK, paddingLeft: 10, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.assetTag}</div>
                <div style={{ flex: 2, fontSize: 9, color: COLORS.INK_MUTED, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.serialNumber.substring(0, 12)}</div>
                <div style={{ flex: 2, fontSize: 9, color: COLORS.INK_MUTED, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.site}</div>
                <div style={{ flex: 2, fontSize: 9, color: COLORS.INK_MUTED, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.userDepartment}</div>
                <div style={{ flex: 1.5, fontSize: 9, color: COLORS.INK_MUTED, paddingRight: 8 }}>{a.productType}</div>
              </div>
            ))}
          </>
        )}
      </Content>
      <PageFooter page={8} total={10} />
    </PageShell>
  );
}

// ─── Page 9 — Methodology ────────────────────────────────────────────────────

function MethodologyPage({ reportTitle, scope, generatedDate }: ReportDocumentProps & { reportTitle: string }) {
  const sections = [
    {
      title: "Detection Data (CSV 1 & 2)",
      body: `Detection records are sourced from the SentinelOne EDR platform export, encompassing all detections reported during ${scope.m1.label} (M1), ${scope.m2.label} (M2), and ${scope.m3.label} (M3). Each record includes threat details, classification, confidence level, analyst verdict, incident status, and remediation actions taken.`,
    },
    {
      title: "Infrastructure Asset Inventory (CSV 3)",
      body: "The infrastructure asset register is exported from the organisation's IT asset management system (ITAM). It lists all known physical endpoints with asset tags, serial numbers, product types, assigned users, sites, and departments. This dataset serves as the authoritative source for what devices should be protected.",
    },
    {
      title: "EDR Endpoint List (CSV 4)",
      body: "The EDR endpoint export provides a snapshot of all devices currently enrolled in the EDR platform. Agent version, health status, OS, last-active timestamp, and network details are included. Serial numbers are used to cross-reference against the infrastructure inventory.",
    },
    {
      title: "Reconciliation Methodology",
      body: "Infrastructure assets are matched to EDR endpoints by serial number. A match indicates a protected asset. Assets with no matching EDR serial number are classified as Unprotected. EDR endpoints with no matching infrastructure record are classified as Ghost Agents and may indicate unauthorised or untracked devices.",
    },
    {
      title: "Risk Score Calculation",
      body: "Site risk scores are computed as: (total weighted detections) ÷ (number of endpoints at site). Detection weights are: Critical = 5, High = 4, Medium = 3, Low = 2, Suspicious = 1. Higher scores indicate a higher incident-per-endpoint density and elevated site risk.",
    },
  ];

  return (
    <PageShell>
      <PageHeader reportTitle={reportTitle} section="Methodology & Data Sources" />
      <Content>
        <SectionTitle number="09" title="Methodology & Data Sources" subtitle={`Data current as of ${generatedDate}`} />
        {sections.map((s, i) => (
          <div key={i} style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: COLORS.INK, marginBottom: 5 }}>{s.title}</div>
            <p style={{ fontSize: 11, color: COLORS.INK_MUTED, lineHeight: 1.65, margin: 0 }}>{s.body}</p>
          </div>
        ))}
        <CalloutBox edge={COLORS.INFO_EDGE} bg={COLORS.INFO_BG} label="Data Freshness">
          All data in this report was processed at time of generation ({generatedDate}). The figures reflect the state of the environment as represented by the uploaded CSV files. For real-time metrics, refer to the live dashboard.
        </CalloutBox>
      </Content>
      <PageFooter page={9} total={10} />
    </PageShell>
  );
}

// ─── Page 10 — Appendix ──────────────────────────────────────────────────────

function AppendixPage({ reportTitle, recon, scope, topThreats }: ReportDocumentProps & { reportTitle: string }) {
  const allDets = [...scope.m1.detections, ...scope.m2.detections, ...scope.m3.detections];
  const allThreatSet: Record<string, { m1: number; m2: number; m3: number }> = {};
  topThreats.slice(0, 20).forEach((t) => {
    allThreatSet[t.name] = {
      m1: scope.m1.detections.filter((d) => d.threatDetails === t.name).length,
      m2: scope.m2.detections.filter((d) => d.threatDetails === t.name).length,
      m3: scope.m3.detections.filter((d) => d.threatDetails === t.name).length,
    };
  });

  return (
    <PageShell>
      <PageHeader reportTitle={reportTitle} section="Appendix" />
      <Content>
        <SectionTitle number="10" title="Appendix" subtitle="Extended threat detail and full unprotected asset register" />

        <H2>Threat Activity — All 3 Months (Top 20)</H2>
        <TableHeader cols={[
          { label: "Threat Name", width: 5 },
          { label: scope.m1.shortLabel, width: 1, align: "right" },
          { label: scope.m2.shortLabel, width: 1, align: "right" },
          { label: scope.m3.shortLabel, width: 1, align: "right" },
          { label: "Total", width: 1, align: "right" },
        ]} />
        {Object.entries(allThreatSet).map(([name, counts], i) => (
          <div key={i} style={{ display: "flex", background: i % 2 === 0 ? COLORS.SURFACE : COLORS.PAGE, borderBottom: `1px solid ${COLORS.RULE}`, padding: "5px 0" }}>
            <div style={{ flex: 5, fontSize: 9, color: COLORS.INK, paddingLeft: 10, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</div>
            <div style={{ flex: 1, fontSize: 9, color: COLORS.INK_MUTED, textAlign: "right", paddingRight: 6 }}>{formatNumber(counts.m1)}</div>
            <div style={{ flex: 1, fontSize: 9, color: COLORS.INK_MUTED, textAlign: "right", paddingRight: 6 }}>{formatNumber(counts.m2)}</div>
            <div style={{ flex: 1, fontSize: 9, fontWeight: 600, color: COLORS.INK, textAlign: "right", paddingRight: 6 }}>{formatNumber(counts.m3)}</div>
            <div style={{ flex: 1, fontSize: 9, fontWeight: 700, color: COLORS.ACCENT, textAlign: "right", paddingRight: 6 }}>{formatNumber(counts.m1 + counts.m2 + counts.m3)}</div>
          </div>
        ))}

        {recon.unprotectedCount > 10 && (
          <>
            <H2>Unprotected Assets — Full Register ({recon.unprotectedCount} total)</H2>
            <p style={{ fontSize: 10, color: COLORS.INK_MUTED, marginBottom: 8 }}>Showing first 15 of {recon.unprotectedCount} unprotected assets. Full list available in the dashboard.</p>
            <TableHeader cols={[
              { label: "Asset Tag", width: 1.5 },
              { label: "Serial", width: 1.5 },
              { label: "Site", width: 1.5 },
              { label: "Type", width: 1 },
            ]} />
            {recon.unprotectedAssets.slice(10, 25).map((a, i) => (
              <div key={i} style={{ display: "flex", background: i % 2 === 0 ? COLORS.SURFACE : COLORS.PAGE, borderBottom: `1px solid ${COLORS.RULE}`, padding: "5px 0" }}>
                <div style={{ flex: 1.5, fontSize: 9, color: COLORS.INK, paddingLeft: 10 }}>{a.assetTag}</div>
                <div style={{ flex: 1.5, fontSize: 9, color: COLORS.INK_MUTED }}>{a.serialNumber.substring(0, 12)}</div>
                <div style={{ flex: 1.5, fontSize: 9, color: COLORS.INK_MUTED }}>{a.site}</div>
                <div style={{ flex: 1, fontSize: 9, color: COLORS.INK_MUTED, paddingRight: 8 }}>{a.productType}</div>
              </div>
            ))}
          </>
        )}
      </Content>
      <PageFooter page={10} total={10} />
    </PageShell>
  );
}

// ─── Main Export ─────────────────────────────────────────────────────────────

export function ReportDocument(props: ReportDocumentProps) {
  const reportTitle = `EDR Monthly Security Report — ${props.scope.m3.label}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", width: PDF.PAGE_W }}>
      <CoverPage reportTitle={reportTitle} monthLabel={props.scope.m3.label} generatedDate={props.generatedDate} scope={props.scope} />
      <TOCPage reportTitle={reportTitle} />
      <ExecSummaryPage {...props} reportTitle={reportTitle} />
      <DetectionTrendsPage {...props} reportTitle={reportTitle} />
      <ThreatLandscapePage {...props} reportTitle={reportTitle} />
      <EndpointCoveragePage {...props} reportTitle={reportTitle} />
      <RegionalPageWithData {...props} reportTitle={reportTitle} />
      <ReconciliationPage {...props} reportTitle={reportTitle} />
      <MethodologyPage {...props} reportTitle={reportTitle} />
      <AppendixPage {...props} reportTitle={reportTitle} />
    </div>
  );
}
