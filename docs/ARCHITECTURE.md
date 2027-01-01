# livi & villi hotel — architecture & design ground rules

this document records why each technical, visual, and hospitality choice was made for `liviandvilli.com`.

---

## 1. core hospitality positioning (season 1)
- **property:** livi & villi hotel — a small, family-run hotel directly across new galle road from the beach at no. 155, new galle road, paranakade, weligama 81700, sri lanka (gps `5.9715793, 80.4264067`).
- **offering:** 2 private guest rooms (owners and on-site housekeeper live at the property — never advertise 3 rooms or full-house buyouts), balcony option and a/c available, breakfast included in the nightly rate, fiber wi-fi across the house, space inside gate `#155` for surfboards and scooter parking, shared ground-floor garden veranda and upstairs seating area.
- **direct booking only:** whatsapp business & phone (`+94 77 146 6445`) and email (`liviandvillihotel@gmail.com`). plain pre-filled messages with zero inquiry reference number generator.
- **strict honesty rule:** never invent amenities, room names, rates, reviews, or unfinished offerings. current interior bedroom photos are shared directly via whatsapp until photography is updated.

---

## 2. design ground rules (zero decorative pops)
inspired by the calm restraint of `bayfront.lk` and `planbsrilanka.com`:

| token | role | strict rule |
| --- | --- | --- |
| `--color-paper` (`#FFFFFF`) | ~65% primary canvas | page background, sticky `64px` header, availability bar, room card, circular icon badges, gallery pill, mobile drawer, mobile bottom bar, inquiry dialog |
| `--color-ivory` (`#F2E9E4`) | ~25% soft surface | alternating inclusions band, active nav pill, `.btn--soft` pills, message preview box, contained `24px`-radius footer card |
| `--color-plum` (`#3E2A36`) | ~10% brand ink | headings, brand wordmark, primary `.btn` solid pills (`#FFFFFF` text), monochrome `1.5px` svg icons, navigation progress bar |
| `--color-taupe` (`#5E4B4F`) | neutral body & lines | body copy, muted sentence-case `.section-kicker` labels, captions, `1px` hairlines (`rgba(62,42,54,0.12)`) |
| `--color-cerulean` (`#7FA8D6`) | 0% decorative | `:focus-visible` keyboard outline only |
| `--color-crimson` (`#D84F57`) | 0% decorative | `.field-error` form validation text only |

- **sentence case everywhere:** zero `text-transform: uppercase` labels, tracked eyebrows, or shouty caps buttons.
- **typography:** self-hosted `source sans 3` for all headings, body, nav, and pill ui; self-hosted `source serif 4` reserved strictly for the `Livi & Villi` brand wordmark and subtle footer watermark.
- **phone-photo discipline:** real `1200×900` and `960×1200` phone photos stay matted inside rounded (`16px`) containers at modest widths (no full-bleed stretching).

---

## 3. tech stack & trade-offs

| layer | choice | strengths | weaknesses & mitigation |
| --- | --- | --- | --- |
| **markup** | plain html5, folder-based clean urls (`/`, `/accommodation/`, `/gallery/`, `/weligama/`, `/contact/`, `/terms/`, `/privacy/`, `404.html`) | zero build step; relative paths work locally and on github pages | shared chrome lives in html files -> mitigated by running `npm run verify` before committing |
| **styling** | 4-file `@layer` semantic css (`tokens`, `base`, `layout`, `components`) | zero framework lock-in; readable cascade; fluid `clamp()` sizing | requires naming discipline -> enforced by documented ground rules |
| **behavior** | vanilla es modules + `// @ts-check` jsdoc | zero runtime dependencies; native `<dialog>` and `<details>`; fast on sri lanka 4g | mitigated via `jsconfig.json` (`strict: true`, `checkJs: true`) and `npm run typecheck` |
| **privacy** | zero third-party embeds, fonts, or trackers | no cookie banner; zero google maps iframe payload on load | location links open google maps cleanly in a new tab |
| **hosting** | github pages (`CNAME` + `.github/workflows/deploy.yml`) | simple, free, zero extra infrastructure | strict `<meta http-equiv="Content-Security-Policy">` enforces self-hosted assets only |

---

## 4. site structure
- `/` — split hero + direct whatsapp availability bar, alternating `#F2E9E4` inclusions list, rounded 2-room card with plain-prose room-photo note, 5-photo rounded bento gallery, `getting here` + `good to know` faq, contained rounded footer card.
- `/accommodation/` — honest 2-room overview, inclusions list, and shared spaces pair.
- `/gallery/` — all 10 sharp exterior/garden/shared-space photos rendered immediately with a full-screen `<dialog>` lightbox.
- `/weligama/` — gate `#155` arrival guide and licensed south-coast triptych (`images/destination/`).
- `/contact/` — direct phone/whatsapp/email links, simple message builder (with 2-guests-per-room guard), and `FAQPage` schema.
- `/terms/`, `/privacy/`, `404.html` — plain-english legal notices and branded fallback.
- modular single-tier `64px` header naturally keeps room to add a future page link later without layout rework.
