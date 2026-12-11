import { randomInt } from "crypto";

// No 0/O, 1/I/L, so a code read out over the phone is never ambiguous.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function quoteCode(len = 6): string {
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

// Nigerian numbers: 0803..., +234 803..., 234803... -> 234803...
export function normaliseWhatsapp(input: string): string | null {
  const d = input.replace(/\D/g, "");
  if (/^0\d{10}$/.test(d)) return `234${d.slice(1)}`;
  if (/^234\d{10}$/.test(d)) return d;
  if (/^\d{10,15}$/.test(d)) return d; // other countries, already international
  return null;
}
