import { PhoneArt } from "./phone-art";

// The vendor's own photo of the item when there is one, otherwise the drawing of the model.
export function StockImage({
  modelId,
  colour,
  photoUrl,
  alt,
  artClassName,
  photoClassName = "absolute inset-0 h-full w-full object-cover",
  decorative,
}: {
  modelId: string;
  colour: string;
  photoUrl: string | null;
  alt: string;
  artClassName: string;
  photoClassName?: string;
  decorative?: boolean;
}) {
  if (photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photoUrl} alt={decorative ? "" : alt} className={photoClassName} loading="lazy" decoding="async" />;
  }
  return <PhoneArt modelId={modelId} colour={colour} className={artClassName} decorative={decorative} />;
}
