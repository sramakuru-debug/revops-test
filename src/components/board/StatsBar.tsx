import type { Row } from "../../types/board";
import { isBigRock, isDoneStatus, statusTone } from "../../types/board";

interface Props {
  rows: Row[];
}

function StatCard({
  label,
  value,
  subtitle,
  tone,
  meter,
}: {
  label: string;
  value: number;
  subtitle: string;
  tone: "done" | "working" | "stuck" | "pending";
  meter?: number;
}) {
  const className =
    tone === "done"
      ? "border-emerald-400/30 bg-emerald-500/15"
      : tone === "working"
        ? "border-blue-400/30 bg-blue-500/15"
        : tone === "stuck"
          ? "border-rose-400/30 bg-rose-500/15"
          : "border-amber-400/30 bg-amber-500/15";

  return (
    <article className={`surface-hover rounded-xl border p-3 ${className}`}>
      <p className="text-xs uppercase tracking-[0.08em] text-slate-300/90">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-300/80">{subtitle}</p>
      {typeof meter === "number" && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800/90">
          <div className="h-full rounded-full bg-white/85" style={{ width: `${Math.max(0, Math.min(100, meter))}%` }} />
        </div>
      )}
    </article>
  );
}

export default function StatsBar({ rows }: Props) {
  const total = rows.length;
  const solved = rows.filter(
    (row) => isDoneStatus(row.status) || isDoneStatus(row.statusFromPillarLead),
  ).length;
  const inProgress = rows.filter(
    (row) => statusTone(row.status) === "working" || statusTone(row.statusFromPillarLead) === "working",
  ).length;
  const atRisk = rows.filter((row) => {
    const status = statusTone(row.status);
    const pillar = statusTone(row.statusFromPillarLead);
    return status === "stuck" || status === "pending" || pillar === "stuck" || pillar === "pending";
  }).length;
  const bigRocks = rows.filter((row) => isBigRock(row.bigRock)).length;
  const completion = total ? Math.round((solved / total) * 100) : 0;

  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Solved YTD"
        meter={completion}
        subtitle={`${completion}% completion across active slate`}
        tone="done"
        value={solved}
      />
      <StatCard
        label="In Progress"
        subtitle={`${inProgress} currently moving`}
        tone="working"
        value={inProgress}
      />
      <StatCard
        label="At Risk / Blocked"
        subtitle={`${atRisk} need attention`}
        tone="stuck"
        value={atRisk}
      />
      <StatCard
        label="Big Rocks"
        subtitle={`${bigRocks} high-impact initiatives`}
        tone="pending"
        value={bigRocks}
      />
    </section>
  );
}
