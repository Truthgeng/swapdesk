import type { SwapRules } from "./quote";

// Starting deductions for a new shop. The vendor changes them on the Swap rules screen.
export const DEFAULT_RULES: SwapRules = {
  values: {},
  deductions: {
    battery_below_85: { kind: "amount", value: 20_000 },
    battery_below_80: { kind: "amount", value: 45_000 },
    biometric_broken: { kind: "percent", value: 25 },
    screen_scratches: { kind: "amount", value: 15_000 },
    screen_cracked: { kind: "percent", value: 30 },
    screen_replaced: { kind: "amount", value: 40_000 },
    body_dents: { kind: "amount", value: 15_000 },
    back_cracked: { kind: "amount", value: 35_000 },
    past_repair: { kind: "percent", value: 10 },
    no_box: { kind: "amount", value: 5_000 },
  },
  floorPercent: 25,
  roundTo: 5_000,
};
