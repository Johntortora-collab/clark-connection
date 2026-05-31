"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  CalendarDays,
  Flame,
  Gift,
  Loader2,
  PawPrint,
  QrCode,
  RefreshCw,
  Store,
  Trophy,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type MetricCardProps = {
  label: string;
  value: string | number;
  detail: string;
  icon: React.ElementType;
};

type RankedItem = {
  label: string;
  value: number;
  sublabel?: string;
};

type EventRow = {
  id: string;
  user_id: string | null;
  event_name: string;
  metadata: Record<string, any> | null;
  created_at: string;
};

type ScanRow = {
  id: string;
  business_id: string | null;
  creature_id: string | null;
  user_id: string | null;
  scanned_at: string;
  businesses?: { name: string | null } | null;
  creatures?: { name: string | null; emoji: string | null } | null;
};

type UserCreatureRow = {
  id: string;
  creature_id: string | null;
  user_id: string | null;
  creatures?: { name: string | null; emoji: string | null } | null;
};

function startOfTodayIso() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

function sevenDaysAgoIso() {
  const date = new Date();
  date.setDate(date.getDate() - 7);
  return date.toISOString();
}

function MetricCard({ label, value, detail, icon: Icon }: MetricCardProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-xl shadow-black/20">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">
            {label}
          </p>
          <p className="mt-3 text-3xl font-black text-white">{value}</p>
          <p className="mt-2 text-sm font-medium text-slate-400">{detail}</p>
        </div>
        <div className="rounded-2xl bg-cyan-400/10 p-3 text-cyan-300 ring-1 ring-cyan-300/20">
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

function RankingCard({ title, icon: Icon, items, emptyText }: {
  title: string;
  icon: React.ElementType;
  items: RankedItem[];
  emptyText: string;
}) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-xl shadow-black/20">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-white">{title}</h2>
          <p className="text-sm font-medium text-slate-400">Live from Supabase</p>
        </div>
        <Icon className="h-6 w-6 text-cyan-300" />
      </div>
      <div className="space-y-3">
        {items.length > 0 ? (
          items.map((item, index) => (
            <div
              key={`${item.label}-${index}`}
              className="flex items-center justify-between gap-3 rounded-2xl bg-black/30 px-4 py-3 ring-1 ring-white/5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-black text-cyan-200">
                  #{index + 1}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-white">{item.label}</p>
                  {item.sublabel && (
                    <p className="truncate text-xs font-semibold text-slate-400">
                      {item.sublabel}
                    </p>
                  )}
                </div>
              </div>
              <p className="shrink-0 rounded-full bg-cyan-400/10 px-3 py-1 text-sm font-black text-cyan-200">
                {item.value}
              </p>
            </div>
          ))
        ) : (
          <div className="rounded-2xl bg-black/30 px-4 py-4 text-sm font-semibold text-slate-400 ring-1 ring-white/5">
            {emptyText}
          </div>
        )}
      </div>
    </div>
  );
}

function groupByLabel<T>(rows: T[], getLabel: (row: T) => string | null | undefined) {
  const map = new Map<string, number>();
  rows.forEach((row) => {
    const label = getLabel(row)?.trim() || "Unknown";
    map.set(label, (map.get(label) || 0) + 1);
  });

  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
}

export default function AdminAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [totalUsers, setTotalUsers] = useState(0);
  const [newUsersToday, setNewUsersToday] = useState(0);
  const [newUsersWeek, setNewUsersWeek] = useState(0);
  const [activeUsersToday, setActiveUsersToday] = useState(0);
  const [totalScans, setTotalScans] = useState(0);
  const [scansWeek, setScansWeek] = useState(0);
  const [scanRows, setScanRows] = useState<ScanRow[]>([]);
  const [unlockRows, setUnlockRows] = useState<UserCreatureRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function loadAnalytics() {
    setLoading(true);
    setErrorMessage(null);

    const today = startOfTodayIso();
    const week = sevenDaysAgoIso();

    const [
      totalUsersRes,
      newUsersTodayRes,
      newUsersWeekRes,
      eventsTodayRes,
      totalScansRes,
      scansWeekRes,
      scanRowsRes,
      unlockRowsRes,
      eventsRes,
    ] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", today),
      supabase.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", week),
      supabase.from("app_events").select("user_id").not("user_id", "is", null).gte("created_at", today),
      supabase.from("qr_scans").select("id", { count: "exact", head: true }),
      supabase.from("qr_scans").select("id", { count: "exact", head: true }).gte("scanned_at", week),
      supabase
        .from("qr_scans")
        .select("id,business_id,creature_id,user_id,scanned_at,businesses(name),creatures(name,emoji)")
        .order("scanned_at", { ascending: false })
        .limit(1000),
      supabase
        .from("user_creatures")
        .select("id,creature_id,user_id,creatures(name,emoji)")
        .limit(1000),
      supabase
        .from("app_events")
        .select("id,user_id,event_name,metadata,created_at")
        .order("created_at", { ascending: false })
        .limit(1000),
    ]);

    const firstError = [
      totalUsersRes.error,
      newUsersTodayRes.error,
      newUsersWeekRes.error,
      eventsTodayRes.error,
      totalScansRes.error,
      scansWeekRes.error,
      scanRowsRes.error,
      unlockRowsRes.error,
      eventsRes.error,
    ].find(Boolean);

    if (firstError) {
      setErrorMessage(firstError.message);
    }

    setTotalUsers(totalUsersRes.count || 0);
    setNewUsersToday(newUsersTodayRes.count || 0);
    setNewUsersWeek(newUsersWeekRes.count || 0);
    setTotalScans(totalScansRes.count || 0);
    setScansWeek(scansWeekRes.count || 0);

    const uniqueActiveUsers = new Set(
      (eventsTodayRes.data || [])
        .map((event) => event.user_id)
        .filter(Boolean)
    );
    setActiveUsersToday(uniqueActiveUsers.size);

 setScanRows((scanRowsRes.data as unknown as ScanRow[]) || []);
setUnlockRows((unlockRowsRes.data as unknown as UserCreatureRow[]) || []);
    setEvents((eventsRes.data as EventRow[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  const topBusinesses = useMemo(
    () => groupByLabel(scanRows, (row) => row.businesses?.name),
    [scanRows]
  );

  const topCreatures = useMemo(
    () =>
      groupByLabel(
        unlockRows,
        (row) => `${row.creatures?.emoji || "✨"} ${row.creatures?.name || "Unknown Creature"}`
      ),
    [unlockRows]
  );

  const mostViewedBusinesses = useMemo(() => {
    const businessEvents = events.filter((event) => event.event_name === "business_viewed");
    return groupByLabel(
      businessEvents,
      (event) =>
        event.metadata?.business_name ||
        event.metadata?.name ||
        event.metadata?.business_id ||
        "Unknown Business"
    );
  }, [events]);

  const mostUsedCoupons = useMemo(() => {
    const couponEvents = events.filter(
      (event) => event.event_name === "coupon_viewed" || event.event_name === "coupon_redeemed"
    );
    return groupByLabel(
      couponEvents,
      (event) =>
        event.metadata?.coupon_title ||
        event.metadata?.special_title ||
        event.metadata?.title ||
        "Unknown Coupon"
    );
  }, [events]);

  return (
    <main className="min-h-screen bg-[#05070d] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-cyan-300">
              Clark Connection Admin
            </p>
            <h1 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">
              Analytics Dashboard
            </h1>
            <p className="mt-3 max-w-2xl text-sm font-medium leading-6 text-slate-400">
              Track signups, active users, QR scans, business engagement, creature unlocks,
              and coupon activity.
            </p>
          </div>
          <button
            onClick={loadAnalytics}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-400 px-5 py-3 text-sm font-black text-slate-950 shadow-lg shadow-cyan-950/40 transition hover:bg-cyan-300"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Refresh
          </button>
        </header>

        {errorMessage && (
          <div className="mb-6 rounded-3xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold text-red-200">
            Supabase error: {errorMessage}
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total users" value={totalUsers} detail="All signed-up users" icon={Users} />
          <MetricCard label="New today" value={newUsersToday} detail="Users who signed up today" icon={CalendarDays} />
          <MetricCard label="New this week" value={newUsersWeek} detail="Users from the last 7 days" icon={Flame} />
          <MetricCard label="Active today" value={activeUsersToday} detail="Unique signed-in users with app events" icon={Activity} />
          <MetricCard label="Total QR scans" value={totalScans} detail="All recorded business scans" icon={QrCode} />
          <MetricCard label="Scans this week" value={scansWeek} detail="QR scans from the last 7 days" icon={BarChart3} />
          <MetricCard label="Creature unlocks" value={unlockRows.length} detail="Rows in user creature collections" icon={PawPrint} />
          <MetricCard label="Tracked events" value={events.length} detail="Recent app events loaded" icon={ZapIcon} />
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-2">
          <RankingCard
            title="Top businesses by scans"
            icon={Store}
            items={topBusinesses}
            emptyText="No QR scans yet. Scan a business QR code to start tracking."
          />
          <RankingCard
            title="Most unlocked creatures"
            icon={Trophy}
            items={topCreatures}
            emptyText="No creature unlocks yet."
          />
          <RankingCard
            title="Most viewed businesses"
            icon={BarChart3}
            items={mostViewedBusinesses}
            emptyText="No business_viewed events yet. Add trackEvent('business_viewed') when a profile opens."
          />
          <RankingCard
            title="Most used coupons"
            icon={Gift}
            items={mostUsedCoupons}
            emptyText="No coupon_viewed or coupon_redeemed events yet."
          />
        </section>
      </div>
    </main>
  );
}

function ZapIcon({ className }: { className?: string }) {
  return <Activity className={className} />;
}
