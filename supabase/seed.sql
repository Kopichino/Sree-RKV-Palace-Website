-- Run once as database owner. Re-running preserves the current venue.
do $seed$
declare data jsonb:=$demo${
  "revision": 0,
  "settings": {
    "name": "SREE RKV PALACE",
    "tagline": "Where timeless celebrations unfold",
    "location": "Kanchipuram",
    "description": "SREE RKV PALACE in Kanchipuram brings a wedding hall, a Ganesha temple and guest accommodation together under one roof. The separate dining hall serves vegetarian food only.",
    "seats": "1,000",
    "dining": "300",
    "parking": "100",
    "amenities": "Ganesha temple inside the wedding hall\nFully air-conditioned hall\nPrivate bride and groom suites\nStep-free entry and accessible restrooms\nVegetarian dining only",
    "price": "",
    "address": "Kanchipuram, Tamil Nadu 631501, India",
    "map": "Sree RKV Palace, Kanchipuram, Tamil Nadu 631501, India",
    "email": "",
    "phone": "+918610855441",
    "whatsapp": "+918610855441",
    "timezone": "Asia/Kolkata",
    "slots": true,
    "theme": "Burgundy",
    "type": "Classic",
    "hero": "aisle",
    "poster": "hall",
    "portrait": "palace",
    "demo": true,
    "roomPhoto": "familyroom"
  },
  "albums": [
    "The venue",
    "Guest rooms",
    "Facilities",
    "Films"
  ],
  "media": [
    {
      "id": "mandap",
      "alt": "Floral stage at the inauguration",
      "src": "/demo/floralstage.webp",
      "video": false,
      "album": "The venue"
    },
    {
      "id": "familyroom",
      "alt": "Guest room with a double bed and a single bed",
      "album": "Guest rooms",
      "src": "/demo/familyroom.webp",
      "video": false
    },
    {
      "id": "ganesha",
      "alt": "Lord Ganesha adorned with flower garlands",
      "src": "/demo/ganesha.webp",
      "video": false,
      "album": "The venue"
    },
    {
      "id": "dinner",
      "alt": "Covered walkway lined with potted plants",
      "album": "The venue",
      "src": "/demo/walkway.webp",
      "video": false
    },
    {
      "id": "aisle",
      "alt": "A photo tour of Sree RKV Palace",
      "album": "Films",
      "src": "/demo/tour.mp4",
      "video": true
    },
    {
      "id": "double",
      "alt": "Double bedroom with a wooden headboard",
      "album": "Guest rooms",
      "src": "/demo/double.webp",
      "video": false
    },
    {
      "id": "rings",
      "alt": "Sree RKV Palace illuminated at night",
      "src": "/demo/evening.webp",
      "video": false,
      "album": "The venue"
    },
    {
      "id": "lights",
      "alt": "Golden lights above the palace entrance",
      "src": "/demo/lights.webp",
      "video": false,
      "album": "The venue"
    },
    {
      "id": "lamp",
      "alt": "Ganesha temple inside Sree RKV Palace",
      "album": "The venue",
      "src": "/demo/shrine.webp",
      "video": false
    },
    {
      "id": "palace",
      "alt": "The palace facade and entrance ramp",
      "album": "The venue",
      "src": "/demo/exterior.webp",
      "video": false
    },
    {
      "id": "twin",
      "alt": "Two beds beside the curtained window",
      "album": "Guest rooms",
      "src": "/demo/twin.webp",
      "video": false
    },
    {
      "id": "vows",
      "alt": "The palace seen from the courtyard",
      "album": "The venue",
      "src": "/demo/courtyard.webp",
      "video": false
    },
    {
      "id": "hall",
      "alt": "Main entrance with a red and gold gateway",
      "album": "The venue",
      "src": "/demo/entrance.webp",
      "video": false
    },
    {
      "id": "stage",
      "alt": "Open double doors leading into a sunlit room",
      "album": "Facilities",
      "src": "/demo/doorway.webp",
      "video": false
    },
    {
      "id": "sign",
      "alt": "Sree RKV Palace sign above the gate",
      "album": "The venue",
      "src": "/demo/sign.webp",
      "video": false
    },
    {
      "id": "cake",
      "alt": "Balcony overlooking the courtyard",
      "album": "The venue",
      "src": "/demo/balcony.webp",
      "video": false
    },
    {
      "id": "street",
      "alt": "Street view of the palace and front gate",
      "album": "The venue",
      "src": "/demo/street.webp",
      "video": false
    },
    {
      "id": "reception",
      "alt": "Reception counter beside the staircase",
      "album": "Facilities",
      "src": "/demo/reception.webp",
      "video": false
    },
    {
      "id": "desk",
      "alt": "Wooden reception desk",
      "album": "Facilities",
      "src": "/demo/desk.webp",
      "video": false
    },
    {
      "id": "lifts",
      "alt": "Pair of lifts in the lobby",
      "album": "Facilities",
      "src": "/demo/lifts.webp",
      "video": false
    },
    {
      "id": "lobby",
      "alt": "Polished lobby leading to the lifts",
      "album": "Facilities",
      "src": "/demo/lobby.webp",
      "video": false
    },
    {
      "id": "corridor",
      "alt": "Guest room corridor with striped blinds",
      "album": "Facilities",
      "src": "/demo/corridor.webp",
      "video": false
    },
    {
      "id": "guestroom",
      "alt": "Air-conditioned guest room with a double bed",
      "album": "Guest rooms",
      "src": "/demo/guestroom.webp",
      "video": false
    },
    {
      "id": "window",
      "alt": "Single bed beside the window blinds",
      "album": "Guest rooms",
      "src": "/demo/window.webp",
      "video": false
    },
    {
      "id": "wardrobe",
      "alt": "Guest room wardrobe and dressing table",
      "album": "Guest rooms",
      "src": "/demo/wardrobe.webp",
      "video": false
    },
    {
      "id": "mirror",
      "alt": "Double bed and wall mirror",
      "album": "Guest rooms",
      "src": "/demo/mirror.webp",
      "video": false
    },
    {
      "id": "dressing",
      "alt": "Dressing area and open wardrobe",
      "album": "Guest rooms",
      "src": "/demo/dressing.webp",
      "video": false
    },
    {
      "id": "bedside",
      "alt": "Guest room with a wall fan and curtains",
      "album": "Guest rooms",
      "src": "/demo/bedside.webp",
      "video": false
    },
    {
      "id": "parking",
      "alt": "Covered parking beneath the building",
      "album": "Facilities",
      "src": "/demo/parking.webp",
      "video": false
    },
    {
      "id": "basins",
      "alt": "Handwashing area with rows of basins",
      "album": "Facilities",
      "src": "/demo/basins.webp",
      "video": false
    },
    {
      "id": "bathroom",
      "alt": "Guest bathroom with mirror and shower",
      "album": "Facilities",
      "src": "/demo/bathroom.webp",
      "video": false
    },
    {
      "id": "washroom",
      "alt": "Washroom with wall-mounted fixtures",
      "album": "Facilities",
      "src": "/demo/washroom.webp",
      "video": false
    },
    {
      "id": "shower",
      "alt": "Bathroom basin and water heater",
      "album": "Facilities",
      "src": "/demo/shower.webp",
      "video": false
    }
  ],
  "events": [
    {
      "name": "Weddings",
      "description": "Begin with a prayer at the Ganesha temple before the wedding ceremony.",
      "image": "mandap",
      "visible": true
    },
    {
      "name": "Engagements",
      "description": "Bring both families together for the exchange of rings and blessings.",
      "image": "dinner",
      "visible": true
    },
    {
      "name": "Receptions",
      "description": "Welcome your guests for an evening reception and a vegetarian feast.",
      "image": "rings",
      "visible": true
    },
    {
      "name": "Birthdays",
      "description": "Gather friends and family for cake, photographs and a birthday meal.",
      "image": "cake",
      "visible": true
    },
    {
      "name": "Other family functions",
      "description": "Enquire directly about naming ceremonies, anniversaries and family gatherings.",
      "image": "palace",
      "visible": true
    }
  ],
  "announcements": []
}$demo$;
begin
insert into public.venue_settings(settings) values(data->'settings') on conflict do nothing;
if found then perform public.publish_site(data); end if;
end $seed$;
