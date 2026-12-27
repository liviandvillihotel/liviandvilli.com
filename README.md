# livi & villi hotel (`liviandvilli.com`)

official static website for **livi & villi hotel** — a family-run three-room boutique stay at no. 155, new galle road, paranakade, weligama 81700, sri lanka.

built with **plain html5, 4-file semantic css, and strictly checked vanilla javascript** (`// @ts-check`). zero frontend frameworks, zero bundlers, zero tracking cookies.

## project layout

```text
.
├── index.html               # main sanctuary overview (100% real hotel photos)
├── rooms.html               # all three rooms (room 01 open, rooms 02–03 opening soon)
├── weligama.html            # down south destination guide, arrival logistics, faqs & contact
├── 404.html                 # branded fallback page
├── css/                     # 4-file semantic css (tokens, base, layout, components)
├── js/                      # vanilla es modules checked via jsconfig.json
├── fonts/                   # self-hosted source serif 4 & source sans 3 (.woff2)
├── images/
│   ├── brand/               # web-optimized logos & 1200x630 og preview
│   ├── hotel/               # real livi & villi property photos + bedroom placeholders
│   └── destination/         # licensed down south sri lanka photos (weligama.html only)
├── docs/                    # architecture notes & media license log
├── scripts/                 # zero-framework verification & media helpers
├── CNAME                    # liviandvilli.com
├── robots.txt
├── sitemap.xml
└── llms.txt                 # plain-text factual summary for ai assistants
```

## local verification (optional dev tools)

open `index.html` directly or serve the root folder with any static server. before committing changes, run:

```bash
npm run typecheck   # runs tsc --noEmit against js/**/*.js via jsconfig.json
npm run verify      # checks relative links, images, json-ld, and link security
```

## security note
this is a public repository. never commit `.env` files, api tokens, passwords, or private guest data.
