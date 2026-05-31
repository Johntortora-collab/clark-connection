export type Business = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  address: string | null;
  phone: string | null;
  hours: string | null;
  emoji: string | null;
  rating: number | null;
  distance: string | null;
  color: string | null;
  is_featured: boolean;
  created_at: string;
};

export type BusinessSpecial = {
  id: string;
  business_id: string;
  title: string;
  description: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
};

export type MenuItem = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  price: number | null;
  created_at: string;
};

export type Creature = {
  id: string;
  name: string;
  rarity: string;
  emoji: string | null;
  description: string | null;
  unlock_hint: string | null;
  glow: string | null;
  created_at: string;
};

export type Post = {
  id: string;
  business_id: string | null;
  title: string;
  body: string;
  category: string;
  badge: string | null;
  is_sponsored: boolean;
  created_at: string;
};
