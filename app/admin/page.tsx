"use client";

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Business, BusinessSpecial, Creature, MenuItem, Post } from "@/types";
import {
  ArrowLeft,
  Building2,
  Coffee,
  Gift,
  ListPlus,
  Megaphone,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Sparkles,
  Store,
  Trophy,
  Utensils,
} from "lucide-react";

type QrCodeRow = {
  id: string;
  business_id: string | null;
  creature_id: string | null;
  label: string;
  code: string;
  is_active: boolean;
  created_at: string;
};

type ScanRow = {
  id: string;
  business_id: string | null;
  creature_id: string | null;
  qr_code_id: string | null;
  scanned_at: string;
};

const inputClass =
  "w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-900 outline-none transition focus:border-pink-400 focus:ring-4 focus:ring-pink-100";

const labelClass = "mb-1.5 block text-xs font-black uppercase tracking-wide text-zinc-500";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

function Section({
  title,
  subtitle,
  icon: Icon,
  children,
  gradient = "from-pink-500 to-orange-400",
}: {
  title: string;
  subtitle: string;
  icon: React.ElementType;
  children: React.ReactNode;
  gradient?: string;
}) {
  return (
    <section className="overflow-hidden rounded-[2rem] bg-white shadow-sm ring-1 ring-zinc-100">
      <div className={`bg-gradient-to-r ${gradient} p-5 text-white`}>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-black">{title}</h2>
            <p className="text-sm font-bold text-white/80">{subtitle}</p>
          </div>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function SubmitButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-zinc-950 px-5 text-sm font-black text-white shadow-sm transition hover:bg-zinc-800 active:scale-95"
    >
      <Save className="h-4 w-4" />
      {children}
    </button>
  );
}

function SmallList({
  title,
  items,
}: {
  title: string;
  items: { id: string; main: string; sub?: string | null }[];
}) {
  return (
    <div className="rounded-3xl bg-zinc-50 p-4">
      <h3 className="mb-3 text-sm font-black text-zinc-900">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm font-semibold text-zinc-500">Nothing added yet.</p>
      ) : (
        <div className="space-y-2">
          {items.slice(0, 6).map((item) => (
            <div key={item.id} className="rounded-2xl bg-white px-3 py-3 shadow-sm">
              <p className="text-sm font-black text-zinc-900">{item.main}</p>
              {item.sub && <p className="text-xs font-semibold text-zinc-500">{item.sub}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [specials, setSpecials] = useState<BusinessSpecial[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [creatures, setCreatures] = useState<Creature[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [qrCodes, setQrCodes] = useState<QrCodeRow[]>([]);
  const [scans, setScans] = useState<ScanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [businessForm, setBusinessForm] = useState({
    name: "",
    category: "Food",
    description: "",
    address: "",
    phone: "",
    hours: "",
    emoji: "🏪",
    rating: "5",
    distance: "Local",
    color: "from-pink-400 to-orange-300",
    is_featured: true,
  });

  const [specialForm, setSpecialForm] = useState({
    business_id: "",
    title: "",
    description: "",
  });

  const [menuForm, setMenuForm] = useState({
    business_id: "",
    name: "",
    description: "",
    price: "",
  });

  const [postForm, setPostForm] = useState({
    business_id: "",
    title: "",
    body: "",
    category: "Town Updates",
    badge: "Town Update",
    is_sponsored: false,
  });

  const [creatureForm, setCreatureForm] = useState({
    name: "",
    rarity: "Rare",
    emoji: "✨",
    description: "",
    unlock_hint: "",
    glow: "from-yellow-200 via-orange-200 to-pink-200",
  });

  const [qrForm, setQrForm] = useState({
    business_id: "",
    creature_id: "",
    label: "",
    code: "",
  });

  async function loadData() {
    setLoading(true);
    setMessage("");

    const [businessRes, specialRes, menuRes, creatureRes, postRes, qrRes, scanRes] = await Promise.all([
      supabase.from("businesses").select("*").order("created_at", { ascending: false }),
      supabase.from("business_specials").select("*").order("created_at", { ascending: false }),
      supabase.from("menu_items").select("*").order("created_at", { ascending: false }),
      supabase.from("creatures").select("*").order("created_at", { ascending: false }),
      supabase.from("posts").select("*").order("created_at", { ascending: false }),
      supabase.from("qr_codes").select("*").order("created_at", { ascending: false }),
      supabase.from("qr_scans").select("*").order("scanned_at", { ascending: false }),
    ]);

    const errors = [businessRes.error, specialRes.error, menuRes.error, creatureRes.error, postRes.error, qrRes.error, scanRes.error].filter(Boolean);
    if (errors.length > 0) {
      console.error("Admin load errors:", errors);
      setMessage("Some admin data could not load. Check RLS policies in Supabase.");
    }

    setBusinesses((businessRes.data as Business[]) || []);
    setSpecials((specialRes.data as BusinessSpecial[]) || []);
    setMenuItems((menuRes.data as MenuItem[]) || []);
    setCreatures((creatureRes.data as Creature[]) || []);
    setPosts((postRes.data as Post[]) || []);
    setQrCodes((qrRes.data as QrCodeRow[]) || []);
    setScans((scanRes.data as ScanRow[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const businessOptions = useMemo(() => businesses.map((b) => ({ id: b.id, name: b.name })), [businesses]);
  const creatureOptions = useMemo(() => creatures.map((c) => ({ id: c.id, name: c.name })), [creatures]);

  const scanCounts = useMemo(() => {
    return businesses.map((business) => ({
      business,
      count: scans.filter((scan) => scan.business_id === business.id).length,
    }));
  }, [businesses, scans]);

  function setFirstBusinessIfNeeded() {
    const firstBusinessId = businesses[0]?.id || "";
    if (!specialForm.business_id && firstBusinessId) setSpecialForm((f) => ({ ...f, business_id: firstBusinessId }));
    if (!menuForm.business_id && firstBusinessId) setMenuForm((f) => ({ ...f, business_id: firstBusinessId }));
    if (!qrForm.business_id && firstBusinessId) setQrForm((f) => ({ ...f, business_id: firstBusinessId }));
  }

  useEffect(() => {
    setFirstBusinessIfNeeded();
    if (!qrForm.creature_id && creatures[0]?.id) setQrForm((f) => ({ ...f, creature_id: creatures[0].id }));
  }, [businesses.length, creatures.length]);

  async function handleAddBusiness(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("businesses").insert({
      name: businessForm.name,
      category: businessForm.category,
      description: businessForm.description || null,
      address: businessForm.address || null,
      phone: businessForm.phone || null,
      hours: businessForm.hours || null,
      emoji: businessForm.emoji || "🏪",
      rating: Number(businessForm.rating || 5),
      distance: businessForm.distance || "Local",
      color: businessForm.color || "from-pink-400 to-orange-300",
      is_featured: businessForm.is_featured,
    });

    if (error) return setMessage(`Business error: ${error.message}`);
    setBusinessForm((f) => ({ ...f, name: "", description: "", address: "", phone: "" }));
    setMessage("Business added.");
    await loadData();
  }

  async function handleAddSpecial(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("business_specials").insert({
      business_id: specialForm.business_id,
      title: specialForm.title,
      description: specialForm.description || null,
      is_active: true,
    });

    if (error) return setMessage(`Special error: ${error.message}`);
    setSpecialForm((f) => ({ ...f, title: "", description: "" }));
    setMessage("Special added.");
    await loadData();
  }

  async function handleAddMenuItem(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("menu_items").insert({
      business_id: menuForm.business_id,
      name: menuForm.name,
      description: menuForm.description || null,
      price: menuForm.price === "" ? null : Number(menuForm.price),
    });

    if (error) return setMessage(`Menu item error: ${error.message}`);
    setMenuForm((f) => ({ ...f, name: "", description: "", price: "" }));
    setMessage("Menu item added.");
    await loadData();
  }

  async function handleAddPost(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("posts").insert({
      business_id: postForm.business_id || null,
      title: postForm.title,
      body: postForm.body,
      category: postForm.category,
      badge: postForm.badge || null,
      is_sponsored: postForm.is_sponsored,
    });

    if (error) return setMessage(`Post error: ${error.message}`);
    setPostForm((f) => ({ ...f, title: "", body: "", badge: "" }));
    setMessage("Post added.");
    await loadData();
  }

  async function handleAddCreature(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("creatures").insert({
      name: creatureForm.name,
      rarity: creatureForm.rarity,
      emoji: creatureForm.emoji || "✨",
      description: creatureForm.description || null,
      unlock_hint: creatureForm.unlock_hint || null,
      glow: creatureForm.glow || "from-yellow-200 via-orange-200 to-pink-200",
    });

    if (error) return setMessage(`Creature error: ${error.message}`);
    setCreatureForm((f) => ({ ...f, name: "", description: "", unlock_hint: "" }));
    setMessage("Creature added.");
    await loadData();
  }

  async function handleAddQrCode(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("qr_codes").insert({
      business_id: qrForm.business_id,
      creature_id: qrForm.creature_id || null,
      label: qrForm.label,
      code: qrForm.code,
      is_active: true,
    });

    if (error) return setMessage(`QR code error: ${error.message}`);
    setQrForm((f) => ({ ...f, label: "", code: "" }));
    setMessage("QR code added.");
    await loadData();
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-sky-100 via-fuchsia-50 to-amber-100 p-4 text-zinc-950 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 overflow-hidden rounded-[2rem] bg-zinc-950 p-6 text-white shadow-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.22em] text-pink-300">Clark Connection</p>
              <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-5xl">Admin Dashboard</h1>
              <p className="mt-3 max-w-2xl text-sm font-semibold leading-6 text-zinc-300">
                Add businesses, specials, menu items, town posts, creatures, and QR rewards without editing code.
              </p>
            </div>
            <div className="flex gap-2">
              <a
                href="/"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-black text-zinc-950 shadow-sm transition hover:bg-zinc-100"
              >
                <ArrowLeft className="h-4 w-4" /> App
              </a>
              <button
                onClick={loadData}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white/10 px-5 text-sm font-black text-white ring-1 ring-white/20 transition hover:bg-white/15"
              >
                <RefreshCw className="h-4 w-4" /> Refresh
              </button>
            </div>
          </div>
        </header>

        {message && (
          <div className="mb-6 rounded-3xl bg-white p-4 text-sm font-black text-zinc-800 shadow-sm ring-1 ring-zinc-100">
            {message}
          </div>
        )}

        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[2rem] bg-white p-5 shadow-sm ring-1 ring-zinc-100">
            <Building2 className="h-6 w-6 text-sky-600" />
            <p className="mt-3 text-3xl font-black">{businesses.length}</p>
            <p className="text-sm font-bold text-zinc-500">Businesses</p>
          </div>
          <div className="rounded-[2rem] bg-white p-5 shadow-sm ring-1 ring-zinc-100">
            <Gift className="h-6 w-6 text-emerald-600" />
            <p className="mt-3 text-3xl font-black">{specials.length}</p>
            <p className="text-sm font-bold text-zinc-500">Specials</p>
          </div>
          <div className="rounded-[2rem] bg-white p-5 shadow-sm ring-1 ring-zinc-100">
            <Sparkles className="h-6 w-6 text-purple-600" />
            <p className="mt-3 text-3xl font-black">{creatures.length}</p>
            <p className="text-sm font-bold text-zinc-500">Creatures</p>
          </div>
          <div className="rounded-[2rem] bg-white p-5 shadow-sm ring-1 ring-zinc-100">
            <QrCode className="h-6 w-6 text-pink-600" />
            <p className="mt-3 text-3xl font-black">{scans.length}</p>
            <p className="text-sm font-bold text-zinc-500">Total Scans</p>
          </div>
        </section>

        {loading ? (
          <div className="rounded-[2rem] bg-white p-8 text-center text-lg font-black shadow-sm">Loading admin data...</div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Add Business" subtitle="Create a business listing" icon={Store} gradient="from-sky-500 to-cyan-400">
              <form onSubmit={handleAddBusiness} className="grid gap-4">
                <Field label="Business name">
                  <input className={inputClass} value={businessForm.name} onChange={(e) => setBusinessForm({ ...businessForm, name: e.target.value })} required />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Category">
                    <select className={inputClass} value={businessForm.category} onChange={(e) => setBusinessForm({ ...businessForm, category: e.target.value })}>
                      {['Food', 'Coffee', 'Entertainment', 'Fitness', 'Home', 'Services'].map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </Field>
                  <Field label="Emoji">
                    <input className={inputClass} value={businessForm.emoji} onChange={(e) => setBusinessForm({ ...businessForm, emoji: e.target.value })} />
                  </Field>
                </div>
                <Field label="Description">
                  <textarea className={inputClass} rows={3} value={businessForm.description} onChange={(e) => setBusinessForm({ ...businessForm, description: e.target.value })} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Address"><input className={inputClass} value={businessForm.address} onChange={(e) => setBusinessForm({ ...businessForm, address: e.target.value })} /></Field>
                  <Field label="Phone"><input className={inputClass} value={businessForm.phone} onChange={(e) => setBusinessForm({ ...businessForm, phone: e.target.value })} /></Field>
                  <Field label="Hours"><input className={inputClass} value={businessForm.hours} onChange={(e) => setBusinessForm({ ...businessForm, hours: e.target.value })} /></Field>
                  <Field label="Distance"><input className={inputClass} value={businessForm.distance} onChange={(e) => setBusinessForm({ ...businessForm, distance: e.target.value })} /></Field>
                  <Field label="Rating"><input className={inputClass} type="number" step="0.1" min="0" max="5" value={businessForm.rating} onChange={(e) => setBusinessForm({ ...businessForm, rating: e.target.value })} /></Field>
                  <Field label="Gradient color"><input className={inputClass} value={businessForm.color} onChange={(e) => setBusinessForm({ ...businessForm, color: e.target.value })} /></Field>
                </div>
                <label className="flex items-center gap-2 text-sm font-black text-zinc-600">
                  <input type="checkbox" checked={businessForm.is_featured} onChange={(e) => setBusinessForm({ ...businessForm, is_featured: e.target.checked })} /> Featured business
                </label>
                <SubmitButton>Add Business</SubmitButton>
              </form>
            </Section>

            <Section title="Add Special" subtitle="Add a coupon or deal" icon={Gift} gradient="from-emerald-500 to-lime-400">
              <form onSubmit={handleAddSpecial} className="grid gap-4">
                <Field label="Business">
                  <select className={inputClass} value={specialForm.business_id} onChange={(e) => setSpecialForm({ ...specialForm, business_id: e.target.value })} required>
                    <option value="">Select business</option>
                    {businessOptions.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </Field>
                <Field label="Special title"><input className={inputClass} value={specialForm.title} onChange={(e) => setSpecialForm({ ...specialForm, title: e.target.value })} required /></Field>
                <Field label="Description"><textarea className={inputClass} rows={3} value={specialForm.description} onChange={(e) => setSpecialForm({ ...specialForm, description: e.target.value })} /></Field>
                <SubmitButton>Add Special</SubmitButton>
              </form>
            </Section>

            <Section title="Add Menu Item" subtitle="Food, service, or price item" icon={Utensils} gradient="from-orange-500 to-amber-400">
              <form onSubmit={handleAddMenuItem} className="grid gap-4">
                <Field label="Business"><select className={inputClass} value={menuForm.business_id} onChange={(e) => setMenuForm({ ...menuForm, business_id: e.target.value })} required><option value="">Select business</option>{businessOptions.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
                <Field label="Item name"><input className={inputClass} value={menuForm.name} onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })} required /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Description"><input className={inputClass} value={menuForm.description} onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })} /></Field>
                  <Field label="Price"><input className={inputClass} type="number" step="0.01" value={menuForm.price} onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })} /></Field>
                </div>
                <SubmitButton>Add Menu Item</SubmitButton>
              </form>
            </Section>

            <Section title="Add Post" subtitle="Town update or sponsored post" icon={Megaphone} gradient="from-violet-500 to-fuchsia-500">
              <form onSubmit={handleAddPost} className="grid gap-4">
                <Field label="Optional business"><select className={inputClass} value={postForm.business_id} onChange={(e) => setPostForm({ ...postForm, business_id: e.target.value })}><option value="">No business</option>{businessOptions.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
                <Field label="Post title"><input className={inputClass} value={postForm.title} onChange={(e) => setPostForm({ ...postForm, title: e.target.value })} required /></Field>
                <Field label="Post body"><textarea className={inputClass} rows={4} value={postForm.body} onChange={(e) => setPostForm({ ...postForm, body: e.target.value })} required /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Category"><select className={inputClass} value={postForm.category} onChange={(e) => setPostForm({ ...postForm, category: e.target.value })}>{['Town Updates', 'Food', 'Events', 'Creatures', 'Deals'].map((item) => <option key={item}>{item}</option>)}</select></Field>
                  <Field label="Badge"><input className={inputClass} value={postForm.badge} onChange={(e) => setPostForm({ ...postForm, badge: e.target.value })} /></Field>
                </div>
                <label className="flex items-center gap-2 text-sm font-black text-zinc-600"><input type="checkbox" checked={postForm.is_sponsored} onChange={(e) => setPostForm({ ...postForm, is_sponsored: e.target.checked })} /> Sponsored post</label>
                <SubmitButton>Add Post</SubmitButton>
              </form>
            </Section>

            <Section title="Add Creature" subtitle="Create a Clark Creature" icon={Sparkles} gradient="from-purple-500 to-pink-500">
              <form onSubmit={handleAddCreature} className="grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Creature name"><input className={inputClass} value={creatureForm.name} onChange={(e) => setCreatureForm({ ...creatureForm, name: e.target.value })} required /></Field>
                  <Field label="Emoji"><input className={inputClass} value={creatureForm.emoji} onChange={(e) => setCreatureForm({ ...creatureForm, emoji: e.target.value })} /></Field>
                  <Field label="Rarity"><select className={inputClass} value={creatureForm.rarity} onChange={(e) => setCreatureForm({ ...creatureForm, rarity: e.target.value })}>{['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'].map((item) => <option key={item}>{item}</option>)}</select></Field>
                  <Field label="Glow gradient"><input className={inputClass} value={creatureForm.glow} onChange={(e) => setCreatureForm({ ...creatureForm, glow: e.target.value })} /></Field>
                </div>
                <Field label="Description"><textarea className={inputClass} rows={3} value={creatureForm.description} onChange={(e) => setCreatureForm({ ...creatureForm, description: e.target.value })} /></Field>
                <Field label="Unlock hint"><input className={inputClass} value={creatureForm.unlock_hint} onChange={(e) => setCreatureForm({ ...creatureForm, unlock_hint: e.target.value })} /></Field>
                <SubmitButton>Add Creature</SubmitButton>
              </form>
            </Section>

            <Section title="Create QR Reward" subtitle="Connect a QR code to a business and creature" icon={QrCode} gradient="from-zinc-900 to-zinc-700">
              <form onSubmit={handleAddQrCode} className="grid gap-4">
                <Field label="Business"><select className={inputClass} value={qrForm.business_id} onChange={(e) => setQrForm({ ...qrForm, business_id: e.target.value })} required><option value="">Select business</option>{businessOptions.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
                <Field label="Creature reward"><select className={inputClass} value={qrForm.creature_id} onChange={(e) => setQrForm({ ...qrForm, creature_id: e.target.value })}><option value="">No creature</option>{creatureOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
                <Field label="Label"><input className={inputClass} value={qrForm.label} onChange={(e) => setQrForm({ ...qrForm, label: e.target.value })} placeholder="Manny's front counter" required /></Field>
                <Field label="Unique code"><input className={inputClass} value={qrForm.code} onChange={(e) => setQrForm({ ...qrForm, code: e.target.value })} placeholder="MANNYS_RACCOON_DROP" required /></Field>
                <SubmitButton>Create QR Code</SubmitButton>
              </form>
            </Section>

            <section className="grid gap-4 lg:col-span-2 lg:grid-cols-3">
              <SmallList title="Recent Businesses" items={businesses.map((b) => ({ id: b.id, main: b.name, sub: b.category }))} />
              <SmallList title="Recent Posts" items={posts.map((p) => ({ id: p.id, main: p.title, sub: p.category }))} />
              <SmallList title="Recent Creatures" items={creatures.map((c) => ({ id: c.id, main: c.name, sub: c.rarity }))} />
            </section>

            <section className="rounded-[2rem] bg-white p-5 shadow-sm ring-1 ring-zinc-100 lg:col-span-2">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-100">
                  <Trophy className="h-6 w-6 text-pink-600" />
                </div>
                <div>
                  <h2 className="text-xl font-black">Scan Counts</h2>
                  <p className="text-sm font-bold text-zinc-500">Basic QR scan totals by business</p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {scanCounts.map(({ business, count }) => (
                  <div key={business.id} className="rounded-3xl bg-zinc-50 p-4">
                    <p className="truncate text-sm font-black text-zinc-900">{business.emoji || '🏪'} {business.name}</p>
                    <p className="mt-2 text-3xl font-black text-pink-600">{count}</p>
                    <p className="text-xs font-bold uppercase text-zinc-400">scans</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
