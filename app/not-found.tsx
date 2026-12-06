import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#05060a] text-white flex flex-col items-center justify-center p-6">
      <div className="text-center max-w-md">
        <h1 className="text-6xl font-bold tracking-tight mb-2">404</h1>
        <p className="text-xl text-slate-400 mb-8">Page not found.</p>
        <p className="text-slate-300 mb-8">
          The page you are looking for does not exist. It may have been moved or
          never existed.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-indigo-400 transition"
        >
          <span>←</span> Return to homepage
        </Link>
      </div>
    </main>
  );
}
