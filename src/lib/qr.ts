import "server-only";
import QRCode from "qrcode";

// A QR code as an SVG data URI, for images and printed posters.
export async function qrDataUri(text: string, dark = "#070908", light = "#ffffff"): Promise<string> {
  const svg = await QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark, light } });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export async function qrSvg(text: string, dark = "#070908", light = "#ffffff"): Promise<string> {
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark, light } });
}
