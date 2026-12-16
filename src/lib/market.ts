import { PHONES, kindOf } from "./phones";
import { valueKey } from "./quote";

// Starting trade-in prices for a new shop: what a Nigerian shop pays for a clean device,
// in naira, as of Dec 16 2026. The vendor edits them on the Swap prices screen.
//
// SOURCED are the same figures the sample shop uses (see docs/WRITEUP.md): Ziggatech's
// published iPhone trade-in values, about 60% of the UK used price for Samsung (360 Gadgets
// Africa), Tecno and Infinix. Everything else is an estimate set in line with those.
export const MARKET_PRICES_AS_OF = "2026-12-16";
export const MARKET_PRICES_LABEL = "December 2026";

export const SOURCED: [string, number, number][] = [
  ["iphone-xr", 64, 95_000], ["iphone-xr", 128, 105_000],
  ["iphone-11", 64, 130_000], ["iphone-11", 128, 140_000],
  ["iphone-11-pro-max", 64, 175_000], ["iphone-11-pro-max", 256, 195_000],
  ["iphone-12", 64, 160_000], ["iphone-12", 128, 170_000],
  ["iphone-12-pro-max", 128, 280_000], ["iphone-12-pro-max", 256, 295_000],
  ["iphone-13", 128, 240_000],
  ["iphone-13-pro", 128, 355_000],
  ["iphone-13-pro-max", 128, 380_000], ["iphone-13-pro-max", 256, 395_000],
  ["iphone-14", 128, 310_000],
  ["iphone-14-pro-max", 128, 555_000], ["iphone-14-pro-max", 256, 570_000],
  ["iphone-15", 128, 405_000],
  ["iphone-15-pro-max", 256, 665_000],
  ["iphone-16", 128, 565_000],
  ["galaxy-s21-ultra", 256, 190_000],
  ["galaxy-s22-ultra", 256, 260_000],
  ["galaxy-s23-ultra", 256, 370_000],
  ["galaxy-s24-ultra", 256, 600_000],
  ["tecno-camon-20-pro", 256, 90_000],
  ["infinix-note-30", 256, 75_000],
  ["ipad-9", 64, 150_000],
  ["ipad-10", 64, 230_000],
  ["ipad-air-5", 64, 330_000],
  ["ipad-pro-11-m2", 128, 620_000],
  ["macbook-air-m1", 256, 480_000],
  ["macbook-air-13-m2", 256, 650_000],
  ["macbook-pro-13-m1", 256, 500_000],
  ["macbook-pro-14-m1-pro", 512, 900_000],
];

// Estimates for each model's smallest storage, for models the sources above don't cover.
const ESTIMATED_BASE: Record<string, number> = {
  "iphone-xs-max": 110_000,
  "iphone-11-pro": 155_000,
  "iphone-12-pro": 245_000,
  "iphone-14-plus": 360_000,
  "iphone-14-pro": 470_000,
  "iphone-15-plus": 470_000,
  "iphone-15-pro": 560_000,
  "iphone-16-plus": 640_000,
  "iphone-16-pro": 780_000,
  "iphone-16-pro-max": 920_000,
  "iphone-17": 850_000,
  "iphone-17-pro-max": 1_350_000,
  "galaxy-s21-ultra": 175_000,
  "galaxy-s22-ultra": 240_000,
  "galaxy-s23": 220_000,
  "galaxy-s24": 330_000,
  "galaxy-s25-ultra": 850_000,
  "galaxy-z-flip5": 280_000,
  "galaxy-z-fold5": 520_000,
  "galaxy-a15": 80_000,
  "galaxy-a25": 105_000,
  "galaxy-a35": 160_000,
  "galaxy-a55": 210_000,
  "tecno-spark-20-pro": 85_000,
  "tecno-camon-30-pro": 230_000,
  "tecno-phantom-x2-pro": 210_000,
  "infinix-hot-40i": 55_000,
  "infinix-note-30": 70_000,
  "infinix-note-40-pro": 120_000,
  "infinix-zero-30": 150_000,
  "redmi-13c": 50_000,
  "redmi-note-12": 75_000,
  "redmi-note-13-pro": 140_000,
  "pixel-6-pro": 160_000,
  "pixel-7-pro": 230_000,
  "pixel-8-pro": 360_000,
  "ipad-mini-6": 280_000,
  "ipad-air-11-m2": 520_000,
  "ipad-pro-129-m2": 780_000,
  "ipad-pro-11-m4": 1_050_000,
  "macbook-air-15-m2": 800_000,
  "macbook-air-13-m3": 900_000,
  "macbook-air-13-m4": 1_100_000,
  "macbook-pro-16-m1-pro": 1_150_000,
  "macbook-pro-14-m3": 1_050_000,
  "macbook-pro-14-m4": 1_350_000,
};

// Each step up in storage adds this share of the size below. In line with the sourced
// iPhone figures (about 7% per step), more for iPads and MacBooks.
const STEP = { phone: 0.06, tablet: 0.1, laptop: 0.12 } as const;
const round = (n: number) => Math.round(n / 5_000) * 5_000;

function build(): Record<string, number> {
  const sourced = new Map(SOURCED.map(([m, s, v]) => [valueKey(m, s), v]));
  const out: Record<string, number> = {};
  for (const m of PHONES) {
    const first = sourced.get(valueKey(m.id, m.storages[0]));
    // Base: an estimate, else the sourced value at the smallest storage, else the smallest
    // sourced storage worked back down.
    let base = ESTIMATED_BASE[m.id] ?? first;
    if (base === undefined) {
      const i = m.storages.findIndex((gb) => sourced.has(valueKey(m.id, gb)));
      if (i < 0) continue;
      base = sourced.get(valueKey(m.id, m.storages[i]))! / (1 + STEP[kindOf(m)] * i);
    }
    // Each storage is the sourced figure where there is one, else one step above the size below.
    let prev = 0;
    m.storages.forEach((gb, i) => {
      const key = valueKey(m.id, gb);
      const v = sourced.get(key) ?? (i === 0 ? round(base!) : round(prev * (1 + STEP[kindOf(m)])));
      out[key] = Math.max(v, prev);
      prev = out[key];
    });
  }
  return out;
}

export const MARKET_VALUES: Record<string, number> = build();

// Market prices only for the models and storages a shop hasn't priced yet.
export function missingMarketValues(values: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.entries(MARKET_VALUES).filter(([k]) => !(Number(values[k]) > 0)));
}
