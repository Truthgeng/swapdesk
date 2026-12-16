import "server-only";
import type { Store } from "../types";
import { FileStore } from "./file";
import { SupabaseStore } from "./supabase";
import { registerModels } from "../phones";

let store: Store | null = null;

export function getStore(): Store {
  if (store) return store;
  // Accept the project URL with or without the /rest/v1 path the dashboard shows.
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const s: Store = url && key ? new SupabaseStore(url, key) : new FileStore();
  // Whenever a shop is read, make its own models known, so every page can look them up.
  const bySlug = s.getShopBySlug.bind(s);
  const byId = s.getShopById.bind(s);
  s.getShopBySlug = async (slug) => withModels(await bySlug(slug));
  s.getShopById = async (id) => withModels(await byId(id));
  store = s;
  return store;
}

export const storeKind = () => (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" : "file");

function withModels<T extends { rules: { customModels?: Parameters<typeof registerModels>[0] } } | null>(shop: T): T {
  if (shop) registerModels(shop.rules.customModels);
  return shop;
}
