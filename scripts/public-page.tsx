import type { Metadata } from "next";
import { Venue } from "@/components/Venue";
import site from "@/lib/demo.json";
import { today } from "@/lib/model";

const { settings } = site;
const origin = new URL(process.env.SITE_URL!);
const title = `${settings.name} | Wedding Hall & Rooms in ${settings.location}`;
const image = new URL("/demo/exterior.webp", origin).href;
export const metadata: Metadata = {
  metadataBase: origin,
  title,
  description: settings.description,
  alternates: { canonical: "/" },
  openGraph: { title, description: settings.description, images: [image], type: "website" },
  twitter: { card: "summary_large_image", images: [image] },
};

export default function PublicPage() {
  const venue = {
    "@context": "https://schema.org",
    "@type": "EventVenue",
    name: settings.name,
    address: settings.address,
    description: settings.description,
    telephone: settings.phone,
    maximumAttendeeCapacity: Number(settings.seats.replaceAll(",", "")),
    url: origin.href,
    image,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(venue).replace(/</g, "\\u003c"),
      }} />
      <Venue site={site} base="" now={today(settings.timezone)} />
    </>
  );
}
