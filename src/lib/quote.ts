// Swap quote maths. Pure functions, no I/O, so they are easy to test and the
// same code runs on the server (to save the quote) and in the browser (to
// preview it while the customer fills the form).

import { biometricName, deviceWord, getPhone, kindOf, type PhoneModel } from "./phones";

export type ScreenCondition = "perfect" | "scratches" | "cracked" | "replaced";
export type BodyCondition = "clean" | "dents" | "cracked_back";

export type CustomerPhone = {
  modelId: string;
  storageGb: number;
  batteryHealth: number | null; // % or null when the customer doesn't know
  biometricWorks: boolean; // Face ID or fingerprint
  screen: ScreenCondition;
  body: BodyCondition;
  accountRemoved: boolean; // iCloud or Google account signed out
  repaired: boolean; // opened or repaired before
  hasBox: boolean;
  imei?: string | null; // IMEI for a phone, serial number for an iPad or Mac (optional)
};

export const DEDUCTION_KEYS = [
  "battery_below_85",
  "battery_below_80",
  "biometric_broken",
  "screen_scratches",
  "screen_cracked",
  "screen_replaced",
  "body_dents",
  "back_cracked",
  "past_repair",
  "no_box",
] as const;
export type DeductionKey = (typeof DEDUCTION_KEYS)[number];

export type Deduction = { kind: "amount" | "percent"; value: number };

export const DEDUCTION_LABELS: Record<DeductionKey, string> = {
  battery_below_85: "Battery health 80 to 84%",
  battery_below_80: "Battery health below 80%",
  biometric_broken: "Face ID, Touch ID or fingerprint not working",
  screen_scratches: "Scratches on screen",
  screen_cracked: "Cracked screen",
  screen_replaced: "Screen replaced before",
  body_dents: "Dents on body",
  back_cracked: "Cracked back, casing or hinge",
  past_repair: "Opened or repaired before",
  no_box: "No box",
};

// The label a customer sees on their own quote, worded for their device.
export function deductionLabel(key: DeductionKey, m: PhoneModel | undefined): string {
  if (!m) return DEDUCTION_LABELS[key];
  const k = kindOf(m);
  if (key === "biometric_broken") return `${biometricName(m)} not working`;
  if (key === "back_cracked") return k === "laptop" ? "Cracked casing or loose hinge" : k === "tablet" ? "Cracked or bent back" : "Cracked back glass";
  if (key === "body_dents" && k === "laptop") return "Dents on the casing";
  return DEDUCTION_LABELS[key];
}

export type SwapRules = {
  // What the shop pays for a clean phone, keyed by valueKey(model, storage).
  values: Record<string, number>;
  deductions: Partial<Record<DeductionKey, Deduction>>;
  floorPercent: number; // a phone is never valued below this % of its clean price
  roundTo: number; // phone value is rounded down to this step, e.g. 5000
  buysForCash?: boolean; // missing means yes
  cashPercent?: number; // a cash offer pays this % of the swap value; missing means 90
  pricesAsOf?: string; // demo shop only: which set of market prices it was last given
  sharedAt?: string; // when the vendor first copied their link or opened the poster (first-run checklist)
  marketAsOf?: string; // the set of starting market prices the shop was filled with, if any
  pricesCheckedAt?: string; // when the vendor first saved their swap prices
  customModels?: PhoneModel[];
  logo?: string; // the shop's logo picture, see src/lib/logo.ts
  movedAt?: string; // last time every price was moved by a percent // models the vendor added that aren't in the built-in list
};

export const cashSettings = (rules: SwapRules) => ({
  on: rules.buysForCash !== false,
  percent: Math.min(100, Math.max(1, Math.round(rules.cashPercent ?? 90))),
});

export const valueKey = (modelId: string, storageGb: number) => `${modelId}:${storageGb}`;

export type QuoteLine = { key: DeductionKey | "floor" | "cash"; label: string; amount: number };

export type QuoteResult =
  | {
      status: "ok";
      cleanValue: number;
      lines: QuoteLine[]; // deductions as positive naira amounts
      tradeInValue: number; // what the customer's phone is worth to the shop
      newPrice: number;
      topUp: number; // > 0 customer pays, < 0 shop pays the customer
      notes: string[];
    }
  | { status: "blocked"; reason: string }
  | { status: "not_buying"; reason: string };

export function triggeredDeductions(phone: CustomerPhone): DeductionKey[] {
  const keys: DeductionKey[] = [];
  const b = phone.batteryHealth;
  if (b !== null) {
    if (b < 80) keys.push("battery_below_80");
    else if (b < 85) keys.push("battery_below_85");
  }
  if (!phone.biometricWorks) keys.push("biometric_broken");
  if (phone.screen === "scratches") keys.push("screen_scratches");
  if (phone.screen === "cracked") keys.push("screen_cracked");
  if (phone.screen === "replaced") keys.push("screen_replaced");
  if (phone.body === "dents") keys.push("body_dents");
  if (phone.body === "cracked_back") keys.push("back_cracked");
  if (phone.repaired) keys.push("past_repair");
  if (!phone.hasBox) keys.push("no_box");
  return keys;
}

export function computeQuote(newPrice: number, phone: CustomerPhone, rules: SwapRules): QuoteResult {
  const model = getPhone(phone.modelId);
  if (!model) return { status: "not_buying", reason: "We don't know that model." };

  if (!phone.accountRemoved) {
    const account = model.brand === "Apple" ? "iCloud" : "Google";
    return {
      status: "blocked",
      reason: `The shop can't take a ${deviceWord(model)} that is still signed in to ${account}. ${account === "iCloud" ? `Sign out of iCloud and remove the ${deviceWord(model)} from Find My` : "Remove your Google account"}, then try again.`,
    };
  }

  const clean = rules.values[valueKey(phone.modelId, phone.storageGb)];
  if (!clean || clean <= 0) {
    return {
      status: "not_buying",
      reason: `This shop isn't taking the ${model.name} in swaps right now. Message them on WhatsApp to ask.`,
    };
  }

  const lines: QuoteLine[] = [];
  for (const key of triggeredDeductions(phone)) {
    const d = rules.deductions[key];
    if (!d || d.value <= 0) continue;
    const amount = d.kind === "percent" ? Math.round((clean * d.value) / 100) : Math.round(d.value);
    lines.push({ key, label: deductionLabel(key, model), amount });
  }

  const step = Math.max(1, rules.roundTo);
  const totalOff = lines.reduce((s, l) => s + l.amount, 0);
  const floor = Math.ceil((clean * rules.floorPercent) / 100);
  let value = clean - totalOff;
  if (value < floor) {
    lines.push({ key: "floor", label: "Raised to the shop's lowest value", amount: value - floor });
    value = floor;
  }
  value = Math.floor(value / step) * step;

  const notes: string[] = [];
  if (phone.batteryHealth === null) notes.push("Battery health will be checked at the shop.");
  notes.push(`Final price is confirmed after the shop inspects your ${deviceWord(model)}.`);

  return {
    status: "ok",
    cleanValue: clean,
    lines,
    tradeInValue: value,
    newPrice,
    topUp: newPrice - value,
    notes,
  };
}

// The shop buys the device outright. Same checks and deductions as a swap, then the
// shop's cash percentage, because most shops pay less in cash than in swap credit.
export function computeCashOffer(phone: CustomerPhone, rules: SwapRules): QuoteResult {
  const cash = cashSettings(rules);
  if (!cash.on) return { status: "not_buying", reason: "This shop only takes devices in swaps right now." };
  const r = computeQuote(0, phone, rules);
  if (r.status !== "ok") return r;
  const step = Math.max(1, rules.roundTo);
  const value = Math.floor((r.tradeInValue * cash.percent) / 100 / step) * step;
  const lines = [...r.lines];
  if (value < r.tradeInValue) {
    lines.push({ key: "cash", label: `Cash offer is ${cash.percent}% of the swap value`, amount: r.tradeInValue - value });
  }
  return { ...r, lines, tradeInValue: value, newPrice: 0, topUp: -value };
}

const naira = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });
export function formatNaira(n: number): string {
  return `₦${naira.format(Math.round(n))}`;
}
