import { cookies } from "next/headers";
import { Venue } from "@/components/Venue";
import { source, today } from "@/lib/model";
import { readPublicSite, base, offline, origin } from "@/lib/server";
import type { Metadata } from "next";
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const site = await readPublicSite(),
    s = site.settings;
  const title = s.name + " | Wedding Hall & Rooms in " + s.location;
  const images = [
    source(
      site.media.find((m) => m.id === s.poster)!,
      base,
    ),
  ];
  return {
    metadataBase: new URL(origin),
    title,
    description: s.description,
    alternates: { canonical: "/" },
    robots: { index: !offline && !s.demo },
    openGraph: { title, description: s.description, images, type: "website" },
    twitter: { card: "summary_large_image", images },
  };
}
export default async function Home() {
  const site = await readPublicSite(),
    s = site.settings;
  const structured = {
    "@context": "https://schema.org",
    "@type": "EventVenue",
    name: s.name,
    address: s.address,
    description: s.description,
    telephone: s.phone || undefined,
    email: s.email || undefined,
    url: origin,
    image: new URL(
      source(
        site.media.find((m) => m.id === s.poster)!,
        base,
      ),
      origin,
    ).href,
  };
  return (
    <>
      {!offline && !s.demo && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structured).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <Venue
        site={site}
        base={base}
        now={today(s.timezone)}
        initialTamil={(await cookies()).get("rkvLang")?.value === "ta"}
      />
    </>
  );
}
