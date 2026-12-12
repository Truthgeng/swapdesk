// IMEI and serial number checks for the customer's device and the one they take home.
import { kindOf, type PhoneModel } from "./phones";

// The last digit of an IMEI is a Luhn check digit, so most typos are caught here.
export function luhnOk(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export type IdCheck = { ok: true; value: string | null } | { ok: false; error: string };

// Empty is fine (the field is optional). A phone takes a 15-digit IMEI, an iPad or Mac a serial number.
export function checkDeviceId(raw: unknown, model: PhoneModel | undefined): IdCheck {
  const text = String(raw ?? "").trim();
  if (!text) return { ok: true, value: null };
  const phone = !model || kindOf(model) === "phone";
  if (phone) {
    const digits = text.replace(/[\s-]/g, "");
    if (!/^\d{15}$/.test(digits)) return { ok: false, error: "An IMEI is 15 digits. Dial *#06# to see it." };
    if (!luhnOk(digits)) return { ok: false, error: "That IMEI doesn't look right. Check the digits again." };
    return { ok: true, value: digits };
  }
  const serial = text.replace(/[\s-]/g, "").toUpperCase();
  if (!/^[A-Z0-9]{8,14}$/.test(serial)) return { ok: false, error: "A serial number is 8 to 14 letters and numbers." };
  return { ok: true, value: serial };
}

export const idLabel = (model: PhoneModel | undefined) => (!model || kindOf(model) === "phone" ? "IMEI" : "Serial number");

export function idHint(model: PhoneModel | undefined): string {
  if (!model) return "Pick your model first.";
  const k = kindOf(model);
  if (k === "laptop") return "Apple menu, then About This Mac. It's also under the Mac.";
  if (k === "tablet") return "Settings, then General, then About.";
  return "Dial *#06# on the phone to see it.";
}
