import { BookText, ExternalLink, FileSpreadsheet, Link2, NotebookPen, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { LinkItem, LinkType } from "../../types/board";

const TYPE_META: Record<LinkType, { label: string; className: string; icon: typeof Link2 }> = {
  jira: {
    label: "Jira",
    className: "border-sky-400/35 bg-sky-500/20 text-sky-100",
    icon: FileSpreadsheet,
  },
  gdocs: {
    label: "GDocs",
    className: "border-emerald-400/35 bg-emerald-500/20 text-emerald-100",
    icon: BookText,
  },
  notebooklm: {
    label: "NotebookLM",
    className: "border-violet-400/35 bg-violet-500/20 text-violet-100",
    icon: NotebookPen,
  },
  other: {
    label: "Other",
    className: "border-slate-400/35 bg-slate-500/20 text-slate-100",
    icon: Link2,
  },
};

export function coerceLinks(value: unknown): LinkItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const maybeLink = item as Partial<LinkItem>;
      const type = (maybeLink.type ?? "other") as LinkType;
      if (!maybeLink.label || !maybeLink.url) return null;
      return {
        label: String(maybeLink.label),
        url: String(maybeLink.url),
        type: ["jira", "gdocs", "notebooklm", "other"].includes(type) ? type : "other",
      } as LinkItem;
    })
    .filter(Boolean) as LinkItem[];
}

interface Props {
  value: unknown;
  onChange?: (next: LinkItem[]) => void;
  editable?: boolean;
}

function LinkBadge({ item }: { item: LinkItem }) {
  const meta = TYPE_META[item.type];
  const Icon = meta.icon;
  return (
    <a
      className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${meta.className}`}
      href={item.url}
      rel="noreferrer"
      target="_blank"
      title={item.url}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span className="truncate">{item.label}</span>
      <ExternalLink className="h-3 w-3 shrink-0" />
    </a>
  );
}

export default function LinkCell({ value, onChange, editable = false }: Props) {
  const links = useMemo(() => coerceLinks(value), [value]);
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<LinkItem[]>(links);

  useEffect(() => {
    setDraft(links);
  }, [links]);

  const apply = () => {
    onChange?.(
      draft
        .map((item) => ({
          ...item,
          label: item.label.trim(),
          url: item.url.trim(),
        }))
        .filter((item) => item.label && item.url),
    );
    setIsOpen(false);
  };

  if (!editable) {
    return (
      <div className="flex flex-wrap items-center gap-1">
        {links.length === 0 ? <span className="text-xs text-slate-500">—</span> : links.map((item) => <LinkBadge item={item} key={`${item.label}-${item.url}`} />)}
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-1">
        {links.length === 0 && <span className="text-xs text-slate-500">No links</span>}
        {links.slice(0, 2).map((item) => (
          <LinkBadge item={item} key={`${item.label}-${item.url}`} />
        ))}
        {links.length > 2 && <span className="badge border border-slate-600/50 bg-slate-700/45 text-slate-200">+{links.length - 2}</span>}
        <button
          className="focus-ring ml-1 inline-flex h-7 items-center rounded-md border border-slate-700 bg-slate-800/70 px-2 text-xs text-slate-200 hover:border-blue-400/50"
          onClick={() => setIsOpen((prev) => !prev)}
          type="button"
        >
          Manage
        </button>
      </div>

      {isOpen && (
        <div className="absolute left-0 top-8 z-20 w-[360px] rounded-xl border border-slate-700 bg-slate-950 p-3 shadow-xl">
          <div className="space-y-2">
            {draft.map((item, index) => (
              <div className="grid grid-cols-[1fr_1fr_110px_30px] gap-1" key={`${index}-${item.label}`}>
                <input
                  className="focus-ring h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs"
                  onChange={(event) => {
                    const next = [...draft];
                    next[index] = { ...next[index], label: event.target.value };
                    setDraft(next);
                  }}
                  placeholder="Label"
                  value={item.label}
                />
                <input
                  className="focus-ring h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs"
                  onChange={(event) => {
                    const next = [...draft];
                    next[index] = { ...next[index], url: event.target.value };
                    setDraft(next);
                  }}
                  placeholder="URL"
                  value={item.url}
                />
                <select
                  className="focus-ring h-8 rounded-md border border-slate-700 bg-slate-900 px-1.5 text-xs"
                  onChange={(event) => {
                    const next = [...draft];
                    next[index] = { ...next[index], type: event.target.value as LinkType };
                    setDraft(next);
                  }}
                  value={item.type}
                >
                  <option value="jira">Jira</option>
                  <option value="gdocs">Google Docs</option>
                  <option value="notebooklm">NotebookLM</option>
                  <option value="other">Other</option>
                </select>
                <button
                  className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 text-slate-300 hover:text-rose-200"
                  onClick={() => setDraft((prev) => prev.filter((_, rowIdx) => rowIdx !== index))}
                  type="button"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              className="focus-ring inline-flex h-8 items-center gap-1 rounded-md border border-slate-700 px-2 text-xs text-slate-200 hover:border-blue-400/40"
              onClick={() => setDraft((prev) => [...prev, { label: "", url: "", type: "other" }])}
              type="button"
            >
              <Plus className="h-3.5 w-3.5" />
              Add link
            </button>
            <div className="space-x-2">
              <button
                className="focus-ring h-8 rounded-md border border-slate-700 px-2 text-xs text-slate-300"
                onClick={() => setIsOpen(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="focus-ring h-8 rounded-md border border-blue-400/50 bg-blue-500/20 px-2 text-xs text-blue-100"
                onClick={apply}
                type="button"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
