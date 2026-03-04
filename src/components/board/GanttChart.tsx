import {
  addMonths,
  differenceInCalendarDays,
  eachWeekOfInterval,
  endOfMonth,
  format,
  isAfter,
  isBefore,
  isValid,
  parseISO,
  startOfMonth,
} from "date-fns";
import type { Row } from "../../types/board";
import { statusTone, toText } from "../../types/board";

interface GanttTask {
  id: string;
  name: string;
  owner: string;
  start: Date;
  end: Date;
  status: string;
}

function parseDate(value: unknown): Date | null {
  const stringValue = toText(value);
  if (!stringValue) return null;
  const parsed = parseISO(stringValue);
  if (!isValid(parsed)) return null;
  return parsed;
}

function toneClass(status: string) {
  const tone = statusTone(status);
  if (tone === "done") return "bg-emerald-500/80";
  if (tone === "working") return "bg-blue-500/80";
  if (tone === "pending") return "bg-amber-500/80";
  if (tone === "stuck") return "bg-rose-500/80";
  return "bg-slate-500/70";
}

interface Props {
  rows: Row[];
}

export default function GanttChart({ rows }: Props) {
  const tasks: GanttTask[] = rows
    .map((row) => {
      const start = parseDate(row.startDate);
      const end = parseDate(row.endDate);
      if (!start || !end) return null;
      if (isAfter(start, end)) return null;
      return {
        id: row.id,
        name: toText(row.bigRocks || row.milestone || row.description || "Untitled task"),
        owner: toText(row.owner || "Unassigned"),
        start,
        end,
        status: toText(row.status || row.statusFromPillarLead),
      } as GanttTask;
    })
    .filter(Boolean) as GanttTask[];

  if (tasks.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
        Add <code>startDate</code> and <code>endDate</code> to rows to populate the Gantt chart.
      </div>
    );
  }

  const minDate = tasks.reduce((acc, task) => (isBefore(task.start, acc) ? task.start : acc), tasks[0].start);
  const maxDate = tasks.reduce((acc, task) => (isAfter(task.end, acc) ? task.end : acc), tasks[0].end);
  const timelineStart = startOfMonth(minDate);
  const timelineEnd = endOfMonth(maxDate);
  const totalDays = Math.max(1, differenceInCalendarDays(timelineEnd, timelineStart) + 1);
  const today = new Date();
  const todayOffset = differenceInCalendarDays(today, timelineStart);

  const months: { label: string; left: number; width: number }[] = [];
  let cursor = startOfMonth(timelineStart);
  while (!isAfter(cursor, timelineEnd)) {
    const monthStart = cursor < timelineStart ? timelineStart : cursor;
    const monthEnd = endOfMonth(cursor) > timelineEnd ? timelineEnd : endOfMonth(cursor);
    const left = (differenceInCalendarDays(monthStart, timelineStart) / totalDays) * 100;
    const width = ((differenceInCalendarDays(monthEnd, monthStart) + 1) / totalDays) * 100;
    months.push({ label: format(monthStart, "MMM yyyy"), left, width });
    cursor = addMonths(cursor, 1);
  }

  const weeks = eachWeekOfInterval({ start: timelineStart, end: timelineEnd }, { weekStartsOn: 1 });

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/45">
      <div className="grid grid-cols-[240px_1fr] border-b border-slate-800">
        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">Task / Owner</div>
        <div className="relative h-11 border-l border-slate-800">
          {months.map((month) => (
            <div
              className="absolute bottom-0 top-0 border-l border-slate-700/80 px-1.5 py-1 text-[11px] text-slate-300"
              key={`${month.label}-${month.left}`}
              style={{ left: `${month.left}%`, width: `${month.width}%` }}
            >
              {month.label}
            </div>
          ))}
        </div>
      </div>

      <div className="max-h-[540px] overflow-auto">
        {tasks.map((task, index) => {
          const left = (differenceInCalendarDays(task.start, timelineStart) / totalDays) * 100;
          const width = ((differenceInCalendarDays(task.end, task.start) + 1) / totalDays) * 100;
          const duration = differenceInCalendarDays(task.end, task.start) + 1;

          return (
            <div className="grid grid-cols-[240px_1fr] border-b border-slate-800/70" key={task.id}>
              <div className="border-r border-slate-800 px-3 py-2">
                <p className="truncate text-sm text-slate-100">{task.name}</p>
                <p className="text-xs text-slate-400">{task.owner}</p>
              </div>
              <div className="relative h-11">
                {weeks.map((weekDate) => (
                  <div
                    className="absolute bottom-0 top-0 border-l border-slate-800/60"
                    key={`${task.id}-${weekDate.toISOString()}`}
                    style={{ left: `${(differenceInCalendarDays(weekDate, timelineStart) / totalDays) * 100}%` }}
                  />
                ))}
                {todayOffset >= 0 && todayOffset <= totalDays && (
                  <div
                    className="absolute bottom-0 top-0 z-10 w-px bg-white/70"
                    style={{ left: `${(todayOffset / totalDays) * 100}%` }}
                  />
                )}
                <div
                  className={`gantt-enter absolute top-1/2 h-6 -translate-y-1/2 rounded-md px-2 text-[11px] font-semibold text-white shadow ${toneClass(task.status)}`}
                  style={{
                    left: `${left}%`,
                    width: `${Math.max(width, 1.8)}%`,
                    animationDelay: `${index * 70}ms`,
                  }}
                >
                  <div className="truncate">
                    {task.name} · {duration}d
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
