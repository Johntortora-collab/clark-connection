"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type AdminStatus = "checking" | "authorized" | "unauthorized" | "signed-out";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<AdminStatus>("checking");
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [message, setMessage] = useState<string>("");

  async function checkAdmin() {
    setStatus("checking");

    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;

    if (!user) {
      setStatus("signed-out");
      return;
    }

    const { data, error } = await supabase
      .from("admin_users")
      .select("id, role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      setStatus("unauthorized");
      return;
    }

    setStatus("authorized");
  }

  useEffect(() => {
    void checkAdmin();

    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      void checkAdmin();
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleAdminLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("Signing in...");

    const cleanUsername = username.trim().toLowerCase();
    const fakeEmail = `${cleanUsername}@clarkconnection.local`;

    const { error } = await supabase.auth.signInWithPassword({
      email: fakeEmail,
      password,
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setUsername("");
    setPassword("");
    setMessage("");
    await checkAdmin();
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setStatus("signed-out");
    router.push("/");
  }

  if (status === "checking") {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl">
          <p className="text-sm font-bold text-cyan-200">Checking admin access...</p>
        </div>
      </main>
    );
  }

  if (status === "signed-out") {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <form onSubmit={handleAdminLogin} className="w-full max-w-md rounded-3xl border border-white/10 bg-zinc-950 p-6 shadow-2xl">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-cyan-300">Clark Connection</p>
          <h1 className="mt-2 text-3xl font-black">Admin Login</h1>
          <p className="mt-2 text-sm text-zinc-400">Sign in with your approved admin username and password.</p>

          <label className="mt-6 block text-sm font-bold text-zinc-300">Username</label>
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-cyan-400"
            placeholder="your username"
            autoComplete="username"
          />

          <label className="mt-4 block text-sm font-bold text-zinc-300">Password</label>
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none focus:border-cyan-400"
            type="password"
            placeholder="password"
            autoComplete="current-password"
          />

          {message && <p className="mt-4 rounded-2xl bg-white/5 p-3 text-sm text-zinc-300">{message}</p>}

          <button className="mt-5 w-full rounded-full bg-cyan-400 px-5 py-3 text-sm font-black text-black hover:bg-cyan-300">
            Sign In
          </button>

          <button type="button" onClick={() => router.push("/")} className="mt-3 w-full rounded-full border border-white/10 px-5 py-3 text-sm font-black text-zinc-300 hover:bg-white/5">
            Back to App
          </button>
        </form>
      </main>
    );
  }

  if (status === "unauthorized") {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl border border-red-500/30 bg-red-950/30 p-6 shadow-2xl">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-red-300">Access denied</p>
          <h1 className="mt-2 text-3xl font-black">Not Authorized</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-300">
            This account is signed in, but it is not listed as an admin for Clark Connection.
          </p>
          <div className="mt-5 flex gap-3">
            <button onClick={handleSignOut} className="flex-1 rounded-full bg-red-400 px-5 py-3 text-sm font-black text-black hover:bg-red-300">
              Sign Out
            </button>
            <button onClick={() => router.push("/")} className="flex-1 rounded-full border border-white/10 px-5 py-3 text-sm font-black text-zinc-300 hover:bg-white/5">
              Back Home
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="border-b border-white/10 bg-zinc-950/80 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-cyan-300">Admin mode</p>
            <p className="text-sm text-zinc-400">Clark Connection control panel</p>
          </div>
          <button onClick={handleSignOut} className="rounded-full border border-white/10 px-4 py-2 text-xs font-black text-zinc-300 hover:bg-white/5">
            Sign Out
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
