"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { trackEvent, updateLastSeen } from "@/lib/analytics";
import type { User } from "@supabase/supabase-js";
import type { Business, BusinessSpecial, Creature, Post } from "@/types";
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Gift,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  PawPrint,
  Phone,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  TicketPercent,
  Trophy,
  Users,
  Utensils,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type MenuItem = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  price: number | null;
  created_at: string;
};

type AppPost = {
  id: string | number;
  filter: string;
  title: string;
  source: string;
  time: string;
  body: string;
  reactions: number;
  comments: number;
  badge: string;
  icon: any;
  accent: string;
  chip: string;
};

type AppCreature = {
  id: string | number;
  name: string;
  rarity: string;
  emoji: string | null;
  xp: number;
  level: number;
  collected: boolean;
  location: string;
  glow: string;
};

function postStyle(category?: string | null) {
  const normalized = (category || "For You").toLowerCase();

  if (normalized.includes("food")) {
    return {
      filter: "Food",
      icon: Store,
      accent: "from-orange-700 to-amber-700",
      chip: "bg-orange-950/70 text-orange-300",
      source: "Local Business",
    };
  }

  if (normalized.includes("event")) {
    return {
      filter: "Events",
      icon: CalendarDays,
      accent: "from-violet-700 to-fuchsia-700",
      chip: "bg-violet-950/70 text-violet-300",
      source: "Community Calendar",
    };
  }

  if (normalized.includes("creature")) {
    return {
      filter: "Creatures",
      icon: QrCode,
      accent: "from-emerald-700 to-teal-700",
      chip: "bg-emerald-950/70 text-emerald-300",
      source: "Creature Lab",
    };
  }

  return {
    filter: "For You",
    icon: Bell,
    accent: "from-sky-700 to-cyan-700",
    chip: "bg-sky-950/70 text-sky-300",
    source: "Clark Connection",
  };
}

function formatDbPost(post: Post): AppPost {
  const style = postStyle(post.category);

  return {
    id: post.id,
    filter: style.filter,
    title: post.title,
    source: post.is_sponsored ? "Sponsored Local Post" : style.source,
    time: "New",
    body: post.body,
    reactions: post.is_sponsored ? 88 : 42,
    comments: post.is_sponsored ? 24 : 11,
    badge: post.badge || post.category || "Local Post",
    icon: style.icon,
    accent: style.accent,
    chip: style.chip,
  };
}

function formatDbCreature(creature: Creature, index: number): AppCreature {
  return {
    id: creature.id,
    name: creature.name,
    rarity: creature.rarity,
    emoji: creature.emoji || "✨",
    xp: [72, 88, 44, 12, 0][index] ?? 25,
    level: [7, 9, 4, 1, 0][index] ?? 1,
    collected: index < 3,
    location: creature.unlock_hint || "Scan around Clark",
    glow: creature.glow || "from-amber-800 via-orange-900 to-rose-950",
  };
}

const filters = ["For You", "Food", "Events", "Deals", "Creatures"];
const businessCategories = [
  "All",
  "Food",
  "Coffee",
  "Entertainment",
  "Fitness",
  "Home",
  "Services",
];

const stories = [
  {
    label: "Alerts",
    icon: Bell,
    color: "from-red-900/70 to-pink-900/70",
    text: "text-red-300",
  },
  {
    label: "Food",
    icon: ShoppingBag,
    color: "from-orange-900/70 to-amber-900/70",
    text: "text-orange-300",
  },
  {
    label: "Events",
    icon: CalendarDays,
    color: "from-violet-900/70 to-fuchsia-900/70",
    text: "text-violet-300",
  },
  {
    label: "Deals",
    icon: Gift,
    color: "from-emerald-900/70 to-lime-900/70",
    text: "text-emerald-300",
  },
  {
    label: "Creatures",
    icon: QrCode,
    color: "from-cyan-900/70 to-blue-900/70",
    text: "text-cyan-300",
  },
];

const posts = [
  {
    id: 1,
    filter: "For You",
    title: "Roadwork near Raritan Road",
    source: "Clark Connection",
    time: "12m",
    body: "Traffic is moving slow this afternoon. Comment if you see backups so neighbors can plan around it.",
    reactions: 42,
    comments: 11,
    badge: "Town Update",
    icon: Bell,
    accent: "from-sky-700 to-cyan-700",
    chip: "bg-sky-950/70 text-sky-300",
  },
  {
    id: 2,
    filter: "Food",
    title: "$9.99 sub + drink today",
    source: "George's Union Subs",
    time: "38m",
    body: "Show this post in-store. Local businesses can claim free launch-week specials.",
    reactions: 88,
    comments: 24,
    badge: "Sponsored Special",
    icon: Store,
    accent: "from-orange-700 to-amber-700",
    chip: "bg-orange-950/70 text-orange-300",
  },
  {
    id: 3,
    filter: "Events",
    title: "This weekend in Clark",
    source: "Community Calendar",
    time: "1h",
    body: "Family events, youth sports, dinner specials, and local fundraisers in one weekly roundup.",
    reactions: 63,
    comments: 18,
    badge: "Weekly Guide",
    icon: CalendarDays,
    accent: "from-violet-700 to-fuchsia-700",
    chip: "bg-violet-950/70 text-violet-300",
  },
  {
    id: 4,
    filter: "Creatures",
    title: "Rare Creature Drop nearby",
    source: "Creature Lab",
    time: "2h",
    body: "Scan QR codes at participating businesses to collect the Rahway River Raccoon before it disappears.",
    reactions: 131,
    comments: 39,
    badge: "Limited Drop",
    icon: QrCode,
    accent: "from-emerald-700 to-teal-700",
    chip: "bg-emerald-950/70 text-emerald-300",
  },
];

const businesses = [
  {
    id: 1,
    name: "Manny's Diner",
    category: "Food",
    offer: "Kids eat half off Tuesday",
    scans: 217,
    emoji: "🍔",
    rating: 4.8,
    distance: "0.7 mi",
    address: "1030 Raritan Rd, Clark, NJ",
    phone: "732-555-0144",
    hours: "Open until 9:00 PM",
    color: "from-orange-700 to-amber-700",
    menu: ["Classic burger", "Chicken fingers", "Greek salad", "Disco fries"],
    specials: [
      "Kids eat half off Tuesday",
      "$5 shake with any entree",
      "Free coffee refill",
    ],
    creature: "Rahway River Raccoon",
  },
  {
    id: 2,
    name: "Espressito Cafe",
    category: "Coffee",
    offer: "Free small coffee with pastry",
    scans: 164,
    emoji: "☕",
    rating: 4.9,
    distance: "1.1 mi",
    address: "Clark Commons, Clark, NJ",
    phone: "732-555-0199",
    hours: "Open until 6:00 PM",
    color: "from-amber-700 to-orange-700",
    menu: ["Iced latte", "Cappuccino", "Croissant", "Breakfast wrap"],
    specials: [
      "Free small coffee with pastry",
      "Double points before 10 AM",
      "Featured local roast",
    ],
    creature: "Clark Commons Fox",
  },
  {
    id: 3,
    name: "Escapology Garwood",
    category: "Entertainment",
    offer: "15% off group booking",
    scans: 93,
    emoji: "🔐",
    rating: 4.7,
    distance: "2.4 mi",
    address: "Garwood, NJ",
    phone: "908-555-0111",
    hours: "Open until 10:00 PM",
    color: "from-violet-700 to-fuchsia-700",
    menu: ["Escape room", "Birthday party", "Team event", "Date night package"],
    specials: [
      "15% off group booking",
      "Creature bonus after 6 PM",
      "Party package discount",
    ],
    creature: "Garwood Goblin",
  },
  {
    id: 4,
    name: "Clark Fit Lab",
    category: "Fitness",
    offer: "Free first class this week",
    scans: 76,
    emoji: "💪",
    rating: 4.6,
    distance: "1.6 mi",
    address: "Central Ave, Clark, NJ",
    phone: "732-555-0166",
    hours: "Open until 8:30 PM",
    color: "from-emerald-700 to-teal-800",
    menu: [
      "HIIT class",
      "Strength training",
      "Personal training",
      "Youth speed class",
    ],
    specials: [
      "Free first class this week",
      "Bring a friend free",
      "Monthly challenge badge",
    ],
    creature: "Dodgeball Dragon",
  },
];

const creatures = [
  {
    id: 1,
    name: "Rahway River Raccoon",
    rarity: "Rare",
    emoji: "🦝",
    xp: 72,
    level: 7,
    collected: true,
    location: "Manny's Diner",
    glow: "from-amber-800 via-orange-900 to-rose-950",
  },
  {
    id: 2,
    name: "Clark Commons Fox",
    rarity: "Epic",
    emoji: "🦊",
    xp: 88,
    level: 9,
    collected: true,
    location: "Espressito Cafe",
    glow: "from-fuchsia-200 via-purple-200 to-cyan-200",
  },
  {
    id: 3,
    name: "Garwood Goblin",
    rarity: "Uncommon",
    emoji: "👹",
    xp: 44,
    level: 4,
    collected: true,
    location: "Escapology Garwood",
    glow: "from-lime-200 via-emerald-200 to-teal-200",
  },
  {
    id: 4,
    name: "Dodgeball Dragon",
    rarity: "Legendary",
    emoji: "🐉",
    xp: 12,
    level: 1,
    collected: false,
    location: "Clark Fit Lab",
    glow: "from-red-200 via-orange-200 to-yellow-200",
  },
  {
    id: 5,
    name: "Garden State Gremlin",
    rarity: "Rare",
    emoji: "🧌",
    xp: 0,
    level: 0,
    collected: false,
    location: "Secret drop",
    glow: "from-cyan-200 via-blue-200 to-indigo-200",
  },
];

const leaderboard = [
  { name: "ClarkKid23", score: 38 },
  { name: "PizzaHunter", score: 31 },
  { name: "RahwayRanger", score: 27 },
];

function AppHeader({
  title,
  subtitle,
  onBack,
  rightAction,
}: {
  title: string;
  subtitle: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}) {
  return (
    <div className="sticky top-0 z-30 bg-slate-950/95 px-5 pb-3 pt-4 backdrop-blur-xl">
      <div className="mx-auto mb-3 h-1.5 w-24 rounded-full bg-slate-700" />
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 shadow-sm active:scale-95 transition"
            >
              <ArrowLeft className="h-5 w-5 text-slate-200" />
            </button>
          )}
          <div className="min-w-0">
            {subtitle ? (
              <p className="truncate text-xs font-black uppercase tracking-[0.18em] text-pink-300">
                {subtitle}
              </p>
            ) : null}
            <h1 className="text-xl font-black leading-tight tracking-tight text-slate-100 sm:text-2xl">
              {title}
            </h1>
          </div>
        </div>
        {rightAction ? <div className="shrink-0">{rightAction}</div> : null}
      </div>
    </div>
  );
}

function StoryButton({ story, onClick }) {
  const Icon = story.icon;
  return (
    <button
      onClick={onClick}
      className="flex min-w-0 flex-col items-center gap-1.5 active:scale-95 transition"
    >
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${story.color} shadow-md ring-2 ring-slate-700`}
      >
        <Icon className={`h-5 w-5 ${story.text}`} />
      </div>
      <span className="max-w-full truncate text-[10px] font-black text-slate-300">{story.label}</span>
    </button>
  );
}

function FeedPost({ post }) {
  const Icon = post.icon;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Card className="overflow-hidden rounded-[2rem] border-0 bg-slate-900 shadow-md ring-1 ring-slate-700/60">
        <div className={`h-2 w-full bg-gradient-to-r ${post.accent}`} />
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${post.accent} shadow-sm`}
            >
              <Icon className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-black leading-tight text-slate-100">
                      {post.source}
                    </p>
                    <span className="text-xs font-bold text-slate-500">
                      {post.time}
                    </span>
                  </div>
                  <span
                    className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[11px] font-black ${post.chip}`}
                  >
                    {post.badge}
                  </span>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-600" />
              </div>
              <h3 className="mt-3 text-lg font-black leading-tight text-slate-100">
                {post.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {post.body}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-sm text-slate-400">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 font-bold">
                    <Heart className="h-4 w-4 text-pink-300" /> {post.reactions}
                  </span>
                  <span className="flex items-center gap-1.5 font-bold">
                    <MessageCircle className="h-4 w-4 text-sky-300" />{" "}
                    {post.comments}
                  </span>
                </div>
                <Button
                  size="sm"
                  className="h-8 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 px-4 text-xs font-black text-white shadow-sm hover:opacity-90"
                >
                  View
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function BusinessMiniCard({ business, onOpen }) {
  return (
    <button
      onClick={() => onOpen(business)}
      className="w-full text-left active:scale-[0.99] transition"
    >
      <div className="overflow-hidden rounded-[2rem] bg-slate-900 shadow-md ring-1 ring-slate-700/60">
        <div
          className={`h-2 bg-gradient-to-r ${business.color || "from-pink-400 to-orange-300"}`}
        />
        <div className="p-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br ${business.color || "from-pink-400 to-orange-300"} text-3xl shadow-inner`}
            >
              {business.emoji || "🏪"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <p className="truncate font-black text-slate-100">
                  {business.name}
                </p>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-300" />
              </div>
              <p className="truncate text-xs font-bold text-slate-400">
                {business.category} · {business.distance || "Local"}
              </p>
              <div className="mt-1 flex items-center gap-1 text-xs font-black text-amber-300">
                <Star className="h-3.5 w-3.5 fill-current" />{" "}
                {business.rating || 5}
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-slate-600" />
          </div>
          <div className="mt-3 rounded-2xl bg-gradient-to-r from-emerald-950 to-slate-900 p-3 ring-1 ring-emerald-900/60">
            <p className="text-xs font-black text-emerald-300">
              TODAY'S SPECIAL
            </p>
            <p className="mt-1 text-sm font-bold text-slate-300">
              {business.offer ||
                business.description ||
                "Tap to view specials and rewards"}
            </p>
          </div>
        </div>
      </div>
    </button>
  );
}

function DealRow({ business, onOpen }) {
  return (
    <button
      onClick={() => onOpen(business)}
      className="flex w-full items-center gap-3 rounded-3xl bg-gradient-to-r from-slate-900 to-emerald-950 p-3 text-left shadow-sm ring-1 ring-emerald-900/60 active:scale-[0.99] transition"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-900/70 to-lime-900/70 text-2xl shadow-inner">
        {business.emoji || "🏪"}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-black text-slate-100">
          {business.name}
        </p>
        <p className="truncate text-xs font-medium text-slate-400">
          {business.description || "Tap to view specials and rewards"}
        </p>
      </div>
      <div className="rounded-2xl bg-slate-900 px-3 py-2 text-right shadow-sm">
        <p className="text-sm font-black text-emerald-300">
          {business.scans || 0}
        </p>
        <p className="text-[10px] font-bold uppercase text-slate-500">scans</p>
      </div>
    </button>
  );
}

function CreatureTile({ creature, onOpen }) {
  return (
    <button
      onClick={() => onOpen && onOpen(creature)}
      className={`relative w-36 shrink-0 overflow-hidden rounded-[2rem] bg-gradient-to-br ${creature.collected ? "from-slate-900 to-indigo-950" : "from-zinc-100 to-zinc-200"} p-4 text-left shadow-md ring-1 ring-purple-900/60 active:scale-95 transition`}
    >
      <div className="absolute -right-6 -top-6 h-16 w-16 rounded-full bg-fuchsia-200/60 blur-xl" />
      <div className="relative">
        <div
          className={`flex h-20 items-center justify-center rounded-3xl bg-gradient-to-br ${creature.glow || "from-amber-800 via-orange-900 to-rose-950"} text-5xl shadow-inner ${creature.collected ? "" : "grayscale"}`}
        >
          {creature.collected ? creature.emoji || "✨" : "❓"}
        </div>
        {creature.collected && (
          <span className="absolute -right-2 -top-2 rounded-full bg-slate-900 px-2 py-1 text-[10px] font-black text-pink-300 shadow-sm">
            NEW
          </span>
        )}
      </div>
      <p className="mt-3 truncate text-sm font-black text-slate-100">
        {creature.collected ? creature.name : "Locked Creature"}
      </p>
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className="rounded-full bg-purple-950/70 px-2 py-1 font-black text-purple-300">
          {creature.rarity}
        </span>
        <span className="font-black text-slate-100">
          Lv {creature.level || 0}
        </span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-slate-800">
        <div
          className="h-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-orange-400"
          style={{ width: `${creature.xp || 0}%` }}
        />
      </div>
    </button>
  );
}

function BottomTab({
  icon: Icon,
  label,
  active,
  onClick,
  center,
}: {
  icon?: any;
  label?: string;
  active?: boolean;
  onClick: () => void;
  center?: boolean;
}) {
  if (center) {
    return (
      <button
        onClick={onClick}
        className="mx-auto -mt-8 flex h-16 w-16 flex-col items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-orange-400 text-white shadow-xl ring-8 ring-slate-700 active:scale-95 transition"
      >
        <QrCode className="h-7 w-7" />
      </button>
    );
  }
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-1 active:scale-95 transition ${active ? "text-pink-300" : "text-slate-500"}`}
    >
      <Icon className="h-5 w-5" />
      <span className="text-[10px] font-black">{label}</span>
    </button>
  );
}

function LeaderboardCard() {
  return (
    <section className="mt-6 rounded-[2rem] bg-gradient-to-br from-indigo-800 via-purple-800 to-fuchsia-900 p-4 text-white shadow-xl">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-black">Creature Leaderboard</h3>
          <p className="text-xs font-bold text-white/80">
            Top local collectors this week
          </p>
        </div>
        <Trophy className="h-6 w-6 text-yellow-200" />
      </div>
      <div className="space-y-2">
        {leaderboard.map((player, index) => (
          <div
            key={player.name}
            className="flex items-center justify-between rounded-2xl bg-slate-800/30 px-3 py-2 backdrop-blur-sm"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-black text-purple-300">
                #{index + 1}
              </span>
              <span className="text-sm font-black">{player.name}</span>
            </div>
            <span className="text-sm font-black">{player.score}</span>
          </div>
        ))}
      </div>
    </section>
  );
}


function AuthScreen({ setScreen }: { setScreen: (screen: string) => void }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const cleanUsername = username.trim().toLowerCase();

  function usernameToInternalEmail(value: string) {
    return `${value}@clarkconnection.local`;
  }

  async function handleUsernamePasswordAuth() {
    if (!cleanUsername) {
      setError("Choose a username first.");
      return;
    }

    if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      setError("Username must be 3–20 characters using letters, numbers, or underscores only.");
      return;
    }

    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSending(true);
    setMessage("");
    setError("");

    const internalEmail = usernameToInternalEmail(cleanUsername);

    if (mode === "signin") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: internalEmail,
        password,
      });

      if (signInError) {
        setError("Username or password is incorrect.");
        setSending(false);
        return;
      }

      setMessage("Signed in successfully.");
      setSending(false);
      setScreen("profile");
      return;
    }

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: internalEmail,
      password,
      options: {
        data: {
          display_name: cleanUsername,
          username: cleanUsername,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message || "Could not create account.");
      setSending(false);
      return;
    }

    if (data.user) {
      await supabase.from("profiles").upsert(
        {
          id: data.user.id,
          email: internalEmail,
          display_name: cleanUsername,
          username: cleanUsername,
          last_seen_at: new Date().toISOString(),
          signup_source: "username_password",
        },
        { onConflict: "id" }
      );
    }

    setMessage(
      data.session
        ? "Account created. You're signed in."
        : "Account created. If you are not signed in automatically, make sure email confirmations are turned off in Supabase Auth settings."
    );
    setSending(false);

    if (data.session) {
      setScreen("profile");
    }
  }

  return (
    <>
      <AppHeader
        title={mode === "signin" ? "Sign In" : "Create Account"}
        subtitle="Clark account"
        onBack={() => setScreen("home")}
        rightAction={null}
      />
      <main className="h-[calc(880px-128px)] overflow-y-auto px-5 pb-28 scrollbar-hide">
        <section className="mt-4 rounded-[2.5rem] bg-gradient-to-br from-indigo-700 via-purple-700 to-slate-800 p-5 text-white shadow-xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-slate-800/30 px-3 py-1.5 text-xs font-black">
                Save your progress
              </p>
              <h2 className="mt-3 text-3xl font-black leading-tight">
                {mode === "signin" ? "Welcome back." : "Join Clark Connection."}
              </h2>
              <p className="mt-2 text-sm font-bold text-white/85">
                Use a Clark username and password to save scans, coupons, rewards, and your Creature collection.
              </p>
            </div>
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-slate-800/30 text-3xl shadow-inner">
              🔐
            </div>
          </div>
        </section>

        <section className="mt-5 rounded-[2rem] bg-slate-900 p-4 shadow-sm">
          <div className="mb-4 grid grid-cols-2 gap-2 rounded-full bg-slate-950 p-1">
            <button
              onClick={() => {
                setMode("signin");
                setError("");
                setMessage("");
              }}
              className={`h-10 rounded-full text-sm font-black transition ${
                mode === "signin"
                  ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow"
                  : "text-slate-400"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setMode("signup");
                setError("");
                setMessage("");
              }}
              className={`h-10 rounded-full text-sm font-black transition ${
                mode === "signup"
                  ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow"
                  : "text-slate-400"
              }`}
            >
              Create
            </button>
          </div>

          <label className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">
            Username
          </label>
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            type="text"
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="PizzaHunter"
            className="mt-2 h-12 w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 text-sm font-bold text-slate-100 outline-none placeholder:text-slate-500"
          />
          <p className="mt-2 text-xs font-bold text-slate-500">
            Use 3–20 characters. Letters, numbers, and underscores only.
          </p>

          <label className="mt-3 block text-xs font-black uppercase tracking-[0.14em] text-slate-500">
            Password
          </label>
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            placeholder="At least 6 characters"
            className="mt-2 h-12 w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 text-sm font-bold text-slate-100 outline-none placeholder:text-slate-500"
          />

          {error && (
            <div className="mt-3 rounded-2xl bg-red-950/70 px-4 py-3 text-sm font-bold text-red-300">
              {error}
            </div>
          )}

          {message && (
            <div className="mt-3 rounded-2xl bg-emerald-950/70 px-4 py-3 text-sm font-bold text-emerald-300">
              {message}
            </div>
          )}

          <Button
            onClick={handleUsernamePasswordAuth}
            disabled={sending}
            className="mt-4 h-12 w-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 text-sm font-black text-white shadow-lg hover:opacity-90 disabled:opacity-60"
          >
            {sending
              ? "Working..."
              : mode === "signin"
              ? "Sign in"
              : "Create account"}
          </Button>

          <button
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError("");
              setMessage("");
            }}
            className="mt-4 w-full text-center text-xs font-black text-indigo-300"
          >
            {mode === "signin"
              ? "New here? Create an account"
              : "Already have an account? Sign in"}
          </button>

          <p className="mt-3 text-center text-xs font-bold text-slate-500">
            Clark Connection accounts use a local username and password. No Google or Apple login required.
          </p>
        </section>
      </main>
    </>
  );
}

function HomeScreen({
  setScreen,
  openBusiness,
  openCreature,
  businessesList,
  postsList,
  creaturesList,
}) {
  const [activeFilter, setActiveFilter] = useState("For You");
  const filteredPosts = useMemo(() => {
    if (activeFilter === "For You") return postsList;
    if (activeFilter === "Deals")
      return postsList.filter((post) => post.filter === "Food");
    return postsList.filter((post) => post.filter === activeFilter);
  }, [activeFilter, postsList]);

  return (
    <>
      <AppHeader title="Welcome To The Clark Connection" subtitle="" />
      <main className="h-[calc(880px-128px)] overflow-y-auto px-5 pb-28 scrollbar-hide">
        <section className="mt-2 pb-2">
          <div className="grid grid-cols-5 gap-2">
            {stories.map((story) => (
              <StoryButton
                key={story.label}
                story={story}
                onClick={() => {
                  if (story.label === "Alerts") setActiveFilter("For You");
                  if (story.label === "Food") setActiveFilter("Food");
                  if (story.label === "Events") setActiveFilter("Events");
                  if (story.label === "Deals") setActiveFilter("Deals");
                  if (story.label === "Creatures") setScreen("creatures");
                }}
              />
            ))}
          </div>
        </section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mt-5 overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-indigo-700 via-purple-700 to-slate-800 p-5 text-white shadow-xl"
        >
          <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-slate-800/30 blur-2xl" />
          <div className="absolute bottom-0 left-10 h-24 w-24 rounded-full bg-pink-300/30 blur-2xl" />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="max-w-[250px]">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-slate-800/30 px-3 py-1.5 text-xs font-black text-white">
                <Flame className="h-3.5 w-3.5" /> Trending in Clark
              </div>
              <h2 className="text-2xl font-black leading-tight">
                Everything happening in Clark, all in one place.
              </h2>
              <p className="mt-2 text-sm leading-6 text-white/90">
                Town news, specials, menus, events, local ads, and creature
                drops.
              </p>
            </div>
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-slate-800/30 text-3xl shadow-inner">
              🎉
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-slate-800/30 p-3 backdrop-blur-sm">
              <p className="text-lg font-black">1.2k</p>
              <p className="text-[10px] font-bold text-white/90">scans</p>
            </div>
            <div className="rounded-2xl bg-slate-800/30 p-3 backdrop-blur-sm">
              <p className="text-lg font-black">438</p>
              <p className="text-[10px] font-bold text-white/90">repeat</p>
            </div>
            <div className="rounded-2xl bg-slate-800/30 p-3 backdrop-blur-sm">
              <p className="text-lg font-black">27</p>
              <p className="text-[10px] font-bold text-white/90">deals</p>
            </div>
          </div>
        </motion.section>


        <section className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-lg font-black">Local Feed</h3>
            <button className="text-xs font-black text-pink-300">
              See all
            </button>
          </div>
          <div className="space-y-3">
            {filteredPosts.map((post) => (
              <FeedPost key={post.id} post={post} />
            ))}
          </div>
        </section>

        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black">Creature Drops</h3>
              <p className="text-xs font-bold text-slate-400">
                Collect by scanning local QR codes
              </p>
            </div>
            <button
              onClick={() => setScreen("scanner")}
              className="flex items-center gap-1 rounded-full bg-purple-950/70 px-3 py-2 text-xs font-black text-purple-300"
            >
              <QrCode className="h-3.5 w-3.5" /> Scan
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {creaturesList.slice(0, 3).map((creature) => (
              <CreatureTile
                key={creature.id}
                creature={creature}
                onOpen={openCreature}
              />
            ))}
          </div>
        </section>

        <LeaderboardCard />

        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black">Business Specials</h3>
              <p className="text-xs font-bold text-slate-400">
                Menus, coupons, and sponsored offers
              </p>
            </div>
            <button
              onClick={() => setScreen("businesses")}
              className="rounded-full bg-orange-950/70 px-3 py-2 text-xs font-black text-orange-300"
            >
              Advertise
            </button>
          </div>
          <div className="space-y-3">
            {businessesList.slice(0, 3).map((business) => (
              <DealRow
                key={business.id}
                business={business}
                onOpen={openBusiness}
              />
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-[2rem] bg-gradient-to-r from-amber-800 via-orange-900 to-rose-950 p-4 shadow-md">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800/70 text-2xl shadow-sm">
              🚀
            </div>
            <div className="flex-1">
              <h3 className="font-black text-slate-100">Launch Partner Offer</h3>
              <p className="text-sm font-medium leading-5 text-slate-300">
                Early Clark businesses get featured placement and creature drop
                promos.
              </p>
            </div>
            <Sparkles className="h-5 w-5 text-pink-300" />
          </div>
        </section>
      </main>
    </>
  );
}

function BusinessDirectoryScreen({
  setScreen,
  openBusiness,
  businessesList,
}: {
  setScreen: (screen: string) => void;
  openBusiness: (business: any) => void;
  businessesList: any[];
}) {
  const [category, setCategory] = useState("All");

  const visibleBusinesses =
    category === "All"
      ? businessesList
      : businessesList.filter((business) => business.category === category);
  return (
    <>
      <AppHeader
        title="Businesses"
        subtitle="Menus, specials & ads"
        onBack={() => setScreen("home")}
      />
      <main className="h-[calc(880px-128px)] overflow-y-auto px-5 pb-28 scrollbar-hide">
        <section className="mt-3 rounded-[2.25rem] bg-gradient-to-br from-cyan-500 to-blue-600 p-5 text-white shadow-xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-slate-800/30 px-3 py-1.5 text-xs font-black">
                Business Directory
              </p>
              <h2 className="mt-3 text-2xl font-black leading-tight">
                Find local deals, menus, and creature drops.
              </h2>
              <p className="mt-2 text-sm font-bold text-white/85">
                Tap any business to view specials, rewards, and QR scan perks.
              </p>
            </div>
            <Store className="h-10 w-10 text-white/80" />
          </div>
        </section>
        <section className="mt-5 grid grid-cols-4 gap-2 pb-1">
          {businessCategories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`min-w-0 rounded-full px-2 py-2 text-[11px] font-black transition ${category === item ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg" : "bg-slate-900 text-slate-400 shadow-sm ring-1 ring-white/10"}`}
            >
              <span className="block truncate">{item}</span>
            </button>
          ))}
        </section>
        <section className="mt-5 space-y-3">
          {visibleBusinesses.map((business) => (
            <BusinessMiniCard
              key={business.id}
              business={business}
              onOpen={openBusiness}
            />
          ))}
        </section>
        <section className="mt-6 rounded-[2rem] bg-gradient-to-r from-amber-800 via-orange-900 to-rose-950 p-4 shadow-md">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800/70">
              <Plus className="h-5 w-5 text-pink-300" />
            </div>
            <div>
              <h3 className="font-black">Add your business</h3>
              <p className="text-sm font-medium text-slate-300">
                Claim a page, post specials, sponsor creature drops, and track
                scans.
              </p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

function BusinessProfileScreen({
  business,
  setScreen,
}: {
  business: any;
  setScreen: (screen: string) => void;
}) {
  const [specials, setSpecials] = useState<BusinessSpecial[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  useEffect(() => {
    async function loadSpecials() {
      if (!business?.id) return;

      const { data, error } = await supabase
        .from("business_specials")
        .select("*")
        .eq("business_id", business.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Specials error:", error);
      }

      const activeSpecials = data || [];
      setSpecials(activeSpecials);

      if (activeSpecials.length > 0) {
        void trackEvent("coupon_viewed", {
          business_id: business.id,
          business_name: business.name,
          specials_count: activeSpecials.length,
        });
      }
    }

    loadSpecials();
  }, [business?.id, business?.name]);

  useEffect(() => {
    async function loadMenuItems() {
      if (!business?.id) return;

      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .eq("business_id", business.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Menu items error:", error);
      }

      setMenuItems(data || []);
    }

    loadMenuItems();
  }, [business?.id]);

  if (!business) return null;
  return (
    <>
      <AppHeader
        title={business.name}
        subtitle={business.category}
        onBack={() => setScreen("businesses")}
        rightAction={
          <button className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 shadow-sm">
            <Heart className="h-5 w-5 text-white" />
          </button>
        }
      />
      <main className="h-[calc(880px-128px)] overflow-y-auto px-5 pb-28 scrollbar-hide">
        <section
          className={`relative mt-3 overflow-hidden rounded-[2.5rem] bg-gradient-to-br ${business.color || "from-pink-400 to-orange-300"} p-5 text-white shadow-xl`}
        >
          <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-slate-800/30 blur-2xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-[2rem] bg-slate-800/25 text-5xl shadow-inner">
                {business.emoji || "🏪"}
              </div>
              <h2 className="text-3xl font-black leading-tight">
                {business.name}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-bold text-white/90">
                <span className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-current" />{" "}
                  {business.rating || 5}
                </span>
                <span>·</span>
                <span>{business.distance || "Local"}</span>
                <span>·</span>
                <span>{business.hours || "Hours not listed"}</span>
              </div>
            </div>
            <CheckCircle2 className="h-7 w-7 text-white/90" />
          </div>
        </section>

        <section className="mt-5 grid grid-cols-3 gap-2">
          <button className="rounded-3xl bg-slate-900 p-3 text-center shadow-sm">
            <MapPin className="mx-auto h-5 w-5 text-sky-300" />
            <p className="mt-1 text-[11px] font-black">Directions</p>
          </button>
          <button className="rounded-3xl bg-slate-900 p-3 text-center shadow-sm">
            <Phone className="mx-auto h-5 w-5 text-emerald-300" />
            <p className="mt-1 text-[11px] font-black">Call</p>
          </button>
          <button
            onClick={() => setScreen("scanner")}
            className="rounded-3xl bg-slate-900 p-3 text-center shadow-sm"
          >
            <QrCode className="mx-auto h-5 w-5 text-pink-300" />
            <p className="mt-1 text-[11px] font-black">Scan</p>
          </button>
        </section>

        <section className="mt-5 rounded-[2rem] bg-slate-900 p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 text-sky-300" />
            <div>
              <h3 className="font-black">Location</h3>
              <p className="text-sm font-medium text-slate-300">
                {business.address || "Clark, NJ"}
              </p>
              <p className="mt-1 flex items-center gap-1 text-sm font-bold text-slate-400">
                <Clock className="h-4 w-4" />{" "}
                {business.hours || "Hours not listed"}
              </p>
            </div>
          </div>
        </section>

        <section className="mt-5 rounded-[2rem] bg-gradient-to-r from-emerald-950 to-slate-900 p-4 shadow-sm ring-1 ring-emerald-900/60">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-black text-emerald-200">
                Specials & Coupons
              </h3>
              <p className="text-xs font-bold text-emerald-300">
                Show in-store or unlock by scanning
              </p>
            </div>
            <TicketPercent className="h-6 w-6 text-emerald-300" />
          </div>
          <div className="space-y-2">
            {specials.length > 0 ? (
              specials.map((special) => (
                <div
                  key={special.id}
                  className="rounded-2xl bg-slate-900 px-3 py-3 text-sm font-bold text-slate-300 shadow-sm"
                >
                  {special.title}
                </div>
              ))
            ) : (
              <div className="rounded-2xl bg-slate-900 px-3 py-3 text-sm font-bold text-slate-400 shadow-sm">
                No active specials yet.
              </div>
            )}
          </div>
        </section>

        <section className="mt-5 rounded-[2rem] bg-slate-900 p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-black">Menu / Services</h3>
            <Utensils className="h-5 w-5 text-orange-300" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {menuItems.length > 0 ? (
              menuItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-orange-950/70 px-3 py-3 text-sm font-bold text-orange-200"
                >
                  {item.name}
                  {item.price !== null && item.price !== undefined && (
                    <span className="block text-xs font-black text-orange-300">
                      ${item.price}
                    </span>
                  )}
                </div>
              ))
            ) : (
              <div className="rounded-2xl bg-orange-950/70 px-3 py-3 text-sm font-bold text-orange-200">
                No menu items added yet.
              </div>
            )}
          </div>
        </section>

        <section className="mt-5 rounded-[2rem] bg-gradient-to-br from-purple-800 to-fuchsia-900 p-4 text-white shadow-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-800/30 text-4xl">
              {business.emoji || "✨"}
            </div>
            <div className="flex-1">
              <p className="text-xs font-black uppercase text-white/75">
                QR Reward
              </p>
              <h3 className="font-black">Unlock a local reward</h3>
              <p className="text-sm font-bold text-white/80">
                Scan this business QR code to collect XP and coupons.
              </p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

function ScannerScreen({ setScreen, user }: { setScreen: (screen: string) => void; user: User | null }) {
  const [code, setCode] = useState("MANNYS_RACCOON_DROP");
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [scanError, setScanError] = useState("");
  const [reward, setReward] = useState<any>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraMessage, setCameraMessage] = useState("");
  const scannerRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, []);

  if (!user) {
    return (
      <>
        <AppHeader
          title="QR Scanner"
          subtitle="Login required"
          onBack={() => setScreen("home")}
          rightAction={null}
        />
        <main className="h-[calc(880px-128px)] overflow-y-auto px-5 pb-28 scrollbar-hide">
          <section className="mt-4 rounded-[2.5rem] bg-gradient-to-br from-zinc-950 to-zinc-800 p-5 text-white shadow-xl">
            <div className="flex h-24 w-24 items-center justify-center rounded-[2rem] bg-slate-800/30 text-5xl shadow-inner">
              🔐
            </div>
            <h2 className="mt-5 text-3xl font-black leading-tight">
              Sign in to scan rewards.
            </h2>
            <p className="mt-2 text-sm font-bold text-white/75">
              This keeps every creature, coupon, and QR scan attached to your account.
            </p>
            <Button
              onClick={() => setScreen("auth")}
              className="mt-5 h-12 w-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 text-sm font-black text-white shadow-lg hover:opacity-90"
            >
              Sign In
            </Button>
          </section>
        </main>
      </>
    );
  }

  async function stopCameraScanner() {
    if (scannerRef.current) {
      try {
        await scannerRef.current.clear();
      } catch (error) {
        console.warn("Camera cleanup warning:", error);
      }
      scannerRef.current = null;
    }

    setCameraActive(false);
    setCameraMessage("");
  }

  async function startCameraScanner() {
    setScanError("");
    setCameraMessage("Starting camera...");

    try {
      const { Html5QrcodeScanner } = await import("html5-qrcode");

      if (scannerRef.current) {
        await stopCameraScanner();
      }

      setCameraActive(true);

      setTimeout(() => {
        const scanner = new Html5QrcodeScanner(
          "clark-qr-reader",
          {
            fps: 10,
            qrbox: { width: 230, height: 230 },
            rememberLastUsedCamera: true,
          },
          false,
        );

        scannerRef.current = scanner;

        scanner.render(
          async (decodedText: string) => {
            await stopCameraScanner();
            setCode(decodedText);
            await handleScan(decodedText);
          },
          () => {
            // The scanner fires frequent decode errors while searching.
            // We intentionally ignore them so the UI does not spam errors.
          },
        );

        setCameraMessage("Camera ready. Point it at a Clark Connection QR code.");
      }, 50);
    } catch (error) {
      console.error("Camera scanner error:", error);
      setCameraActive(false);
      setCameraMessage("");
      setScanError(
        "Could not start the camera. Make sure you allowed camera permission, or use the typed code box below.",
      );
    }
  }

  async function handleScan(scannedCode?: string) {
    const cleanCode = (scannedCode || code).trim();

    if (!cleanCode) {
      setScanError("Enter or scan a QR code first.");
      return;
    }

    setScanning(true);
    setScanError("");
    setReward(null);
    setCode(cleanCode);

    const { data: qrCode, error: qrError } = await supabase
      .from("qr_codes")
      .select(
        `
        id,
        code,
        label,
        business_id,
        creature_id,
        businesses (
          name,
          emoji
        ),
        creatures (
          name,
          emoji,
          rarity,
          glow
        )
      `,
      )
      .eq("code", cleanCode)
      .eq("is_active", true)
      .maybeSingle();

    if (qrError) {
      console.error("QR lookup error:", qrError);
      setScanError("Could not check that QR code.");
      setScanning(false);
      return;
    }

    if (!qrCode) {
      setScanError("No active QR reward found for that code.");
      setScanning(false);
      return;
    }

    const qr: any = qrCode;

    const { error: scanInsertError } = await supabase.from("qr_scans").insert({
      qr_code_id: qr.id,
      business_id: qr.business_id,
      creature_id: qr.creature_id,
      user_id: user.id,
    });

    if (scanInsertError) {
      console.error("Scan insert error:", scanInsertError);
      setScanError("Found the QR code, but could not save the scan.");
      setScanning(false);
      return;
    }

    await trackEvent("qr_scanned", {
      qr_code_id: qr.id,
      qr_code: cleanCode,
      qr_label: qr.label,
      business_id: qr.business_id,
      business_name: qr.businesses?.name || "Local business",
      creature_id: qr.creature_id,
      creature_name: qr.creatures?.name || null,
    });

    if (qr.creature_id) {
      const { data: existingCreature } = await supabase
        .from("user_creatures")
        .select("id, xp, level")
        .eq("user_id", user.id)
        .eq("creature_id", qr.creature_id)
        .maybeSingle();

      if (existingCreature) {
        const nextXp = Math.min((existingCreature.xp || 0) + 25, 100);
        const nextLevel =
          nextXp >= 100 ? (existingCreature.level || 1) + 1 : existingCreature.level || 1;

        await supabase
          .from("user_creatures")
          .update({
            xp: nextXp >= 100 ? 0 : nextXp,
            level: nextLevel,
          })
          .eq("id", existingCreature.id);
      } else {
        await supabase.from("user_creatures").insert({
          user_id: user.id,
          creature_id: qr.creature_id,
          xp: 25,
          level: 1,
        });
      }

      await trackEvent("creature_unlocked", {
        creature_id: qr.creature_id,
        creature_name: qr.creatures?.name || "Mystery Creature",
        rarity: qr.creatures?.rarity || "Rare",
        business_id: qr.business_id,
        business_name: qr.businesses?.name || "Local business",
        qr_code: cleanCode,
      });
    }

    setReward({
      businessName: qr.businesses?.name || "Local business",
      businessEmoji: qr.businesses?.emoji || "🏪",
      creatureName: qr.creatures?.name || "Mystery Creature",
      creatureEmoji: qr.creatures?.emoji || "✨",
      rarity: qr.creatures?.rarity || "Rare",
      label: qr.label || "QR Reward",
    });

    setScanned(true);
    setScanning(false);
  }

  async function resetScan() {
    await stopCameraScanner();
    setScanned(false);
    setScanError("");
    setReward(null);
    setCode("MANNYS_RACCOON_DROP");
  }

  return (
    <>
      <AppHeader
        title="QR Scanner"
        subtitle="Collect & unlock"
        onBack={() => setScreen("home")}
        rightAction={
          <button
            onClick={resetScan}
            className="rounded-full bg-slate-900 px-3 py-2 text-xs font-black text-slate-300 shadow-sm"
          >
            Reset
          </button>
        }
      />
      <main className="h-[calc(880px-128px)] overflow-y-auto px-5 pb-28 scrollbar-hide">
        <section className="mt-4 rounded-[2.5rem] bg-gradient-to-br from-zinc-950 to-zinc-800 p-5 text-white shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-pink-300">
                Scan at a local business
              </p>
              <h2 className="text-2xl font-black">Scan a QR reward code</h2>
            </div>
            <QrCode className="h-8 w-8 text-white/70" />
          </div>

          <div className="relative mx-auto overflow-hidden rounded-[2rem] bg-slate-800/30 p-3 ring-1 ring-slate-700/20">
            <div className="relative flex min-h-[280px] w-full items-center justify-center overflow-hidden rounded-[1.5rem] bg-slate-800/60">
              {!cameraActive && (
                <>
                  <div className="absolute left-8 top-8 h-12 w-12 border-l-4 border-t-4 border-pink-400 rounded-tl-2xl" />
                  <div className="absolute right-8 top-8 h-12 w-12 border-r-4 border-t-4 border-orange-300 rounded-tr-2xl" />
                  <div className="absolute bottom-8 left-8 h-12 w-12 border-b-4 border-l-4 border-cyan-300 rounded-bl-2xl" />
                  <div className="absolute bottom-8 right-8 h-12 w-12 border-b-4 border-r-4 border-lime-300 rounded-br-2xl" />
                  <div className="flex h-36 w-36 items-center justify-center rounded-[2rem] bg-slate-900 text-slate-100 shadow-xl">
                    <QrCode className="h-20 w-20" />
                  </div>
                  <motion.div
                    animate={{ y: [-75, 75, -75] }}
                    transition={{ repeat: Infinity, duration: 2.8 }}
                    className="absolute h-1 w-56 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-lg"
                  />
                </>
              )}

              <div
                id="clark-qr-reader"
                className={`w-full overflow-hidden rounded-[1.5rem] text-slate-100 ${
                  cameraActive ? "block" : "hidden"
                }`}
              />
            </div>

            {cameraMessage && (
              <p className="mt-3 text-center text-xs font-bold text-white/75">
                {cameraMessage}
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button
                onClick={startCameraScanner}
                disabled={cameraActive || scanning}
                className="h-11 rounded-full bg-gradient-to-r from-cyan-700 to-blue-800 text-xs font-black text-white shadow-lg hover:opacity-90 disabled:opacity-60"
              >
                {cameraActive ? "Camera On" : "Use Camera"}
              </Button>
              <Button
                onClick={stopCameraScanner}
                disabled={!cameraActive}
                className="h-11 rounded-full bg-slate-800/30 text-xs font-black text-white ring-1 ring-slate-700/20 hover:bg-slate-800/30 disabled:opacity-40"
              >
                Stop Camera
              </Button>
            </div>
          </div>

          <div className="mt-5 rounded-[1.5rem] bg-slate-800/30 p-3 ring-1 ring-slate-700/15">
            <label className="text-xs font-black uppercase tracking-[0.14em] text-white/70">
              Manual QR code backup
            </label>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="MANNYS_RACCOON_DROP"
              className="mt-2 h-12 w-full rounded-2xl border border-slate-800/10 bg-slate-900 px-4 text-sm font-black text-slate-100 outline-none placeholder:text-slate-500"
            />
            <p className="mt-2 text-xs font-bold text-white/60">
              Use this if your laptop or browser blocks the camera.
            </p>
          </div>

          {scanError && (
            <div className="mt-3 rounded-2xl bg-red-500/20 px-4 py-3 text-sm font-bold text-red-100 ring-1 ring-red-300/30">
              {scanError}
            </div>
          )}

          <Button
            onClick={() => handleScan()}
            disabled={scanning}
            className="mt-5 h-12 w-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 text-sm font-black text-white shadow-lg hover:opacity-90 disabled:opacity-60"
          >
            {scanning ? "Scanning..." : "Unlock Reward"}
          </Button>
        </section>

        {scanned && reward ? (
          <motion.section
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-5 rounded-[2.5rem] bg-gradient-to-br from-amber-800 via-orange-900 to-rose-950 p-5 shadow-xl"
          >
            <div className="text-center">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-[2rem] bg-slate-800/70 text-6xl shadow-inner">
                {reward.creatureEmoji}
              </div>
              <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-pink-300">
                Creature unlocked
              </p>
              <h2 className="mt-1 text-2xl font-black">{reward.creatureName}</h2>
              <p className="mt-2 text-sm font-bold text-slate-300">
                You earned 25 XP from {reward.businessEmoji} {reward.businessName}.
              </p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-slate-800/70 p-3 text-center">
                <p className="text-lg font-black text-pink-300">+25</p>
                <p className="text-[10px] font-black uppercase text-slate-400">
                  XP
                </p>
              </div>
              <div className="rounded-2xl bg-slate-800/70 p-3 text-center">
                <p className="text-lg font-black text-emerald-300">1</p>
                <p className="text-[10px] font-black uppercase text-slate-400">
                  Scan saved
                </p>
              </div>
            </div>
            <Button
              onClick={() => setScreen("creatures")}
              className="mt-4 h-11 w-full rounded-full bg-slate-800 text-sm font-black text-white hover:bg-slate-700"
            >
              View Collection
            </Button>
          </motion.section>
        ) : (
          <section className="mt-5 rounded-[2rem] bg-slate-900 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-950/70">
                <Sparkles className="h-5 w-5 text-purple-300" />
              </div>
              <div>
                <h3 className="font-black">How scanning works</h3>
                <p className="text-sm text-slate-400">
                  Scan a QR reward code from a participating business. The app records the scan and unlocks the matching Clark Creature.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </>
  );
}

function CreaturesScreen({ setScreen, openCreature, creaturesList }) {
  const collected = creaturesList.filter(
    (creature) => creature.collected,
  ).length;
  return (
    <>
      <AppHeader
        title="Creatures"
        subtitle="Your collection"
        onBack={() => setScreen("home")}
        rightAction={
          <button
            onClick={() => setScreen("scanner")}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-800 to-fuchsia-900 shadow-sm"
          >
            <QrCode className="h-5 w-5 text-white" />
          </button>
        }
      />
      <main className="h-[calc(880px-128px)] overflow-y-auto px-5 pb-28 scrollbar-hide">
        <section className="mt-3 rounded-[2.5rem] bg-gradient-to-br from-indigo-800 via-purple-800 to-fuchsia-900 p-5 text-white shadow-xl">
          <div className="flex items-start justify-between">
            <div>
              <p className="rounded-full bg-slate-800/30 px-3 py-1.5 text-xs font-black inline-flex">
                Clark Creature Dex
              </p>
              <h2 className="mt-3 text-3xl font-black">
                {collected}/{creaturesList.length} collected
              </h2>
              <p className="mt-2 text-sm font-bold text-white/80">
                Scan around Clark to catch them, level them, and climb the
                leaderboard.
              </p>
            </div>
            <PawPrint className="h-10 w-10 text-white/80" />
          </div>
        </section>
        <LeaderboardCard />
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-lg font-black">Collection</h3>
            <button
              onClick={() => setScreen("scanner")}
              className="rounded-full bg-purple-950/70 px-3 py-2 text-xs font-black text-purple-300"
            >
              Scan More
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {creaturesList.map((creature) => (
              <CreatureTile
                key={creature.id}
                creature={creature}
                onOpen={openCreature}
              />
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

function CreatureDetailScreen({ creature, setScreen }) {
  if (!creature) return null;
  return (
    <>
      <AppHeader
        title={creature.collected ? creature.name : "Locked Creature"}
        subtitle={creature.rarity}
        onBack={() => setScreen("creatures")}
      />
      <main className="h-[calc(880px-128px)] overflow-y-auto px-5 pb-28 scrollbar-hide">
        <section
          className={`mt-4 rounded-[2.5rem] bg-gradient-to-br ${creature.glow || "from-amber-800 via-orange-900 to-rose-950"} p-6 text-center shadow-xl`}
        >
          <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-[2.5rem] bg-slate-800/55 text-8xl shadow-inner">
            {creature.collected ? creature.emoji || "✨" : "❓"}
          </div>
          <h2 className="mt-5 text-3xl font-black">
            {creature.collected ? creature.name : "Locked Creature"}
          </h2>
          <p className="mt-2 text-sm font-black text-slate-300">
            {creature.rarity} · Level {creature.level}
          </p>
        </section>
        <section className="mt-5 rounded-[2rem] bg-slate-900 p-4 shadow-sm">
          <h3 className="font-black">Progress</h3>
          <div className="mt-3 flex items-center justify-between text-sm font-black text-slate-400">
            <span>XP</span>
            <span>{creature.xp}%</span>
          </div>
          <div className="mt-2 h-3 rounded-full bg-slate-800">
            <div
              className="h-3 rounded-full bg-gradient-to-r from-fuchsia-500 to-orange-400"
              style={{ width: `${creature.xp || 0}%` }}
            />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-300">
            Found at: {creature.location}
          </p>
        </section>
        <section className="mt-5 rounded-[2rem] bg-gradient-to-r from-emerald-950 to-slate-900 p-4 shadow-sm ring-1 ring-emerald-900/60">
          <h3 className="font-black text-emerald-200">How to level up</h3>
          <p className="mt-2 text-sm font-medium text-slate-300">
            Scan partner business QR codes, visit during limited drops, use
            coupons, and trade duplicates with friends.
          </p>
        </section>
      </main>
    </>
  );
}

function ProfileScreen({
  setScreen,
  businessesList,
  user,
}: {
  setScreen: (screen: string) => void;
  businessesList: any[];
  user: User | null;
}) {
  const [scanCount, setScanCount] = useState(0);
  const [creatureCount, setCreatureCount] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    async function loadProfileStats() {
      if (!user) return;

      const { count: scans } = await supabase
        .from("qr_scans")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      const { count: collectedCreatures } = await supabase
        .from("user_creatures")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      setScanCount(scans || 0);
      setCreatureCount(collectedCreatures || 0);
    }

    loadProfileStats();
  }, [user]);

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    setSigningOut(false);
    setScreen("home");
  }

  if (!user) {
    return (
      <>
        <AppHeader
          title="Profile"
          subtitle="Sign in"
          onBack={() => setScreen("home")}
          rightAction={null}
        />
        <main className="h-[calc(880px-128px)] overflow-y-auto px-5 pb-28 scrollbar-hide">
          <section className="mt-4 rounded-[2.5rem] bg-gradient-to-br from-sky-800 to-fuchsia-900 p-5 text-white shadow-xl">
            <div className="flex h-20 w-20 items-center justify-center rounded-[2rem] bg-slate-800/30 text-4xl">
              👤
            </div>
            <h2 className="mt-5 text-3xl font-black">Create your local profile</h2>
            <p className="mt-2 text-sm font-bold text-white/80">
              Sign in to save creatures, rewards, scans, and favorite businesses.
            </p>
            <Button
              onClick={() => setScreen("auth")}
              className="mt-5 h-12 w-full rounded-full bg-slate-900 text-sm font-black text-pink-300 shadow-lg hover:bg-slate-900"
            >
              Sign In
            </Button>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader
        title="Profile"
        subtitle="Your Clark account"
        onBack={() => setScreen("home")}
        rightAction={
          <button
            onClick={handleSignOut}
            disabled={signingOut}
            className="rounded-full bg-slate-900 px-3 py-2 text-xs font-black text-slate-300 shadow-sm disabled:opacity-60"
          >
            {signingOut ? "..." : "Sign out"}
          </button>
        }
      />
      <main className="h-[calc(880px-128px)] overflow-y-auto px-5 pb-28 scrollbar-hide">
        <section className="mt-4 rounded-[2.5rem] bg-gradient-to-br from-sky-800 to-fuchsia-900 p-5 text-white shadow-xl">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-[2rem] bg-slate-800/30 text-4xl">
              👤
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-black">Clark Local</h2>
              <p className="truncate text-sm font-bold text-white/80">
                {user.email || "Signed in"}
              </p>
            </div>
          </div>
        </section>
        <section className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-3xl bg-slate-900 p-3 text-center shadow-sm">
            <p className="text-xl font-black text-pink-300">{creatureCount}</p>
            <p className="text-[10px] font-black text-slate-400">Creatures</p>
          </div>
          <div className="rounded-3xl bg-slate-900 p-3 text-center shadow-sm">
            <p className="text-xl font-black text-emerald-300">0</p>
            <p className="text-[10px] font-black text-slate-400">Coupons</p>
          </div>
          <div className="rounded-3xl bg-slate-900 p-3 text-center shadow-sm">
            <p className="text-xl font-black text-sky-300">{scanCount}</p>
            <p className="text-[10px] font-black text-slate-400">Scans</p>
          </div>
        </section>
        <section className="mt-5 rounded-[2rem] bg-slate-900 p-4 shadow-sm">
          <h3 className="font-black">Saved Businesses</h3>
          <div className="mt-3 space-y-3">
            {businessesList.slice(0, 2).map((business) => (
              <DealRow key={business.id} business={business} onOpen={() => {}} />
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

export default function ClarkConnectionIphoneApp() {
  const [dbBusinesses, setDbBusinesses] = useState<Business[]>([]);
  const [dbCreatures, setDbCreatures] = useState<Creature[]>([]);
  const [dbPosts, setDbPosts] = useState<Post[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    void trackEvent("app_opened", {
      path: typeof window !== "undefined" ? window.location.pathname : "/",
      source: "web_app",
    });

    const handleBeforeInstallPrompt = () => {
      void trackEvent("pwa_install_prompt_seen", {
        source: "browser_prompt",
      });
    };

    const handleAppInstalled = () => {
      void trackEvent("pwa_installed", {
        source: "browser_install",
      });
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    async function loadData() {
      setLoadingData(true);

      const { data: businessesData, error: businessesError } = await supabase
        .from("businesses")
        .select("*")
        .order("created_at", { ascending: false });

      const { data: creaturesData, error: creaturesError } = await supabase
        .from("creatures")
        .select("*")
        .order("created_at", { ascending: false });

      const { data: postsData, error: postsError } = await supabase
        .from("posts")
        .select("*")
        .order("created_at", { ascending: false });

      if (businessesError) console.error("Businesses error:", businessesError);
      if (creaturesError) console.error("Creatures error:", creaturesError);
      if (postsError) console.error("Posts error:", postsError);

      setDbBusinesses(businessesData || []);
      setDbCreatures(creaturesData || []);
      setDbPosts(postsData || []);
      setLoadingData(false);
    }

    loadData();
  }, []);

  useEffect(() => {
    async function loadSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      setUser(session?.user ?? null);
      setAuthLoading(false);
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const displayName =
      (user.user_metadata?.display_name as string | undefined) ||
      (user.user_metadata?.full_name as string | undefined) ||
      (user.email ? user.email.split("@")[0] : "Clark Local");

    void supabase.from("profiles").upsert(
      {
        id: user.id,
        email: user.email || null,
        display_name: displayName,
        last_seen_at: new Date().toISOString(),
        signup_source: user.app_metadata?.provider || "email_password",
      },
      { onConflict: "id" }
    );

    void updateLastSeen(user.id);

    const storageKey = `clark_connection_login_tracked_${user.id}`;
    if (typeof window !== "undefined" && !sessionStorage.getItem(storageKey)) {
      void trackEvent("login_completed", {
        email: user.email || null,
        provider: user.app_metadata?.provider || "email",
      });
      sessionStorage.setItem(storageKey, "true");
    }
  }, [user]);

  const appBusinesses = dbBusinesses.length > 0 ? dbBusinesses : businesses;
  const appPosts = dbPosts.length > 0 ? dbPosts.map(formatDbPost) : posts;
  const appCreatures =
    dbCreatures.length > 0 ? dbCreatures.map(formatDbCreature) : creatures;

  const [screen, setScreen] = useState("home");
  const [selectedBusiness, setSelectedBusiness] = useState(businesses[0]);
  const [selectedCreature, setSelectedCreature] = useState(creatures[0]);

  const openBusiness = (business) => {
    void trackEvent("business_viewed", {
      business_id: business.id,
      business_name: business.name,
      category: business.category,
    });

    setSelectedBusiness(business);
    setScreen("businessProfile");
  };

  const openCreature = (creature) => {
    setSelectedCreature(creature);
    setScreen("creatureDetail");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 py-6 text-slate-100 sm:py-10">
      <div className="mx-auto w-full max-w-[430px] overflow-hidden rounded-[3rem] border-[10px] border-slate-800 bg-slate-950 shadow-[0_20px_80px_rgba(0,0,0,0.55)] sm:h-[880px]">
        {screen === "auth" && <AuthScreen setScreen={setScreen} />}
        {screen === "home" && (
          <HomeScreen
            setScreen={setScreen}
            openBusiness={openBusiness}
            openCreature={openCreature}
            businessesList={appBusinesses}
            postsList={appPosts}
            creaturesList={appCreatures}
          />
        )}
        {screen === "businesses" && (
          <BusinessDirectoryScreen
            setScreen={setScreen}
            openBusiness={openBusiness}
            businessesList={appBusinesses}
          />
        )}{" "}
        {screen === "businessProfile" && (
          <BusinessProfileScreen
            business={selectedBusiness}
            setScreen={setScreen}
          />
        )}
        {screen === "scanner" && <ScannerScreen setScreen={setScreen} user={user} />}
        {screen === "creatures" && (
          <CreaturesScreen
            setScreen={setScreen}
            openCreature={openCreature}
            creaturesList={appCreatures}
          />
        )}
        {screen === "creatureDetail" && (
          <CreatureDetailScreen
            creature={selectedCreature}
            setScreen={setScreen}
          />
        )}
        {screen === "profile" && (
          <ProfileScreen setScreen={setScreen} businessesList={appBusinesses} user={user} />
        )}
        <div className="sticky bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 px-5 pb-5 pt-3 backdrop-blur-xl">
          <div className="grid grid-cols-5 items-end gap-2">
            <BottomTab
              icon={Home}
              label="Home"
              active={screen === "home"}
              onClick={() => setScreen("home")}
            />
            <BottomTab
              icon={Store}
              label="Biz"
              active={screen === "businesses" || screen === "businessProfile"}
              onClick={() => setScreen("businesses")}
            />
            <BottomTab center onClick={() => setScreen("scanner")} />
            <BottomTab
              icon={QrCode}
              label="Creatures"
              active={screen === "creatures" || screen === "creatureDetail"}
              onClick={() => setScreen("creatures")}
            />
            <BottomTab
              icon={Users}
              label="Profile"
              active={screen === "profile" || screen === "auth"}
              onClick={() => setScreen(user ? "profile" : "auth")}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
