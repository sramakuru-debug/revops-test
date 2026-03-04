import CaptainsLog from "./CaptainsLog";

export default function CaptainsLogPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Captain&apos;s Log</h1>
        <p className="text-sm text-slate-400">Personal notes and voice memos.</p>
      </div>
      <CaptainsLog />
    </div>
  );
}
