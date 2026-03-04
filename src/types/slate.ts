import { defaultColumns, type ColumnDef, type Row } from "./board";

export interface Tracker {
  id: string;
  name: string;
  rows: Row[];
  columns: ColumnDef[];
}

export interface Slate {
  id: string;
  name: string;
  trackers: Tracker[];
}

export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 11)}`;
}

export function createTracker(name: string, rows: Row[] = [], columns: ColumnDef[] = defaultColumns): Tracker {
  return {
    id: createId("tracker"),
    name,
    rows,
    columns: columns.map((column) => ({ ...column })),
  };
}

export function createSlate(name: string): Slate {
  return {
    id: createId("slate"),
    name,
    trackers: [createTracker("Big Rocks Tracker")],
  };
}
