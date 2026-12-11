import { getPhone, storageLabel } from "./phones";

export type CompareSide = { modelId: string; storageGb: number; batteryHealth: number | null };
export type CompareRow = { label: string; yours: string; theirs: string; gain: boolean };

const cmp = (a: number | null | undefined, b: number | null | undefined) =>
  a != null && b != null && b > a;

export function compareRows(yours: CompareSide, theirs: CompareSide): CompareRow[] {
  const a = getPhone(yours.modelId);
  const b = getPhone(theirs.modelId);
  if (!a || !b) return [];
  const cam = (m: typeof a) => `${m.mainCameraMp}MP${m.lenses > 1 ? `, ${m.lenses} lenses` : ""}`;
  const mah = (n: number | null) => (n ? `${n.toLocaleString("en-NG")} mAh` : "Not published");
  const health = (n: number | null) => (n == null ? "Checked at shop" : `${n}%`);
  return [
    { label: "Released", yours: String(a.year), theirs: String(b.year), gain: b.year > a.year },
    { label: "Storage", yours: storageLabel(yours.storageGb), theirs: storageLabel(theirs.storageGb), gain: theirs.storageGb > yours.storageGb },
    { label: "Main camera", yours: cam(a), theirs: cam(b), gain: b.mainCameraMp > a.mainCameraMp || b.lenses > a.lenses },
    { label: "Chip", yours: a.chip, theirs: b.chip, gain: b.year > a.year && a.chip !== b.chip },
    { label: "Screen", yours: a.display, theirs: b.display, gain: (/120|144/.test(b.display) && !/120|144/.test(a.display)) || (/OLED/.test(b.display) && /LCD/.test(a.display)) },
    { label: "Battery size", yours: mah(a.batteryMah), theirs: mah(b.batteryMah), gain: cmp(a.batteryMah, b.batteryMah) },
    { label: "Battery health", yours: health(yours.batteryHealth), theirs: health(theirs.batteryHealth), gain: cmp(yours.batteryHealth, theirs.batteryHealth) },
    { label: "RAM", yours: `${a.ramGb}GB`, theirs: `${b.ramGb}GB`, gain: b.ramGb > a.ramGb },
    { label: "5G", yours: a.fiveG ? "Yes" : "No", theirs: b.fiveG ? "Yes" : "No", gain: b.fiveG && !a.fiveG },
  ];
}

export function phoneTitle(modelId: string, storageGb: number) {
  const m = getPhone(modelId);
  return `${m?.name ?? "Phone"} ${storageLabel(storageGb)}`;
}
