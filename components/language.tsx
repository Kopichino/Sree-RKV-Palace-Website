"use client";
import { createContext, useContext, useSyncExternalStore } from "react";
import demo from "@/lib/demo.json";
import type { Site } from "@/lib/model";

const tamil: Record<string, string> = {
  Home: "முகப்பு",
  "The Venue": "மண்டபம்",
  "The venue": "மண்டபம்",
  Gallery: "படங்கள்",
  Events: "நிகழ்ச்சிகள்",
  Availability: "தேதிகள்",
  Contact: "தொடர்பு",
  Rooms: "அறைகள்",
  "Enquire Now": "விசாரிக்க",
  "Enquire now": "விசாரிக்க",
  "Check Availability": "தேதி பார்க்க",
  "Scroll to explore": "மேலும் காண்க",
  "Pause video": "காணொளியை நிறுத்து",
  "Play video": "காணொளியை இயக்கு",
  Menu: "பட்டியல்",
  Close: "மூடு",
  Kanchipuram: "காஞ்சிபுரம்",
  "Where timeless celebrations unfold": "நினைவில் என்றும் நிற்கும் விழாக்கள்",
  "Kanchipuram, Tamil Nadu 631501, India": "காஞ்சிபுரம், தமிழ்நாடு 631501, இந்தியா",
  [demo.settings.description]:
    "காஞ்சிபுரம் ஸ்ரீ ஆர்.கே.வி. பேலஸில் திருமண மண்டபம், விநாயகர் கோயில் மற்றும் விருந்தினர் அறைகள் உள்ளன. தனி உணவுக்கூடத்தில் சைவ உணவு மட்டுமே வழங்கப்படுகிறது.",
  "Seated guests": "இருக்கைகள்",
  "Dining seats": "உணவுக்கூட இருக்கைகள்",
  "Car spaces": "கார் நிறுத்த இடங்கள்",
  Temple: "கோயில்",
  "Enquire directly": "நேரடியாக விசாரிக்க",
  "Lord Ganesha adorned with flower garlands": "மலர் மாலைகளுடன் விநாயகர்",
  "Sree RKV Palace illuminated at night": "இரவு விளக்கொளியில் ஸ்ரீ ஆர்.கே.வி. பேலஸ்",
  "Golden lights above the palace entrance": "மண்டப நுழைவாயிலில் பொன்னிற விளக்குகள்",
  "Floral stage at the inauguration": "திறப்பு விழாவில் மலர் அலங்கார மேடை",
  "The gallery": "படத்தொகுப்பு",
  All: "அனைத்தும்",
  "Guest rooms": "விருந்தினர் அறைகள்",
  Facilities: "வசதிகள்",
  "The palace facade and entrance ramp": "மண்டபத்தின் முகப்பும் நுழைவுச் சாய்தளமும்",
  "Guest room with a double bed and a single bed":
    "இரட்டை மற்றும் ஒற்றைப் படுக்கைகள் கொண்ட அறை",
  "Ganesha temple inside Sree RKV Palace":
    "ஸ்ரீ ஆர்.கே.வி. பேலஸ் மண்டபத்திற்குள் உள்ள விநாயகர் கோயில்",
  "Covered walkway lined with potted plants":
    "தொட்டிச் செடிகள் வரிசையாக உள்ள நடைபாதை",
  "A photo tour of Sree RKV Palace": "ஸ்ரீ ஆர்.கே.வி. பேலஸின் புகைப்படத் தொகுப்பு",
  "Two beds beside the curtained window": "திரையிட்ட சன்னலருகே இரு படுக்கைகள்",
  "The palace seen from the courtyard": "முற்றத்திலிருந்து மண்டபத்தின் தோற்றம்",
  "Main entrance with a red and gold gateway":
    "சிவப்பு மற்றும் தங்க நிற முதன்மை நுழைவாயில்",
  "Open double doors leading into a sunlit room":
    "இயற்கை ஒளி நிறைந்த அறையின் இரட்டைக் கதவுகள்",
  "Double bedroom with a wooden headboard":
    "மரத் தலைப்பலகையுடன் இரட்டைப் படுக்கை அறை",
  "Sree RKV Palace sign above the gate":
    "நுழைவாயிலுக்கு மேலே ஸ்ரீ ஆர்.கே.வி. பேலஸ் பெயர்ப்பலகை",
  "Balcony overlooking the courtyard": "முற்றத்தை நோக்கிய பால்கனி",
  "Street view of the palace and front gate":
    "தெருவிலிருந்து மண்டபமும் நுழைவாயிலும்",
  "Reception counter beside the staircase": "படிக்கட்டுக்கு அருகில் வரவேற்பு மேசை",
  "Wooden reception desk": "மரத்தால் ஆன வரவேற்பு மேசை",
  "Pair of lifts in the lobby": "வரவேற்புப் பகுதியில் இரு மின்தூக்கிகள்",
  "Polished lobby leading to the lifts": "மின்தூக்கிகளுக்குச் செல்லும் வரவேற்புக் கூடம்",
  "Guest room corridor with striped blinds":
    "வரித்திரைகளுடன் விருந்தினர் அறைகளின் நடைபாதை",
  "Air-conditioned guest room with a double bed":
    "குளிர்சாதன வசதியுடன் இரட்டைப் படுக்கை அறை",
  "Single bed beside the window blinds": "சன்னலோர ஒற்றைப் படுக்கை",
  "Guest room wardrobe and dressing table": "அறையில் அலமாரியும் ஒப்பனை மேசையும்",
  "Double bed and wall mirror": "இரட்டைப் படுக்கையும் சுவர்க் கண்ணாடியும்",
  "Dressing area and open wardrobe": "ஒப்பனைப் பகுதியும் திறந்த அலமாரியும்",
  "Guest room with a wall fan and curtains":
    "சுவர் மின்விசிறியும் திரைச்சீலைகளும் கொண்ட அறை",
  "Covered parking beneath the building": "கட்டடத்தின் கீழ் வாகன நிறுத்துமிடம்",
  "Handwashing area with rows of basins":
    "வரிசையாகத் தொட்டிகள் உள்ள கை கழுவும் பகுதி",
  "Guest bathroom with mirror and shower": "கண்ணாடியும் ஷவரும் கொண்ட குளியலறை",
  "Washroom with wall-mounted fixtures": "சுவரில் பொருத்தப்பட்ட வசதிகளுடன் கழிப்பறை",
  "Bathroom basin and water heater": "குளியலறைத் தொட்டியும் நீர் சூடாக்கியும்",
  Films: "காணொளிகள்",
  "Previous events": "முந்தைய நிகழ்ச்சிகள்",
  "Next events": "அடுத்த நிகழ்ச்சிகள்",
  "A view of the venue": "திருமண மண்டபம்",
  "Enquire on WhatsApp": "வாட்ஸ்அப்பில் விசாரிக்க",
  "Get directions": "வழித்தடம்",
  "Venue location": "மண்டபத்தின் இருப்பிடம்",
  "Back to top ↑": "மேலே செல்ல ↑",
  "Gallery viewer": "படத்தொகுப்பு",
  Previous: "முந்தையது",
  Next: "அடுத்தது",
};
demo.settings.amenities
  .split("\n")
  .forEach(
    (a, i) =>
      (tamil[a] = [
        "திருமண மண்டபத்திற்குள் விநாயகர் கோயில்",
        "முழுவதும் குளிரூட்டப்பட்ட அரங்கு",
        "மணமக்களுக்குத் தனித்தனி அறைகள்",
        "படிக்கட்டில்லா நுழைவு மற்றும் அணுக வசதியான கழிப்பறைகள்",
        "சைவ உணவு மட்டும்",
      ][i]),
  );
demo.events.forEach((event, i) => {
  tamil[event.name] = [
    "திருமணங்கள்",
    "நிச்சயதார்த்தங்கள்",
    "வரவேற்பு விழாக்கள்",
    "பிறந்தநாள் விழாக்கள்",
    "பிற குடும்ப விழாக்கள்",
  ][i];
  tamil[event.description] = [
    "திருமணத்திற்கு முன் விநாயகர் கோயிலில் வழிபட்டு விழாவைத் தொடங்குங்கள்.",
    "இரு குடும்பத்தினரின் ஆசியுடன் மோதிரம் மாற்றி நிச்சயதார்த்தத்தைக் கொண்டாடுங்கள்.",
    "மாலை வரவேற்பு விழாவில் விருந்தினர்களுக்குச் சைவ விருந்து அளிக்கலாம்.",
    "குடும்பத்தினருடனும் நண்பர்களுடனும் கேக் வெட்டி பிறந்தநாளைக் கொண்டாடுங்கள்.",
    "பெயர் சூட்டுதல், திருமண நாள் மற்றும் குடும்ப விழாக்களுக்கு நேரடியாக விசாரிக்கவும்.",
  ][i];
});
export function contentStrings(site: Site) {
  const s = site.settings;
  return [
    ...new Set(
      [
        s.tagline,
        s.location,
        s.description,
        ...s.amenities.split("\n"),
        s.price,
        s.address,
        ...site.events.flatMap((e) => [e.name, e.description]),
        ...site.albums,
        ...site.media.map((m) => m.alt),
        ...site.announcements.map((n) => n.message),
      ].filter(Boolean),
    ),
  ];
}
export function translation(text: string) {
  return Object.hasOwn(tamil, text) ? tamil[text] : "";
}
const Language = createContext({
  ta: false,
  t: (s: string) => s,
  toggle: () => {},
});
export function useLanguage() {
  return useContext(Language);
}
function subscribeLanguage(onChange: () => void) {
  window.addEventListener("rkv-language", onChange);
  return () => window.removeEventListener("rkv-language", onChange);
}
function readTamil() {
  return document.cookie.split("; ").includes("rkvLang=ta");
}
export function LanguageProvider({
  site,
  initial,
  children,
}: {
  site: Site;
  initial: boolean;
  children: React.ReactNode;
}) {
  const ta = useSyncExternalStore(subscribeLanguage, readTamil, () => initial);
  function toggle() {
    const lang = ta ? "en" : "ta";
    document.cookie =
      "rkvLang=" + lang + "; Path=/; SameSite=Lax; Max-Age=31536000";
    window.dispatchEvent(new Event("rkv-language"));
  }
  function t(text: string) {
    if (!ta) return text;
    const map = site.settings.tamil;
    return (
      (map && Object.hasOwn(map, text) && map[text]) ||
      translation(text) ||
      text
    );
  }
  return (
    <Language.Provider value={{ ta, t, toggle }}>
      <div lang={ta ? "ta" : "en"}>{children}</div>
    </Language.Provider>
  );
}
