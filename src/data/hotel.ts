/**
 * ============================================================================
 * LIVI & VILLI HOTEL — CENTRALIZED CONFIGURATION
 * ============================================================================
 * Edit this single file to update room details, amenities, WhatsApp number,
 * email address, Google Maps link, OTA links, photos, or FAQs across the site.
 *
 * SECURITY REMINDER (Public GitHub Repository):
 * Never put passwords, private API keys, or private guest data in this file.
 * ============================================================================
 */

export interface RoomCategory {
  id: string;
  numberLabel: string;
  name: string;
  subtitle: string;
  description: string;
  sleeps: string;
  bedConfiguration: string;
  sizeLabel?: string;
  rateLabel: string;
  highlights: string[];
  image: {
    src: string;
    alt: string;
    width: number;
    height: number;
    isPlaceholder?: boolean;
  };
}

export interface AmenityItem {
  id: string;
  title: string;
  description: string;
  icon: 'wifi' | 'rooms' | 'location' | 'concierge' | 'family' | 'flex';
}

export interface StayStep {
  number: string;
  title: string;
  description: string;
}

export interface NearbyPlace {
  name: string;
  category: string;
  proximity: string;
  description: string;
}

export interface GalleryItem {
  id: string;
  category: 'exterior' | 'evenings' | 'rooms';
  categoryLabel: string;
  title: string;
  caption: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  isPlaceholder?: boolean;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface OtaChannel {
  name: string;
  url: string;
}

export const hotel = {
  brand: {
    name: 'Livi & Villi Hotel',
    shortName: 'Livi & Villi',
    tagline: 'An Intimate Family-Run Boutique Stay in Weligama',
    heroEyebrow: 'Weligama · Down South · Sri Lanka',
    heroHeadlineLead: 'A Quiet',
    heroHeadlineItalic: 'Coastal Sanctuary',
    heroHeadlineTail: 'on Sri Lanka’s Southern Shore',
    heroSubheadline:
      'With just three private guest rooms, warm timber balconies, and a bamboo-fringed evening veranda along New Galle Road, Livi & Villi offers unhurried family-run hospitality in Weligama.',
    storyHeading: 'Three Rooms. Tropical Calm. Unhurried Southern-Coast Days.',
    storyQuote:
      'Quiet mornings framed by tropical bamboo, unhurried days by Weligama Bay, and warm lantern-lit evenings on our veranda.',
    storyParagraphs: [
      'Tucked behind lush palms and bamboo in Paranakade, Weligama, Livi & Villi Hotel is a small, family-run boutique stay created for travellers who value calm spaces, architectural warmth, and genuine local connection over crowded resorts.',
      'With only three guest rooms, every stay moves at a gentler pace — whether you are heading out early for Weligama Bay’s surf, exploring historic Galle Fort in the afternoon, or returning to our glowing veranda after sunset.',
    ],
    watermarkWord: 'Weligama',
    manifestoQuote:
      'True southern-coast hospitality is never rushed — it lives in quiet architecture, tropical shade, and hosts who welcome you by name.',
    domain: 'https://liviandvilli.com',
    ogImage: '/images/brand/optimized/og-image.png',
    assets: {
      iconWebp: '/images/brand/optimized/icon.webp',
      iconPng: '/images/brand/optimized/icon.png',
      logoDarkWebp: '/images/brand/optimized/logo-dark.webp',
      logoLightWebp: '/images/brand/optimized/logo-light.webp',
      heroImage: {
        src: '/images/hotel/exterior-evening-veranda-hero.webp',
        alt: 'Lantern-lit evening veranda and timber upper balcony at Livi & Villi Hotel, Weligama',
        width: 1280,
        height: 820,
        isPlaceholder: false,
      },
      storyImage: {
        src: '/images/hotel/exterior-daytime-facade-portrait.webp',
        alt: 'Daytime tropical facade with teak balcony and bamboo garden at Livi & Villi Hotel, Weligama',
        width: 960,
        height: 1200,
        isPlaceholder: false,
      },
      storySecondaryImage: {
        src: '/images/hotel/exterior-evening-bamboo-veranda.webp',
        alt: 'Warm glowing pendant lanterns on the veranda framed by tropical bamboo at night',
        width: 960,
        height: 1200,
        isPlaceholder: false,
      },
      coastImage: {
        src: '/images/hotel/exterior-daytime-balcony-facade.webp',
        alt: 'Modern tropical balcony with amber pendant lights and lush foliage at Livi & Villi Hotel',
        width: 1200,
        height: 900,
        isPlaceholder: false,
      },
    },
  },

  location: {
    streetAddress: 'No. 155, New Galle Road, Paranakade',
    city: 'Weligama',
    region: 'Southern Province',
    postalCode: '81700',
    country: 'Sri Lanka',
    countryCode: 'LK',
    fullAddress: 'No. 155, New Galle Road, Paranakade, Weligama 81700, Sri Lanka',
    googleMapsUrl: 'https://share.google/J7ELqzGr9UfQJQBAV',
    geo: {
      latitude: 5.9735,
      longitude: 80.4297,
    },
  },

  contact: {
    phoneDisplay: '+94 77 146 6445',
    phoneHref: 'tel:+94771466445',
    /** Digits only with country code, used for https://wa.me/ links */
    whatsappNumber: '94771466445',
    /** Branded domain email forwarded via Porkbun to liviandvillihotel@gmail.com */
    email: 'hello@liviandvilli.com',
    responsePromise: 'We respond personally on WhatsApp and email — typically within a few hours.',
    social: {
      /** Paste your full Instagram URL once ready (e.g. 'https://instagram.com/liviandvilli') */
      instagramUrl: '',
      /** Paste your Facebook Page URL once created */
      facebookUrl: '',
    },
  },

  /**
   * ZERO-BACKEND EMAIL INQUIRY FORM
   * Optional: Paste a free public Web3Forms access key (https://web3forms.com/)
   * to enable in-page submission directly to your inbox.
   */
  inquiryForm: {
    provider: 'web3forms' as const,
    web3formsAccessKey: '',
  },

  /**
   * OPTIONAL OTA CHANNELS
   * Leave empty until live on external platforms. Uncomment and add your URLs anytime:
   * { name: 'Booking.com', url: 'https://www.booking.com/...' },
   * { name: 'Airbnb', url: 'https://www.airbnb.com/...' },
   * { name: 'Agoda', url: 'https://www.agoda.com/...' },
   */
  otaChannels: [] as OtaChannel[],

  stayInfo: {
    totalRooms: 3,
    checkIn: 'Flexible — please confirm arrival time via WhatsApp',
    checkOut: 'Flexible — please confirm with our hosts',
    directBookingNote:
      'Booking directly via WhatsApp or email connects you straight to our family team for live room availability and seasonal rates.',
  },

  stayRhythm: [
    {
      number: '01',
      title: 'Direct Inquiry',
      description: 'Message our family directly on WhatsApp for transparent availability and seasonal rates.',
    },
    {
      number: '02',
      title: 'Warm Arrival',
      description: 'Easy access right along New Galle Road in Paranakade, Weligama.',
    },
    {
      number: '03',
      title: 'Coastal Days',
      description: 'Explore Weligama Bay, Mirissa, Ahangama, and Galle Fort at your own unhurried pace.',
    },
    {
      number: '04',
      title: 'Lantern-Lit Evenings',
      description: 'Return to our bamboo-fringed courtyard and warmly lit ground-floor veranda after sunset.',
    },
  ] satisfies StayStep[],

  /**
   * ROOMS & SUITES (3 Rooms)
   * Update names, bed setups, sizes, highlights, rates, and interior photos here anytime.
   */
  rooms: [
    {
      id: 'room-one',
      numberLabel: 'Room 01',
      name: 'Guest Room One',
      subtitle: 'Intimate Coastal Stay · Editable Room Details',
      description:
        'A calm, private room designed for restful nights after days along the Weligama coastline. Message us directly on WhatsApp for current room setup, availability, and seasonal rates.',
      sleeps: 'Inquire for occupancy',
      bedConfiguration: 'Details available on inquiry',
      rateLabel: 'Inquire for seasonal rates',
      highlights: [
        'Complimentary Wi-Fi included',
        'Quiet 3-room family-run property',
        'Direct personal check-in assistance',
      ],
      image: {
        src: '/images/hotel/room-1.webp',
        alt: 'Guest Room One at Livi & Villi Hotel, Weligama — interior photography coming soon',
        width: 1200,
        height: 900,
        isPlaceholder: true,
      },
    },
    {
      id: 'room-two',
      numberLabel: 'Room 02',
      name: 'Guest Room Two',
      subtitle: 'Unhurried Boutique Retreat · Editable Room Details',
      description:
        'Thoughtfully kept with understated warmth and natural light — an easy base for exploring Weligama Bay, nearby surf breaks, and Sri Lanka’s southern coast.',
      sleeps: 'Inquire for occupancy',
      bedConfiguration: 'Details available on inquiry',
      rateLabel: 'Inquire for seasonal rates',
      highlights: [
        'Complimentary Wi-Fi included',
        'Peaceful boutique atmosphere',
        'Personal local tips from our hosts',
      ],
      image: {
        src: '/images/hotel/room-2.webp',
        alt: 'Guest Room Two at Livi & Villi Hotel, Weligama — interior photography coming soon',
        width: 1200,
        height: 900,
        isPlaceholder: true,
      },
    },
    {
      id: 'room-three',
      numberLabel: 'Room 03',
      name: 'Guest Room Three',
      subtitle: 'Private Southern-Coast Stay · Editable Room Details',
      description:
        'Our third private guest room at Livi & Villi — ideal for travellers seeking a quiet, welcoming home base along New Galle Road in Weligama.',
      sleeps: 'Inquire for occupancy',
      bedConfiguration: 'Details available on inquiry',
      rateLabel: 'Inquire for seasonal rates',
      highlights: [
        'Complimentary Wi-Fi included',
        'Direct booking with no platform fees',
        'Easy access to Weligama & Mirissa',
      ],
      image: {
        src: '/images/hotel/room-3.webp',
        alt: 'Guest Room Three at Livi & Villi Hotel, Weligama — interior photography coming soon',
        width: 1200,
        height: 900,
        isPlaceholder: true,
      },
    },
  ] satisfies RoomCategory[],

  /**
   * VERIFIED PROPERTY AMENITIES & HOSPITALITY HIGHLIGHTS
   */
  amenities: [
    {
      id: 'wifi',
      title: 'Complimentary Wi-Fi',
      description:
        'Stay connected throughout your visit — whether planning coastal day trips, checking surf forecasts, or catching up remotely.',
      icon: 'wifi',
    },
    {
      id: 'intimate-scale',
      title: 'Only Three Guest Rooms',
      description:
        'With just three rooms on property, Livi & Villi feels calm, uncrowded, and genuinely restful from arrival to departure.',
      icon: 'rooms',
    },
    {
      id: 'family-run',
      title: 'Family-Run Hospitality',
      description:
        'Warm, attentive hosting from people who know Weligama and Down South firsthand — never scripted, always welcoming.',
      icon: 'family',
    },
    {
      id: 'location',
      title: 'New Galle Road, Weligama',
      description:
        'Conveniently situated in Paranakade on New Galle Road for effortless arrival and easy coastal exploration east and west.',
      icon: 'location',
    },
    {
      id: 'concierge',
      title: 'Direct WhatsApp Concierge',
      description:
        'Message us directly before or during your stay for room availability, local recommendations, and arrival coordination.',
      icon: 'concierge',
    },
    {
      id: 'direct-booking',
      title: 'Garden Courtyard & Veranda',
      description:
        'Framed by lush bamboo, tropical foliage, warm timber balconies, and a serene lantern-lit veranda for quiet coastal evenings.',
      icon: 'flex',
    },
  ] satisfies AmenityItem[],

  /**
   * REAL DOWN SOUTH / WELIGAMA SURROUNDINGS
   */
  nearbyPlaces: [
    {
      name: 'Weligama Bay Beach',
      category: 'Coast & Surf',
      proximity: 'In Weligama',
      description:
        'A sweeping sandy bay renowned across Sri Lanka for gentle beginner surf breaks, coastal cafés, and warm sunrise walks.',
    },
    {
      name: 'Midigama & Ahangama',
      category: 'Surf & Slow Dining',
      proximity: 'Short drive west',
      description:
        'Classic southern reef breaks, palm-lined coves, and a relaxed stretch of independent coffee spots along the coast road.',
    },
    {
      name: 'Mirissa',
      category: 'Ocean & Headlands',
      proximity: 'Short drive east',
      description:
        'Known for Coconut Tree Hill, sheltered swimming bays, sunset dining by the water, and seasonal marine excursions.',
    },
    {
      name: 'Galle Dutch Fort',
      category: 'UNESCO Heritage',
      proximity: 'Scenic coastal drive',
      description:
        'Historic ramparts, cobbled lanes, boutique galleries, and ocean-view walls make an effortless afternoon excursion.',
    },
  ] satisfies NearbyPlace[],

  gallery: [
    {
      id: 'gal-evening-hero',
      category: 'evenings',
      categoryLabel: 'Evening Ambience',
      title: 'Lantern-Lit Veranda & Upper Balcony',
      caption: 'Warm woven pendant lanterns and glowing teak balcony doors after sunset at Livi & Villi.',
      src: '/images/hotel/exterior-evening-veranda-hero.webp',
      alt: 'Evening lantern-lit facade and upper teak balcony at Livi & Villi Hotel, Weligama',
      width: 1280,
      height: 820,
      isPlaceholder: false,
    },
    {
      id: 'gal-daytime-facade',
      category: 'exterior',
      categoryLabel: 'Architecture & Garden',
      title: 'Timber Balcony & Tropical Facade',
      caption: 'Clean modern Sri Lankan concrete lines softened by warm teak woodwork, amber pendants, and bamboo.',
      src: '/images/hotel/exterior-daytime-balcony-facade.webp',
      alt: 'Daytime view of Livi & Villi Hotel upper balcony with warm wooden railings and bamboo',
      width: 1200,
      height: 900,
      isPlaceholder: false,
    },
    {
      id: 'gal-courtyard-garden',
      category: 'exterior',
      categoryLabel: 'Architecture & Garden',
      title: 'Garden Courtyard & Terrace Seating',
      caption: 'Gravel walkways, greenery, bamboo privacy screen, and shaded veranda seating.',
      src: '/images/hotel/garden-courtyard-pathway.webp',
      alt: 'Gravel garden pathway, bamboo privacy screen, and shaded veranda tables at Livi & Villi Hotel',
      width: 1200,
      height: 900,
      isPlaceholder: false,
    },
    {
      id: 'gal-evening-terrace',
      category: 'evenings',
      categoryLabel: 'Evening Ambience',
      title: 'Bamboo-Framed Evening Terrace',
      caption: 'Quiet evening glow beneath swaying bamboo and sheer veranda curtains.',
      src: '/images/hotel/evening-veranda-dining-terrace.webp',
      alt: 'Nighttime view of the warmly lit terrace and sheer curtains framed by tropical bamboo',
      width: 1200,
      height: 900,
      isPlaceholder: false,
    },
    {
      id: 'gal-tropical-foliage',
      category: 'exterior',
      categoryLabel: 'Architecture & Garden',
      title: 'Lush Southern-Coast Foliage',
      caption: 'Tropical leaves framing the upper-level balcony in bright morning light.',
      src: '/images/hotel/tropical-foliage-upper-balcony.webp',
      alt: 'Lush tropical foliage framing the wooden balcony of Livi & Villi Hotel in Weligama',
      width: 1200,
      height: 900,
      isPlaceholder: false,
    },
    {
      id: 'gal-room-1',
      category: 'rooms',
      categoryLabel: 'Guest Rooms',
      title: 'Guest Room One',
      caption: 'Interior room photography coming soon — message us on WhatsApp for quick current room photos.',
      src: '/images/hotel/room-1.webp',
      alt: 'Guest Room One placeholder — interior photography coming soon',
      width: 1200,
      height: 900,
      isPlaceholder: true,
    },
    {
      id: 'gal-room-2',
      category: 'rooms',
      categoryLabel: 'Guest Rooms',
      title: 'Guest Room Two',
      caption: 'Interior room photography coming soon — message us on WhatsApp for quick current room photos.',
      src: '/images/hotel/room-2.webp',
      alt: 'Guest Room Two placeholder — interior photography coming soon',
      width: 1200,
      height: 900,
      isPlaceholder: true,
    },
    {
      id: 'gal-room-3',
      category: 'rooms',
      categoryLabel: 'Guest Rooms',
      title: 'Guest Room Three',
      caption: 'Interior room photography coming soon — message us on WhatsApp for quick current room photos.',
      src: '/images/hotel/room-3.webp',
      alt: 'Guest Room Three placeholder — interior photography coming soon',
      width: 1200,
      height: 900,
      isPlaceholder: true,
    },
  ] satisfies GalleryItem[],

  faqs: [
    {
      question: 'How do I check room availability and book a stay?',
      answer:
        'Use the WhatsApp Booking Inquiry widget on our website or message us directly on WhatsApp at +94 77 146 6445 with your preferred dates and number of guests. You can also email hello@liviandvilli.com and our team will reply promptly with live availability and rates.',
    },
    {
      question: 'How many rooms does Livi & Villi Hotel have?',
      answer:
        'Livi & Villi Hotel is an intimate, family-run boutique property with three private guest rooms, keeping the atmosphere quiet and personal.',
    },
    {
      question: 'Where exactly is the hotel located in Weligama?',
      answer:
        'We are located at No. 155, New Galle Road, Paranakade, Weligama 81700, Sri Lanka — making arrival simple from Colombo, Galle, or Mirissa. You can open our exact pin directly via the Google Maps link on our Contact page.',
    },
    {
      question: 'Is Wi-Fi included during my stay?',
      answer: 'Yes, complimentary Wi-Fi is included for all guests.',
    },
    {
      question: 'Can I book all three rooms together for a small family or group?',
      answer:
        'Yes — subject to availability, booking all three rooms together is a wonderful way for a small family or close friends to enjoy the property privately. Message us on WhatsApp with your dates to inquire.',
    },
  ] satisfies FaqItem[],

  navigation: [
    { label: 'Home', href: '/' },
    { label: 'Rooms', href: '/rooms/' },
    { label: 'Experiences', href: '/experiences/' },
    { label: 'Gallery', href: '/gallery/' },
    { label: 'Contact', href: '/contact/' },
  ],
} as const;

export function buildWhatsAppUrl(message?: string): string {
  const defaultMsg =
    'Hello Livi & Villi Hotel, I would love to inquire about room availability in Weligama.';
  const text = encodeURIComponent(message?.trim() || defaultMsg);
  return `https://wa.me/${hotel.contact.whatsappNumber}?text=${text}`;
}
