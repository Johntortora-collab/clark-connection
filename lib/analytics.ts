import { supabase } from "@/lib/supabase";

type TrackMetadata = Record<string, unknown>;

type TrackEventOptions = {
  userId?: string | null;
  eventName: string;
  metadata?: TrackMetadata;
};

export async function trackEvent(
  eventOrOptions: string | TrackEventOptions,
  metadata: TrackMetadata = {},
  userId?: string | null,
) {
  try {
    const payload: TrackEventOptions =
      typeof eventOrOptions === "string"
        ? { eventName: eventOrOptions, metadata, userId }
        : eventOrOptions;

    await supabase.from("app_events").insert({
      user_id: payload.userId || null,
      event_name: payload.eventName,
      metadata: payload.metadata || {},
    });
  } catch {
    // Analytics should never break the app during local testing or production.
  }
}

export async function updateLastSeen(userId?: string | null) {
  if (!userId) return;

  try {
    await supabase
      .from("profiles")
      .update({
        last_seen_at: new Date().toISOString(),
      })
      .eq("id", userId);
  } catch {
    // Last-seen tracking should never break the app.
  }
}
