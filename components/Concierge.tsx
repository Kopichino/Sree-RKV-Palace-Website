"use client";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessagesSquare, RotateCcw, ArrowUpRight, X } from "lucide-react";
import { useLanguage } from "./language";
import { type Site } from "@/lib/model";
import { money, roomRates } from "@/lib/stays";
import { Crest } from "./shared";
type Answer = {
  q: string;
  a: string;
  next: string[];
  action?: string;
  label?: string;
};
const storage = "rkv-guide-v1";
export function Concierge({
  site,
  enquire,
}: {
  site: Site;
  enquire: () => void;
}) {
  const { ta, t } = useLanguage();
  const s = site.settings;
  const [open, show] = useState(false),
    [history, remember] = useState<string[]>([]);
  const transcript = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const answers: Record<string, Answer> = {
    hall: {
      q: ta ? "மண்டப வசதிகள் என்ன?" : "What does the hall offer?",
      a: ta
        ? s.seats +
          " இருக்கைகள், " +
          s.dining +
          " சைவ உணவுக்கூட இருக்கைகள், " +
          s.parking +
          " கார் நிறுத்த இடங்கள். மண்டபத்திற்குள் விநாயகர் கோயில் உள்ளது."
        : "The hall seats " +
          s.seats +
          " guests, with " +
          s.dining +
          " seats in the vegetarian-only dining hall and parking for " +
          s.parking +
          " cars. There is a Ganesha temple inside the wedding hall.",
      next: ["dates", "included", "amenities"],
      action: "venue",
      label: ta ? "மண்டபத்தைப் பார்க்க" : "Explore the venue",
    },
    included: {
      q: ta ? "மண்டபத்தில் கோயில் உள்ளதா?" : "Is there a temple at the hall?",
      a: ta
        ? "ஆம். திருமண மண்டபத்திற்குள் விநாயகர் கோயில் உள்ளது."
        : "Yes. There is a temple dedicated to Lord Ganesha inside the marriage hall.",
      next: ["hall", "dates", "rooms"],
      action: "temple",
      label: ta ? "கோயிலைப் பார்க்க" : "Visit the temple section",
    },
    rooms: {
      q: ta ? "விழா இல்லாமல் தங்கலாமா?" : "Can I stay without an event?",
      a: ta
        ? "ஆம். சூட் அல்லது ஸ்டுடியோ அறைகள் குறித்து எங்களை அழைக்கலாம் அல்லது வாட்ஸ்அப்பில் விசாரிக்கலாம்."
        : "Yes. Call or WhatsApp our room team about a Suite or Studio, or book through Agoda.",
      next: ["cost", "booking", "included"],
      action: "rooms",
      label: ta ? "அறைகளைப் பார்க்க" : "See rooms",
    },
    cost: {
      q: ta ? "அறை வாடகை எவ்வளவு?" : "What is the nightly rate?",
      a: ta
        ? "சூட் ₹3,000 + வரி. ஸ்டுடியோ ₹2,000 + வரி. ஒரு இரவுக்கான கட்டணம்."
        : "Suite " +
          money(roomRates.Suite) +
          " + tax per night. Studio " +
          money(roomRates.Studio) +
          " + tax per night.",
      next: ["booking", "included", "rooms"],
      action: "rooms",
      label: ta ? "அறைகளைப் பார்க்க" : "View rooms",
    },
    booking: {
      q: ta ? "அறை எப்படி முன்பதிவு செய்வது?" : "How do I book a room?",
      a: ta
        ? "அறைகளுக்கு தொலைபேசி அல்லது வாட்ஸ்அப் மூலம் விசாரிக்கலாம். இணைய முன்பதிவுக்கு Agoda செல்லவும்."
        : "Call or WhatsApp our room team for enquiries. For online reservations, use the Agoda link in Rooms.",
      next: ["cost", "directions"],
      action: "rooms",
      label: ta ? "அறை தொடர்பு" : "Room contacts",
    },
    dates: {
      q: ta
        ? "விழாவிற்கு எப்படி விசாரிப்பது?"
        : "How do I enquire about a function?",
      a: ta
        ? "விழாவின் தேதியையும் நிகழ்ச்சி வகையையும் மண்டப நிர்வாகத்திடம் தெரிவிக்கவும்."
        : "Send your preferred date and event type to the venue. Our team will confirm the details directly.",
      next: ["hall", "included", "price"],
      action: "enquire",
      label: ta ? "விசாரிக்க" : "Enquire about the hall",
    },
    price: {
      q: ta ? "மண்டபக் கட்டணம் என்ன?" : "What does the hall cost?",
      a: s.price
        ? t(s.price)
        : ta
          ? "தேதி மற்றும் நிகழ்ச்சியைத் தெரிவித்து கட்டணம் கேட்கவும்."
          : "Please share your date and event type with the venue for a quote.",
      next: ["dates", "hall"],
      action: "enquire",
      label: ta ? "விசாரிக்க" : "Contact the hall",
    },
    amenities: {
      q: ta ? "வேறு என்ன வசதிகள் உள்ளன?" : "What amenities are available?",
      a: s.amenities.split("\n").map(t).join(" · "),
      next: ["price", "directions", "included"],
    },
    directions: {
      q: ta ? "மண்டபம் எங்கே உள்ளது?" : "How do I get there?",
      a: t(s.address),
      next: ["rooms", "dates", "hall"],
      action: "contact",
      label: ta ? "வரைபடம்" : "View map",
    },
  };
  const last = answers[history.at(-1) || ""];
  const choices = last?.next || [
    "hall",
    "dates",
    "rooms",
    "included",
    "price",
    "directions",
  ];
  function update(items: string[]) {
    remember(items);
    try {
      sessionStorage.setItem(storage, JSON.stringify(items));
    } catch {}
  }
  function close() {
    show(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function start() {
    try {
      const saved: unknown = JSON.parse(
        sessionStorage.getItem(storage) || "[]",
      );
      if (Array.isArray(saved))
        remember(
          saved
            .filter((k) => typeof k === "string" && Object.hasOwn(answers, k))
            .slice(-12),
        );
    } catch {}
    show(true);
  }
  useEffect(() => {
    if (open) {
      panel.current?.focus({ preventScroll: true });
      const el = transcript.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [history, open, ta]);
  return (
    <>
      <button
        ref={trigger}
        className="concierge-trigger"
        aria-expanded={open}
        aria-label={ta ? "உதவியாளர்" : "Ask RKV"}
        onClick={open ? close : start}
      >
        <MessagesSquare size={21} />
        <span>{ta ? "கேளுங்கள்" : "Ask RKV"}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="concierge"
            tabIndex={-1}
            role="dialog"
            aria-label={ta ? "வழிகாட்டி" : "Venue guide"}
            ref={panel}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
            }}
          >
            <div className="guide-top">
              <Crest />
              <strong>{ta ? "வழிகாட்டி" : "Venue guide"}</strong>
              <button
                aria-label={ta ? "மீண்டும் தொடங்க" : "Start over"}
                onClick={() => update([])}
              >
                <RotateCcw size={17} />
              </button>
              <button aria-label={t("Close")} onClick={close}>
                <X size={19} />
              </button>
            </div>
            <div ref={transcript} className="transcript" aria-live="polite">
              <p>
                {ta
                  ? "வணக்கம்! மண்டபம் அல்லது அறைகள் பற்றிய கேள்வியைத் தேர்ந்தெடுக்கவும்."
                  : "Welcome! Choose a question about the hall or a stay."}
              </p>
              {history.map((key, i) => (
                <motion.div
                  key={i + key}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                >
                  <p className="question">{answers[key].q}</p>
                  <p>{answers[key].a}</p>
                </motion.div>
              ))}
            </div>
            <div className="suggestions">
              {last?.action && (
                <button
                  className="answer-action"
                  onClick={() => {
                    close();
                    if (last.action === "enquire") enquire();
                    else
                      document.getElementById(last.action!)?.scrollIntoView();
                  }}
                >
                  {last.label}
                  <ArrowUpRight size={14} />
                </button>
              )}
              {choices.map((k) => (
                <button
                  key={k}
                  onClick={() => update([...history, k].slice(-12))}
                >
                  {answers[k].q}
                </button>
              ))}
              {last && (
                <button onClick={() => update([])}>
                  {ta ? "அனைத்து கேள்விகள்" : "All topics"}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
