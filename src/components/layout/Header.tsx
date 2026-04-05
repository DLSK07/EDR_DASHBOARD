"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import { format, subMonths, startOfMonth } from "date-fns";
import { Sun, Moon, Clock, Filter, X } from "lucide-react";

export default function Header() {
  const {
    scope, hasData, lastUpdated, theme, toggleTheme,
    filters, setFilters, availableSites, availableGroups, setManualScope,
  } = useDashboard();

  const [showFilters, setShowFilters] = useState(false);
  const [hoverSelect, setHoverSelect] = useState(false);
  const [hoverFilter, setHoverFilter] = useState(false);
  // isMounted ensures client-only controls (dependent on browser state / context effects)
  // are not rendered during SSR or the first synchronous client render, keeping both paths identical.
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Compute stable 12-month option list after mount only.
  // new Date() and setMonth() are timezone-sensitive — must not run during SSR.
  const scopeOptions = useMemo(() => {
    if (!isMounted) return [];
    const now = startOfMonth(new Date());
    return Array.from({ length: 12 }, (_, i) => {
      const d = subMonths(now, i + 1);
      return {
        value: `${d.getMonth()}-${d.getFullYear()}`,
        label: format(d, "MMMM yyyy"),
      };
    });
  }, [isMounted]);

  const confidenceLevels = ["Critical", "High", "Medium", "Low", "Suspicious"];
  const activeFilterCount = filters.sites.length + filters.groups.length + filters.confidenceLevels.length;

  return (
    <header
      className="fixed top-0 right-0 z-30 flex items-center justify-between px-8 h-16"
      style={{
        left: "var(--current-sidebar-width, var(--sidebar-width))",
        background: "var(--bg-app)",
        borderBottom: "1px solid var(--border-subtle)",
      }}
    >
      {/* Scope Display */}
      <div className="flex items-center gap-4">
        {hasData ? (
          <div>
            <h1 className="text-[20px] font-bold leading-tight" style={{ color: "var(--text-primary)" }}>
              Monthly Report: {scope.m3.label}
            </h1>
            <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
              Data Range: {scope.m1.shortLabel} – {scope.m3.shortLabel} {scope.m3.year}
            </p>
          </div>
        ) : (
          <div>
            <h1 className="text-[20px] font-bold leading-tight" style={{ color: "var(--text-primary)" }}>EDR Monthly Report Dashboard</h1>
            <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>Upload data to begin analysis</p>
          </div>
        )}
      </div>

      {/* Right section — controls row with consistent 16px gap */}
      <div className="flex items-center gap-4">
        {/* Month/scope picker — rendered only after mount so date options are browser-TZ-safe */}
        {isMounted && hasData && (
          <select
            onChange={e => {
              const [m, y] = e.target.value.split("-").map(Number);
              setManualScope(m, y);
            }}
            onMouseEnter={() => setHoverSelect(true)}
            onMouseLeave={() => setHoverSelect(false)}
            className="text-[12px] rounded-md transition-colors outline-none cursor-pointer"
            style={{
              height: "var(--control-height)",
              minWidth: 152,
              padding: "0 32px 0 12px",
              background: "var(--bg-elevated)",
              border: `1px solid ${hoverSelect ? "var(--color-accent)" : "var(--border-subtle)"}`,
              color: "var(--text-primary)",
            }}
            defaultValue=""
          >
            <option value="" disabled>Override Scope</option>
            {scopeOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        )}

        {/* Filter toggle — rendered only after mount */}
        {isMounted && hasData && (
          <button
            onMouseEnter={() => setHoverFilter(true)}
            onMouseLeave={() => setHoverFilter(false)}
            onClick={() => setShowFilters(!showFilters)}
            className="relative inline-flex items-center gap-2 px-4 rounded-md text-[12px] font-medium transition-all"
            style={{
              height: "var(--control-height)",
              background: activeFilterCount > 0 ? "rgba(155, 104, 250, 0.15)" : "var(--bg-elevated)",
              border: `1px solid ${hoverFilter || activeFilterCount > 0 ? "var(--color-accent)" : "var(--border-subtle)"}`,
              color: activeFilterCount > 0 ? "var(--color-accent)" : "var(--text-secondary)",
            }}
          >
            <Filter size={14} />
            Filters
            {activeFilterCount > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[10px] flex items-center justify-center text-black font-bold"
                style={{ background: "var(--color-accent)" }}
              >
                {activeFilterCount}
              </span>
            )}
          </button>
        )}

        {/* Last updated clock — rendered only after mount; format() is TZ-sensitive */}
        {isMounted && lastUpdated && (
          <div
            className="inline-flex items-center gap-1.5 text-[12px]"
            style={{ height: "var(--control-height)", color: "var(--text-secondary)" }}
          >
            <Clock size={12} />
            {format(lastUpdated, "HH:mm:ss")}
          </div>
        )}

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="inline-flex items-center justify-center rounded-md transition-colors hover:bg-white/5"
          style={{ width: "var(--control-height)", height: "var(--control-height)", color: "var(--text-secondary)" }}
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      {/* Filter panel — uses .filter-chip for uniform chip sizing */}
      {showFilters && hasData && (
        <div
          className="absolute right-6 w-80 rounded-xl shadow-2xl z-50"
          style={{
            top: "calc(var(--header-height) + 4px)",
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            padding: "16px",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Global Filters</span>
            <button onClick={() => setShowFilters(false)} style={{ color: "var(--text-muted)" }}>
              <X size={16} />
            </button>
          </div>

          {/* Sites */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider block mb-2" style={{ color: "var(--text-muted)" }}>Sites</label>
            <div className="flex flex-wrap gap-1.5">
              {availableSites.map(site => (
                <button
                  key={site}
                  onClick={() => {
                    const sites = filters.sites.includes(site)
                      ? filters.sites.filter(s => s !== site)
                      : [...filters.sites, site];
                    setFilters({ ...filters, sites });
                  }}
                  className="filter-chip"
                  style={{
                    background: filters.sites.includes(site) ? "rgba(155, 104, 250, 0.15)" : "rgba(255,255,255,0.05)",
                    color: filters.sites.includes(site) ? "var(--color-accent)" : "var(--text-secondary)",
                    border: `1px solid ${filters.sites.includes(site) ? "var(--color-accent)" : "var(--border-subtle)"}`,
                  }}
                >
                  {site}
                </button>
              ))}
            </div>
          </div>

          {/* Groups */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider block mb-2" style={{ color: "var(--text-muted)" }}>Groups</label>
            <div className="flex flex-wrap gap-1.5">
              {availableGroups.map(group => (
                <button
                  key={group}
                  onClick={() => {
                    const groups = filters.groups.includes(group)
                      ? filters.groups.filter(g => g !== group)
                      : [...filters.groups, group];
                    setFilters({ ...filters, groups });
                  }}
                  className="filter-chip"
                  style={{
                    background: filters.groups.includes(group) ? "rgba(0, 200, 255, 0.15)" : "rgba(255,255,255,0.05)",
                    color: filters.groups.includes(group) ? "var(--info)" : "var(--text-secondary)",
                    border: `1px solid ${filters.groups.includes(group) ? "var(--info)" : "var(--border-subtle)"}`,
                  }}
                >
                  {group}
                </button>
              ))}
            </div>
          </div>

          {/* Confidence */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider block mb-2" style={{ color: "var(--text-muted)" }}>Confidence Level</label>
            <div className="flex flex-wrap gap-1.5">
              {confidenceLevels.map(level => {
                const colors: Record<string, string> = {
                  Critical: "var(--danger)", High: "var(--warning)", Medium: "var(--info)", Low: "var(--success)", Suspicious: "var(--color-accent)"
                };
                return (
                  <button
                    key={level}
                    onClick={() => {
                      const levels = filters.confidenceLevels.includes(level)
                        ? filters.confidenceLevels.filter(l => l !== level)
                        : [...filters.confidenceLevels, level];
                      setFilters({ ...filters, confidenceLevels: levels });
                    }}
                    className="filter-chip"
                    style={{
                      background: filters.confidenceLevels.includes(level) ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)",
                      color: filters.confidenceLevels.includes(level) ? colors[level] : "var(--text-secondary)",
                      border: `1px solid ${filters.confidenceLevels.includes(level) ? colors[level] : "var(--border-subtle)"}`,
                    }}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clear all */}
          {activeFilterCount > 0 && (
            <button
              onClick={() => setFilters({ dateRange: null, sites: [], groups: [], confidenceLevels: [] })}
              className="w-full rounded-md text-xs font-medium transition-all"
              style={{ height: "var(--chip-height)", background: "rgba(255, 76, 76, 0.1)", color: "var(--danger)", border: "1px solid rgba(255, 76, 76, 0.2)" }}
            >
              Clear All Filters
            </button>
          )}
        </div>
      )}
    </header>
  );
}
