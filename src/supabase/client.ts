import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

function isServiceRoleKey(value: string): boolean {
  if (/^(sb_secret_|service_role)/i.test(value)) return true;
  const payload = value.split(".")[1];
  if (!payload) return false;

  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = globalThis.atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
    return JSON.parse(decoded)?.role === "service_role";
  } catch {
    return false;
  }
}

/**
 * Lazily create a browser-safe client. Only a Supabase anon or publishable key
 * belongs in VITE_SUPABASE_ANON_KEY; service-role/secret keys are rejected.
 */
export function getSupabaseClient(): SupabaseClient {
  if (client) return client;

  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const publicKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!url || !publicKey) {
    throw new Error("Supabase public environment variables are not configured.");
  }
  if (isServiceRoleKey(publicKey)) {
    throw new Error("A service-role key cannot be used by the public website.");
  }

  try {
    client = createClient(url, publicKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      },
      global: {
        headers: { "x-application-name": "rafna-public-storefront" }
      }
    });
  } catch {
    throw new Error("Supabase configuration is invalid.");
  }

  return client;
}

export function getPublicStorageUrl(storagePath: string): string {
  const value = storagePath.trim();
  if (!value) return "";
  if (/^(https?:|data:|blob:)/i.test(value) || value.startsWith("/")) return value;

  const path = value.replace(/^product-images\//, "");
  const { data } = getSupabaseClient().storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
}
