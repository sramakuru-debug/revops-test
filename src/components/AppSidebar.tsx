import { Anchor, ChevronLeft, ChevronRight, ClipboardList, Plus, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSlateContext } from "../contexts/SlateContext";
import NavLink from "./NavLink";

interface Props {
  collapsed: boolean;
  onToggle: () => void;
}

function slateItemCount(trackers: { rows: unknown[] }[]): number {
  return trackers.reduce((acc, tracker) => acc + tracker.rows.length, 0);
}

export default function AppSidebar({ collapsed, onToggle }: Props) {
  const navigate = useNavigate();
  const { slates, activeSlateId, setActiveSlateId, addSlate } = useSlateContext();

  return (
    <aside
      className={[
        "flex h-screen shrink-0 flex-col border-r border-slate-800/80 bg-slate-950/85 p-3 transition-all",
        collapsed ? "w-[84px]" : "w-[280px]",
      ].join(" ")}
    >
      <div className="mb-3 flex items-center justify-between">
        <button
          className={[
            "focus-ring flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-2.5 py-2 text-left",
            collapsed ? "w-full justify-center" : "flex-1",
          ].join(" ")}
          onClick={() => {
            navigate("/");
          }}
          type="button"
        >
          <Anchor className="h-4 w-4 text-blue-300" />
          {!collapsed && (
            <span>
              <strong className="block text-sm leading-none">Helm</strong>
              <span className="text-xs text-slate-400">Navigate your projects.</span>
            </span>
          )}
        </button>
        {!collapsed && (
          <button
            aria-label="Collapse sidebar"
            className="focus-ring ml-2 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white"
            onClick={onToggle}
            type="button"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        {collapsed && (
          <button
            aria-label="Expand sidebar"
            className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white"
            onClick={onToggle}
            type="button"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-2">
        <NavLink
          to="/captains-log"
          icon={<ClipboardList className="h-4 w-4" />}
          label="Captain's Log"
          collapsed={collapsed}
        />
      </div>

      <section className="mt-4 min-h-0 flex-1">
        <div className="mb-2 flex items-center justify-between px-1">
          {!collapsed && <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Dock</h2>}
          <button
            className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white"
            onClick={addSlate}
            type="button"
            title="Add Slate"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="space-y-1 overflow-y-auto pr-1">
          {slates.map((slate) => {
            const isActive = slate.id === activeSlateId;
            const count = slateItemCount(slate.trackers);
            return (
              <button
                key={slate.id}
                className={[
                  "focus-ring flex w-full items-center rounded-xl border px-2.5 py-2 text-left text-sm transition",
                  isActive
                    ? "border-blue-400/50 bg-blue-500/15 text-blue-100"
                    : "border-transparent text-slate-300 hover:border-slate-700 hover:bg-slate-900/70",
                  collapsed ? "justify-center px-2" : "",
                ].join(" ")}
                onClick={() => {
                  setActiveSlateId(slate.id);
                  navigate("/");
                }}
                title={slate.name}
                type="button"
              >
                {!collapsed && (
                  <>
                    <span className="truncate">{slate.name}</span>
                    <span className="ml-auto badge bg-slate-700/60 text-slate-200">{count}</span>
                  </>
                )}
                {collapsed && <span className="text-xs font-semibold">{count}</span>}
              </button>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-slate-800/80 pt-3">
        <NavLink
          to="/settings"
          icon={<Settings className="h-4 w-4" />}
          label="Settings"
          collapsed={collapsed}
        />
      </footer>
    </aside>
  );
}
