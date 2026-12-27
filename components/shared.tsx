"use client";
import { useLanguage } from "./language";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export function Crest() {
  return (
    <svg
      viewBox="0 0 90 54"
      width="64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      aria-hidden="true"
    >
      <path d="M45 48 C26 32 38 16 45 4 C52 16 64 32 45 48ZM45 48Q19 46 18 13Q37 17 45 48Q53 17 72 13Q71 46 45 48Z" />
      <path d="M42 48Q17 51 3 27Q26 24 42 48ZM48 48Q73 51 87 27Q64 24 48 48ZM28 42Q16 35 10 20M62 42Q74 35 80 20M45 48V21" />
      <path
        fill="currentColor"
        d="m45 14 2 4-2 4-2-4zM29 8l2 3-2 3-2-3zm32 0 2 3-2 3-2-3z"
      />
    </svg>
  );
}
export function Brand({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  return (
    <a className="brand" href="#home" aria-label={name + " home"}>
      <Crest />
      <span>{words[0]}</span>
      {words.length > 1 && <small>{words.slice(1).join(" ")}</small>}
    </a>
  );
}
export function WhatsApp() {
  return (
    <svg
      aria-hidden="true"
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M12 1a10.8 10.8 0 0 0-9.4 16.2L1 23l6-1.55A10.8 10.8 0 1 0 12 1Zm0 1.9A8.9 8.9 0 1 1 7.25 19.4l-3.55.94.97-3.45A8.9 8.9 0 0 1 12 2.9Zm-4.5 4c.3-.3 1.25-.42 1.55.1l1.1 2.5c.16.45-.37 1.05-.94 1.65-.35.38.88 1.85 1.55 2.4.61.56 2 1.5 2.38 1.15l1.24-1.45q.25-.26.76-.02l2.32 1.12c.46.23.25 1.35-.18 1.94-.9 1.18-2.45 1.52-4.44.7C9.1 15.55 4.34 10.18 7.5 6.9Z"
      />
    </svg>
  );
}
export function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -3%" }}
      transition={{ duration: reduced ? 0 : 0.65 }}
    >
      {children}
    </motion.div>
  );
}
export function Modal({
  children,
  close,
  label,
  full = false,
}: {
  children: React.ReactNode;
  close: () => void;
  label: string;
  full?: boolean;
}) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      className={full ? "lightbox" : "enquiry"}
      aria-label={t(label)}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <button className="close round" aria-label={t("Close")} onClick={close}>
          <X />
        </button>
        {children}
      </motion.div>
    </dialog>
  );
}
