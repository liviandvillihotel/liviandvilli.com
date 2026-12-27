# Livi & Villi Hotel (`liviandvilli.com`)

Official static production website for **Livi & Villi Hotel** — an intimate, family-run three-room boutique stay at **No. 155, New Galle Road, Paranakade, Weligama 81700, Sri Lanka**.

Built with **Astro 5 + Tailwind CSS v4** and deployed for free via **GitHub Pages** from this public repository.

---

## Quick Edit Guide (For Hotel Owner & Maintainers)

### 1. Update Hotel Details, Rooms, Amenities, Contact or OTA Links
Everything lives in a single typed file: **`src/data/hotel.ts`**.
- **Rooms (3 rooms):** Edit `hotel.rooms` to update room names, bed setups, occupancy, room size, highlights, and seasonal rates.
- **Amenities:** Add confirmed amenities (e.g., A/C, breakfast, parking, airport transfer) inside `hotel.amenities`.
- **Instagram / Facebook:** Paste your full profile URLs into `hotel.contact.social.instagramUrl` or `facebookUrl`.
- **Booking.com / Airbnb / Agoda:** Add objects to `hotel.otaChannels` when you go live on external platforms.
- **In-Page Email Submissions (Optional):** Create a free public access key at [web3forms.com](https://web3forms.com/) linked to `hello@liviandvilli.com` and paste it into `hotel.inquiryForm.web3formsAccessKey`. (When left blank, the form validates and composes a clean pre-addressed email + WhatsApp fallback.)

### 2. Swap Placeholder Photos for Real Hotel Photos
Simply replace the files in `public/images/hotel/` keeping the same filenames (or update the paths in `src/data/hotel.ts`), ideally exported as WebP (`~1200–1600px` wide):
- `hero.webp` (`1600×1000` landscape)
- `story.webp` (`1000×1200` portrait)
- `room-1.webp`, `room-2.webp`, `room-3.webp` (`1200×900` landscape)
- `weligama-coast.webp`, `sanctuary-detail.webp`, `gallery-coast.webp` (`1200×900` landscape)

Then set `isPlaceholder: false` on the updated entries in `src/data/hotel.ts`.

---

## Local Development

```bash
npm install
npm run dev          # Local dev server
npm run optimize:assets  # Regenerate web-optimized logos, favicons & OG image
npm run check        # Type-check Astro & TypeScript
npm run build        # Production static build -> dist/
npm run preview      # Preview production build locally
```

## Public Repository Security
This is a **public** repository. Never commit `.env` files, passwords, private API tokens, or guest personal data.
