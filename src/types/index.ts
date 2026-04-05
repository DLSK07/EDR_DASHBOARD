// ─── CSV Data Types ───

export interface DetectionRecord {
  status: string;
  threatDetails: string;
  confidenceLevel: string;
  endpoints: string;
  incidentStatus: string;
  analystVerdict: string;
  reportedTime: Date;
  identifyingTime: Date;
  detectingEngine: string;
  initiatedBy: string;
  classification: string;
  agentVersionOnDetection: string;
  agentVersion: string;
  hash: string;
  path: string;
  completedActions: string;
  pendingActions: string;
  rebootRequired: string;
  failedActions: string;
  policyAtDetection: string;
  mitigatedPreemptively: string;
  externalTicketId: string;
  account: string;
  site: string;
  group: string;
  originatingProcess: string;
}

export interface InfraAsset {
  assetTag: string;
  serialNumber: string;
  product: string;
  manufacturer: string;
  productType: string;
  lastLoggedInUser: string;
  site: string;
  state: string;
  location: string;
  user: string;
  userEmail: string;
  userDepartment: string;
}

export interface EDREndpoint {
  endpointName: string;
  site: string;
  lastLoggedInUser: string;
  osUsername: string;
  group: string;
  tags: string;
  domain: string;
  account: string;
  consoleVisibleIP: string;
  agentVersion: string;
  serialNumber: string;
  lastActive: string;
  subscribedOn: string;
  healthStatus: string;
  deviceType: string;
  modelName: string;
  os: string;
  osVersion: string;
  architecture: string;
  memory: string;
  cpuCount: string;
  cpuType: string;
  coreCount: string;
  managementConnectivity: string;
  networkStatus: string;
  updateStatus: string;
  scanStatus: string;
  macAddresses: string;
  ipAddresses: string;
  lastReportedIP: string;
  pendingUninstall: string;
  diskEncryption: string;
  agentUUID: string;
  agentID: string;
  customerIdentifier: string;
  consoleMigrationStatus: string;
  locations: string;
  operationalState: string;
  operationalStateExpiration: string;
  lastRebootDate: string;
  installerType: string;
  rebootRequiredDueToThreat: string;
  userActionRequired: string;
  remoteProfilingState: string;
  remoteProfilingExpiration: string;
  storageType: string;
  storageName: string;
  missingPermissions: string;
  isUninstalled: string;
  decommissionedAt: string;
}

// ─── Computed Types ───

export interface MonthData {
  label: string; // e.g., "January 2025"
  shortLabel: string; // e.g., "Jan"
  month: number; // 0-11
  year: number;
  startDate: Date;
  endDate: Date;
  detections: DetectionRecord[];
}

export interface DateScope {
  m1: MonthData;
  m2: MonthData;
  m3: MonthData;
}

export interface GlobalFilters {
  dateRange: { start: Date; end: Date } | null;
  sites: string[];
  groups: string[];
  confidenceLevels: string[];
}

export interface DashboardData {
  csv1Raw: DetectionRecord[];
  csv2Raw: DetectionRecord[];
  csv3Raw: InfraAsset[];
  csv4Raw: EDREndpoint[];
  scope: DateScope;
  filters: GlobalFilters;
  lastUpdated: Date | null;
}

export interface UploadState {
  csv1: { file: File | null; rows: number; dateRange: string; uploaded: boolean };
  csv2: { file: File | null; rows: number; dateRange: string; uploaded: boolean };
  csv3: { file: File | null; rows: number; dateRange: string; uploaded: boolean };
  csv4: { file: File | null; rows: number; dateRange: string; uploaded: boolean };
}

export type SortDirection = "asc" | "desc";

export interface SortConfig {
  key: string;
  direction: SortDirection;
}

export type PageRoute =
  | "upload"
  | "overview"
  | "detection-trends"
  | "threat-landscape"
  | "endpoint-coverage"
  | "regional"
  | "reconciliation"
  | "report";
