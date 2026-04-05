"use client";

import React from "react";
import { DashboardProvider, useDashboard } from "@/contexts/DashboardContext";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import ToastContainer from "@/components/ui/ToastContainer";
import UploadPage from "@/components/pages/UploadPage";
import OverviewPage from "@/components/pages/OverviewPage";
import DetectionTrendsPage from "@/components/pages/DetectionTrendsPage";
import ThreatLandscapePage from "@/components/pages/ThreatLandscapePage";
import EndpointCoveragePage from "@/components/pages/EndpointCoveragePage";
import RegionalPage from "@/components/pages/RegionalPage";
import ReconciliationPage from "@/components/pages/ReconciliationPage";
import ReportPage from "@/components/pages/ReportPage";

function DashboardContent() {
  const { currentPage, sidebarCollapsed } = useDashboard();

  const pages: Record<string, React.ReactNode> = {
    upload: <UploadPage />,
    overview: <OverviewPage />,
    "detection-trends": <DetectionTrendsPage />,
    "threat-landscape": <ThreatLandscapePage />,
    "endpoint-coverage": <EndpointCoveragePage />,
    regional: <RegionalPage />,
    reconciliation: <ReconciliationPage />,
    report: <ReportPage />,
  };

  return (
    <div className="flex" style={{ background: "var(--bg-app)", minHeight: "100vh" }}>
      <Sidebar />
      <div
        className="flex flex-col flex-1 min-w-0"
        style={{
          marginLeft: sidebarCollapsed ? "var(--sidebar-collapsed)" : "var(--sidebar-width)",
          transition: "margin-left 300ms cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        {currentPage !== "upload" && <Header />}
        <main
          className="flex-1 w-full box-border"
          style={{
            overflowY: "auto",
            overflowX: "hidden",
            padding: currentPage === "upload" ? "0" : "var(--page-padding-top) var(--page-padding-x) var(--space-8)",
            maxWidth: "100%",
            minHeight: "100vh",
          }}
        >
          <ErrorBoundary>
            {pages[currentPage] || null}
          </ErrorBoundary>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="glass-card p-8 max-w-md text-center">
            <div className="w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4"
              style={{ background: "rgba(239, 68, 68, 0.1)" }}>
              <span className="text-2xl">⚠️</span>
            </div>
            <h2 className="text-lg font-bold mb-2" style={{ color: "var(--text-primary)" }}>
              Something went wrong
            </h2>
            <p className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
              {this.state.error?.message || "An unexpected error occurred while rendering this chart."}
            </p>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white"
              style={{ background: "linear-gradient(135deg, #8B5CF6, #06B6D4)" }}
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Home() {
  return (
    <DashboardProvider>
      <DashboardContent />
    </DashboardProvider>
  );
}
