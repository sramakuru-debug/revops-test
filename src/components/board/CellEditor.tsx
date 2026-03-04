import { useEffect, useMemo, useState } from "react";
import type { ColumnDef } from "../../types/board";
import { priorityTone, statusTone, toText } from "../../types/board";
import LinkCell from "./LinkCell";

interface Props {
  column: ColumnDef;
  value: unknown;
  onSave: (value: unknown) => void;
}

function StatusBadge({ value }: { value: string }) {
  const tone = statusTone(value);
  const className =
    tone === "done"
      ? "bg-emerald-500/25 text-emerald-100 border-emerald-400/35"
      : tone === "working"
        ? "bg-blue-500/25 text-blue-100 border-blue-400/35"
        : tone === "stuck"
          ? "bg-rose-500/25 text-rose-100 border-rose-400/35"
          : tone === "pending"
            ? "bg-amber-500/25 text-amber-100 border-amber-400/35"
            : "bg-slate-500/20 text-slate-200 border-slate-400/35";

  return <span className={`badge border ${className}`}>{value || "Not Started"}</span>;
}

function PriorityBadge({ value }: { value: string }) {
  const tone = priorityTone(value);
  const className =
    tone === "critical"
      ? "bg-rose-500/25 text-rose-100 border-rose-400/35"
      : tone === "high"
        ? "bg-orange-500/25 text-orange-100 border-orange-400/35"
        : tone === "medium"
          ? "bg-blue-500/25 text-blue-100 border-blue-400/35"
          : "bg-slate-500/20 text-slate-200 border-slate-400/35";

  return <span className={`badge border ${className}`}>{value || "P3"}</span>;
}

export default function CellEditor({ column, value, onSave }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<string>(toText(value));

  useEffect(() => {
    setDraft(toText(value));
  }, [value]);

  const displayValue = useMemo(() => {
    if (!value) return "—";
    if (column.type === "date") return toText(value).slice(0, 10);
    return toText(value);
  }, [column.type, value]);

  const commit = (nextValue: string) => {
    const outgoing = column.type === "date" ? nextValue : nextValue.trim();
    onSave(outgoing);
    setIsEditing(false);
  };

  if (column.type === "links") {
    return (
      <div className="min-h-[34px] px-2 py-1.5">
        <LinkCell editable onChange={onSave} value={value} />
      </div>
    );
  }

  if (!isEditing) {
    const isStatus = column.key === "status" || column.key === "statusFromPillarLead";
    const isPriority = column.key === "netNewPriority";

    return (
      <button
        className="focus-ring flex min-h-[34px] w-full items-center rounded-md px-2 py-1.5 text-left text-sm text-slate-100 hover:bg-slate-800/60"
        onClick={() => setIsEditing(true)}
        type="button"
      >
        {isStatus ? <StatusBadge value={displayValue === "—" ? "Not Started" : displayValue} /> : null}
        {isPriority ? <PriorityBadge value={displayValue === "—" ? "P3" : displayValue} /> : null}
        {!isStatus && !isPriority && (
          <span className={displayValue === "—" ? "text-slate-500" : "text-slate-100"}>{displayValue}</span>
        )}
      </button>
    );
  }

  if (column.type === "select") {
    return (
      <select
        autoFocus
        className="focus-ring h-[34px] w-full rounded-md border border-blue-400/50 bg-slate-900/95 px-2 text-sm"
        onBlur={() => setIsEditing(false)}
        onChange={(event) => commit(event.target.value)}
        value={draft}
      >
        <option value="">Select...</option>
        {(column.options ?? []).map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  }

  if (column.type === "date") {
    return (
      <input
        autoFocus
        className="focus-ring h-[34px] w-full rounded-md border border-blue-400/50 bg-slate-900/95 px-2 text-sm"
        onBlur={(event) => commit(event.target.value)}
        onChange={(event) => setDraft(event.target.value)}
        type="date"
        value={draft.slice(0, 10)}
      />
    );
  }

  return (
    <input
      autoFocus
      className="focus-ring h-[34px] w-full rounded-md border border-blue-400/50 bg-slate-900/95 px-2 text-sm"
      onBlur={(event) => commit(event.target.value)}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          commit(draft);
        }
        if (event.key === "Escape") {
          setDraft(toText(value));
          setIsEditing(false);
        }
      }}
      type="text"
      value={draft}
    />
  );
}
