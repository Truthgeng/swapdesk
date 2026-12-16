import { batteryText, cameraText, getPhone, kindOf, storageLabel } from "./phones";

export type CompareSide = { modelId: string; storageGb: number; batteryHealth: number | null };
export type CompareRow = { label: string; yours: string; theirs: string; gain: boolean };

// A vendor's own model can leave a spec out.
const or = (v: string | number | null | undefined, text = (x: string | number) => String(x)) => (v ? text(v) : "Not listed");

const cmp = (a: number | null | undefined, b: number | null | undefined) =>
  a != null && b != null && b > a;

export function compareRows(yours: CompareSide, theirs: CompareSide): CompareRow[] {
  const a = getPhone(yours.modelId);
  const b = getPhone(theirs.modelId);
  if (!a || !b) return [];
  const health = (n: number | null) => (n == null ? "Checked at shop" : `${n}%`);
  const bothPhones = kindOf(a) === "phone" && kindOf(b) === "phone";
  const sameUnit = !!a.batteryWh === !!b.batteryWh;
  const batteryGain = sameUnit && (a.batteryWh ? cmp(a.batteryWh, b.batteryWh ?? null) : cmp(a.batteryMah, b.batteryMah));
  const rows: CompareRow[] = [
    { label: "Released", yours: or(a.year), theirs: or(b.year), gain: !!a.year && b.year > a.year },
    { label: "Storage", yours: storageLabel(yours.storageGb), theirs: storageLabel(theirs.storageGb), gain: theirs.storageGb > yours.storageGb },
    { label: bothPhones ? "Main camera" : "Camera", yours: cameraText(a), theirs: cameraText(b), gain: b.mainCameraMp > a.mainCameraMp || (b.mainCameraMp === a.mainCameraMp && b.lenses > a.lenses) },
    { label: "Chip", yours: or(a.chip), theirs: or(b.chip), gain: !!a.chip && !!b.chip && !!a.year && b.year > a.year && a.chip !== b.chip },
    { label: "Screen", yours: or(a.display), theirs: or(b.display), gain: (/120|144/.test(b.display) && !/120|144/.test(a.display)) || (/OLED|mini-LED/.test(b.display) && /LCD|Retina$/.test(a.display)) },
    { label: "Battery size", yours: batteryText(a), theirs: batteryText(b), gain: batteryGain },
    { label: "Battery health", yours: health(yours.batteryHealth), theirs: health(theirs.batteryHealth), gain: cmp(yours.batteryHealth, theirs.batteryHealth) },
    { label: "RAM", yours: or(a.ramGb, (n) => `${n}GB`), theirs: or(b.ramGb, (n) => `${n}GB`), gain: !!a.ramGb && b.ramGb > a.ramGb },
  ];
  if (bothPhones) rows.push({ label: "5G", yours: a.fiveG ? "Yes" : "No", theirs: b.fiveG ? "Yes" : "No", gain: b.fiveG && !a.fiveG });
  return rows;
}

export function phoneTitle(modelId: string, storageGb: number) {
  const m = getPhone(modelId);
  return `${m?.name ?? "Device"} ${storageLabel(storageGb)}`;
}
