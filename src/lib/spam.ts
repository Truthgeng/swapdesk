import type { Quote } from "./types";

// Spam guard: how many quotes one sender can make for one shop in an hour.
// A device is a browser (a cookie). A network is an IP address, which many
// people can share on mobile data, so its limit is higher. The shop-wide cap
// stops a flood from many devices at once.
export const HOUR = 3_600_000;
export const PER_DEVICE = 8;
export const PER_NETWORK = 30;
export const PER_SHOP = 120;

const minutesLeft = (oldest: Quote[], now: number) => {
  const first = Math.min(...oldest.map((q) => new Date(q.createdAt).getTime()));
  return Math.max(1, Math.ceil((first + HOUR - now) / 60_000));
};

export function spamCheck(recent: Quote[], from: { d: string; n: string }, now = Date.now()): string | null {
  const hour = recent.filter((q) => now - new Date(q.createdAt).getTime() < HOUR);
  const mine = hour.filter((q) => q.snapshot.from?.d === from.d);
  if (mine.length >= PER_DEVICE) {
    const m = minutesLeft(mine, now);
    return `You've made ${mine.length} quotes at this shop in the last hour. Try again in ${m} ${m === 1 ? "minute" : "minutes"}, or message the shop on WhatsApp.`;
  }
  const net = hour.filter((q) => q.snapshot.from?.n === from.n);
  if (net.length >= PER_NETWORK) {
    const m = minutesLeft(net, now);
    return `Too many quotes from your network in the last hour. Try again in ${m} ${m === 1 ? "minute" : "minutes"}, or message the shop on WhatsApp.`;
  }
  if (hour.length >= PER_SHOP) return "This shop is getting a lot of quotes right now. Try again in a few minutes, or message them on WhatsApp.";
  return null;
}

