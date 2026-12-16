// A vendor's own model: any gadget that isn't on the built-in list.
// Kept on the shop's rules, so it only shows in that shop.
import { CUSTOM_PREFIX, PHONES, type Biometric, type DeviceKind, type PhoneModel } from "./phones";
import { slugify } from "./ids";

export const MAX_CUSTOM_MODELS = 40;
export const CUSTOM_STORAGES = [16, 32, 64, 128, 256, 512, 1024, 2048];
const KINDS: DeviceKind[] = ["phone", "tablet", "laptop"];
const BIOMETRICS: Biometric[] = ["face", "fingerprint", "touch_id"];

export type CustomModelInput = {
  id?: string;
  brand: string;
  name: string;
  kind: string;
  storages: number[];
  year?: string;
  display?: string;
  chip?: string;
  ramGb?: string;
  mainCameraMp?: string;
  lenses?: string;
  battery?: string;
  fiveG?: boolean;
  biometric?: string;
};

const clean = (v: string | undefined, max: number) => (v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const whole = (v: string | undefined, min: number, max: number) => {
  const n = Math.round(Number(String(v ?? "").replace(/[^\d.]/g, "")));
  return Number.isFinite(n) && n >= min && n <= max ? n : 0;
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

// Builds the model from the form, or says what's wrong.
export function buildCustomModel(
  input: CustomModelInput,
  ctx: { shopId: string; existing: PhoneModel[]; suffix: string },
): { model: PhoneModel } | { error: string } {
  let brand = clean(input.brand, 30);
  const name = clean(input.name, 50);
  if (brand.length < 2) return { error: "Type the brand, for example Nothing or Oppo." };
  if (name.length < 2) return { error: "Type the model name." };
  if (brand.toLowerCase() === "apple") brand = "Apple";
  const kind = KINDS.includes(input.kind as DeviceKind) ? (input.kind as DeviceKind) : null;
  if (!kind) return { error: "Pick phone, tablet or laptop." };
  const storages = Array.from(new Set(input.storages.filter((g) => CUSTOM_STORAGES.includes(g)))).sort((a, b) => a - b);
  if (storages.length === 0) return { error: "Tick at least one storage size." };

  // The full name the vendor and customer see, e.g. "Nothing Phone (2)".
  const full = norm(name).startsWith(norm(brand)) ? name : `${brand} ${name}`;
  const builtIn = PHONES.find((p) => norm(p.name) === norm(full) || norm(`${p.brand} ${p.name}`) === norm(full));
  if (builtIn) return { error: `${builtIn.name} is already on the list. Pick it from there.` };
  const editing = input.id ? ctx.existing.find((m) => m.id === input.id && !m.hidden) : undefined;
  if (input.id && !editing) return { error: "That model isn't in your shop any more." };
  const twin = ctx.existing.find((m) => !m.hidden && m.id !== input.id && norm(m.name) === norm(full));
  if (twin) return { error: `You already added ${twin.name}.` };
  if (!editing && ctx.existing.filter((m) => !m.hidden).length >= MAX_CUSTOM_MODELS) {
    return { error: `A shop can add up to ${MAX_CUSTOM_MODELS} of its own models.` };
  }

  const battery = whole(input.battery, 1, 30000);
  const biometric = BIOMETRICS.includes(input.biometric as Biometric) ? (input.biometric as Biometric) : "fingerprint";
  const id = editing?.id ?? `${CUSTOM_PREFIX}${slugify(ctx.shopId).slice(0, 6)}-${slugify(full).slice(0, 30)}-${ctx.suffix}`;
  const model: PhoneModel = {
    id,
    kind,
    brand,
    custom: true,
    name: full,
    year: whole(input.year, 2000, 2100),
    display: clean(input.display, 40),
    chip: clean(input.chip, 40),
    mainCameraMp: whole(input.mainCameraMp, 1, 400),
    lenses: whole(input.lenses, 1, 6) || (kind === "laptop" ? 0 : 1),
    batteryMah: kind === "phone" && battery ? battery : null,
    ...(kind !== "phone" && battery ? { batteryWh: Math.min(battery, 200) } : {}),
    ramGb: whole(input.ramGb, 1, 128),
    storages,
    fiveG: kind === "laptop" ? false : Boolean(input.fiveG),
    biometric: kind === "laptop" && biometric === "face" ? "touch_id" : biometric,
  };
  return { model };
}

// The shop's models with this one added or swapped in.
export function withCustomModel(existing: PhoneModel[] | undefined, model: PhoneModel): PhoneModel[] {
  const list = existing ?? [];
  return list.some((m) => m.id === model.id) ? list.map((m) => (m.id === model.id ? model : m)) : [...list, model];
}
