import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <span className="text-6xl mb-4">🔍</span>
      <h1 className="text-3xl font-bold text-white">Page Not Found</h1>
      <p className="mt-3 text-zinc-500 max-w-md">The page you&apos;re looking for doesn&apos;t exist or has been moved.</p>
      <Link href="/" className="mt-6 rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-hover transition-colors">
        Go Home
      </Link>
    </div>
  );
}
