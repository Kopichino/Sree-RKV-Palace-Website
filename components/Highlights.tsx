"use client";
import Image from "./VenueImage";
import { useLanguage } from "./language";
import { Reveal } from "./shared";

export function Inauguration({ name }: { name: string }) {
  const { ta } = useLanguage();
  return (
    <section
      id="inauguration"
      className="opening block-pad"
      aria-labelledby="opening-title"
    >
      <figure>
        <figcaption>
          <div className="eyebrow">
            {ta ? "திறப்பு விழா" : "Inauguration film"} · 00:58
          </div>
          <h2 id="opening-title">
            {ta ? (
              <>
                ஒரு <em>சுபத் தொடக்கம்</em>
              </>
            ) : (
              <>
                Opening <em>day</em>
              </>
            )}
          </h2>
          <p id="opening-caption">
            {ta
              ? "ஸ்ரீ ஆர்.கே.வி. பேலஸ் திறப்பு விழாவில் விநாயகர் வழிபாடு, குத்துவிளக்கேற்றம் மற்றும் மண்டபத்தின் முதல் கொண்டாட்டக் காட்சிகள்."
              : `From the prayers at the Ganesha temple to the lighting of the lamp, watch the first celebration at ${name}.`}
          </p>
        </figcaption>
        <video
          controls
          playsInline
          preload="none"
          width="1280"
          height="720"
          poster="/demo/floralstage.webp"
          aria-labelledby="opening-title"
          aria-describedby="opening-caption"
        >
          <source src="/inauguration.mp4" type="video/mp4" />
          <a href="/inauguration.mp4">
            {ta ? "காணொளியைக் காண்க" : "Watch the inauguration film"}
          </a>
        </video>
      </figure>
    </section>
  );
}

export function Temple() {
  const { ta, t } = useLanguage();
  return (
    <section
      className="temple block-pad"
      id="temple"
      aria-labelledby="temple-title"
    >
      <Reveal className="temple-photos">
        <Image
          src="/demo/shrine.webp"
          alt={t("Ganesha temple inside Sree RKV Palace")}
          width={800}
          height={1200}
          sizes="(max-width:760px) 52vw, 25vw"
        />
        <Image
          src="/demo/ganesha.webp"
          alt={t("Lord Ganesha adorned with flower garlands")}
          width={728}
          height={1600}
          sizes="(max-width:760px) 34vw, 17vw"
        />
      </Reveal>
      <Reveal>
        <div className="eyebrow">
          {ta ? "மண்டபத்தின் சிறப்பு" : "Inside the marriage hall"}
        </div>
        <h2 id="temple-title">
          {ta ? (
            <>
              விநாயகர் <em>கோயில்</em>
            </>
          ) : (
            <>
              The <em>Ganesha</em> temple
            </>
          )}
        </h2>
        <p>
          {ta
            ? "திருமண மண்டபத்திற்குள்ளேயே விநாயகர் கோயில் அமைந்துள்ளது. மணமக்களும் இரு குடும்பத்தினரும் விழாவிற்கு முன் ஒன்றாக வழிபட்டு விநாயகரின் ஆசியுடன் விழாவைத் தொடங்கலாம்."
            : "Our mandabam has its own temple dedicated to Lord Ganesha. Before the ceremony, the couple and their families can gather here to pray and seek his blessings together."}
        </p>
      </Reveal>
    </section>
  );
}
