import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SupabaseConfigurationError } from "@/lib/api/errors";
import type { Database } from "@/types/database.types";

type SupabaseConfig = {
  url: string;
  publishableKey: string;
  secretKey: string;
};

function requiredUrl(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!value) {
    throw new SupabaseConfigurationError(
      "Missing required environment variable NEXT_PUBLIC_SUPABASE_URL.",
    );
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
      throw new Error("Unsupported protocol");
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error("Unsupported protocol");
    }
  } catch {
    throw new SupabaseConfigurationError(
      "NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS URL (HTTP is allowed for localhost).",
    );
  }

  return value;
}

function getSupabaseConfig(): SupabaseConfig {
  const url = requiredUrl();
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const secretKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!publishableKey) {
    throw new SupabaseConfigurationError(
      "Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or legacy NEXT_PUBLIC_SUPABASE_ANON_KEY).",
    );
  }
  if (!secretKey) {
    throw new SupabaseConfigurationError(
      "Missing SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY).",
    );
  }

  return { url, publishableKey, secretKey };
}

function authOptions() {
  return {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  } as const;
}

export function createSupabaseAuthClient(): SupabaseClient<Database> {
  const config = getSupabaseConfig();
  return createClient<Database>(config.url, config.publishableKey, authOptions());
}

export function createSupabaseServiceClient(): SupabaseClient<Database> {
  const config = getSupabaseConfig();
  return createClient<Database>(config.url, config.secretKey, authOptions());
}
