# Website Redesign Handoff

## Product intent

A Persian, right-to-left website for prospective child/family and adult mental-health clients. The site should reduce uncertainty before contact: explain the first step, practical conditions, and what is not known yet without pressure, diagnosis-by-website, or promises of results.

## Information architecture

- `index.html` — shared introduction, child/adult pathways, services, process, brief practitioner introduction, practical details, psychological-test cards, existing resource teasers, FAQ, booking-message flow, and crisis guidance.
- `for-children.html` — parent/caregiver path; observations are framed as conversation topics, not diagnostic signs.
- `for-adults.html` — adult path; emphasizes that a person need not have a complete explanation before starting.
- `screening.html` — a searchable directory of expandable reference cards grouped by child/adolescent, parents/family, and adults. Each card lists age, respondent, duration, administration, scoring, sources, and limitations; questionnaires remain non-interactive unless both validated Persian wording and online-use permission are established.
- `assessment.html` — a consent-first staged flow for group/tool selection, age-band eligibility, adult consent or guardian approval plus age-appropriate assent, sequential questions, progress, scoring, an assessment ID with a time-limited secure report link, optional separate-consent email delivery of the non-diagnostic report, resume-code recovery and deletion. It accepts no answers while all instruments are disabled.
- `report.html` and `report.js` — a private, noindex report page reached only through the time-limited link (`report.html?id=…#k=…`); it shows a plain-language, non-diagnostic summary without raw answers.
- `protocol.html` and `protocol.js` — a private, noindex, time-limited page (`protocol.html#k=…`) showing only the clinician-approved CBT protocol version: document header with instrument name and approval date, assessment summary, short- and long-term goals, techniques, age-appropriate homework, parent training, progress indicators, review timing, link-validity note and print button. Internal notes, raw answers and draft/rejected versions are never shown; each view is logged and expiry or case deletion revokes access.
- `assessment-admin.html` and `assessment-admin.js` — a separate, noindex staff dashboard, distinct from the content-management `admin.html`. The Edge Function validates each bearer token and role: intake staff manage bookings only, clinicians review cases, write specialist notes, build/edit/approve/reject and print structured CBT protocol drafts, create or revoke time-limited client share links, track session-by-session goal progress (0–10 self-report, homework status and short note) with a simple trend chart, and see upcoming or overdue approved-protocol reviews with a directly linked case and optional clinical-content-free email reminder once email delivery is configured; administrators manage cases, instruments, retention, staff and audit logs. Clinicians and administrators manage the CBT template library (homework and parent-training text by target group), and existing protocol content is unaffected by later template edits or deactivation. A protocol draft is generated only from a completed versioned result plus clinician-supplied clinical information and selected goals; insufficient data stops generation explicitly, no automatic diagnosis is produced, and no version reaches the client before clinician approval. Public pages and the participant report never expose raw case responses or protocol drafts.
- `resources.html` — a non-diagnostic sleep observation checklist and short preparation prompts.
- `referrals.html` — safe first-contact guidance for colleagues; explicitly not a secure case-transfer or referral-management system.

The shared header and footer link to the existing routes and home-page sections. The assessment route is named «آزمون‌های روان‌شناختی» in navigation, footer, buttons, and SEO metadata; clinically accurate references to screening remain in explanatory copy. Primary booking actions return to the four-question form on the home page.

## Main user journeys

1. **Parent or caregiver:** home page → “برای فرزندم نگرانم” → read what can be discussed and what to expect → optionally use the sleep checklist → prepare a short request through the booking form → choose a contact channel and personally send the message.
2. **Adult seeking support:** home page → “برای خودم آماده‌ام” → read the low-pressure introduction and practical details → request the free 15-minute introductory conversation → decide independently whether to continue after questions are answered.
3. **Referring colleague:** colleague page → read consent and privacy boundaries → call or send a minimal WhatsApp coordination message → clarify fit and practical details before any full booking.
4. **Assessment participant:** screening directory → choose group and an enabled tool → provide only an age band and respondent role → review the consent terms → for a minor, confirm parent/legal-guardian permission and age-appropriate assent → answer one question at a time → receive a non-diagnostic score, a one-time resume code, an assessment ID and a time-limited secure report link. The participant may separately consent to email the plain-language, non-diagnostic report to their own address; email delivery is reported active only after sender verification, provider configuration and an end-to-end test. Participants can delete the stored session using the code; if no instrument is approved, no participant details or answers are submitted.

## Hero wireframe (home, desktop)

```text
┌─────────────────────────────────────────────────────────────────────┐
│ هویت     مسیرها / روند / آشنایی / آزمون‌ها / منابع / همکاران / تماس  │
├─────────────────────────────────────────────────────────────────────┤
│ شناخت بهتر کودک، خانواده و خودمان؛ آغاز مسیری آگاهانه‌تر             │
│ ارزیابی روان‌شناختی، مشاوره و خدمات تخصصی برای شناخت چالش‌ها         │
│ [رزرو گفت‌وگوی رایگان] [انتخاب مسیر مناسب]       تصویر دو صندلی      │
│ اطلاعات واقعی: پذیرش جدید، شکل جلسه و شماره نظام موجود               │
├─────────────────────────────────────────────────────────────────────┤
│ مسیر کودک و خانواده                     مسیر بزرگسال                │
│ هزینه/بیمه                 شکل و زمان جلسه                 پذیرش     │
└─────────────────────────────────────────────────────────────────────┘
```

The homepage continues with service cards, a brief introduction, process and practical details, two psychological-test cards with a non-diagnostic context note, existing educational-resource teasers, FAQ, and the current reservation flow. On small screens, content stacks in reading order. Persian copy uses RTL and logical CSS properties; controls and short labels remain start-aligned rather than justified.

## Design tokens

### Color

| Token | Value | Use |
|---|---|---|
| Paper `--paper` | `#F7F6F0` | Warm-white page surface |
| Surface `--surface` | `#FFFDF8` | Cards, forms, and navigation |
| Raised tint `--surface-tint` | `#EFF1E9` | Quiet sage-tinted sections |
| Ink `--ink` / soft ink `--ink-soft` | `#293A32` / `#596A60` | Primary and supporting text |
| Primary (`--violet` aliases) | `#58745F` / deep `#3F5B49` / soft `#E5ECE4` | Sage actions, links, and selected states |
| Olive (`--sun` aliases) | `#B6B38D` / soft `#F1F0E1` / ink `#52543B` | Gentle emphasis and warm highlights |
| Supporting accents | Muted sage, olive, and warm neutrals | Cards and assessment categories; avoid saturated unrelated colors |

Additional semantic tokens in `styles.css`: line `#DDE3DA` / strong `#BDC9BE`; focus `#3F614A`; error `#9F3542`; success `#3F684B`; and an olive-tinted warning surface. The site uses one light theme without a theme toggle; `<meta name="theme-color">` is `#F7F6F0`. Components use the shared tokens rather than introducing new palette colors.

### Typography and spacing

- Self-hosted variable Vazirmatn, weights 100–900; system fallback Tahoma/sans-serif. License: `assets/fonts/OFL.txt` (SIL Open Font License).
- Body base: 16px, line-height 1.7. Supporting text stays readable; headings use a restrained responsive scale with balanced wrapping.
- Main content maximum width: 1160px. Default mobile gutter: 16px, increasing to 20px at tablet and 20px at wide layouts.
- Spacing is based on a 4px rhythm; section padding scales fluidly from roughly 72px to 116px on larger screens and reduces on mobile.
- Shape is used sparingly: round controls and cards communicate approachable interaction; the custom SVG of two facing chairs and the practitioner’s own portrait make the visual identity specific to the practice. The portrait is shown in the about section, while the hero keeps the custom illustration. Contact channels use clear, lightweight SVG pictograms. No stock or AI-generated photography.

## Section intent and primary action

| Area | User question answered | Main action |
|---|---|---|
| Home hero | “Can I understand the child, family, or myself better and begin thoughtfully?” | Reserve the existing free 15-minute conversation or choose a route |
| Two pathways | “Is this for my child/family or for me?” | Choose a dedicated route |
| Service cards | “What can we talk about?” | Read the existing child/family or adult route |
| Process | “What happens after I contact you?” | Review the steps, then request a conversation |
| Practical details | “What about fee, insurance, mode, timing, cancellation?” | Ask before confirming a full booking |
| Psychological-test cards | “Are there tools for initial reflection?” | Open the existing assessment list; understand screening is not diagnosis |
| Educational teasers | “Can I reflect before contacting someone?” | Use the existing sleep checklist or conversation prompts |
| FAQ and crisis strip | “What if I am unsure or need urgent help?” | Read an answer or contact emergency services |
| Child route | “How do I talk about a concern without labeling my child?” | Start with an observation and ask about fit |
| Adult route | “Do I need a complete explanation first?” | Begin with one short sentence |
| Referrals | “How can I introduce a case safely?” | Call or coordinate with minimal information |
| Booking form | “How do I request the introductory conversation?” | Prepare a message; visitor chooses and sends it |

## Motion

| Element | Behavior | Reduced-motion behavior |
|---|---|---|
| Hero entrance | One orchestrated 0.72s rise for copy and stage, with 80ms stagger | Content is immediately visible |
| Section reveal | One-time 18px rise as sections enter the viewport, 70ms stagger among siblings | Content is immediately visible |
| Ribbon | Slow continuous marquee of words between hero and content; pauses on hover | Static band, no movement |
| Illustration halos | Two low-contrast sage/olive halos sit behind the chair illustration; they do not move | Same |
| Header | Warm-white rounded navigation gains a subtle shadow after 12px of scroll; reading-progress bar fills | Shadow and bar update without transitions |
| Mobile menu | State change with a short icon transition; closes on Escape or link selection | Transition is removed |
| Hover/press | Small lift or press with a soft shadow; no hard offset shadow | Transition is removed |
| Autoplay | Only the decorative ribbon; no auto-advancing content | Ribbon stops |

The stylesheet honors `prefers-reduced-motion`; there is no parallax and no auto-advancing content.

## Booking flow and states

The four questions are: (1) first name, (2) who the conversation is for, (3) optional one-sentence topic, and (4) preferred contact channel plus that person's number/handle. No clinical history or sensitive details should be entered.

- **Initial:** concise privacy notice; no account, and no backend request unless the visitor separately opts in to booking follow-up storage.
- **Invalid:** native required-field validation plus inline Persian messages and focus on the invalid control.
- **Preparing:** without storage consent, all form data stays in the browser; with consent, only name, audience group, contact channel and contact identifier are sent to the private backend, never the optional topic.
- **Ready:** a channel-specific link and a copy option appear. The visitor must choose the link and personally send the message, whether or not a follow-up request was stored.
- **Edited after preparation:** prepared action clears so changed fields cannot silently leave a stale message; any in-flight storage request is aborted when fields change.
- **Failure/copy unavailable:** clear status text and direct phone contact remain available; a storage failure does not block local message preparation.

The form currently offers WhatsApp, phone, Instagram DM, and Telegram. A Balle profile was not supplied and the provisional URL returned 404, so it has been removed rather than presented as a verified contact route. Review the handling and wording of any contact channels before adding another one.

## Accessibility and privacy

- Persian language and `dir="rtl"`; semantic landmarks, one page-level `h1`, a skip link, native `details` disclosures, visible keyboard focus, explicit form labels, grouped radio and checkbox controls, and live status announcements.
- Minimum 44–48px interaction targets in the main controls; focus is not conveyed by color alone. Check final contrast against WCAG 2.2 AA, especially the soft-ink text, accent buttons and the deep ink variants of the bright category colors.
- No autoplay, audio, stock/AI photo, third-party tracker, or analytics collector. Booking data stays in the browser unless the visitor explicitly opts in; with consent, only name, audience group, contact channel and contact identifier go to the private backend, never the optional topic. Assessment answers, when an authorized instrument is enabled and explicit consent is given, go only to the dedicated managed backend; never to the public contact form, FormSubmit, or a public inbox. The assessment record stores group, age band, respondent role, consent markers, answers, a versioned score, the hashed report token and report expiry; the resume token is stored as a hash. The report uses a random 128-bit ID plus a separate 256-bit secret token and is time-limited; optional report email to the respondent’s own address requires separate consent. Email sending (report to the respondent and a score-free admin notification) stays inactive until the sender address is verified, the email service is configured and an end-to-end test passes. Assessment and booking records expire within 30 days and can be deleted earlier; audit logs are retained for a configurable 30–365 days. Staff access is checked server-side by role and logged; intake staff cannot access cases, and raw responses or notes never appear in the public Pages artifact or participant report. Direct public database grants are revoked and no public RLS policies are configured.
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

- Tokens live in `:root` in `styles.css` (colour, a 4px spacing scale, radii, motion durations and easings). The site uses one light theme; components use the shared palette and semantic state colours.
- A section heading no longer carries an eyebrow above it; the eyebrow is kept for each page's hero alone, which is the one place it orients the reader.
- `screening.html` presents expandable reference cards grouped by child/adolescent, parents/family, and adults. Each card exposes its age, respondent, time, administration, scoring, source and limitations; unverified Persian wording or online-use rights remain non-interactive.
- Share previews use Open Graph and Twitter tags built from each page's title, description and canonical URL; `robots.txt`, `sitemap.xml`, `favicon.png`, `apple-touch-icon.png` and `404.html` complete the site for public use.
