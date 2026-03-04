import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="panel w-full max-w-md p-8 text-center">
        <h1 className="text-3xl font-bold text-white">404</h1>
        <p className="mt-2 text-sm text-slate-300">Looks like you sailed off charted waters.</p>
        <Link
          className="focus-ring mt-6 inline-flex rounded-lg border border-blue-500/50 bg-blue-500/20 px-4 py-2 text-sm font-semibold text-blue-100 hover:bg-blue-500/30"
          to="/"
        >
          Back to Helm
        </Link>
      </div>
    </div>
  );
}
