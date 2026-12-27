# livi & villi hotel — architecture & engineering record

this document records why each technical, visual, and hospitality choice was made for `liviandvilli.com`, including both strengths and weaknesses.

---

## 1. core hospitality positioning
- **property:** livi & villi hotel — a family-run 3-room boutique stay at no. 155, new galle road, paranakade, weligama 81700, sri lanka.
- **guest promise:** quiet architectural calm, honest expectations, and clear value over quantity or marketing tricks.
- **strict honesty rule:** never invent amenities, awards, reviews, or room specs. hold back unfinished spaces (e.g. rooftop terrace) and blank social profiles (`@liviandvilli` until populated) so every claim matches reality.

---

## 2. tech stack & trade-offs

| layer | choice | strengths | weaknesses & mitigation |
| --- | --- | --- | --- |
| **markup** | plain html5 | zero build step; relative paths (`./css/...`, `./images/...`) work locally, on `github.io/liviandvilli.com/`, and on `liviandvilli.com` identically | shared header/footer live in 3 html files -> mitigated by keeping only 3 pages and running `scripts/verify.mjs` before every commit |
| **styling** | 4-file semantic css (`tokens`, `base`, `layout`, `components`) | zero framework lock-in; readable cascade; `@layer` + custom properties + fluid `clamp()` sizing | requires consistent naming discipline -> mitigated by documenting clear class prefixes in each css file |
| **behavior** | vanilla es modules + `// @ts-check` jsdoc | zero runtime dependencies; fast on sri lanka 4g; native `<dialog>` and `<details>` | raw `.js` lacks compile-time checking by default -> mitigated via `jsconfig.json` (`strict: true`, `checkJs: true`) and `npm run typecheck` |
| **fonts** | self-hosted `source serif 4` + `source sans 3` (`.woff2`) | calm, human-familiar editorial pairing without ai-template clichés; zero google fonts tracking; consistent across all os/devices | adds ~80 kb of static font files -> mitigated by shipping only needed latin weights with `font-display: swap` |
| **hosting** | github pages (now) -> cloudflare pages (future) | free, simple, zero extra accounts while building | github pages cannot set custom http response headers -> mitigated via strict meta csp/referrer hygiene now and a portable root layout ready for cloudflare `_headers` later |

---

## 3. architectural color system (70 / 20 / 10 + punctuation)
colors represent physical materials and coastal light rather than decorative blocks:

- **warm ivory (`#F2E9E4`, ~70%):** lime-plaster daylight canvas (`#FFFFFF` used sparingly for subtle paper elevation).
- **deep plum (`#3E2A36`, ~20%):** evening veranda shadow, arrival hero scrim, one deep destination band, primary display ink, and footer.
- **plum-taupe (`#5E4B4F`, ~10%):** body copy and thin `1px` architectural hairlines that divide spaces without boxy cards.
- **dusty cerulean (`#7FA8D6`, ~2%):** coastal horizon micro-labels and accessible keyboard focus outlines.
- **coral-crimson (`#D84F57`, ~2%):** understated active page markers, primary reservation accents, and validation feedback.

---

## 4. site structure (3 focused pages)
1. `index.html` — sanctuary overview: full-viewport evening arrival hero, family-run 3-room story + interior staircase landing, three-room summary, real architecture & garden spaces, weligama & getting here summary, direct concierge invitation.
2. `rooms.html` — dedicated three-room breakdown (`room 01`, `room 02`, `room 03`), private 3-room full-house inquiry, and factual "every stay includes" checklist.
3. `weligama.html` — curated licensed down south destination guide, concrete arrival logistics (colombo bia airport via southern expressway, weligama train station, gate `#155`, google maps), honest guest faqs (`FAQPage` schema), and direct contact (`#contact`).
4. supporting root files: `404.html`, `CNAME`, `robots.txt`, `sitemap.xml`, `llms.txt` (concise plain-text factual reference for ai travel assistants).

---

## 5. security-by-default rules
- **public repo hygiene:** never commit secrets, api tokens, `.env` files, or private guest data.
- **privacy-by-default:** zero third-party analytics, zero ad trackers, zero external font cdns, zero third-party chat widgets — which also eliminates intrusive cookie banners.
- **safe dom & links:** never inject unescaped user input via `innerHTML`; validate dates and text client-side before building `https://wa.me/` or `mailto:` links; all external links use `rel="noopener noreferrer"`; apply strict `<meta http-equiv="Content-Security-Policy">` and `referrer` meta policies.
- **photo privacy:** avoid exposing identifiable vehicle license plates or private guest faces in published property photography.
