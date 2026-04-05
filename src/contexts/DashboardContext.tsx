"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import { subMonths, startOfMonth, endOfMonth, format } from "date-fns";
import type { DetectionRecord, InfraAsset, EDREndpoint, DateScope, MonthData, GlobalFilters, PageRoute } from "@/types";
import { parseDetectionCSV, parseInfraCSV, parseEDRCSV } from "@/lib/csv-parser";

interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface DashboardContextType {
  // Data
  csv1Data: DetectionRecord[];
  csv2Data: DetectionRecord[];
  csv3Data: InfraAsset[];
  csv4Data: EDREndpoint[];
  scope: DateScope;
  hasData: boolean;
  lastUpdated: Date | null;

  // Filters
  filters: GlobalFilters;
  setFilters: (filters: GlobalFilters) => void;
  availableSites: string[];
  availableGroups: string[];

  // Filtered data
  filteredM1: DetectionRecord[];
  filteredM2: DetectionRecord[];
  filteredM3: DetectionRecord[];

  // Navigation
  currentPage: PageRoute;
  setCurrentPage: (page: PageRoute) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;

  // Theme
  theme: "dark" | "light";
  toggleTheme: () => void;

  // Data loading
  loadCSVData: (csv1: string, csv2: string, csv3: string, csv4: string) => void;
  setManualScope: (month: number, year: number) => void;

  // Toasts
  toasts: ToastMessage[];
  addToast: (message: string, type: "success" | "error" | "info") => void;
  removeToast: (id: string) => void;
}

const DashboardContext = createContext<DashboardContextType | null>(null);

function computeScope(referenceMonth?: number, referenceYear?: number): DateScope {
  const now = new Date();
  let m3Date: Date;

  if (referenceMonth !== undefined && referenceYear !== undefined) {
    m3Date = new Date(referenceYear, referenceMonth, 1);
  } else {
    m3Date = subMonths(startOfMonth(now), 1);
  }

  const m2Date = subMonths(m3Date, 1);
  const m1Date = subMonths(m2Date, 1);

  const makeMonth = (d: Date): MonthData => ({
    label: format(d, "MMMM yyyy"),
    shortLabel: format(d, "MMM"),
    month: d.getMonth(),
    year: d.getFullYear(),
    startDate: startOfMonth(d),
    endDate: endOfMonth(d),
    detections: [],
  });

  return {
    m1: makeMonth(m1Date),
    m2: makeMonth(m2Date),
    m3: makeMonth(m3Date),
  };
}

function filterDetections(detections: DetectionRecord[], filters: GlobalFilters): DetectionRecord[] {
  let result = detections;
  if (filters.sites.length > 0) {
    result = result.filter(d => filters.sites.includes(d.site));
  }
  if (filters.groups.length > 0) {
    result = result.filter(d => filters.groups.includes(d.group));
  }
  if (filters.confidenceLevels.length > 0) {
    result = result.filter(d => filters.confidenceLevels.includes(d.confidenceLevel));
  }
  return result;
}

function assignDetectionsToMonth(detections: DetectionRecord[], month: MonthData): DetectionRecord[] {
  return detections.filter(d =>
    d.reportedTime >= month.startDate && d.reportedTime <= month.endDate
  );
}

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [csv1Data, setCsv1Data] = useState<DetectionRecord[]>([]);
  const [csv2Data, setCsv2Data] = useState<DetectionRecord[]>([]);
  const [csv3Data, setCsv3Data] = useState<InfraAsset[]>([]);
  const [csv4Data, setCsv4Data] = useState<EDREndpoint[]>([]);
  // Initialize scope to null — computeScope() calls new Date() which is non-deterministic
  // between the SSR pass (server timezone) and the first client render (browser timezone).
  // We compute it only after mount so that SSR and hydration are identical (both start null).
  const [scope, setScope] = useState<DateScope | null>(null);
  const [filters, setFilters] = useState<GlobalFilters>({
    dateRange: null,
    sites: [],
    groups: [],
    confidenceLevels: [],
  });
  const [currentPage, setCurrentPage] = useState<PageRoute>("upload");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const hasData = csv1Data.length > 0 || csv2Data.length > 0;

  // ── Initialise scope client-side only (avoids server-TZ vs browser-TZ mismatch) ──
  useEffect(() => {
    setScope(computeScope());
  }, []);

  // Restore from sessionStorage on mount
  useEffect(() => {
    try {
      const savedData = sessionStorage.getItem("edr_dashboard_data");
      if (savedData) {
        const parsed = JSON.parse(savedData);
        if (parsed.csv1) {
          const r1 = parseDetectionCSV(parsed.csv1);
          const r2 = parseDetectionCSV(parsed.csv2);
          const r3 = parseInfraCSV(parsed.csv3);
          const r4 = parseEDRCSV(parsed.csv4);
          setCsv1Data(r1.data);
          setCsv2Data(r2.data);
          setCsv3Data(r3.data);
          setCsv4Data(r4.data);
          setLastUpdated(new Date(parsed.timestamp));
          setCurrentPage("overview");
        }
      }
    } catch { /* ignore */ }
  }, []);

  // Apply theme class
  useEffect(() => {
    document.documentElement.classList.toggle("light", theme === "light");
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => prev === "dark" ? "light" : "dark");
  }, []);

  // Available filter options from csv4
  const availableSites = [...new Set(csv4Data.map(e => e.site).filter(Boolean))].sort();
  const availableGroups = [...new Set(csv4Data.map(e => e.group).filter(Boolean))].sort();

  // Stable empty scope used before mount (SSR + first client render) so the initial
  // render tree is identical on server and client.
  const EMPTY_SCOPE: DateScope = {
    m1: { label: "", shortLabel: "", month: 0, year: 0, startDate: new Date(0), endDate: new Date(0), detections: [] },
    m2: { label: "", shortLabel: "", month: 0, year: 0, startDate: new Date(0), endDate: new Date(0), detections: [] },
    m3: { label: "", shortLabel: "", month: 0, year: 0, startDate: new Date(0), endDate: new Date(0), detections: [] },
  };

  const resolvedScope = scope ?? EMPTY_SCOPE;

  // Build scope with detections
  const scopeWithData: DateScope = {
    m1: { ...resolvedScope.m1, detections: assignDetectionsToMonth(csv1Data, resolvedScope.m1) },
    m2: { ...resolvedScope.m2, detections: assignDetectionsToMonth(csv2Data, resolvedScope.m2) },
    m3: { ...resolvedScope.m3, detections: assignDetectionsToMonth(csv2Data, resolvedScope.m3) },
  };

  // Apply filters
  const filteredM1 = filterDetections(scopeWithData.m1.detections, filters);
  const filteredM2 = filterDetections(scopeWithData.m2.detections, filters);
  const filteredM3 = filterDetections(scopeWithData.m3.detections, filters);

  const filteredScope: DateScope = {
    m1: { ...scopeWithData.m1, detections: filteredM1 },
    m2: { ...scopeWithData.m2, detections: filteredM2 },
    m3: { ...scopeWithData.m3, detections: filteredM3 },
  };

  const loadCSVData = useCallback((csv1: string, csv2: string, csv3: string, csv4: string) => {
    const r1 = parseDetectionCSV(csv1);
    const r2 = parseDetectionCSV(csv2);
    const r3 = parseInfraCSV(csv3);
    const r4 = parseEDRCSV(csv4);

    setCsv1Data(r1.data);
    setCsv2Data(r2.data);
    setCsv3Data(r3.data);
    setCsv4Data(r4.data);
    setLastUpdated(new Date());

    // Save CSVs to sessionStorage
    try {
      sessionStorage.setItem("edr_dashboard_data", JSON.stringify({
        csv1, csv2, csv3, csv4,
        timestamp: new Date().toISOString(),
      }));
    } catch { /* storage full */ }
  }, []);

  const setManualScope = useCallback((month: number, year: number) => {
    setScope(computeScope(month, year));
  }, []);

  const addToast = useCallback((message: string, type: "success" | "error" | "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <DashboardContext.Provider value={{
      csv1Data, csv2Data, csv3Data, csv4Data,
      scope: filteredScope, hasData, lastUpdated,
      filters, setFilters, availableSites, availableGroups,
      filteredM1, filteredM2, filteredM3,
      currentPage, setCurrentPage, sidebarCollapsed, setSidebarCollapsed,
      theme, toggleTheme,
      loadCSVData, setManualScope,
      toasts, addToast, removeToast,
    }}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used within DashboardProvider");
  return ctx;
}
