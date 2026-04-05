"use client";

import React, { useRef, useState, ReactNode } from "react";
import { MoreHorizontal, Download, Table, Copy, X } from "lucide-react";
import html2canvas from "html2canvas";

interface ChartCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  tableData?: { headers: string[]; rows: (string | number)[][] };
  className?: string;
}

export default function ChartCard({ title, subtitle, children, tableData, className = "" }: ChartCardProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showTable, setShowTable] = useState(false);

  const handleExportPNG = async () => {
    if (!chartRef.current) return;
    try {
      const canvas = await html2canvas(chartRef.current, {
        backgroundColor: "#111418",
        scale: 2,
      });
      const link = document.createElement("a");
      link.download = `${title.replace(/\s+/g, "_").toLowerCase()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (e) {
      console.error("Export failed:", e);
    }
    setShowMenu(false);
  };

  const handleCopyData = () => {
    if (!tableData) return;
    const text = [tableData.headers.join("\t"), ...tableData.rows.map(r => r.join("\t"))].join("\n");
    navigator.clipboard.writeText(text);
    setShowMenu(false);
  };

  return (
    <div
      className={`glass-card w-full relative overflow-hidden flex flex-col ${className}`}
    >
      {/* Card Header — dedicated section with proper inset padding + bottom separator */}
      <div
        className="flex items-start justify-between card-header-divider"
        style={{
          padding: "var(--card-header-pt, 20px) var(--card-padding-x, 24px) var(--card-header-pb, 16px) var(--card-padding-x, 24px)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--card-header-gap, 4px)" }}>
          <h3
            className="text-sm font-semibold"
            style={{ color: "var(--text-primary)", margin: 0, lineHeight: 1.3 }}
          >
            {title}
          </h3>
          {subtitle && (
            <p
              className="text-xs"
              style={{ color: "var(--text-secondary)", margin: 0, lineHeight: 1.4 }}
            >
              {subtitle}
            </p>
          )}
        </div>

        <div className="relative flex items-center gap-1 chart-menu" style={{ flexShrink: 0 }}>
          {tableData && (
            <button
              onClick={() => setShowTable(!showTable)}
              className="p-1.5 rounded-md transition-colors"
              style={{ color: showTable ? "var(--color-accent)" : "var(--text-muted)" }}
              title="View Data Table"
            >
              <Table size={14} />
            </button>
          )}
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1.5 rounded-md transition-colors"
            style={{ color: "var(--text-muted)" }}
          >
            <MoreHorizontal size={14} />
          </button>

          {showMenu && (
            <div
              className="absolute top-8 right-0 w-40 py-1.5 rounded-lg shadow-xl z-50"
              style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
            >
              <button
                onClick={handleExportPNG}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-colors hover:bg-white/5"
                style={{ color: "var(--text-secondary)" }}
              >
                <Download size={12} /> Export as PNG
              </button>
              {tableData && (
                <>
                  <button
                    onClick={() => { setShowTable(!showTable); setShowMenu(false); }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-colors hover:bg-white/5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <Table size={12} /> View as Table
                  </button>
                  <button
                    onClick={handleCopyData}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-colors hover:bg-white/5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <Copy size={12} /> Copy Data
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Card Body — all-side padding; chart content starts clearly below the header separator */}
      <div
        ref={chartRef}
        style={{
          paddingTop: "var(--space-4, 16px)",
          paddingLeft: "var(--card-padding-x, 24px)",
          paddingRight: "var(--card-padding-x, 24px)",
          paddingBottom: "var(--card-padding-y, 20px)",
          flex: 1,
        }}
      >
        {showTable && tableData ? (
          <div className="overflow-auto max-h-80">
            <table className="data-table">
              <thead>
                <tr>
                  {tableData.headers.map((h, i) => <th key={i}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {tableData.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => <td key={j}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
