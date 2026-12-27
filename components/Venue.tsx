"use client";
import { useLanguage } from "./language";
import Image from "@/components/VenueImage";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  MotionConfig,
  AnimatePresence,
  useScroll,
  useTransform,
} from "motion/react";
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  CarFront,
  Check,
  Mail,
  MapPin,
  Users,
  Utensils,
} from "lucide-react";
import { type Site, type Enquiry, active, source } from "@/lib/model";
import { Brand, Reveal, WhatsApp } from "./shared";
import { LanguageProvider } from "./language";
import { Stays } from "./Stays";
import { Concierge } from "./Concierge";
import { Hero } from "./Hero";
import { Inauguration, Temple } from "./Highlights";
import { Gallery } from "./Gallery";
import { Enquire, ContactLinks } from "./Planning";

function Portrait({ src }: { src: string }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);
  return (
    <div ref={ref} className="portrait">
      <motion.div style={{ y }}>
        <Image
          alt={t("A view of the venue")}
          src={src}
          fill
          sizes="(max-width: 760px) 92vw, 46vw"
        />
      </motion.div>
    </div>
  );
}

type Props = {
  site: Site;
  base: string;
  now: string;
  initialTamil?: boolean;
};
export function Venue(props: Props) {
  return (
    <LanguageProvider site={props.site} initial={!!props.initialTamil}>
      <Experience {...props} />
    </LanguageProvider>
  );
}
function Experience({ site, base, now }: Props) {
  const { ta, t } = useLanguage();
  const [query, setQuery] = useState<Enquiry | null>(null);
  const s = site.settings;
  const rail = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = main.current!;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      el.classList.toggle("showing-contacts", visible.size > 0);
    });
    el.querySelectorAll(".room-links, #contact").forEach((node) =>
      observer.observe(node),
    );
    return () => observer.disconnect();
  }, []);

  const move = (by: number) => {
    const r = rail.current!;
    r.scrollBy({
      left: by * (r.children[0].clientWidth + 24),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
  const pic = (id: string) =>
    source(
      site.media.find((m) => m.id === id)!,
      base,
    );
  const map = encodeURIComponent(s.map || s.address);
  return (
    <MotionConfig reducedMotion="user">
      <main ref={main} className={"venue " + s.theme + " " + s.type}>
        <Hero site={site} base={base} enquire={() => setQuery({})} />
        <Inauguration name={s.name} />
        {site.announcements
          .filter((n) => active(n, now))
          .map((n, i) => (
            <button key={i} className="notice" onClick={() => setQuery({})}>
              {t(n.message)} <ArrowUpRight size={16} />
            </button>
          ))}
        <section id="venue" className="overview block-pad">
          <Reveal>
            <Portrait src={pic(s.portrait)} />
          </Reveal>
          <Reveal>
            <div className="eyebrow">{t("The venue")}</div>
            <h2>
              {ta ? (
                <>
                  <em>{s.name}</em> உங்களை வரவேற்கிறது
                </>
              ) : (
                <>
                  Welcome to <em>{s.name}</em>
                </>
              )}
            </h2>
            <p>{t(s.description)}</p>
            <div className="stats">
              {[
                [Users, s.seats, "Seated guests"],
                [Utensils, s.dining, "Dining seats"],
                [CarFront, s.parking, "Car spaces"],
              ].map(([Icon, value, label]) => {
                const Symbol = Icon as typeof Users;
                return (
                  <div key={String(label)}>
                    <Symbol size={20} />
                    <h3>{String(value)}</h3>
                    {t(String(label))}
                  </div>
                );
              })}
            </div>
            <ul>
              {s.amenities
                .split("\n")
                .filter(Boolean)
                .map((a, i) => (
                  <li key={i}>
                    <Check size={15} />
                    {t(a)}
                  </li>
                ))}
            </ul>
            {s.price && <p className="mt-5">{t(s.price)}</p>}
          </Reveal>
        </section>
        <Temple />
        <Gallery site={site} base={base} />
        {site.events.some((e) => e.visible) && (
          <section className="block-pad occasions" id="events">
            <Reveal className="flex justify-between items-end gap-3 mb-10">
              <div>
                <div className="eyebrow">{t("Events")}</div>
                <h2>
                  {ta ? (
                    <>
                      ஒவ்வொரு <em>விழாவும்</em>
                    </>
                  ) : (
                    <>
                      Every <em>occasion</em>
                    </>
                  )}
                </h2>
              </div>
              <div className="flex gap-2">
                <button
                  className="round"
                  aria-label={t("Previous events")}
                  onClick={() => move(-1)}
                >
                  <ArrowLeft />
                </button>
                <button
                  className="round"
                  aria-label={t("Next events")}
                  onClick={() => move(1)}
                >
                  <ArrowRight />
                </button>
              </div>
            </Reveal>
            <div ref={rail} className="rail">
              {site.events
                .filter((e) => e.visible)
                .map((e) => (
                  <motion.article key={e.name} whileHover="hover">
                    <div className="overflow-hidden">
                      <motion.div
                        className="relative aspect-[5/4]"
                        variants={{ hover: { scale: 1.05 } }}
                        transition={{ duration: 0.6 }}
                      >
                        <Image
                          fill
                          src={pic(e.image)}
                          sizes="(max-width:760px) 80vw, 32vw"
                          alt={t(e.name)}
                        />
                      </motion.div>
                    </div>
                    <h3>{t(e.name)}</h3>
                    <p>{t(e.description)}</p>
                    <button
                      className="line-link"
                      onClick={() => setQuery({ event: e.name })}
                    >
                      {t("Enquire directly")} <ArrowUpRight size={16} />
                    </button>
                  </motion.article>
                ))}
            </div>
          </section>
        )}
        <Stays site={site} base={base} />
        <section id="contact" className="contact block-pad">
          <Reveal>
            <div className="eyebrow">{t("Contact")}</div>
            <h2>
              {ta ? (
                <>
                  நேரில் <em>வாருங்கள்</em>
                </>
              ) : (
                <>
                  Visit <em>us</em>
                </>
              )}
            </h2>
            <p>
              <MapPin />
              {t(s.address)}
            </p>
            <ContactLinks site={site} />
            <ContactLinks site={site} rooms />
            {s.email && (
              <a href={"mailto:" + s.email}>
                <Mail />
                {s.email}
              </a>
            )}
            <a
              href={"https://www.google.com/maps/dir/?api=1&destination=" + map}
              target="_blank"
              rel="noopener noreferrer"
              className="line-link"
            >
              {t("Get directions")} <ArrowUpRight size={16} />
            </a>
          </Reveal>
          <iframe
            title={t("Venue location")}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src={"https://www.google.com/maps?q=" + map + "&output=embed"}
          />
        </section>
        <footer>
          <Brand name={s.name} />
          <span>
            © {now.slice(0, 4)} {s.name}
          </span>
          <a href="#home">{t("Back to top ↑")}</a>
        </footer>
        <button
          className="wa"
          aria-label={t("Enquire on WhatsApp")}
          onClick={() => setQuery({})}
        >
          <WhatsApp />
        </button>
        <Concierge site={site} enquire={() => setQuery({})} />
        <AnimatePresence>
          {query && (
            <Enquire site={site} initial={query} close={() => setQuery(null)} />
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
