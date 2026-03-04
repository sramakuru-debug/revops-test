export type LinkType = "notebooklm" | "gdocs" | "jira" | "other";
export type ColumnType = "text" | "select" | "date" | "links";

export interface LinkItem {
  label: string;
  url: string;
  type: LinkType;
}

export interface Row {
  id: string;
  [key: string]: unknown;
}

export interface ColumnDef {
  key: string;
  label: string;
  width: number;
  type: ColumnType;
  options?: string[];
}

export const CATEGORY_OPTIONS = [
  "Engineering",
  "Product",
  "Design",
  "Marketing",
  "Sales",
  "Operations",
  "Other",
] as const;

export const PRIORITY_OPTIONS = ["P0", "P1", "P2", "P3"] as const;
export const YES_NO_OPTIONS = ["Yes", "No"] as const;

export const PILLAR_STATUS_OPTIONS = [
  "On Track",
  "At Risk",
  "Blocked",
  "Complete",
  "Not Started",
] as const;

export const STATUS_OPTIONS = [
  "Not Started",
  "In Progress",
  "Done",
  "On Hold",
  "Cancelled",
] as const;

export const defaultColumns: ColumnDef[] = [
  { key: "bigRocks", label: "Big Rocks", width: 260, type: "text" },
  { key: "category", label: "Category", width: 150, type: "select", options: [...CATEGORY_OPTIONS] },
  {
    key: "netNewPriority",
    label: "Net New Priority",
    width: 150,
    type: "select",
    options: [...PRIORITY_OPTIONS],
  },
  { key: "bigRock", label: "Big Rock?", width: 120, type: "select", options: [...YES_NO_OPTIONS] },
  { key: "owner", label: "Owner", width: 140, type: "text" },
  {
    key: "statusFromPillarLead",
    label: "Status from Pillar Lead",
    width: 190,
    type: "select",
    options: [...PILLAR_STATUS_OPTIONS],
  },
  { key: "sksQuestions", label: "SK's Questions", width: 190, type: "text" },
  { key: "description", label: "Description", width: 250, type: "text" },
  { key: "successMetrics", label: "Success Metrics", width: 180, type: "text" },
  { key: "requestor", label: "Requestor", width: 140, type: "text" },
  { key: "status", label: "Status", width: 140, type: "select", options: [...STATUS_OPTIONS] },
  { key: "startDate", label: "Start Date", width: 130, type: "date" },
  { key: "endDate", label: "End Date", width: 130, type: "date" },
  { key: "milestone", label: "Milestone", width: 180, type: "text" },
  { key: "narrative", label: "Narrative", width: 210, type: "text" },
  { key: "notes", label: "Notes", width: 220, type: "text" },
  { key: "links", label: "Links", width: 240, type: "links" },
];

const DONE_WORDS = ["done", "complete"];
const WORKING_WORDS = ["in progress", "on track", "working", "active"];
const STUCK_WORDS = ["blocked", "cancelled", "stuck"];
const PENDING_WORDS = ["at risk", "on hold"];

export function toText(value: unknown): string {
  return String(value ?? "").trim();
}

export function normalize(value: unknown): string {
  return toText(value).toLowerCase();
}

export function isBigRock(value: unknown): boolean {
  const normalized = normalize(value);
  return normalized === "yes" || normalized === "true" || normalized === "big rock";
}

export function isDoneStatus(value: unknown): boolean {
  const normalized = normalize(value);
  return DONE_WORDS.some((token) => normalized.includes(token)) || normalized.includes("cancelled");
}

export function statusTone(value: unknown): "done" | "working" | "stuck" | "pending" | "default" {
  const normalized = normalize(value);
  if (DONE_WORDS.some((token) => normalized.includes(token))) return "done";
  if (WORKING_WORDS.some((token) => normalized.includes(token))) return "working";
  if (STUCK_WORDS.some((token) => normalized.includes(token))) return "stuck";
  if (PENDING_WORDS.some((token) => normalized.includes(token))) return "pending";
  return "default";
}

export function priorityTone(value: unknown): "critical" | "high" | "medium" | "low" {
  const normalized = normalize(value);
  if (normalized === "p0" || normalized.includes("critical")) return "critical";
  if (normalized === "p1" || normalized.includes("high")) return "high";
  if (normalized === "p2" || normalized.includes("medium")) return "medium";
  return "low";
}
