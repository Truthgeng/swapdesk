import "server-only";
import { redirect } from "next/navigation";
import { sessionShopId } from "./auth";
import { getStore } from "./store";

export async function requireShop() {
  const id = await sessionShopId();
  if (!id) redirect("/vendor/login");
  const shop = await getStore().getShopById(id);
  if (!shop) redirect("/vendor/login");
  return shop;
}
