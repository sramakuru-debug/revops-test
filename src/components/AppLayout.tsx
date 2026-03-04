import { Bell, CircleHelp, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import AppSidebar from "./AppSidebar";

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen">
      <AppSidebar collapsed={collapsed} onToggle={() => setCollapsed((prev) => !prev)} />
      <div className="min-w-0 flex-1">
        <header className="glass sticky top-0 z-30 flex h-14 items-center border-b border-slate-800/70 px-5">
          <button
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/60 text-slate-300 hover:text-white"
            onClick={() => setCollapsed((prev) => !prev)}
            type="button"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
          <div className="ml-auto flex items-center gap-3">
            <button
              aria-label="Help"
              className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/55 text-slate-300 hover:text-white"
              type="button"
            >
              <CircleHelp className="h-4 w-4" />
            </button>
            <button
              aria-label="Notifications"
              className="focus-ring relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/55 text-slate-300 hover:text-white"
              type="button"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500" />
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-blue-400/40 bg-blue-500/20 text-xs font-semibold text-blue-100">
              SK
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1700px] p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
