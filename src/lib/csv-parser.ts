import Papa from "papaparse";
import { parse, isValid } from "date-fns";
import type { DetectionRecord, InfraAsset, EDREndpoint } from "@/types";

const DETECTION_COLUMNS = [
  "Status", "Threat Details", "Confidence Level", "Endpoints", "Incident Status",
  "Analyst Verdict", "Reported Time (UTC)", "Identifying Time (UTC)",
  "Detecting Engine", "Initiated By", "Classification",
  "Agent Version On Detection", "Agent Version", "Hash", "Path",
  "Completed Actions", "Pending Actions", "Reboot Required", "Failed Actions",
  "Policy At Detection", "Mitigated Preemptively", "External Ticket Id",
  "Account", "Site", "Group", "Originating Process"
];

const INFRA_COLUMNS = [
  "AssetTag", "Serial Number", "Product", "Product -> Manufacturer",
  "Product -> Product Type", "Last Logged In User", "Site", "State", "Location",
  "User", "User -> Email", "User -> Department"
];

const EDR_REQUIRED_COLUMNS = [
  "Endpoint Name", "Site", "Last Logged In User", "Agent Version",
  "Serial Number", "Health Status", "Device Type", "OS", "Network Status"
];

function parseDate(dateStr: string): Date {
  if (!dateStr) return new Date();
  const formats = [
    "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
    "yyyy-MM-dd'T'HH:mm:ss'Z'",
    "yyyy-MM-dd HH:mm:ss",
    "MM/dd/yyyy HH:mm:ss",
    "MM/dd/yyyy",
    "yyyy-MM-dd",
  ];
  for (const fmt of formats) {
    const d = parse(dateStr, fmt, new Date());
    if (isValid(d)) return d;
  }
  const d = new Date(dateStr);
  return isValid(d) ? d : new Date();
}

export function validateColumns(headers: string[], required: string[]): { valid: boolean; missing: string[] } {
  const headerSet = new Set(headers.map(h => h.trim()));
  const missing = required.filter(c => !headerSet.has(c));
  return { valid: missing.length === 0, missing };
}

export function parseDetectionCSV(csvText: string): { data: DetectionRecord[]; missing: string[] } {
  const result = Papa.parse(csvText, { header: true, skipEmptyLines: true });
  const headers = result.meta.fields || [];
  const { missing } = validateColumns(headers, DETECTION_COLUMNS);

  const data: DetectionRecord[] = (result.data as Record<string, string>[]).map(row => ({
    status: row["Status"] || "",
    threatDetails: row["Threat Details"] || "",
    confidenceLevel: row["Confidence Level"] || "",
    endpoints: row["Endpoints"] || "",
    incidentStatus: row["Incident Status"] || "",
    analystVerdict: row["Analyst Verdict"] || "",
    reportedTime: parseDate(row["Reported Time (UTC)"] || ""),
    identifyingTime: parseDate(row["Identifying Time (UTC)"] || ""),
    detectingEngine: row["Detecting Engine"] || "",
    initiatedBy: row["Initiated By"] || "",
    classification: row["Classification"] || "",
    agentVersionOnDetection: row["Agent Version On Detection"] || "",
    agentVersion: row["Agent Version"] || "",
    hash: row["Hash"] || "",
    path: row["Path"] || "",
    completedActions: row["Completed Actions"] || "",
    pendingActions: row["Pending Actions"] || "",
    rebootRequired: row["Reboot Required"] || "",
    failedActions: row["Failed Actions"] || "",
    policyAtDetection: row["Policy At Detection"] || "",
    mitigatedPreemptively: row["Mitigated Preemptively"] || "",
    externalTicketId: row["External Ticket Id"] || "",
    account: row["Account"] || "",
    site: row["Site"] || "",
    group: row["Group"] || "",
    originatingProcess: row["Originating Process"] || "",
  }));

  return { data, missing };
}

export function parseInfraCSV(csvText: string): { data: InfraAsset[]; missing: string[] } {
  const result = Papa.parse(csvText, { header: true, skipEmptyLines: true });
  const headers = result.meta.fields || [];
  const { missing } = validateColumns(headers, INFRA_COLUMNS);

  const data: InfraAsset[] = (result.data as Record<string, string>[]).map(row => ({
    assetTag: row["AssetTag"] || "",
    serialNumber: row["Serial Number"] || "",
    product: row["Product"] || "",
    manufacturer: row["Product -> Manufacturer"] || "",
    productType: row["Product -> Product Type"] || "",
    lastLoggedInUser: row["Last Logged In User"] || "",
    site: row["Site"] || "",
    state: row["State"] || "",
    location: row["Location"] || "",
    user: row["User"] || "",
    userEmail: row["User -> Email"] || "",
    userDepartment: row["User -> Department"] || "",
  }));

  return { data, missing };
}

export function parseEDRCSV(csvText: string): { data: EDREndpoint[]; missing: string[] } {
  const result = Papa.parse(csvText, { header: true, skipEmptyLines: true });
  const headers = result.meta.fields || [];
  const { missing } = validateColumns(headers, EDR_REQUIRED_COLUMNS);

  const data: EDREndpoint[] = (result.data as Record<string, string>[]).map(row => ({
    endpointName: row["Endpoint Name"] || "",
    site: row["Site"] || "",
    lastLoggedInUser: row["Last Logged In User"] || "",
    osUsername: row["OS Username"] || "",
    group: row["Group"] || "",
    tags: row["Tags"] || "",
    domain: row["Domain"] || "",
    account: row["Account"] || "",
    consoleVisibleIP: row["Console Visible IP"] || "",
    agentVersion: row["Agent Version"] || "",
    serialNumber: row["Serial Number"] || "",
    lastActive: row["Last Active"] || "",
    subscribedOn: row["Subscribed On"] || "",
    healthStatus: row["Health Status"] || "",
    deviceType: row["Device Type"] || "",
    modelName: row["Model Name"] || "",
    os: row["OS"] || "",
    osVersion: row["OS Version"] || "",
    architecture: row["Architecture"] || "",
    memory: row["Memory"] || "",
    cpuCount: row["CPU Count"] || "",
    cpuType: row["CPU Type"] || "",
    coreCount: row["Core Count"] || "",
    managementConnectivity: row["Management Connectivity"] || "",
    networkStatus: row["Network Status"] || "",
    updateStatus: row["Update Status"] || "",
    scanStatus: row["Scan Status"] || "",
    macAddresses: row["MAC Addresses"] || "",
    ipAddresses: row["IP Addresses"] || "",
    lastReportedIP: row["Last Reported IP"] || "",
    pendingUninstall: row["Pending Uninstall"] || "",
    diskEncryption: row["Disk Encryption"] || "",
    agentUUID: row["Agent UUID"] || "",
    agentID: row["Agent ID"] || "",
    customerIdentifier: row["Customer Identifier"] || "",
    consoleMigrationStatus: row["Console Migration Status"] || "",
    locations: row["Locations"] || "",
    operationalState: row["Operational State"] || "",
    operationalStateExpiration: row["Operational State Expiration"] || "",
    lastRebootDate: row["Last Reboot Date"] || "",
    installerType: row["Installer Type"] || "",
    rebootRequiredDueToThreat: row["Reboot Required due to Threat"] || "",
    userActionRequired: row["User Action Required"] || "",
    remoteProfilingState: row["Remote Profiling State"] || "",
    remoteProfilingExpiration: row["Remote Profiling Expiration"] || "",
    storageType: row["Storage Type"] || "",
    storageName: row["Storage Name"] || "",
    missingPermissions: row["Missing Permissions"] || "",
    isUninstalled: row["Is Uninstalled"] || "",
    decommissionedAt: row["Decommissioned at"] || "",
  }));

  return { data, missing };
}
