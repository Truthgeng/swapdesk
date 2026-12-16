import { describe, expect, it } from "vitest";
import { DEMO_LOGO, initialsOf, shopLogo } from "../src/lib/logo";

const id = "11111111-2222-3333-4444-555555555555";

describe("shop logo", () => {
  it("uses the shop's own uploaded picture", () => {
    const logo = `/api/stock-photos/${id}/0123456789abcdef`;
    expect(shopLogo({ id, rules: { logo } })).toBe(logo);
  });
  it("refuses another shop's picture or a made-up address", () => {
    expect(shopLogo({ id, rules: { logo: "/api/stock-photos/99999999-2222-3333-4444-555555555555/0123456789abcdef" } })).toBeNull();
    expect(shopLogo({ id, rules: { logo: "https://evil.example/x.jpg" } })).toBeNull();
    expect(shopLogo({ id, rules: { logo: "/shops/../secret.jpg" } })).toBeNull();
  });
  it("allows the built-in sample shop logo", () => {
    expect(shopLogo({ id, rules: { logo: DEMO_LOGO } })).toBe(DEMO_LOGO);
  });
  it("has none when unset, and initials stand in", () => {
    expect(shopLogo({ id, rules: {} })).toBeNull();
    expect(initialsOf("Two Truths Shop")).toBe("TT");
  });
});
