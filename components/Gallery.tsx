"use client";
import { useLanguage } from "./language";
import { useEffect, useState } from "react";
import Image from "@/components/VenueImage";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, Play, Expand } from "lucide-react";
import { Modal } from "./shared";
import { type Site, source } from "@/lib/model";

export function Gallery({ site, base }: { site: Site; base: string }) {
  const { t, ta } = useLanguage();
  const [filter, setFilter] = useState("All"),
    [expanded, setExpanded] = useState(false),
    [index, setIndex] = useState<number | null>(null);
  const list = site.media.filter((m) => filter === "All" || m.album === filter);
  const preview = filter === "All" && list.length > 10;
  const visible = preview && !expanded ? list.slice(0, 10) : list;
  const item = index === null ? null : list[index];
  const poster = source(
    site.media.find((m) => m.id === site.settings.poster)!,
    base,
  );
  function step(dir: number) {
    setIndex((i) => ((i ?? 0) + dir + list.length) % list.length);
  }
  useEffect(() => {
    if (index === null) return;
    const handle = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight")
        setIndex(
          (i) =>
            ((i ?? 0) + (e.key === "ArrowRight" ? 1 : -1) + list.length) %
            list.length,
        );
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [index, list.length]);
  return (
    <section id="gallery" className="block-pad gallery">
      <div className="eyebrow">{t("The gallery")}</div>
      <h2>
        {ta ? (
          <>
            மண்டபத்தின் <em>தோற்றம்</em>
          </>
        ) : (
          <>
            Explore the <em>venue</em>
          </>
        )}
      </h2>
      <div className="filters">
        {[
          "All",
          ...site.albums.filter((a) => site.media.some((m) => m.album === a)),
        ].map((a) => (
          <button
            key={a}
            aria-pressed={a === filter}
            onClick={() => {
              setFilter(a);
              setExpanded(false);
            }}
          >
            {t(a)}
          </button>
        ))}
      </div>
      <motion.div
        key={filter}
        className="tiles"
        initial={{ opacity: 0, x: 22 }}
        animate={{ opacity: 1, x: 0 }}
      >
        {visible.map((m, i) => (
          <motion.button
            key={m.id}
            onClick={() => setIndex(i)}
            aria-label={(ta ? "காண்க " : "View ") + t(m.alt)}
            whileHover="over"
          >
            <motion.div
              className="absolute inset-0"
              variants={{ over: { scale: 1.05 } }}
              transition={{ duration: 0.6 }}
            >
              <Image
                fill
                sizes="auto, (max-width: 760px) 100vw, 50vw"
                alt={t(m.alt)}
                src={m.video ? poster : source(m, base)}
              />
            </motion.div>
            {m.video ? (
              <span className="round">
                <Play size={20} />
              </span>
            ) : (
              <Expand className="expand" size={20} />
            )}
          </motion.button>
        ))}
      </motion.div>
      {preview && !expanded && (
        <div className="mt-8">
          <button className="line-link" onClick={() => setExpanded(true)}>
            {ta ? "அனைத்தையும் காண்க" : "View full gallery"} ({list.length})
          </button>
        </div>
      )}
      <AnimatePresence>
        {item && (
          <Modal close={() => setIndex(null)} full label="Gallery viewer">
            <div className="viewer">
              <button
                className="round"
                aria-label={t("Previous")}
                onClick={() => step(-1)}
              >
                <ChevronLeft />
              </button>
              <motion.figure
                key={item.id}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.16}
                onDragEnd={(_, info) => {
                  if (Math.abs(info.offset.x) > 45)
                    step(info.offset.x < 0 ? 1 : -1);
                }}
                initial={{ opacity: 0, x: 32 }}
                animate={{ opacity: 1, x: 0 }}
              >
                {item.video ? (
                  <video
                    playsInline
                    controls
                    autoPlay
                    src={source(item, base)}
                    aria-label={t(item.alt)}
                  />
                ) : (
                  <Image
                    fill
                    draggable={false}
                    sizes="92vw"
                    src={source(item, base)}
                    alt={t(item.alt)}
                  />
                )}
                <figcaption>
                  {t(item.alt)} · {(index ?? 0) + 1} / {list.length}
                </figcaption>
              </motion.figure>
              <button
                className="round"
                aria-label={t("Next")}
                onClick={() => step(1)}
              >
                <ChevronRight />
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </section>
  );
}
