import Image, { type ImageProps } from "next/image";

// Keep Next's private-network protection enabled. Local Supabase development
// images are fetched by the browser, without a server-side optimizer request.
export default function VenueImage({ src, alt, ...props }: ImageProps) {
  const local =
    typeof src === "string" &&
    /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(src);
  return <Image src={src} alt={alt} unoptimized={local} {...props} />;
}
