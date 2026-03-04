import type { LinkItem, Row } from "../types/board";
import { defaultColumns } from "../types/board";
import { createId, type Slate, type Tracker } from "../types/slate";

function links(...items: Array<[string, string, LinkItem["type"]]>): LinkItem[] {
  return items.map(([label, url, type]) => ({ label, url, type }));
}

function row(seed: Omit<Row, "id">): Row {
  return { id: createId("row"), ...seed };
}

const revenueBigRocksRows: Row[] = [
  row({
    bigRocks: "Platform migration wave 1",
    category: "Engineering",
    netNewPriority: "P0",
    bigRock: "Yes",
    owner: "Avery",
    statusFromPillarLead: "On Track",
    sksQuestions: "Any procurement blockers?",
    description: "Move customer billing services to unified platform.",
    successMetrics: "99.95% uptime after migration",
    requestor: "Leadership",
    status: "In Progress",
    startDate: "2026-01-12",
    endDate: "2026-03-28",
    milestone: "Wave 1 cutover",
    narrative: "Engineering + RevOps coordinated rollout by region.",
    notes: "EU region follows in phase 2.",
    links: links(
      ["Migration Jira", "https://jira.example.com/REV-1021", "jira"],
      ["Runbook", "https://docs.google.com/document/d/123", "gdocs"],
    ),
  }),
  row({
    bigRocks: "Lifecycle email relaunch",
    category: "Marketing",
    netNewPriority: "P1",
    bigRock: "No",
    owner: "Dakota",
    statusFromPillarLead: "At Risk",
    sksQuestions: "Can we unblock creative reviews?",
    description: "Rebuild nurture journeys for trial-to-paid conversion.",
    successMetrics: "+8% trial conversion",
    requestor: "Growth",
    status: "On Hold",
    startDate: "2026-02-01",
    endDate: "2026-04-10",
    milestone: "Journey QA approved",
    narrative: "Waiting for updated legal disclaimer copy.",
    notes: "Escalated to legal on Monday.",
    links: links([ "Journey brief", "https://docs.google.com/document/d/xyz", "gdocs" ]),
  }),
  row({
    bigRocks: "Quarterly renewals command center",
    category: "Operations",
    netNewPriority: "P2",
    bigRock: "Yes",
    owner: "Morgan",
    statusFromPillarLead: "Complete",
    sksQuestions: "Need a dashboard owner?",
    description: "Consolidate renewals risk dashboard and weekly operating rhythm.",
    successMetrics: "Renewal forecast variance below 3%",
    requestor: "CS Leadership",
    status: "Done",
    startDate: "2025-12-15",
    endDate: "2026-02-18",
    milestone: "QBR-ready dashboard",
    narrative: "Adopted by all regional managers.",
    notes: "Template copied into team wiki.",
    links: links([ "Notebook", "https://notebooklm.google.com/notebook/abc", "notebooklm" ]),
  }),
  row({
    bigRocks: "Sales handoff quality rubric",
    category: "Sales",
    netNewPriority: "P3",
    bigRock: "No",
    owner: "Jamie",
    statusFromPillarLead: "Blocked",
    sksQuestions: "Who signs off on rubric?",
    description: "Define and enforce lead handoff standards.",
    successMetrics: "Reduce handoff defects by 30%",
    requestor: "Deal Desk",
    status: "Cancelled",
    startDate: "2026-01-10",
    endDate: "2026-02-05",
    milestone: "Pilot complete",
    narrative: "Program cancelled in favor of broader process redesign.",
    notes: "Revisit in Q3 planning.",
    links: links([ "Reference", "https://example.com/spec", "other" ]),
  }),
];

const okrRows: Row[] = [
  row({
    bigRocks: "KR1: shorten quote turnaround",
    category: "Operations",
    netNewPriority: "P1",
    bigRock: "Yes",
    owner: "Harper",
    statusFromPillarLead: "On Track",
    sksQuestions: "",
    description: "Bring median quote turnaround to under 18 hours.",
    successMetrics: "Median < 18h",
    requestor: "CRO",
    status: "In Progress",
    startDate: "2026-01-05",
    endDate: "2026-03-31",
    milestone: "Automated approvals live",
    narrative: "Automation live for SMB segment.",
    notes: "Enterprise policy still manual.",
    links: [],
  }),
];

const dealRows: Row[] = [
  row({
    bigRocks: "Northstar renewal deal",
    category: "Sales",
    netNewPriority: "P0",
    bigRock: "Yes",
    owner: "Riley",
    statusFromPillarLead: "On Track",
    sksQuestions: "Need legal SLA?",
    description: "Strategic account renewal with multi-year expansion.",
    successMetrics: "$2.1M ARR retained",
    requestor: "AE Team",
    status: "In Progress",
    startDate: "2026-02-11",
    endDate: "2026-04-01",
    milestone: "Exec pricing review",
    narrative: "In final legal review.",
    notes: "Customer redlines expected this week.",
    links: links([ "Deal room", "https://docs.google.com/spreadsheets/d/333", "gdocs" ]),
  }),
];

const revenueTrackers: Tracker[] = [
  {
    id: createId("tracker"),
    name: "Big Rocks Tracker",
    rows: revenueBigRocksRows,
    columns: defaultColumns.map((column) => ({ ...column })),
  },
  {
    id: createId("tracker"),
    name: "OKRs",
    rows: okrRows,
    columns: defaultColumns.map((column) => ({ ...column })),
  },
];

const dealTrackers: Tracker[] = [
  {
    id: createId("tracker"),
    name: "Q1 Deals Pipeline",
    rows: dealRows,
    columns: defaultColumns.map((column) => ({ ...column })),
  },
];

export const initialSlates: Slate[] = [
  {
    id: createId("slate"),
    name: "Revenue Operations",
    trackers: revenueTrackers,
  },
  {
    id: createId("slate"),
    name: "Deal Desk",
    trackers: dealTrackers,
  },
];
