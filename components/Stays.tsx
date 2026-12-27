"use client";
import { BedDouble, Users } from "lucide-react";
import { useLanguage } from "./language";
import { type Site, source } from "@/lib/model";
import { roomRates, roomTypes, money } from "@/lib/stays";
import Image from "./VenueImage";
import { ContactLinks, RoomListing } from "./Planning";
import { Reveal } from "./shared";

export function Stays({ site, base }: { site: Site; base: string }) {
  const { ta, t } = useLanguage();
  return (
    <section id="rooms" className="block-pad guest-rooms">
      <Reveal>
        <div className="eyebrow">{ta ? "தங்கும் அறைகள்" : "Rooms & stays"}</div>
        <h2>
          {ta ? (
            "இனிய தங்குமிடம்"
          ) : (
            <>
              Stay <em>with us</em>
            </>
          )}
        </h2>
      </Reveal>
      <div className="room-options">
        {roomTypes.map((type) => {
          const suite = type === "Suite";
          const title = ta ? (suite ? "சூட்" : "ஸ்டுடியோ") : type;
          const id = suite ? site.settings.roomPhoto || "familyroom" : "double";
          const photo = site.media.find((m) => m.id === id && !m.video);
          return (
            <Reveal key={type}>
              <article>
                <div className="room-picture">
                  <Image
                    fill
                    sizes="(max-width:760px) 92vw, 43vw"
                    src={
                      photo
                        ? source(photo, base)
                        : suite
                          ? "/demo/familyroom.webp"
                          : "/demo/double.webp"
                    }
                    alt={photo ? t(photo.alt) : title}
                  />
                </div>
                <div className="room-heading">
                  <h3>{title}</h3>
                  <div>
                    <strong>{money(roomRates[type])}</strong>{" "}
                    {ta ? "+ வரி" : "+ tax"}{" "}
                    <small>{ta ? "ஒரு இரவுக்கு" : "per night"}</small>
                  </div>
                </div>
                <div className="specs">
                  <span>
                    <BedDouble />
                    {suite
                      ? ta
                        ? "1 கிங் படுக்கை + 1 ஒற்றைப் படுக்கை"
                        : "1 king bed + 1 single bed"
                      : ta
                        ? "1 கிங் படுக்கை"
                        : "1 king bed"}
                  </span>
                  <span>
                    <Users />
                    {suite
                      ? ta
                        ? "3 பெரியவர்கள்"
                        : "3 adults"
                      : ta
                        ? "2 பெரியவர்கள்"
                        : "2 adults"}
                  </span>
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
      <div className="room-links">
        <ContactLinks site={site} rooms />
        <RoomListing />
      </div>
    </section>
  );
}
