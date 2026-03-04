import { NavLink as RouterNavLink } from "react-router-dom";
import type { ReactNode } from "react";

interface Props {
  to: string;
  icon?: ReactNode;
  label: string;
  collapsed?: boolean;
  end?: boolean;
}

export default function NavLink({ to, icon, label, collapsed = false, end = false }: Props) {
  return (
    <RouterNavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          "focus-ring group flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition",
          isActive
            ? "border-blue-400/60 bg-blue-500/15 text-blue-100"
            : "border-transparent text-slate-300 hover:border-slate-700 hover:bg-slate-800/60",
          collapsed ? "justify-center px-2" : "",
        ].join(" ")
      }
      title={label}
    >
      <span className="opacity-90">{icon}</span>
      {!collapsed && <span>{label}</span>}
    </RouterNavLink>
  );
}
