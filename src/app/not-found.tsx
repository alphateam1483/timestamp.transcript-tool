import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-canvas text-ink">
      <p className="font-mono-tabular text-xs uppercase tracking-widest text-accent mb-3">
        404 · Signal Not Found
      </p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-2">
        Page Not Found
      </h1>
      <p className="text-ink-muted text-sm max-w-sm mb-6">
        Could not locate the requested studio route.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-ink font-semibold text-sm hover:bg-accent-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Console</span>
      </Link>
    </div>
  );
}
