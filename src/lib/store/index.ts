import "server-only";
import type { Store } from "../types";
import { FileStore } from "./file";
import { SupabaseStore } from "./supabase";

let store: Store | null = null;

export function getStore(): Store {
  if (store) return store;
  // Accept the project URL with or without the /rest/v1 path the dashboard shows.
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  store = url && key ? new SupabaseStore(url, key) : new FileStore();
  return store;
}

export const storeKind = () => (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" : "file");
