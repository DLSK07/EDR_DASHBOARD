import { format, startOfWeek, endOfWeek, eachDayOfInterval, getWeek, differenceInDays } from "date-fns";
import type { DetectionRecord, MonthData, DateScope, InfraAsset, EDREndpoint } from "@/types";

// ─── Aggregation helpers ───

export function countBy<T>(arr: T[], key: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  arr.forEach(item => {
    const k = key(item);
    counts[k] = (counts[k] || 0) + 1;
  });
  return counts;
}

export function topN(counts: Record<string, number>, n: number): { name: string; count: number }[] {
  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

export function getDetectionsByDay(detections: DetectionRecord[], startDate: Date, endDate: Date): { date: string; count: number; dayOfWeek: number }[] {
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  const countMap = countBy(detections, d => format(d.reportedTime, "yyyy-MM-dd"));
  return days.map(day => {
    const key = format(day, "yyyy-MM-dd");
    return { date: key, count: countMap[key] || 0, dayOfWeek: day.getDay() };
  });
}

export function getDetectionsByDayOfMonth(detections: DetectionRecord[]): { day: number; count: number }[] {
  const result: { day: number; count: number }[] = [];
  for (let d = 1; d <= 31; d++) {
    const count = detections.filter(det => det.reportedTime.getDate() === d).length;
    result.push({ day: d, count });
  }
  return result;
}

export function getCumulativeDetections(detections: DetectionRecord[]): { day: number; count: number }[] {
  const byDay = getDetectionsByDayOfMonth(detections);
  let cumulative = 0;
  return byDay.map(d => {
    cumulative += d.count;
    return { day: d.day, count: cumulative };
  });
}

export function getWeeklyBreakdown(detections: DetectionRecord[], scope: DateScope): { week: string; weekNum: number; month: string; count: number }[] {
  const allDetections = [...scope.m1.detections, ...scope.m2.detections, ...scope.m3.detections];
  const startDate = scope.m1.startDate;
  const endDate = scope.m3.endDate;
  const weeks: { week: string; weekNum: number; month: string; count: number }[] = [];

  let current = startOfWeek(startDate, { weekStartsOn: 1 });
  let weekIndex = 1;
  let currentMonth = "";
  let monthWeekNum = 0;

  while (current <= endDate) {
    const weekEnd = endOfWeek(current, { weekStartsOn: 1 });
    const month = current < scope.m2.startDate ? scope.m1.shortLabel :
                  current < scope.m3.startDate ? scope.m2.shortLabel : scope.m3.shortLabel;

    if (month !== currentMonth) {
      currentMonth = month;
      monthWeekNum = 1;
    } else {
      monthWeekNum++;
    }

    const count = allDetections.filter(d =>
      d.reportedTime >= current && d.reportedTime <= weekEnd
    ).length;

    weeks.push({
      week: `${month} W${monthWeekNum}`,
      weekNum: weekIndex,
      month,
      count
    });

    current = new Date(weekEnd.getTime() + 86400000);
    weekIndex++;
  }

  return weeks.slice(0, 12);
}

export function getThreatWeeklyHeatmap(
  detections: DetectionRecord[],
  scope: DateScope,
  topN: number = 20
): { threats: string[]; weeks: string[]; data: number[][] } {
  const allDetections = [...scope.m1.detections, ...scope.m2.detections, ...scope.m3.detections];
  const threatCounts = countBy(allDetections, d => d.threatDetails);
  const topThreats = Object.entries(threatCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([name]) => name);

  const weeks = getWeeklyBreakdown(detections, scope);
  const weekLabels = weeks.map(w => w.week);

  const data: number[][] = topThreats.map(threat => {
    const threatDetections = allDetections.filter(d => d.threatDetails === threat);
    return weeks.map(week => {
      const startDate = scope.m1.startDate;
      let current = startOfWeek(startDate, { weekStartsOn: 1 });
      for (let i = 1; i < week.weekNum; i++) {
        current = new Date(endOfWeek(current, { weekStartsOn: 1 }).getTime() + 86400000);
      }
      const weekEnd = endOfWeek(current, { weekStartsOn: 1 });
      return threatDetections.filter(d =>
        d.reportedTime >= current && d.reportedTime <= weekEnd
      ).length;
    });
  });

  return { threats: topThreats, weeks: weekLabels, data };
}

export function getEndpointWeeklyHeatmap(
  detections: DetectionRecord[],
  scope: DateScope,
  topN: number = 5
): { endpoints: string[]; weeks: string[]; data: number[][] } {
  const allDetections = [...scope.m1.detections, ...scope.m2.detections, ...scope.m3.detections];
  const endpointCounts = countBy(allDetections, d => d.endpoints);
  const topEndpoints = Object.entries(endpointCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([name]) => name);

  const weeks = getWeeklyBreakdown(detections, scope);
  const weekLabels = weeks.map(w => w.week);

  const data: number[][] = topEndpoints.map(ep => {
    const epDetections = allDetections.filter(d => d.endpoints === ep);
    return weeks.map(week => {
      const startDate = scope.m1.startDate;
      let current = startOfWeek(startDate, { weekStartsOn: 1 });
      for (let i = 1; i < week.weekNum; i++) {
        current = new Date(endOfWeek(current, { weekStartsOn: 1 }).getTime() + 86400000);
      }
      const weekEnd = endOfWeek(current, { weekStartsOn: 1 });
      return epDetections.filter(d =>
        d.reportedTime >= current && d.reportedTime <= weekEnd
      ).length;
    });
  });

  return { endpoints: topEndpoints, weeks: weekLabels, data };
}

// ─── KPI Calculators ───

export function getTotalDetections(month: MonthData): number {
  return month.detections.length;
}

export function getActiveThreats(month: MonthData): number {
  return month.detections.filter(d =>
    d.incidentStatus === "Open" || d.incidentStatus === "In Progress"
  ).length;
}

export function getUnresolvedIncidents(month: MonthData): number {
  return month.detections.filter(d => d.incidentStatus === "Unresolved" || d.incidentStatus === "Open").length;
}

export function getAgentCoverage(infraAssets: InfraAsset[], edrEndpoints: EDREndpoint[]): number {
  if (infraAssets.length === 0) return 0;
  return (edrEndpoints.length / infraAssets.length) * 100;
}

export function getDistinctSites(endpoints: EDREndpoint[]): number {
  return new Set(endpoints.map(e => e.site).filter(Boolean)).size;
}

// ─── Reconciliation ───

export function getReconciliation(infraAssets: InfraAsset[], edrEndpoints: EDREndpoint[]) {
  const infraSerials = new Set(infraAssets.map(a => a.serialNumber).filter(Boolean));
  const edrSerials = new Set(edrEndpoints.map(e => e.serialNumber).filter(Boolean));

  const matched = [...infraSerials].filter(s => edrSerials.has(s));
  const unprotected = [...infraSerials].filter(s => !edrSerials.has(s));
  const ghost = [...edrSerials].filter(s => !infraSerials.has(s));

  const unprotectedAssets = infraAssets.filter(a => unprotected.includes(a.serialNumber));
  const ghostEndpoints = edrEndpoints.filter(e => ghost.includes(e.serialNumber));

  return {
    matchedCount: matched.length,
    unprotectedCount: unprotected.length,
    ghostCount: ghost.length,
    unprotectedAssets,
    ghostEndpoints,
  };
}

// ─── Site Risk Score ───

export function getSiteRiskScores(detections: DetectionRecord[], endpoints: EDREndpoint[]): { site: string; score: number; detections: number; endpoints: number }[] {
  const confidenceWeights: Record<string, number> = {
    "Critical": 5, "High": 4, "Medium": 3, "Low": 2, "Suspicious": 1
  };

  const sites = [...new Set([...detections.map(d => d.site), ...endpoints.map(e => e.site)].filter(Boolean))];

  return sites.map(site => {
    const siteDetections = detections.filter(d => d.site === site);
    const siteEndpoints = endpoints.filter(e => e.site === site);
    const totalWeight = siteDetections.reduce((sum, d) => sum + (confidenceWeights[d.confidenceLevel] || 1), 0);
    const avgWeight = siteDetections.length > 0 ? totalWeight / siteDetections.length : 0;
    const score = siteEndpoints.length > 0
      ? (siteDetections.length * avgWeight) / siteEndpoints.length
      : 0;

    return { site, score: Math.round(score * 100) / 100, detections: siteDetections.length, endpoints: siteEndpoints.length };
  }).sort((a, b) => b.score - a.score);
}

// ─── Insight generator ───

export function generateInsightText(scope: DateScope): string {
  const m2Count = scope.m2.detections.length;
  const m3Count = scope.m3.detections.length;
  const change = m2Count > 0 ? ((m3Count - m2Count) / m2Count * 100) : 0;
  const direction = change > 0 ? "increased" : change < 0 ? "decreased" : "remained stable";

  const m3Threats = countBy(scope.m3.detections, d => d.threatDetails);
  const topThreat = topN(m3Threats, 1)[0];

  const m3Endpoints = new Set(scope.m3.detections.map(d => d.endpoints));
  const m3Sites = new Set(scope.m3.detections.map(d => d.site));

  let insight = `Detections ${direction} by ${Math.abs(change).toFixed(1)}% in ${scope.m3.label} compared to ${scope.m2.label}.`;

  if (topThreat) {
    insight += ` Top threat: ${topThreat.name}, affecting ${m3Endpoints.size} endpoints across ${m3Sites.size} sites.`;
  }

  const m3Critical = scope.m3.detections.filter(d => d.confidenceLevel === "Critical").length;
  if (m3Critical > 0) {
    insight += ` ${m3Critical} critical-confidence detections require immediate attention.`;
  }

  return insight;
}

// ─── MoM Comparison helper ───

export function getMoMComparison(scope: DateScope): { category: string; m1: number; m2: number; m3: number; change: number }[] {
  const categories = [...new Set([
    ...scope.m1.detections.map(d => d.classification),
    ...scope.m2.detections.map(d => d.classification),
    ...scope.m3.detections.map(d => d.classification),
  ].filter(Boolean))];

  return categories.map(cat => {
    const m1 = scope.m1.detections.filter(d => d.classification === cat).length;
    const m2 = scope.m2.detections.filter(d => d.classification === cat).length;
    const m3 = scope.m3.detections.filter(d => d.classification === cat).length;
    const change = m2 > 0 ? ((m3 - m2) / m2 * 100) : m3 > 0 ? 100 : 0;
    return { category: cat, m1, m2, m3, change };
  }).sort((a, b) => b.m3 - a.m3);
}
