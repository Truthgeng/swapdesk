import "server-only";
import { isValidElement, type ReactNode } from "react";

// Turns a plain SVG element tree (like PhoneArt's) into markup, without react-dom/server,
// so a route can draw it into an image.
const KEEP_CASE = new Set(["viewBox", "preserveAspectRatio", "gradientUnits", "gradientTransform", "patternUnits"]);
const SKIP = new Set(["children", "className", "style", "role", "key", "ref"]);
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const attr = (k: string) => (KEEP_CASE.has(k) ? k : k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));

export function svgToString(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return esc(String(node));
  if (Array.isArray(node)) return node.map(svgToString).join("");
  if (!isValidElement(node)) return "";
  const props = (node.props ?? {}) as Record<string, unknown>;
  if (typeof node.type === "function") return svgToString((node.type as (p: unknown) => ReactNode)(props));
  if (typeof node.type !== "string") return svgToString(props.children as ReactNode);
  const attrs = Object.entries(props)
    .filter(([k, v]) => !SKIP.has(k) && !k.startsWith("aria-") && v !== undefined && v !== null && v !== false)
    .map(([k, v]) => ` ${attr(k)}="${esc(String(v))}"`)
    .join("");
  const xmlns = node.type === "svg" ? ' xmlns="http://www.w3.org/2000/svg"' : "";
  return `<${node.type}${xmlns}${attrs}>${svgToString(props.children as ReactNode)}</${node.type}>`;
}
