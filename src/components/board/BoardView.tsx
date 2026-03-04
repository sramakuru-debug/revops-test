import { Download, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useSlateContext } from "../../contexts/SlateContext";
import type { LinkItem } from "../../types/board";
import { toText } from "../../types/board";
import StatsBar from "./StatsBar";
import TrackerView from "./TrackerView";

function rowsCount(trackers: { rows: unknown[] }[]) {
  return trackers.reduce((acc, tracker) => acc + tracker.rows.length, 0);
}

function serializeLinks(value: unknown): string {
  if (!Array.isArray(value)) return "";
  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object") return "";
      const link = entry as Partial<LinkItem>;
      if (!link.url && !link.label) return "";
      return `${toText(link.label || "Link")}: ${toText(link.url)}`;
    })
    .filter(Boolean)
    .join(" | ");
}

function csvEscape(value: string): string {
  const escaped = value.replace(/"/g, "\"\"");
  if (/[",\n]/.test(escaped)) return `"${escaped}"`;
  return escaped;
}

export default function BoardView() {
  const {
    slates,
    activeSlate,
    activeSlateId,
    setActiveSlateId,
    addSlate,
    renameSlate,
    deleteSlate,
    addTracker,
    renameTracker,
    deleteTracker,
    updateTracker,
  } = useSlateContext();
  const [renamingSlateId, setRenamingSlateId] = useState<string | null>(null);
  const [draftSlateName, setDraftSlateName] = useState("");

  const allRows = useMemo(() => {
    if (!activeSlate) return [];
    return activeSlate.trackers.flatMap((tracker) => tracker.rows);
  }, [activeSlate]);

  if (!activeSlate) {
    return <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-slate-300">No slate found.</div>;
  }

  const exportCsv = () => {
    const columnByKey = new Map<string, string>();
    activeSlate.trackers.forEach((tracker) => {
      tracker.columns.forEach((column) => {
        if (!columnByKey.has(column.key)) {
          columnByKey.set(column.key, column.label);
        }
      });
    });

    const columnKeys = Array.from(columnByKey.keys());
    const header = ["Tracker", ...columnKeys.map((key) => columnByKey.get(key) ?? key)];
    const lines = [header.map(csvEscape).join(",")];

    activeSlate.trackers.forEach((tracker) => {
      tracker.rows.forEach((row) => {
        const values = [tracker.name, ...columnKeys.map((key) => {
          const raw = row[key];
          if (Array.isArray(raw)) return serializeLinks(raw);
          if (raw && typeof raw === "object") return JSON.stringify(raw);
          return toText(raw);
        })];
        lines.push(values.map((value) => csvEscape(value)).join(","));
      });
    });

    const filename = `${activeSlate.name.replace(/\s+/g, "_")}_export.csv`;
    const blob = new Blob([`\uFEFF${lines.join("\n")}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="panel px-3 pt-3">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800/80 pb-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-auto pb-1">
            {slates.map((slate) => {
              const isActive = slate.id === activeSlateId;
              const count = rowsCount(slate.trackers);
              const isRenaming = renamingSlateId === slate.id;
              return (
                <div key={slate.id}>
                  {isRenaming ? (
                    <input
                      autoFocus
                      className="focus-ring h-8 rounded-t-lg border border-blue-400/45 bg-slate-900/90 px-2 text-sm"
                      onBlur={() => {
                        renameSlate(slate.id, draftSlateName);
                        setRenamingSlateId(null);
                      }}
                      onChange={(event) => setDraftSlateName(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          renameSlate(slate.id, draftSlateName);
                          setRenamingSlateId(null);
                        }
                        if (event.key === "Escape") setRenamingSlateId(null);
                      }}
                      value={draftSlateName}
                    />
                  ) : (
                    <button
                      className={[
                        "focus-ring inline-flex items-center gap-2 rounded-t-lg border-b-2 px-3 py-1.5 text-sm",
                        isActive
                          ? "border-blue-400 text-blue-100"
                          : "border-transparent text-slate-400 hover:text-slate-200",
                      ].join(" ")}
                      onClick={() => setActiveSlateId(slate.id)}
                      onDoubleClick={() => {
                        setRenamingSlateId(slate.id);
                        setDraftSlateName(slate.name);
                      }}
                      type="button"
                    >
                      <span>{slate.name}</span>
                      <span className="badge border border-slate-600/50 bg-slate-700/40 text-slate-200">{count}</span>
                    </button>
                  )}
                </div>
              );
            })}
            <button
              className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white"
              onClick={addSlate}
              title="Add slate"
              type="button"
            >
              <Plus className="h-4 w-4" />
            </button>
            {slates.length > 1 && (
              <button
                className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/70 px-2 text-xs text-rose-200"
                onClick={() => deleteSlate(activeSlate.id)}
                type="button"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Slate
              </button>
            )}
          </div>
          <button
            className="focus-ring inline-flex h-9 items-center gap-2 rounded-lg border border-blue-400/35 bg-blue-500/18 px-3 text-sm font-semibold text-blue-100 hover:bg-blue-500/28"
            onClick={exportCsv}
            type="button"
          >
            <Download className="h-4 w-4" />
            Export to Sheets
          </button>
        </div>

        <div className="py-3">
          <StatsBar rows={allRows} />
        </div>
      </div>

      <div className="space-y-3">
        {activeSlate.trackers.map((tracker) => (
          <TrackerView
            canDelete={activeSlate.trackers.length > 1}
            key={tracker.id}
            onDelete={() => deleteTracker(activeSlate.id, tracker.id)}
            onRename={(name) => renameTracker(activeSlate.id, tracker.id, name)}
            onUpdate={(updater) => updateTracker(activeSlate.id, tracker.id, updater)}
            tracker={tracker}
          />
        ))}
      </div>

      <button
        className="focus-ring inline-flex h-10 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-3 text-sm font-semibold text-slate-100 hover:border-blue-400/50"
        onClick={() => addTracker(activeSlate.id)}
        type="button"
      >
        <Plus className="h-4 w-4" />
        Add new Tracker
      </button>
    </div>
  );
}
