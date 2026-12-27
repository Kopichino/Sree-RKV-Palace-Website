"use client";
import { useLanguage } from "./language";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Globe2,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  ChevronDown,
  Menu,
  Pause,
  Play,
  X,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Brand } from "./shared";
import { type Site, source } from "@/lib/model";

export function Hero({
  site,
  base,
  enquire,
}: {
  site: Site;
  base: string;
  enquire: () => void;
}) {
  const { t, ta, toggle } = useLanguage();
  const [scene, slide] = useState(0);
  const s = site.settings;
  const [solid, setSolid] = useState(false),
    [menu, setMenu] = useState(false),
    [playing, setPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null),
    progress = useRef<HTMLSpanElement>(null),
    hero = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const file = (id: string) =>
    source(
      site.media.find((m) => m.id === id)!,
      base,
    );
  const links = [
    ["Home", "home"],
    ["The Venue", "venue"],
    ["Temple", "temple"],
    ["Gallery", "gallery"],
    ...(site.events.some((e) => e.visible) ? [["Events", "events"]] : []),
    ["Rooms", "rooms"],
    ["Contact", "contact"],
  ];
  const [current, setCurrent] = useState("home");
  useEffect(() => {
    function scroll() {
      setSolid(window.scrollY > 50);
      const id = Array.from(document.querySelectorAll("main section[id]"))
        .filter(
          (section) => section.getBoundingClientRect().top < innerHeight * 0.4,
        )
        .pop()?.id;
      setCurrent(
        window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 5
          ? "contact"
          : id || "home",
      );
    }
    scroll();
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") setMenu(false);
    }
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  useEffect(() => {
    const v = video.current!;
    if (scene !== 0) {
      v.pause();
      return;
    }
    const prefers = window.matchMedia("(prefers-reduced-motion: reduce)");
    let auto =
      !prefers.matches &&
      !(navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData;
    const check = () => {
      if (prefers.matches) {
        auto = false;
        v.pause();
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        auto = !v.paused;
        v.pause();
      } else if (auto) v.play().catch(() => {});
    });
    observer.observe(v);
    prefers.addEventListener("change", check);
    return () => {
      observer.disconnect();
      prefers.removeEventListener("change", check);
    };
  }, [s.hero, scene]);
  useEffect(() => {
    if (
      !matchMedia(
        "(min-width: 1000px) and (prefers-reduced-motion: no-preference)",
      ).matches
    )
      return;
    let disposed = false,
      cleanup: () => void;
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        const mm = gsap.matchMedia();
        mm.add(
          "(min-width: 1000px) and (prefers-reduced-motion: no-preference)",
          () => {
            gsap
              .timeline({
                scrollTrigger: {
                  trigger: hero.current,
                  start: "top top",
                  end: "bottom top",
                  scrub: true,
                },
              })
              .to(video.current, { yPercent: 18, ease: "none" }, 0)
              .to(".cinema-shade", { opacity: 0.68, ease: "none" }, 0);
          },
          hero,
        );
        cleanup = () => mm.revert();
      },
    );
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);
  const open = () => {
    setMenu(false);
    enquire();
  };
  const enter = (i: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduced ? 0 : 0.78, delay: reduced ? 0 : i * 0.11 },
  });
  return (
    <>
      <header className={"mast " + (solid || menu ? "solid" : "")}>
        <Brand name="RKV" />
        <nav>
          {links.map(([label, id]) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={current === id ? "location" : undefined}
            >
              {t(label)}
            </a>
          ))}
        </nav>
        <div className="flex gap-4 items-center">
          <button
            className="language"
            aria-label={ta ? "English" : "தமிழ்"}
            onClick={toggle}
          >
            <Globe2 size={16} />
            {ta ? "English" : "தமிழ்"}
          </button>
          <button className="nav-cta" onClick={open}>
            {t("Enquire Now")} <ArrowUpRight size={16} />
          </button>
          <button
            className="toggle"
            aria-label={t("Menu")}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        <AnimatePresence>
          {menu && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mobile-links"
            >
              {links.map(([label, id]) => (
                <a onClick={() => setMenu(false)} key={id} href={"#" + id}>
                  {t(label)}
                </a>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <section ref={hero} id="home" className="hero">
        <video
          key={s.hero}
          className="backdrop"
          aria-hidden="true"
          ref={video}
          poster={file(s.poster)}
          preload="none"
          muted
          loop
          playsInline
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => {
            if (progress.current)
              progress.current.style.transform =
                "scaleX(" +
                (e.currentTarget.currentTime / e.currentTarget.duration || 0) +
                ")";
          }}
        >
          {file(s.hero) === "/demo/tour.mp4" && (
            <source
              media="(max-width: 540px) and (orientation: portrait)"
              src="/demo/vertical.mp4"
            />
          )}
          <source src={file(s.hero)} />
        </video>
        <AnimatePresence>
          {scene !== 0 && (
            <motion.div
              key={scene}
              className="hero-scene"
              style={{
                backgroundImage:
                  'url("' +
                  (scene === 1
                    ? file(s.portrait)
                    : s.roomPhoto &&
                        site.media.some((m) => m.id === s.roomPhoto && !m.video)
                      ? file(s.roomPhoto)
                      : "/demo/twin.webp") +
                  '")',
              }}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.65 }}
            />
          )}
        </AnimatePresence>
        <div className="veil" />
        <div className="cinema-shade" />
        <div className="hero-copy">
          <motion.div {...enter(0)} className="eyebrow place">
            <i />
            {t(s.location)}
            <i />
          </motion.div>
          <motion.h1 {...enter(1)}>{s.name}</motion.h1>
          <motion.p key={scene} {...enter(2)}>
            {scene === 0
              ? t(s.tagline)
              : scene === 1
                ? ta
                  ? "உங்கள் திருமணத்திற்கு அழகிய மேடை"
                  : "A beautiful beginning for two"
                : ta
                  ? "நிம்மதியான இரவுகள், இனிய காலைகள்"
                  : "Restful nights, unhurried mornings"}
          </motion.p>
          <motion.div {...enter(3)} className="actions">
            <button className="btn gold" onClick={open}>
              {t("Enquire Now")} <ArrowUpRight size={18} />
            </button>
            <a className="btn glass" href="#rooms">
              <BedDouble size={19} />
              {ta ? "அறைகளைப் பார்க்க" : "View rooms"}
            </a>
          </motion.div>
        </div>
        <div className="scene-switch">
          <button
            aria-label={ta ? "முந்தைய காட்சி" : "Previous scene"}
            onClick={() => slide((scene + 2) % 3)}
          >
            <ArrowLeft size={19} />
          </button>
          <span>
            0{scene + 1} <i /> 03
          </span>
          <button
            aria-label={ta ? "அடுத்த காட்சி" : "Next scene"}
            onClick={() => slide((scene + 1) % 3)}
          >
            <ArrowRight size={19} />
          </button>
        </div>
        <div className="film" hidden={scene !== 0}>
          <button
            className="round"
            aria-label={t(playing ? "Pause video" : "Play video")}
            onClick={() => {
              const v = video.current!;
              if (scene !== 0) {
                v.pause();
                return;
              }
              if (v.paused) v.play().catch(() => {});
              else v.pause();
            }}
          >
            {playing ? (
              <Pause fill="currentColor" size={14} />
            ) : (
              <Play fill="currentColor" size={14} />
            )}
          </button>
          <div>
            <span ref={progress} />
          </div>
        </div>
        <a className="scroll-hint eyebrow" href="#inauguration">
          {t("Scroll to explore")}
          <ChevronDown strokeWidth={1.3} size={21} />
        </a>
      </section>
    </>
  );
}
