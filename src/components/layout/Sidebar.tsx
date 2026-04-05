"use client";

import React from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import type { PageRoute } from "@/types";
import {
  Upload, LayoutDashboard, TrendingUp, Shield, Monitor,
  Globe, GitCompare, FileDown, ChevronLeft, ChevronRight
} from "lucide-react";

const NAV_ITEMS: { id: PageRoute; label: string; icon: React.ElementType }[] = [
  { id: "upload", label: "Upload Data", icon: Upload },
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "detection-trends", label: "Detection Trends", icon: TrendingUp },
  { id: "threat-landscape", label: "Threat Landscape", icon: Shield },
  { id: "endpoint-coverage", label: "Endpoint Coverage", icon: Monitor },
  { id: "regional", label: "Regional Distribution", icon: Globe },
  { id: "reconciliation", label: "Infra ↔ EDR", icon: GitCompare },
  { id: "report", label: "Download Report", icon: FileDown },
];

export default function Sidebar() {
  const { currentPage, setCurrentPage, sidebarCollapsed, setSidebarCollapsed, hasData } = useDashboard();

  return (
    <aside
      className="sidebar-transition fixed left-0 top-0 h-screen z-40 flex flex-col"
      style={{
        width: sidebarCollapsed ? "var(--sidebar-collapsed)" : "var(--sidebar-width)",
        background: "var(--bg-app)",
        borderRight: "1px solid var(--border-subtle)",
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b flex-shrink-0" style={{ borderColor: "var(--border-subtle)" }}>
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: "linear-gradient(135deg, var(--bg-surface), var(--bg-elevated))",
            border: "1px solid var(--border-accent)",
            boxShadow: "0 0 10px rgba(155, 104, 250, 0.2)",
          }}
        >
          <Shield size={18} color="var(--color-accent)" />
        </div>
        {!sidebarCollapsed && (
          <div className="overflow-hidden">
            <div className="text-[14px] font-bold whitespace-nowrap" style={{ color: "var(--text-primary)" }}>EDR Dashboard</div>
            <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>Security Operations</div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 overflow-y-auto" style={{ padding: "12px 8px" }}>
        {NAV_ITEMS.map((item) => {
          const isActive = currentPage === item.id;
          const isDisabled = Boolean(item.id !== "upload" && !hasData);
          const Icon = item.icon;
          const isSeparator = item.id === "report";

          return (
            <React.Fragment key={item.id}>
              {isSeparator && (
                <div
                  className="my-2"
                  style={{ borderTop: "1px solid var(--border-subtle)", margin: "8px 4px" }}
                />
              )}
              <button
                onClick={() => !isDisabled && setCurrentPage(item.id)}
                disabled={isDisabled}
                className={`nav-item${isActive ? " active" : ""}`}
                style={{
                  color: isDisabled
                    ? "var(--text-muted)"
                    : isActive
                    ? "var(--text-primary)"
                    : "var(--text-secondary)",
                }}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <Icon
                  size={18}
                  className="flex-shrink-0"
                  style={{
                    minWidth: "var(--nav-icon-width)",
                    color: isActive ? "var(--color-accent)" : "inherit",
                  }}
                />
                {!sidebarCollapsed && (
                  <span className="whitespace-nowrap overflow-hidden text-ellipsis">{item.label}</span>
                )}
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        className="flex items-center justify-center h-12 border-t transition-colors duration-200 hover:bg-white/5 flex-shrink-0"
        style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
      >
        {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>
    </aside>
  );
}

