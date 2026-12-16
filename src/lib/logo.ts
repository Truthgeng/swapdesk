// A shop's logo: a square picture shown in a circle, with the shop's initials when there is none.
// Vendors upload theirs to the stock photo store. The sample shop's ships with the app in public/shops.
export const DEMO_LOGO = "/shops/two-truths-shop.jpg";

const OWN = /^\/api\/stock-photos\/([0-9a-f-]{36})\/[a-f0-9]{16}$/i;
const BUILT_IN = /^\/shops\/[a-z0-9-]+\.jpg$/;

export function shopLogo(shop: { id: string; rules?: { logo?: string } | null }): string | null {
  const logo = shop.rules?.logo;
  if (!logo) return null;
  if (BUILT_IN.test(logo)) return logo;
  const m = OWN.exec(logo);
  return m && m[1] === shop.id ? logo : null;
}

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
