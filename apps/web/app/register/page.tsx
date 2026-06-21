"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    if (password.length < 8) { setError("Password must be at least 8 characters"); setLoading(false); return; }
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Registration failed"); return; }
      router.push("/");
      router.refresh();
    } catch { setError("Network error"); }
    finally { setLoading(false); }
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-md glass p-8">
        <h1 className="text-2xl font-bold text-white text-center">Create Account</h1>
        <p className="mt-2 text-center text-sm text-zinc-500">Join the AI Tools community</p>

        {error && <p className="mt-4 rounded-lg bg-red-400/10 border border-red-400/20 px-4 py-2 text-sm text-red-400">{error}</p>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-zinc-400 mb-1">Name</label>
            <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required
              className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white placeholder:text-zinc-600 outline-none focus:border-primary"
              placeholder="Your name" />
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-zinc-400 mb-1">Email</label>
            <input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
              className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white placeholder:text-zinc-600 outline-none focus:border-primary"
              placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-zinc-400 mb-1">Password</label>
            <input id="reg-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8}
              className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white placeholder:text-zinc-600 outline-none focus:border-primary"
              placeholder="Min. 8 characters" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full rounded-xl bg-primary py-3 font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-50">
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-zinc-500">
          Already have an account? <a href="/login" className="text-primary hover:underline">Sign In</a>
        </p>
      </div>
    </div>
  );
}
