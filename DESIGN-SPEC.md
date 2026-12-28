# Website Redesign Handoff

## Product intent

A Persian, right-to-left website for prospective child/family and adult mental-health clients. The site should reduce uncertainty before contact: explain the first step, practical conditions, and what is not known yet without pressure, diagnosis-by-website, or promises of results.

## Information architecture

- `index.html` — shared introduction, two audience entry points, process, practical details, FAQ, booking-message flow, and crisis guidance.
- `for-children.html` — parent/caregiver path; observations are framed as conversation topics, not diagnostic signs.
- `for-adults.html` — adult path; emphasizes that a person need not have a complete explanation before starting.
- `resources.html` — a non-diagnostic sleep observation checklist and short preparation prompts.
- `referrals.html` — safe first-contact guidance for colleagues; explicitly not a secure case-transfer or referral-management system.

A shared header links to the home page’s pathway, process, about, resources, colleague, and contact sections; the footer repeats the site routes and each contact channel with a distinct accessible SVG icon. Primary booking actions return to the four-question form on the home page.

## Main user journeys

1. **Parent or caregiver:** home page → “برای فرزندم نگرانم” → read what can be discussed and what to expect → optionally use the sleep checklist → prepare a short request through the booking form → choose a contact channel and personally send the message.
2. **Adult seeking support:** home page → “برای خودم آماده‌ام” → read the low-pressure introduction and practical details → request the free 15-minute introductory conversation → decide independently whether to continue after questions are answered.
3. **Referring colleague:** colleague page → read consent and privacy boundaries → call or send a minimal WhatsApp coordination message → clarify fit and practical details before any full booking.

## Hero wireframe (home, desktop)

```text
┌─────────────────────────────────────────────────────────────────────┐
│ نام و هویت   مسیرها / روند / درباره / منابع / همکاران   تم / تماس │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  نگرانی کودک یا حال خودتان؟        تصویر اختصاصی دو صندلیِ روبه‌رو │
│  تیتر روشن و بدون وعده                                               │
│  توضیح: گفت‌وگوی اولیه‌ی ۱۵ دقیقه‌ای و رایگان                        │
│  [رزرو گفت‌وگو] [آشنایی با رویکرد]                                   │
│  مجوز/اطلاعات معتبر و شکل ارائه‌ی جلسه                               │
│                                                                     │
├─────────────────────────────────────────────────────────────────────┤
│ مسیر کودک و خانواده                     مسیر بزرگسال                │
│ هزینه/بیمه                 شکل و زمان جلسه                 پذیرش     │
└─────────────────────────────────────────────────────────────────────┘
```

On small screens, content stacks in reading order. Persian copy is right-aligned through RTL and logical CSS properties; controls and short labels remain start-aligned rather than justified.

## Design tokens

### Color

| Token | Value | Use |
|---|---|---|
| Paper | `#FFFDF6` | Main page surface (sunlit warm white) |
| Surface | `#FFFFFF` | Cards, forms, floating nav pill |
| Raised tint | `#F6F2FF` | Alternating raised sections (soft lilac) |
| Ink | `#211C4A` | Main text (indigo ink) |
| Soft ink | `#56517A` | Supporting text |
| Violet | `#6A4CFF` / deep `#4B31E0` / soft `#EFEAFF` | Primary actions, links, selection |
| Sun | `#FFD23F` / soft `#FFF5CC` / ink `#745200` | Highlight, ribbon, crisis strip |
| Coral | `#FF7A59` / soft `#FFE9E0` / ink `#A9381B` | Child route, alerts, category accent |
| Mint | `#4FE0BE` / soft `#DDFAF2` / ink `#0A6B59` | Adult route, results, category accent |
| Sky | `#7DD3FC` / soft `#E1F4FF` / ink `#0C5F88` | Category accent, illustrations |

Additional semantic tokens in `styles.css`: line `#E7E0F6` / strong `#CEC3EF`; focus `#6A4CFF`; error `#B3263C`; success `#0A6B59`; a sunny warning surface for crisis information. The site ships a single bright light theme (no dark palette and no theme toggle); `<meta name="theme-color">` is `#FFFDF6`.

### Typography and spacing

- Self-hosted variable Vazirmatn, weights 100–900; system fallback Tahoma/sans-serif. License: `assets/fonts/OFL.txt` (SIL Open Font License).
- Body base: 16px, line-height 1.7. Supporting text stays readable; headings use a restrained responsive scale with balanced wrapping.
- Main content maximum width: 1160px. Default mobile gutter: 16px, increasing to 20px at tablet and 20px at wide layouts.
- Spacing is based on a 4px rhythm; section padding scales fluidly from roughly 72px to 116px on larger screens and reduces on mobile.
- Shape is used sparingly: round controls and cards communicate approachable interaction; the custom SVG of two facing chairs and the practitioner’s own portrait make the visual identity specific to the practice. The portrait is shown in the about section, while the hero keeps the custom illustration. Contact channels use clear, lightweight SVG pictograms. No stock or AI-generated photography.

## Section intent and primary action

| Area | User question answered | Main action |
|---|---|---|
| Home hero | “Can I start without knowing exactly what to say?” | Reserve a free 15-minute conversation |
| Two pathways | “Is this for my child/family or for me?” | Choose a dedicated route |
| Process | “What happens after I contact you?” | Review the steps, then request a conversation |
| Practical details | “What about fee, insurance, mode, timing, cancellation?” | Ask before confirming a full booking |
| FAQ and crisis strip | “What if I am unsure or need urgent help?” | Read an answer or contact emergency services |
| Child route | “How do I talk about a concern without labeling my child?” | Start with an observation and ask about fit |
| Adult route | “Do I need a complete explanation first?” | Begin with one short sentence |
| Resources | “Can I reflect before contacting someone?” | Use a local, non-scoring observation prompt |
| Referrals | “How can I introduce a case safely?” | Call or coordinate with minimal information |
| Booking form | “How do I request the introductory conversation?” | Prepare a message; visitor chooses and sends it |

## Motion

| Element | Behavior | Reduced-motion behavior |
|---|---|---|
| Hero entrance | One orchestrated 0.72s rise for copy and stage, with 80ms stagger | Content is immediately visible |
| Section reveal | One-time 18px rise as sections enter the viewport, 70ms stagger among siblings | Content is immediately visible |
| Ribbon | Slow continuous marquee of words between hero and content; pauses on hover | Static band, no movement |
| Floating orbs | Two soft radial color halos sit behind the illustration card (sun top-right, mint bottom-left); they do not move | Same |
| Header | Floating glass pill gains a deeper shadow after 12px of scroll; reading-progress bar fills | Shadow and bar update without transitions |
| Mobile menu | State change with a short icon transition; closes on Escape or link selection | Transition is removed |
| Hover/press | Small lift with hard-shadow growth; buttons press down 2px | Transition is removed |
| Autoplay | Only the decorative ribbon; no auto-advancing content | Ribbon stops |

The stylesheet honors `prefers-reduced-motion`; there is no parallax and no auto-advancing content.

## Booking flow and states

The four questions are: (1) first name, (2) who the conversation is for, (3) optional one-sentence topic, and (4) preferred contact channel plus that person's number/handle. No clinical history or sensitive details should be entered.

- **Initial:** concise privacy notice; no account or backend.
- **Invalid:** native required-field validation plus inline Persian messages and focus on the invalid control.
- **Preparing:** short in-browser preparation state; entered data is not posted to this website.
- **Ready:** a channel-specific link and a copy option appear. The visitor must choose the link and personally send the message.
- **Edited after preparation:** prepared action clears so changed fields cannot silently leave a stale message.
- **Failure/copy unavailable:** clear status text and direct phone contact remain available.

The form currently offers WhatsApp, phone, Instagram DM, and Telegram. A Balle profile was not supplied and the provisional URL returned 404, so it has been removed rather than presented as a verified contact route. Review the handling and wording of any contact channels before adding another one.

## Accessibility and privacy

- Persian language and `dir="rtl"`; semantic landmarks, one page-level `h1`, a skip link, native `details` disclosures, visible keyboard focus, explicit form labels, grouped radio and checkbox controls, and live status announcements.
- Minimum 44–48px interaction targets in the main controls; focus is not conveyed by color alone. Check final contrast against WCAG 2.2 AA, especially the soft-ink text, accent buttons and the deep ink variants of the bright category colors.
- No autoplay, audio, stock/AI photo, third-party tracker, form backend, or analytics collector. The booking text is generated in the visitor’s browser. The user should not enter sensitive personal or clinical information into a public contact message.
- Crisis copy distinguishes the site from emergency care and lists 115 / 123 for immediate danger in Iran. Keep that copy accurate if the service area changes.

## SEO and performance

- Each route has a Persian title, concise description, canonical URL, viewport/theme metadata, and self-hosted font preload. The home page retains its ProfessionalService and FAQ structured data; avoid adding qualifications, addresses, availability, fee amounts, or insurance promises that have not been confirmed.
- Internal navigation uses real static `.html` routes suitable for GitHub Pages. Keep links and canonical paths aligned with the current project URL if the repository or host changes.
- Static, dependency-free pages keep the interaction surface small. Images have intrinsic dimensions; the about portrait uses a web-friendly JPEG and is lazy-loaded. The decorative route illustrations are inline SVG; the variable font is locally hosted with `font-display: swap`.
- **INP monitoring:** no telemetry endpoint or analytics provider has been approved, so no interaction data is transmitted. Review field INP in Google Search Console’s Core Web Vitals report / PageSpeed Insights after enough real traffic exists. For pre-release checks, use Chrome DevTools Performance on a representative mobile device and exercise the menu, checklist, screening tools, and booking flow; investigate long event handlers before adding a collector. If a collector is later approved, document consent, retention, and data minimization first.

## Initial content plan (8 items)

1. Parent guide: observing a change in a child without turning it into a label.
2. Parent guide: preparing for a first conversation about sleep and daily routines.
3. Parent guide: how to open a low-pressure conversation with a child.
4. Adult guide: a short prompt for naming what has felt heavy lately.
5. Adult guide: what to expect from an initial consultation and which practical questions to ask.
6. Shared guide: choosing online or in-person sessions and preparing a private setting.
7. Shared guide: fees, insurance questions, rescheduling, and what to clarify before confirming.
8. Colleague guide: consent, minimum necessary information, and safe referral communication.

Publish new clinical content only after review by the practitioner; keep it educational, non-diagnostic, and clear about when professional or emergency support is appropriate.

## Design system and review gates

`design.md` is the source of truth for the visual direction, the recorded taste decisions, the review gates and the component conventions. In short:

- Tokens live in `:root` in `styles.css` (colour, a 4px spacing scale, radii, motion durations and easings) and the dark theme re-declares them by name only; components carry no raw colour.
- A section heading no longer carries an eyebrow above it; the eyebrow is kept for each page's hero alone, which is the one place it orients the reader.
- The brightest element on the site is the isometric "ten pillars" figure on `screening.html` (`assets/js/figure.js`): plates that hide what sits behind them, hairline strokes, one pillar per screening tool rising under the pointer, a single shared animation frame loop, `prefers-reduced-motion` honoured and a `role="img"` label.
- Share previews use Open Graph and Twitter tags built from each page's title, description and canonical URL; `robots.txt`, `sitemap.xml`, `favicon.png`, `apple-touch-icon.png` and `404.html` complete the site for public use.
