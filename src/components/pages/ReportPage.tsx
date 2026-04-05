"use client";

import React, { useState, useRef } from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import EmptyState from "@/components/ui/EmptyState";
import { format } from "date-fns";
import { Download, FileText, Loader2, Shield } from "lucide-react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import {
  countBy, topN, generateInsightText, getAgentCoverage,
  getTotalDetections, getActiveThreats, getUnresolvedIncidents,
  getReconciliation, getMoMComparison, getWeeklyBreakdown,
  getSiteRiskScores, getDistinctSites,
} from "@/lib/analytics";
import { formatNumber, formatPercent } from "@/lib/utils";
import { ReportDocument } from "@/components/pdf/ReportDocument";

export default function ReportPage() {
  const { scope, csv3Data, csv4Data, hasData, addToast } = useDashboard();
  const [isGenerating, setIsGenerating] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  if (!hasData) return <EmptyState />;

  // ── All existing analytics — unchanged ────────────────────────────────────
  const m1Count = getTotalDetections(scope.m1);
  const m2Count = getTotalDetections(scope.m2);
  const m3Count = getTotalDetections(scope.m3);
  const coverage = getAgentCoverage(csv3Data, csv4Data);
  const activeThreatCount = getActiveThreats(scope.m3);
  const unresolvedCount = getUnresolvedIncidents(scope.m3);
  const sitesCount = getDistinctSites(csv4Data);
  const insightText = generateInsightText(scope);
  const momData = getMoMComparison(scope);
  const recon = getReconciliation(csv3Data, csv4Data);
  const classificationCounts = countBy(scope.m3.detections, (d) => d.classification);
  const topThreats = topN(countBy(scope.m3.detections, (d) => d.threatDetails), 20);
  const topEngines = topN(countBy(scope.m3.detections, (d) => d.detectingEngine), 5);
  const weeklyData = getWeeklyBreakdown(scope.m3.detections, scope);
  const siteRiskData = getSiteRiskScores(scope.m3.detections, csv4Data);
  const generatedDate = format(new Date(), "MMMM dd, yyyy");

  // ── PDF generation — html2canvas pipeline ────────────────────────────────
  const generatePDF = async () => {
    if (!reportRef.current) return;
    setIsGenerating(true);
    addToast("Generating PDF — this may take 20–30 seconds…", "info");

    try {
      await new Promise((r) => setTimeout(r, 200)); // let React flush any pending renders

      const pages = reportRef.current.querySelectorAll<HTMLElement>(".pdf-page");
      if (pages.length === 0) {
        addToast("No pages found. Please try again.", "error");
        setIsGenerating(false);
        return;
      }

      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const PAGE_W_MM = 210;
      const PAGE_H_MM = 297;

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];

        const canvas = await html2canvas(page, {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          backgroundColor: null,
          logging: false,
          imageTimeout: 20000,
          removeContainer: false,
        });

        const imgData = canvas.toDataURL("image/jpeg", 0.93);

        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, 0, PAGE_W_MM, PAGE_H_MM);
      }

      const fileName = `EDR_Monthly_Report_${scope.m3.label.replace(/\s+/g, "_")}.pdf`;
      pdf.save(fileName);
      addToast("PDF report generated successfully!", "success");
    } catch (err) {
      console.error("PDF generation error:", err);
      addToast("Failed to generate PDF. Please try again.", "error");
    }

    setIsGenerating(false);
  };

  // ── Props for the offscreen report component ──────────────────────────────
  const reportProps = {
    scope, csv3Data, csv4Data,
    m1Count, m2Count, m3Count,
    coverage, activeThreatCount, unresolvedCount, sitesCount,
    insightText, momData, recon,
    topThreats, topEngines, classificationCounts,
    weeklyData, siteRiskData, generatedDate,
  };

  const sections = [
    "Cover Page",
    "Table of Contents",
    "Executive Summary",
    "Detection Trends",
    "Threat Landscape",
    "Endpoint Coverage",
    "Regional Distribution",
    "Infra ↔ EDR Reconciliation",
    "Methodology & Data Sources",
    "Appendix",
  ];

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>Download Report</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Generate a comprehensive multi-page PDF report for {scope.m3.label}
        </p>
      </div>

      {/* Generate Report Card */}
      <div className="p-6 mb-6 rounded-xl" style={{ background: "var(--bg-surface)", border: "1px dashed #3D4D5C" }}>

        {/* Report Preview */}
        <div className="p-6 rounded-xl mb-6" style={{ background: "var(--bg-app)" }}>
          <div className="flex flex-col md:flex-row md:items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
              <Shield size={24} style={{ color: "var(--color-accent)" }} />
            </div>
            <div>
              <h2 className="text-[24px] font-bold text-white">EDR Monthly Security Report</h2>
              <p className="text-[14px] font-semibold mt-1" style={{ color: "var(--color-accent)" }}>
                {scope.m3.label} | {scope.m1.shortLabel} – {scope.m3.shortLabel} {scope.m3.year}
              </p>
            </div>
          </div>

          {/* Section list */}
          <div className="space-y-2 mb-6 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            {sections.map((section, i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-2 rounded-lg" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
                <FileText size={14} style={{ color: "var(--color-accent)" }} />
                <span className="font-medium" style={{ color: "var(--color-accent)", minWidth: 24 }}>{String(i + 1).padStart(2, "0")}</span>
                <span>{section}</span>
              </div>
            ))}
          </div>

          {/* Stats preview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 rounded-lg" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
            <div><div className="text-[13px] mb-1" style={{ color: "var(--text-secondary)" }}>Detections</div><div className="text-[24px] font-bold text-white">{formatNumber(m3Count)}</div></div>
            <div><div className="text-[13px] mb-1" style={{ color: "var(--text-secondary)" }}>Coverage</div><div className="text-[24px] font-bold text-white">{formatPercent(coverage)}</div></div>
            <div><div className="text-[13px] mb-1" style={{ color: "var(--text-secondary)" }}>Active Threats</div><div className="text-[24px] font-bold text-white">{formatNumber(activeThreatCount)}</div></div>
            <div><div className="text-[13px] mb-1" style={{ color: "var(--text-secondary)" }}>Unprotected</div><div className="text-[24px] font-bold text-white">{formatNumber(recon.unprotectedCount)}</div></div>
          </div>
        </div>

        {/* Actions */}
        <button
          id="generate-pdf-btn"
          onClick={generatePDF}
          disabled={isGenerating}
          className="flex items-center gap-2 px-6 py-3 rounded-lg text-[14px] font-semibold transition-all disabled:opacity-50 text-black hover:brightness-110"
          style={{ background: "var(--color-accent)", color: "white" }}
        >
          {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          {isGenerating ? "Generating PDF…" : "Generate PDF Report"}
        </button>
      </div>

      {/* ── Offscreen report (positioned off-screen left so charts render) ── */}
      <div
        ref={reportRef}
        aria-hidden="true"
        style={{
          position: "fixed",
          left: -10000,
          top: 0,
          visibility: "visible",
          zIndex: -1,
          pointerEvents: "none",
        }}
      >
        <ReportDocument {...reportProps} />
      </div>
    </div>
  );
}
