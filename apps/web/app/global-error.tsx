"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen items-center justify-center bg-[#0c0c14] text-zinc-200">
        <div className="max-w-md text-center px-4">
          <span className="text-6xl mb-4 block">⚠️</span>
          <h1 className="text-2xl font-bold text-white">Something went wrong</h1>
          <p className="mt-3 text-zinc-500">{error.message || "An unexpected error occurred."}</p>
          <button
            onClick={reset}
            className="mt-6 rounded-xl bg-[#6366f1] px-6 py-3 font-semibold text-white transition-colors hover:bg-[#818cf8]"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
