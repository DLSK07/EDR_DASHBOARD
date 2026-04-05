import { format, subMonths, startOfMonth, endOfMonth, addDays, addHours } from "date-fns";

const SITES = ["London", "Singapore", "Dubai", "Mumbai", "New York"];
const GROUPS = ["Production Servers", "Workstations", "Development", "Executive", "Remote Workers"];
const DEPARTMENTS = ["Engineering", "Finance", "Marketing", "Human Resources", "Operations", "IT", "Sales", "Legal"];

const THREAT_DETAILS = [
  "Trojan.GenericKD.46584320", "Ransom.WannaCrypt", "PUA.OpenCandy",
  "Exploit.CVE-2024-3094", "Malware.Agent.Generic", "Trojan.Emotet",
  "Ransomware.LockBit3", "PUA.Bundlore", "Exploit.PrintNightmare",
  "Malware.CobaltStrike", "Trojan.QBot", "Ransomware.BlackCat",
  "PUA.InstallCore", "Exploit.Log4Shell", "Malware.IcedID",
  "Trojan.TrickBot", "Ransomware.Hive", "Exploit.ProxyShell",
  "PUA.Adload", "Malware.AsyncRAT"
];

const CLASSIFICATIONS = ["Malware", "Ransomware", "PUA", "Exploit", "Trojan"];
const CONFIDENCE_LEVELS = ["Critical", "High", "Medium", "Low", "Suspicious"];
const ANALYST_VERDICTS = ["True Positive", "False Positive", "Undefined", "Suspicious"];
const INCIDENT_STATUSES = ["Resolved", "Open", "In Progress", "Unresolved"];
const DETECTING_ENGINES = ["Static AI", "Behavioral AI", "Cloud Detection", "Reputation", "Application Control", "Device Control"];
const INITIATED_BY = ["System", "User", "Automated", "Policy"];
const COMPLETED_ACTIONS = ["Kill", "Quarantine", "Remediate", "Rollback", "None"];
const OS_LIST = ["Windows 10", "Windows 11", "macOS 14", "macOS 13", "Ubuntu 22.04", "Ubuntu 24.04", "Windows Server 2022", "Windows Server 2019"];
const DEVICE_TYPES = ["Laptop", "Desktop", "Server", "Virtual"];
const HEALTH_STATUSES = ["Healthy", "Warning", "Disconnected", "Inactive"];
const NETWORK_STATUSES = ["Connected", "Disconnected", "Unknown"];
const AGENT_VERSIONS = ["23.4.1.200", "23.3.3.176", "23.3.2.150", "23.2.1.100", "23.1.0.80"];
const PRODUCT_TYPES = ["Laptop", "Desktop", "Server", "Virtual Machine"];

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function weightedRand<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function generateEndpointName(index: number): string {
  const prefixes = ["WKS", "SRV", "LPT", "DEV", "EXC"];
  return `${rand(prefixes)}-${rand(SITES).substring(0, 3).toUpperCase()}-${String(index).padStart(3, "0")}`;
}

function generateSerialNumber(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i = 0; i < 10; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

function generateIP(): string {
  return `10.${randInt(1, 254)}.${randInt(1, 254)}.${randInt(1, 254)}`;
}

function generateMAC(): string {
  const hex = "0123456789ABCDEF";
  const parts = [];
  for (let i = 0; i < 6; i++) {
    parts.push(hex[randInt(0, 15)] + hex[randInt(0, 15)]);
  }
  return parts.join(":");
}

function generateUser(index: number): { name: string; email: string } {
  const firstNames = ["Alice", "Bob", "Carol", "Dave", "Eve", "Frank", "Grace", "Henry", "Iris", "Jack",
    "Karen", "Leo", "Mia", "Nick", "Olivia", "Peter", "Quinn", "Rachel", "Sam", "Tina",
    "Uma", "Victor", "Wendy", "Xavier", "Yuki", "Zane", "Amir", "Priya", "Chen", "Sofia"];
  const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis",
    "Rodriguez", "Martinez", "Taylor", "Thomas", "Lee", "Wilson", "Anderson",
    "Kumar", "Patel", "Wong", "Chen", "Nakamura"];
  const first = firstNames[index % firstNames.length];
  const last = lastNames[index % lastNames.length];
  return { name: `${first} ${last}`, email: `${first.toLowerCase()}.${last.toLowerCase()}@company.com` };
}

// Global scope date for sample generation
function getScopeMonths(): { m1Start: Date; m1End: Date; m2Start: Date; m2End: Date; m3Start: Date; m3End: Date } {
  const now = new Date();
  const m3 = subMonths(startOfMonth(now), 1);
  const m2 = subMonths(m3, 1);
  const m1 = subMonths(m2, 1);
  return {
    m1Start: startOfMonth(m1), m1End: endOfMonth(m1),
    m2Start: startOfMonth(m2), m2End: endOfMonth(m2),
    m3Start: startOfMonth(m3), m3End: endOfMonth(m3),
  };
}

function randomDateInRange(start: Date, end: Date): Date {
  const ms = start.getTime() + Math.random() * (end.getTime() - start.getTime());
  return new Date(ms);
}

function generateDetectionRows(startDate: Date, endDate: Date, count: number): string[][] {
  const rows: string[][] = [];
  for (let i = 0; i < count; i++) {
    const reported = randomDateInRange(startDate, endDate);
    const identifying = addHours(reported, -randInt(0, 4));
    const classification = weightedRand(CLASSIFICATIONS, [35, 10, 25, 15, 15]);
    const confidence = weightedRand(CONFIDENCE_LEVELS, [10, 30, 35, 15, 10]);
    const threat = THREAT_DETAILS.filter(t => {
      if (classification === "Malware") return t.startsWith("Malware.");
      if (classification === "Ransomware") return t.startsWith("Ransom");
      if (classification === "PUA") return t.startsWith("PUA.");
      if (classification === "Exploit") return t.startsWith("Exploit.");
      if (classification === "Trojan") return t.startsWith("Trojan.");
      return true;
    });
    const mitigated = Math.random() > 0.3 ? "Yes" : "No";
    const failed = Math.random() > 0.85 ? rand(COMPLETED_ACTIONS) : "";
    rows.push([
      weightedRand(["Active", "Contained", "Mitigated"], [20, 30, 50]),
      rand(threat.length > 0 ? threat : THREAT_DETAILS),
      confidence,
      generateEndpointName(randInt(1, 50)),
      weightedRand(INCIDENT_STATUSES, [50, 20, 15, 15]),
      weightedRand(ANALYST_VERDICTS, [45, 25, 20, 10]),
      format(reported, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"),
      format(identifying, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"),
      rand(DETECTING_ENGINES),
      rand(INITIATED_BY),
      classification,
      rand(AGENT_VERSIONS),
      rand(AGENT_VERSIONS),
      generateSerialNumber(),
      `C:\\Program Files\\${rand(["app1", "app2", "svchost", "explorer", "chrome"])}\\${rand(["main.exe", "update.dll", "config.dat"])}`,
      rand(COMPLETED_ACTIONS),
      Math.random() > 0.7 ? rand(COMPLETED_ACTIONS) : "",
      Math.random() > 0.8 ? "Yes" : "No",
      failed,
      "Default Policy",
      mitigated,
      Math.random() > 0.7 ? `TICKET-${randInt(1000, 9999)}` : "",
      "Main Account",
      rand(SITES),
      rand(GROUPS),
      rand(["chrome.exe", "powershell.exe", "cmd.exe", "explorer.exe", "svchost.exe", "python.exe"]),
    ]);
  }
  return rows;
}

const DETECTION_HEADER = [
  "Status", "Threat Details", "Confidence Level", "Endpoints", "Incident Status",
  "Analyst Verdict", "Reported Time (UTC)", "Identifying Time (UTC)",
  "Detecting Engine", "Initiated By", "Classification",
  "Agent Version On Detection", "Agent Version", "Hash", "Path",
  "Completed Actions", "Pending Actions", "Reboot Required", "Failed Actions",
  "Policy At Detection", "Mitigated Preemptively", "External Ticket Id",
  "Account", "Site", "Group", "Originating Process"
];

export function generateSampleCSV1(): string {
  const { m1Start, m1End } = getScopeMonths();
  const rows = generateDetectionRows(m1Start, m1End, randInt(80, 120));
  return [DETECTION_HEADER, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
}

export function generateSampleCSV2(): string {
  const { m2Start, m2End, m3Start, m3End } = getScopeMonths();
  const m2Rows = generateDetectionRows(m2Start, m2End, randInt(90, 130));
  const m3Rows = generateDetectionRows(m3Start, m3End, randInt(100, 150));
  return [DETECTION_HEADER, ...m2Rows, ...m3Rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
}

export function generateSampleCSV3(): string {
  const header = [
    "AssetTag", "Serial Number", "Product", "Product -> Manufacturer",
    "Product -> Product Type", "Last Logged In User", "Site", "State", "Location",
    "User", "User -> Email", "User -> Department"
  ];
  const serials: string[] = [];
  const rows: string[][] = [];
  // We'll generate 60 assets (more than 50 endpoints to create coverage gap)
  for (let i = 0; i < 60; i++) {
    const user = generateUser(i);
    const serial = generateSerialNumber();
    serials.push(serial);
    const site = SITES[i % SITES.length];
    rows.push([
      `AT-${String(i + 1).padStart(5, "0")}`,
      serial,
      rand(["ThinkPad T14", "ThinkPad X1", "Latitude 5540", "MacBook Pro 16", "ProDesk 400", "PowerEdge R740"]),
      rand(["Lenovo", "Dell", "Apple", "HP"]),
      rand(PRODUCT_TYPES),
      user.name,
      site,
      rand(["Active", "Active", "Active", "Inactive"]),
      site,
      user.name,
      user.email,
      rand(DEPARTMENTS),
    ]);
  }
  // Store serials in sessionStorage for cross-reference
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('__sample_infra_serials', JSON.stringify(serials));
  }
  return [header, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
}

export function generateSampleCSV4(): string {
  const header = [
    "Endpoint Name", "Site", "Last Logged In User", "OS Username", "Group",
    "Tags", "Domain", "Account", "Console Visible IP", "Agent Version",
    "Serial Number", "Last Active", "Subscribed On", "Health Status",
    "Device Type", "Model Name", "OS", "OS Version", "Architecture",
    "Memory", "CPU Count", "CPU Type", "Core Count",
    "Management Connectivity", "Network Status", "Update Status",
    "Scan Status", "MAC Addresses", "IP Addresses", "Last Reported IP",
    "Pending Uninstall", "Disk Encryption", "Agent UUID", "Agent ID",
    "Customer Identifier", "Console Migration Status", "Locations",
    "Operational State", "Operational State Expiration", "Last Reboot Date",
    "Installer Type", "Reboot Required due to Threat", "User Action Required",
    "Remote Profiling State", "Remote Profiling Expiration",
    "Storage Type", "Storage Name", "Cloud Account", "Cloud Location",
    "Cloud Network", "Cloud Image", "Cloud Tags", "Cloud Instance Size",
    "Cloud Instance ID", "Cloud Security Group", "Cluster Name", "K8s Type",
    "K8s Version", "Agent Namespace", "Agent Pod Name", "K8s Node Name",
    "K8s Node Labels", "Container Count", "ECS Type", "ECS Version",
    "ECS Cluster Name", "ECS Task Arn", "ECS Task Availability Zone",
    "ECS Service Name", "ECS Service Arn", "ECS Task Definition Family",
    "ECS Task Definition Revision", "ECS Task Definition Arn",
    "Is Uninstalled", "Decommissioned at", "Missing Permissions"
  ];

  // Try to get infra serials for cross-referencing
  let infraSerials: string[] = [];
  if (typeof window !== 'undefined') {
    try {
      infraSerials = JSON.parse(sessionStorage.getItem('__sample_infra_serials') || '[]');
    } catch { /* ignore */ }
  }

  const rows: string[][] = [];
  const now = new Date();

  for (let i = 0; i < 50; i++) {
    const user = generateUser(i);
    const site = SITES[i % SITES.length];
    const serial = i < infraSerials.length ? infraSerials[i] : generateSerialNumber();
    const endpointName = generateEndpointName(i + 1);
    const os = rand(OS_LIST);
    const healthStatus = weightedRand(HEALTH_STATUSES, [70, 15, 10, 5]);
    const agentVersion = weightedRand(AGENT_VERSIONS, [40, 25, 20, 10, 5]);
    const lastActive = format(addDays(now, -randInt(0, 14)), "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
    const subscribedOn = format(addDays(now, -randInt(60, 365)), "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
    const lastReboot = format(addDays(now, -randInt(0, 30)), "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
    const missingPerms = Math.random() > 0.85 ? rand(["Full Disk Access", "System Extension", "Network Filter"]) : "";

    rows.push([
      endpointName, site, user.name, user.name.split(" ")[0].toLowerCase(),
      rand(GROUPS), "", "company.local", "Main Account",
      generateIP(), agentVersion, serial, lastActive, subscribedOn,
      healthStatus, rand(DEVICE_TYPES), rand(["ThinkPad T14", "Latitude 5540", "MacBook Pro", "ProDesk 400"]),
      os, rand(["10.0.19045", "14.2.1", "22.04.3"]), rand(["x86_64", "arm64"]),
      `${randInt(8, 64)} GB`, String(randInt(1, 2)), rand(["Intel Core i7", "Intel Core i5", "Apple M2", "AMD Ryzen 7"]),
      String(randInt(4, 16)),
      weightedRand(["Full", "Full", "Partial"], [70, 20, 10]),
      weightedRand(NETWORK_STATUSES, [80, 15, 5]),
      rand(["Up to date", "Up to date", "Update available"]),
      rand(["Completed", "Completed", "In Progress", "Not Scanned"]),
      generateMAC(), generateIP(), generateIP(),
      "No", rand(["Encrypted", "Encrypted", "Not Encrypted"]),
      `agent-uuid-${i}`, `agent-id-${i}`, "cust-001", "N/A",
      site, "Enabled", "", lastReboot, "msi",
      Math.random() > 0.9 ? "Yes" : "No",
      Math.random() > 0.95 ? "Yes" : "No",
      "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "",
      "", "", "", "", "", "",
      "No", "", missingPerms,
    ]);
  }
  return [header, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
}
