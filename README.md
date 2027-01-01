# livi & villi hotel (`liviandvilli.com`)

official static website for **livi & villi hotel** — a small, family-run hotel directly across new galle road from the beach at no. 155, new galle road, paranakade, weligama 81700, sri lanka.

built with **plain html5, 4-file `@layer` semantic css, and strictly checked vanilla javascript** (`// @ts-check`). zero frontend frameworks, zero external font/tracker cdns, zero embedded third-party map iframes.

## project layout

```text
.
├── index.html               # split hero, availability bar, inclusions, 2-room card, 5-photo bento, getting here & faq
├── accommodation/           # two private guest rooms, inclusions, and shared spaces
├── gallery/                 # all 10 sharp exterior/garden/shared-space photos + zero-caption lightbox
├── weligama/                # gate #155 arrival guide + licensed south coast destination photos
├── contact/                 # direct whatsapp/phone/email channels, message builder & faqs
├── terms/                   # plain-english stay terms
├── privacy/                 # zero-tracker privacy notice
├── 404.html                 # branded fallback page
├── css/                     # 4-file semantic css (tokens, base, layout, components)
├── js/                      # vanilla es modules checked via jsconfig.json
├── fonts/                   # self-hosted source sans 3 & source serif 4 (.woff2)
├── images/
│   ├── brand/               # web-optimized logo mark, wordmarks & 1200x630 og preview
│   ├── hotel/               # real livi & villi property photographs
│   └── destination/         # licensed down south sri lanka photos (/weligama/ only)
├── docs/                    # design ground rules, architecture notes & media license log
├── scripts/                 # zero-dependency verification & media helpers
├── CNAME                    # liviandvilli.com
├── robots.txt
├── sitemap.xml
└── llms.txt                 # plain-text factual summary for ai assistants
```

## local verification

before committing changes, run:

```bash
npm.cmd run typecheck   # runs tsc --noEmit against js/**/*.js via jsconfig.json
npm.cmd run verify      # checks relative links, images, json-ld, csp hygiene, and link security
```

## security note
this is a public repository. never commit `.env` files, api tokens, passwords, or private guest data.
