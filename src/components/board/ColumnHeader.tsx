import { ChevronDown, Filter, Pencil, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { ColumnDef, Row } from "../../types/board";
import { toText } from "../../types/board";

interface Props {
  column: ColumnDef;
  rows: Row[];
  activeFilter: string | null;
  onSetFilter: (value: string | null) => void;
  onRename: (label: string) => void;
  onDelete: () => void;
}

export default function ColumnHeader({ column, rows, activeFilter, onSetFilter, onRename, onDelete }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftLabel, setDraftLabel] = useState(column.label);

  const uniqueValues = useMemo(
    () =>
      Array.from(
        new Set(
          rows
            .map((row) => toText(row[column.key]))
            .map((value) => value.trim())
            .filter(Boolean),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [column.key, rows],
  );

  const applyRename = () => {
    const trimmed = draftLabel.trim();
    if (trimmed) onRename(trimmed);
    setIsRenaming(false);
  };

  return (
    <div className="relative flex h-full items-center gap-2 border-r border-slate-800/85 px-2 py-1.5">
      {isRenaming ? (
        <input
          autoFocus
          className="focus-ring h-7 min-w-0 flex-1 rounded-md border border-blue-400/40 bg-slate-900 px-2 text-xs font-semibold text-slate-100"
          onBlur={applyRename}
          onChange={(event) => setDraftLabel(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") applyRename();
            if (event.key === "Escape") {
              setDraftLabel(column.label);
              setIsRenaming(false);
            }
          }}
          value={draftLabel}
        />
      ) : (
        <span className="truncate text-xs font-semibold uppercase tracking-[0.03em] text-slate-300">{column.label}</span>
      )}

      <button
        className="focus-ring ml-auto inline-flex h-6 w-6 items-center justify-center rounded-md border border-transparent text-slate-500 hover:border-slate-700 hover:bg-slate-800/80 hover:text-slate-200"
        onClick={() => setMenuOpen((prev) => !prev)}
        title="Column options"
        type="button"
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      {menuOpen && (
        <div className="absolute right-0 top-8 z-20 w-64 rounded-xl border border-slate-700 bg-slate-950 p-2 shadow-xl">
          <button
            className="focus-ring flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-slate-200 hover:bg-slate-800/85"
            onClick={() => {
              setDraftLabel(column.label);
              setIsRenaming(true);
              setMenuOpen(false);
            }}
            type="button"
          >
            <Pencil className="h-3.5 w-3.5" />
            Rename
          </button>
          <div className="mt-1 rounded-md border border-slate-800 p-2">
            <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              <Filter className="h-3 w-3" />
              Filter
            </p>
            <select
              className="focus-ring h-8 w-full rounded-md border border-slate-700 bg-slate-900 px-2 text-xs"
              onChange={(event) => onSetFilter(event.target.value || null)}
              value={activeFilter ?? ""}
            >
              <option value="">All values</option>
              {uniqueValues.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            {activeFilter && (
              <button
                className="focus-ring mt-1 inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-300"
                onClick={() => onSetFilter(null)}
                type="button"
              >
                <X className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>
          <button
            className="focus-ring mt-2 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-rose-200 hover:bg-rose-500/15"
            onClick={onDelete}
            type="button"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete column
          </button>
        </div>
      )}
    </div>
  );
}
