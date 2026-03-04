import confetti from "canvas-confetti";
import {
  ChevronDown,
  ChevronRight,
  ListFilter,
  Pencil,
  Plus,
  Search,
  Trash2,
  View,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createId } from "../../types/slate";
import type { ColumnDef, LinkItem, Row } from "../../types/board";
import { isDoneStatus, toText } from "../../types/board";
import type { Tracker } from "../../types/slate";
import CellEditor from "./CellEditor";
import ColumnHeader from "./ColumnHeader";
import GanttChart from "./GanttChart";
import VoiceAgent from "./VoiceAgent";

type TrackerUpdater = (tracker: Tracker) => Tracker;

interface Props {
  tracker: Tracker;
  canDelete: boolean;
  onRename: (name: string) => void;
  onDelete: () => void;
  onUpdate: (updater: TrackerUpdater) => void;
}

type ViewMode = "table" | "gantt";

function stringifyForSearch(value: unknown): string {
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        if (!entry || typeof entry !== "object") return String(entry ?? "");
        const link = entry as Partial<LinkItem>;
        if (link.label || link.url) return `${link.label ?? ""} ${link.url ?? ""}`;
        return JSON.stringify(entry);
      })
      .join(" ");
  }
  if (value && typeof value === "object") return JSON.stringify(value);
  return toText(value);
}

function showCompletionConfetti() {
  confetti({
    particleCount: 120,
    spread: 70,
    origin: { y: 0.7 },
    colors: ["#0069ff", "#38bdf8", "#22c55e", "#f59e0b"],
  });
}

function statusReachedDone(columnKey: string, value: unknown): boolean {
  if (columnKey !== "status" && columnKey !== "statusFromPillarLead") return false;
  return isDoneStatus(value);
}

export default function TrackerView({ tracker, canDelete, onRename, onDelete, onUpdate }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftName, setDraftName] = useState(tracker.name);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [filters, setFilters] = useState<Record<string, string>>({});

  useEffect(() => {
    setDraftName(tracker.name);
  }, [tracker.name]);

  useEffect(() => {
    setFilters((prev) => {
      const allowed = new Set(tracker.columns.map((column) => column.key));
      const next: Record<string, string> = {};
      Object.entries(prev).forEach(([key, value]) => {
        if (allowed.has(key) && value) next[key] = value;
      });
      return next;
    });
  }, [tracker.columns]);

  const activeFilterCount = Object.keys(filters).length;

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tracker.rows.filter((row) => {
      const passesFilters = Object.entries(filters).every(([key, filterValue]) => {
        return toText(row[key]) === filterValue;
      });
      if (!passesFilters) return false;

      if (!query) return true;
      return tracker.columns.some((column) => stringifyForSearch(row[column.key]).toLowerCase().includes(query));
    });
  }, [filters, search, tracker.columns, tracker.rows]);

  const commitName = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== tracker.name) onRename(trimmed);
    setIsRenaming(false);
  };

  const updateCell = (rowId: string, key: string, value: unknown) => {
    onUpdate((prev) => ({
      ...prev,
      rows: prev.rows.map((row) => (row.id === rowId ? { ...row, [key]: value } : row)),
    }));
    if (statusReachedDone(key, value)) showCompletionConfetti();
  };

  const addRow = () => {
    onUpdate((prev) => {
      const seed = prev.columns.reduce<Record<string, unknown>>((acc, column) => {
        acc[column.key] = "";
        return acc;
      }, {});
      return {
        ...prev,
        rows: [{ id: createId("row"), ...seed }, ...prev.rows],
      };
    });
  };

  const addColumn = () => {
    onUpdate((prev) => {
      const nextIndex = prev.columns.length + 1;
      let key = `column${nextIndex}`;
      let offset = 1;
      while (prev.columns.some((column) => column.key === key)) {
        key = `column${nextIndex + offset}`;
        offset += 1;
      }
      const newColumn: ColumnDef = {
        key,
        label: `Column ${nextIndex}`,
        width: 180,
        type: "text",
      };
      return {
        ...prev,
        columns: [...prev.columns, newColumn],
        rows: prev.rows.map((row) => ({ ...row, [key]: "" })),
      };
    });
  };

  const updateRowFromVoice = (rowId: string, key: string, value: unknown) => {
    updateCell(rowId, key, value);
  };

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800/70 px-3 py-2">
        <button
          className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white"
          onClick={() => setCollapsed((prev) => !prev)}
          title={collapsed ? "Expand tracker" : "Collapse tracker"}
          type="button"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        <div className="group min-w-[220px] flex-1">
          {isRenaming ? (
            <input
              autoFocus
              className="focus-ring h-8 rounded-md border border-blue-400/50 bg-slate-900/80 px-2 text-sm font-semibold text-white"
              onBlur={commitName}
              onChange={(event) => setDraftName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") commitName();
                if (event.key === "Escape") {
                  setDraftName(tracker.name);
                  setIsRenaming(false);
                }
              }}
              value={draftName}
            />
          ) : (
            <button
              className="focus-ring inline-flex items-center gap-2 rounded-md px-1 py-1 text-left text-lg font-semibold text-white hover:bg-slate-800/60"
              onClick={() => setIsRenaming(true)}
              type="button"
            >
              {tracker.name}
              <Pencil className="h-3.5 w-3.5 text-slate-400 opacity-0 transition group-hover:opacity-100" />
            </button>
          )}
        </div>
        <span className="badge border border-slate-600/50 bg-slate-700/45 text-slate-100">{tracker.rows.length}</span>
        <button
          className={[
            "focus-ring inline-flex h-8 w-8 items-center justify-center rounded-md border transition",
            canDelete
              ? "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-rose-400/40 hover:text-rose-200"
              : "cursor-not-allowed border-slate-800 bg-slate-900/40 text-slate-600",
          ].join(" ")}
          disabled={!canDelete}
          onClick={onDelete}
          title={canDelete ? "Delete tracker" : "At least one tracker is required"}
          type="button"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {!collapsed && (
        <div className="space-y-3 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                className="focus-ring h-9 w-full rounded-lg border border-slate-700 bg-slate-900/70 pl-8 pr-2 text-sm placeholder:text-slate-500"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search rows..."
                value={search}
              />
            </label>
            <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900/70 p-1">
              <button
                className={[
                  "focus-ring rounded-md px-2.5 py-1 text-xs font-semibold",
                  viewMode === "table" ? "bg-blue-500/25 text-blue-100" : "text-slate-300",
                ].join(" ")}
                onClick={() => setViewMode("table")}
                type="button"
              >
                Table
              </button>
              <button
                className={[
                  "focus-ring rounded-md px-2.5 py-1 text-xs font-semibold",
                  viewMode === "gantt" ? "bg-blue-500/25 text-blue-100" : "text-slate-300",
                ].join(" ")}
                onClick={() => setViewMode("gantt")}
                type="button"
              >
                Gantt Chart
              </button>
            </div>
            <button
              className="focus-ring inline-flex h-9 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 text-xs font-semibold text-slate-100"
              onClick={addRow}
              type="button"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Row
            </button>
            <button
              className="focus-ring inline-flex h-9 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 text-xs font-semibold text-slate-100"
              onClick={() => setViewMode((prev) => (prev === "table" ? "gantt" : "table"))}
              type="button"
            >
              <View className="h-3.5 w-3.5" />
              Toggle View
            </button>
          </div>

          <VoiceAgent onUpdateRow={updateRowFromVoice} rows={tracker.rows} />

          {activeFilterCount > 0 && (
            <div className="flex items-center gap-2">
              <span className="badge border border-amber-400/40 bg-amber-500/20 text-amber-100">
                <ListFilter className="mr-1 h-3 w-3" />
                {activeFilterCount} active filter{activeFilterCount > 1 ? "s" : ""}
              </span>
              <button
                className="focus-ring text-xs text-slate-300 underline decoration-slate-500 underline-offset-2 hover:text-white"
                onClick={() => setFilters({})}
                type="button"
              >
                Clear {activeFilterCount} filters
              </button>
            </div>
          )}

          {viewMode === "gantt" ? (
            <GanttChart rows={filteredRows} />
          ) : (
            <div className="overflow-auto rounded-xl border border-slate-800/80">
              <table className="min-w-full border-separate border-spacing-0 text-sm">
                <thead className="sticky top-0 z-10">
                  <tr className="glass">
                    {tracker.columns.map((column) => (
                      <th key={column.key} style={{ minWidth: column.width, width: column.width }}>
                        <ColumnHeader
                          activeFilter={filters[column.key] ?? null}
                          column={column}
                          onDelete={() => {
                            onUpdate((prev) => {
                              if (prev.columns.length <= 1) return prev;
                              return {
                                ...prev,
                                columns: prev.columns.filter((entry) => entry.key !== column.key),
                                rows: prev.rows.map((row) => {
                                  const next = { ...row };
                                  delete next[column.key];
                                  return next;
                                }),
                              };
                            });
                          }}
                          onRename={(label) =>
                            onUpdate((prev) => ({
                              ...prev,
                              columns: prev.columns.map((entry) =>
                                entry.key === column.key ? { ...entry, label } : entry,
                              ),
                            }))
                          }
                          onSetFilter={(filterValue) =>
                            setFilters((prev) => {
                              const next = { ...prev };
                              if (!filterValue) {
                                delete next[column.key];
                              } else {
                                next[column.key] = filterValue;
                              }
                              return next;
                            })
                          }
                          rows={tracker.rows}
                        />
                      </th>
                    ))}
                    <th className="w-10 border-l border-slate-800/70 bg-slate-900/75">
                      <button
                        className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-700 bg-slate-900/60 text-slate-300 hover:text-white"
                        onClick={addColumn}
                        title="Add column"
                        type="button"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.length === 0 && (
                    <tr>
                      <td
                        className="px-3 py-6 text-center text-sm text-slate-500"
                        colSpan={tracker.columns.length + 1}
                      >
                        No rows match your current search/filters.
                      </td>
                    </tr>
                  )}
                  {filteredRows.map((row) => (
                    <tr className="border-b border-slate-900/80 even:bg-slate-900/35" key={row.id}>
                      {tracker.columns.map((column) => (
                        <td
                          className="border-r border-slate-800/70 align-top"
                          key={`${row.id}-${column.key}`}
                          style={{ minWidth: column.width, width: column.width }}
                        >
                          <CellEditor
                            column={column}
                            onSave={(nextValue) => updateCell(row.id, column.key, nextValue)}
                            value={row[column.key]}
                          />
                        </td>
                      ))}
                      <td className="border-l border-slate-800/70" />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
