// @ts-check
// strongly typed hotel facts and simple direct whatsapp/email inquiry helpers (zero runtime dependencies)
// never store passwords, private api keys, or personal guest data in this public file

/**
 * @typedef {'available' | 'opening-soon'} RoomStatus
 */

/**
 * @typedef {Object} RoomSpec
 * @property {string} id
 * @property {string} numberLabel
 * @property {string} name
 * @property {RoomStatus} status
 * @property {string} statusLabel
 * @property {string} summary
 * @property {string} image
 * @property {string} alt
 */

/**
 * @typedef {Object} InquiryInput
 * @property {string} checkIn - iso yyyy-mm-dd
 * @property {string} checkOut - iso yyyy-mm-dd
 * @property {string} guests
 * @property {string} room
 * @property {string} [note]
 */

/**
 * @typedef {Object} DateValidationResult
 * @property {boolean} ok
 * @property {number} nights
 * @property {string} [error]
 */

export const HOTEL = Object.freeze({
  name: 'Livi & Villi Hotel',
  shortName: 'Livi & Villi',
  domain: 'https://liviandvilli.com',
  address: Object.freeze({
    street: 'No. 155, New Galle Road, Paranakade',
    city: 'Weligama',
    postalCode: '81700',
    country: 'Sri Lanka',
    full: 'No. 155, New Galle Road, Paranakade, Weligama 81700, Sri Lanka',
    mapsUrl: 'https://share.google/J7ELqzGr9UfQJQBAV',
  }),
  contact: Object.freeze({
    phoneDisplay: '+94 77 146 6445',
    phoneHref: 'tel:+94771466445',
    whatsappDigits: '94771466445',
    email: 'hello@liviandvilli.com',
    // keep empty until at least 4-6 real posts are live on @liviandvilli
    instagramUrl: '',
    facebookUrl: '',
  }),
  /** @type {readonly RoomSpec[]} */
  rooms: Object.freeze([
    Object.freeze({
      id: 'private-rooms',
      numberLabel: 'Rooms',
      name: 'Private Guest Rooms',
      status: 'available',
      statusLabel: 'Direct Inquiry',
      summary:
        'Three quiet private rooms arranged along our sunlit upstairs corridor, opening toward warm teak balconies and garden greenery.',
      image: './images/hotel/daytime-balcony-facade.webp',
      alt: 'Daytime facade of Livi & Villi Hotel showing warm teak balcony railing',
    }),
    Object.freeze({
      id: 'full-house',
      numberLabel: 'House',
      name: 'Full-House Stays',
      status: 'available',
      statusLabel: 'Direct Inquiry',
      summary:
        'Reserve all three rooms together for private family or small-group use of the upstairs landing, teak balconies, and garden veranda.',
      image: './images/hotel/evening-veranda-hero.webp',
      alt: 'Evening lantern glow across the veranda and upper teak balcony of Livi & Villi Hotel',
    }),
  ]),
});

/**
 * strips control characters and clamps user-entered text before building external links
 * @param {string | undefined | null} raw
 * @param {number} [maxLength=280]
 * @returns {string}
 */
export function sanitizeText(raw, maxLength = 280) {
  if (!raw) return '';
  return String(raw)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * formats a Date into local iso yyyy-mm-dd
 * @param {Date} date
 * @returns {string}
 */
export function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * adds a positive or negative number of calendar days to an iso yyyy-mm-dd string
 * @param {string} isoDate
 * @param {number} days
 * @returns {string}
 */
export function addDays(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toIsoDate(dt);
}

/**
 * parses yyyy-mm-dd into human-readable hospitality date (e.g. 29 Dec 2026)
 * @param {string} isoDate
 * @returns {string}
 */
export function formatDisplayDate(isoDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return 'Flexible';
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * validates check-in and check-out iso dates and computes total nights
 * @param {string} checkIn
 * @param {string} checkOut
 * @returns {DateValidationResult}
 */
export function validateStayDates(checkIn, checkOut) {
  const isoPattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!isoPattern.test(checkIn) || !isoPattern.test(checkOut)) {
    return { ok: false, nights: 0, error: 'Please choose both check-in and check-out dates.' };
  }

  const [y1, m1, d1] = checkIn.split('-').map(Number);
  const [y2, m2, d2] = checkOut.split('-').map(Number);
  const start = Date.UTC(y1, m1 - 1, d1);
  const end = Date.UTC(y2, m2 - 1, d2);
  const nights = Math.round((end - start) / 86_400_000);

  if (nights < 1) {
    return { ok: false, nights: 0, error: 'Check-out must be at least one night after check-in.' };
  }

  if (nights > 90) {
    return { ok: false, nights, error: 'For stays longer than 90 nights, please message us directly.' };
  }

  return { ok: true, nights };
}

/**
 * composes the direct hospitality inquiry text shared across whatsapp and email
 * @param {InquiryInput} input
 * @returns {{ body: string, subject: string }}
 */
export function buildInquiryMessage(input) {
  const room = sanitizeText(input.room, 80) || 'Any Available Room';
  const guests = sanitizeText(input.guests, 40) || '2 Guests';
  const note = sanitizeText(input.note, 280);
  const check = validateStayDates(input.checkIn, input.checkOut);
  const nightsLabel = check.ok ? ` (${check.nights} ${check.nights === 1 ? 'night' : 'nights'})` : '';

  const lines = [
    `Hello ${HOTEL.name},`,
    '',
    `• Room: ${room}`,
    `• Check-in: ${formatDisplayDate(input.checkIn)}`,
    `• Check-out: ${formatDisplayDate(input.checkOut)}${nightsLabel}`,
    `• Guests: ${guests}`,
  ];

  if (note) {
    lines.push(`• Note: ${note}`);
  }

  lines.push('', 'Could you please confirm availability and rates? Thank you.');

  return {
    subject: `Stay Inquiry — ${HOTEL.name}`,
    body: lines.join('\n'),
  };
}

/**
 * returns a safe https://wa.me/ url pre-filled with a direct stay inquiry
 * @param {InquiryInput} input
 * @returns {string}
 */
export function buildWhatsAppInquiryUrl(input) {
  const { body } = buildInquiryMessage(input);
  return `https://wa.me/${HOTEL.contact.whatsappDigits}?text=${encodeURIComponent(body)}`;
}

/**
 * returns a safe mailto: url pre-filled with the exact same direct stay inquiry
 * @param {InquiryInput} input
 * @returns {string}
 */
export function buildMailtoInquiryUrl(input) {
  const { subject, body } = buildInquiryMessage(input);
  return `mailto:${HOTEL.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
