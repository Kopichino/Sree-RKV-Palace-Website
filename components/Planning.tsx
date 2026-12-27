"use client";
import { Phone, ArrowUpRight } from "lucide-react";
import { useLanguage } from "./language";
import { whatsappLink, type Site, type Enquiry } from "@/lib/model";
import { Modal, WhatsApp } from "./shared";

const roomPhones = ["+919566577437", "+919344657437"];
const agoda =
  "https://www.agoda.com/hotel-sree-rkv-palace-a-premium-rooms/hotel/kanchipuram-in.html?cid=1844104";

export function RoomListing() {
  const { ta } = useLanguage();
  return (
    <a
      className="btn wine"
      href={agoda}
      target="_blank"
      rel="noopener noreferrer"
    >
      {ta ? "Agoda வழியாக முன்பதிவு" : "Book on Agoda"}{" "}
      <ArrowUpRight size={18} />
    </a>
  );
}

export function ContactLinks({
  site,
  rooms = false,
  event,
}: {
  site: Site;
  rooms?: boolean;
  event?: string;
}) {
  const { ta, t } = useLanguage();
  const s = site.settings;
  const subject = rooms
    ? ta
      ? "தங்கும் அறைகள்"
      : "guest rooms"
    : event
      ? t(event)
      : ta
        ? "திருமண மண்டபம்"
        : "the wedding hall";
  const message = ta
    ? "வணக்கம்! " + s.name + " – " + subject + " குறித்து விசாரிக்க விரும்புகிறேன்."
    : "Hello " + s.name + "! I’d like to enquire about " + subject + ".";
  const contacts = rooms
    ? roomPhones.map((phone) => ({ phone, whatsapp: phone }))
    : [{ phone: s.phone, whatsapp: s.whatsapp }];
  return (
    <div className="direct-contacts">
      <strong>
        {rooms
          ? ta
            ? "அறை விசாரணை"
            : "Room enquiries"
          : ta
            ? "மண்டப விசாரணை"
            : "Hall enquiries"}
      </strong>
      {contacts.map(({ phone, whatsapp }) => (
        <div key={phone}>
          {phone && (
            <a href={"tel:" + phone}>
              <Phone size={17} />
              {phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2")}
            </a>
          )}
          {whatsapp && (
            <a
              href={whatsappLink(whatsapp, message)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsApp />
              WhatsApp
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

export function Enquire({
  site,
  initial,
  close,
}: {
  site: Site;
  initial: Enquiry;
  close: () => void;
}) {
  const { ta, t } = useLanguage();
  return (
    <Modal close={close} label="Enquire now">
      <div className="eyebrow">{site.settings.name}</div>
      <h2>
        {initial.event
          ? t(initial.event)
          : ta
            ? "தொடர்பு கொள்ளுங்கள்"
            : "Get in touch"}
      </h2>
      <ContactLinks site={site} event={initial.event} />
      {!initial.event && <ContactLinks site={site} rooms />}
    </Modal>
  );
}
