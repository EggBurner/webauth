# WebAuth: Product and UI Design

Companion to `WebAuth-Architecture.md` (how it works) and `notes.md` (why it exists). This doc covers what people see: the screens, the report, the visual system and the copy.

It follows `avoid-ai-slop.md`. Section 1 is the design brief that doc requires before any UI work. When the two disagree, `avoid-ai-slop.md` wins.

## 1. Design brief

| Decision | Choice |
|---|---|
| **Audience** | Agencies and founders who want to know what's wrong with a site and send that to a client who isn't technical. |
| **Tone** | Precise, plain, calm. **Not:** salesy. |
| **Reference** | A building surveyor's report: numbered defects, a severity for each, a recommended action, printed on off-white paper and signed by whoever did the inspection. That's WebAuth's report almost line for line, and it sets the mood for every other screen. |
| **Type** | IBM Plex Sans (display and body) + IBM Plex Mono (scores, URLs, values). |
| **Color** | Warm cream paper neutrals, one orchid accent (with a deeper plum for text and focus), three score colors. Values in section 4. |
| **Radius** | 4px everywhere. No pills. |
| **Spacing** | 4px base grid. |
| **Shadow** | None. 1px borders only. |

**The swap test.** If you swapped in another company's logo and name, could the page belong to them? Every screen gets checked against this. WebAuth's way to pass it is to show real audit output (scores, fixes, URLs) wherever a generic SaaS page would show marketing graphics.

## 2. Who we design for

| User | What they want | What they open most |
|---|---|---|
| Agency owner / freelancer | Audit client and prospect sites, send a report that makes them look good | New audit form, report page, PDF export |
| Founder | Find out what is wrong with their own site and what to fix first | Report page, top fixes |
| The client / prospect (never signs up) | Understand in 30 seconds whether their site has a problem | Public report `/r/[slug]` |

The third user matters most. They didn't ask for the report, they may not be technical, and they decide whether the agency gets a reply. Every report decision is judged by one question: **would a non-technical business owner understand this and want to act on it?**

## 3. Design principles

1. **The report is the product.** The marketing site, dashboard and billing are support. Most of the design effort goes into `/r/[slug]` and the PDF.
2. **Fixes before data.** Lead with "what to fix first", not with charts or raw metrics. Raw Lighthouse numbers go in an expandable detail section.
3. **Plain English.** Every finding has a title a business owner understands and a fix a developer can act on. No unexplained acronyms on the first screen (LCP, CLS, HSTS live in the details).
4. **Show progress, not a spinner.** Checks take 15-40s. The report fills in section by section as each check finishes.
5. **Pass our own audit.** Every WebAuth page should score 90+ in WebAuth. If our report has contrast problems, it undercuts every finding it shows.
6. **Get out of the way of the agency's brand.** White-label reports should look like the agency made them. Our visual identity is quiet enough that swapping the logo and accent color is enough.
7. **Real or absent.** No stock imagery, illustrations, fake stats, testimonials or customer logos. The visuals are real audit output and type. If real content is missing, use a visible `TODO:` placeholder, never an invented one.

## 4. Visual system

### Typography

Two families from one superfamily. Plex was drawn for engineering documentation, which fits an inspection report. It also looks noticeably different from the Inter/Geist look most AI-built Next.js apps ship with.

**Code change needed:** `app/layout.tsx` loads Geist (the create-next-app default) and `app/globals.css` overrides the body with Arial. Replace both with `IBM_Plex_Sans` and `IBM_Plex_Mono` from `next/font/google`.

Scale: **14 / 16 / 20 / 28 / 44 / 72**. No other sizes.

| Role | Font | Size / weight / leading |
|---|---|---|
| Report score (the one huge thing) | Plex Mono | 72 / 600 / 1.0, tracking -0.03em |
| Landing headline | Plex Sans | 44 / 600 / 1.05, tracking -0.02em (28 below 640px) |
| Page title | Plex Sans | 28 / 600 / 1.1 |
| Section heading, category score | Plex Sans / Mono | 20 / 600 |
| Body | Plex Sans | 16 (18 in report fix text) / 400 / 1.6, max 68ch |
| Meta, table cells | Plex Sans | 14 / 400, muted color |
| URLs, values, code | Plex Mono | 14 / 400 |

Hierarchy comes from size and weight contrast, not from color alone. Use Plex Sans italic for the one-sentence verdict under the report score. That's the only italic use.

### Color

Neutrals are tinted warm, toward the off-white of a printed report. No pure gray, no `#000` on `#fff`, and no stock Tailwind palette (`slate-*`, `indigo-*`, `gray-*` are not used anywhere).

```css
@theme {
  /* warm neutral ramp */
  --color-paper: #ece6dc;      /* page background */
  --color-wash:  #e3dcd0;      /* section backgrounds, table header */
  --color-line:  #d5cdc0;      /* borders, dividers */
  --color-muted: #5c574d;      /* secondary text, ~5.7:1 on paper */
  --color-ink:   #1d1b15;      /* primary text */

  /* accent: <10% of any screen. Replaced by agency color on white-label */
  --color-accent:          #e65bc4; /* orchid: primary button fill, score ring */
  --color-accent-ink:      #1d1b15; /* text on accent, ~5.5:1 */
  --color-accent-deep:     #a7218d; /* links, focus ring, hover fill, ~5.2:1 on paper */
  --color-accent-deep-ink: #f6f0e6; /* text on accent-deep */

  /* score bands: only for scores and severity, never decoration */
  --color-good: #426900;       /* 90-100 */
  --color-warn: #8c4f00;       /* 50-89  */
  --color-bad:  #ba1a1a;       /* 0-49   */
}

::selection { background: var(--color-accent); color: var(--color-accent-ink); }
```

Why orchid: blue is the default SaaS accent and fails the swap test, and red, amber and green are taken by the score bands. Orchid (adopted from the Stitch exploration, Dec 2026) is unmistakable on cream paper. Orchid itself is only ~2.5:1 on paper, so it is used as a **fill** with ink text on it; anything that has to read as text or outline on paper (links, focus ring, hover) uses `--color-accent-deep`.

Rules:
- Score bands follow Lighthouse (0-49 / 50-89 / 90-100) because agencies already know them.
- **Never color alone.** A score always has its number, and a severity always has its word ("Critical", "Should fix", "Minor").
- All text and interactive states meet WCAG AA (4.5:1). The status colors above are dark enough to use as text on paper.
- The accent marks the one thing that matters on a screen (the primary action, or the score ring). If two things on a screen are orchid, one of them is wrong.
- Dark mode: app screens only (dashboard, settings), using the same ramp inverted and still warm-tinted. The public report and PDF stay light, because they get printed and screenshotted into emails. Dark mode is never the default.

### Spacing, shape, elevation

- 4px base grid. Common steps: 8, 16, 24, 48, 96. Vary vertical rhythm between sections; don't give every section the same padding.
- Report content column: 720px max (about 68ch of body text). Dashboard: 1120px max.
- Radius: 4px on everything: cards, inputs, buttons, badges. No `rounded-2xl`, no pills.
- Elevation: none. One 1px `--color-line` border separates things. No shadows, gradients, gradient text, glass or glow.
- No card inside a card. If something needs grouping inside a card, use a divider or a `--color-wash` band.

### Iconography and imagery

- Lucide icons, 16/20px, stroke 1.5, inline with text and only where they carry meaning (category, severity, external link). Never inside colored circles or squares, and never emoji.
- The only images are real ones: site screenshots and favicons from the audit itself, the agency's uploaded logo, and our own wordmark.

## 5. Screens

### 5.1 Landing page `/`

Avoid the default stack (centered hero, two buttons, logo row, 3-column icon grid, testimonials, 3 pricing cards). Sections run in this order (owner decision, Dec 2026):

0. **Header.** Wordmark; links to How it works, Example report, What it checks (hidden below 768px), Pricing, Sign in. No accent button in the header.
1. **Hero, asymmetric split.** Left (about 5/12): headline in 44px Plex Sans (28px below 640px), left-aligned: "Audit any website in 60 seconds. Know exactly what to fix." Below it, the URL input and an "Audit this site" button, then "2 free audits, no card." with 16px of space above it. Right (about 7/12): the top of a report, with the 72px mono score breaking out of its card edge. No floating badge above the headline.
2. **How it works, three numbered columns divided by rules** (not icon cards): paste a URL, watch the checks come in, send the link.
3. **The example report, full-bleed `--color-wash` band.** A `/r/[slug]` snapshot of `webaudit.abebuilds.dev`, shown at reading size so people read the top fixes, with margin notes explaining the parts.
4. **What it checks, as a table, not an icon grid.** Four rows (Speed, SEO, Accessibility, Security). Columns: what we check, an example finding in plain English, and the weight (35 / 25 / 20 / 20). Stacks into a list below 768px.
5. **Send it under your own name (before/after split).** The same report header in WebAuth branding ("Audited with WebAuth") and in agency branding ("Prepared by Acme Digital"). Copy about sending reports to prospects (from `notes.md`).
6. **CTA, full-bleed orchid band** (kept from the Stitch design by owner decision). Centered heading "Find what's wrong with any website in a minute." and the URL input, whose button flips to ink on the orchid. Errors and the focus ring use ink here, because red and plum don't contrast with orchid.
7. **Footer, full.** Wordmark and one-line description, then Product (How it works, Example report, What it checks, Pricing), Company (About, Contact) and Legal (Privacy, Terms) columns, then the copyright line. Every link must point to a real page before launch.

Pricing and the FAQ live on `/pricing`, not the landing page.

There's no "Trusted by" row, testimonials or user counts until real ones exist.

Logged-out users who submit a URL are sent to sign-in, with the URL kept so the audit starts right after.

### 5.2 Pricing `/pricing`

A comparison table, not three floating cards. Pro's column header gets the accent border and nothing else (no glow, no "Most popular" pill).

| | Free | Credits | Pro |
|---|---|---|---|
| Audits | 2 | 5 for $5, 25 for $20 | Unlimited (fair use) |
| Shareable report | Yes | Yes | Yes |
| PDF export | No | No | Yes |
| White-label | No | No | Yes |
| | Sign up | Buy 5 audits for $5 | Start Pro for $15/month |

Short FAQ under the table: do credits expire (no), what "fair use" means (~200/month), how to cancel (billing portal, anytime). On mobile the table becomes stacked plans, with Pro first.

### 5.3 Sign-in `/signin`

Two options: Continue with Google, or email magic link. After sending a link, replace the form with "Check your inbox at name@example.com" and a resend button that's disabled for 30s.

### 5.4 Dashboard `/dashboard`

Header bar: wordmark, "New audit" button, credit balance or "Pro" label, account menu.

The main area is one dense table of audits, newest first:

| Site | Score | Status | Date | |
|---|---|---|---|---|
| example.com | 72 | Done | 2 Dec | Copy link / ··· |

- Favicon + domain, full URL in muted mono underneath.
- Running audits show a live status and update in place.
- Clicking a row opens the report.
- Empty state: the URL input itself, with "Run your first audit. You have 2 free."

No charts on the dashboard until there's a real reason (e.g. re-auditing the same domain over time, a later feature).

### 5.5 New audit + live progress `/audits/[id]`

After submitting, the user lands on the report layout immediately, with each section in a loading state. As each check row finishes, its section fills in. This uses the 2s polling from the architecture doc. **This fill-in is WebAuth's one signature motion moment.**

```
example.com                                     Running · 2 of 4 checks done
──────────────────────────────────────────────────────────────────────────
[ Overall score: calculating ]

Speed            ........  Running PageSpeed (this one takes ~30s)
SEO              74        3 issues
Accessibility    ........  Running
Security         88        1 issue
```

- Each pending section names what it's doing, so 30 seconds feels like work and not a hang. No skeleton shimmer.
- The overall score appears only when all four are in. It's weighted, so a partial number would be misleading.
- If one check fails, the section says so in plain words ("We couldn't reach PageSpeed Insights. Your credit has been refunded.") and the rest of the report still renders.

### 5.6 The report `/r/[slug]` (most important screen)

This is where the surveyor's report reference shows most. It's one column, 720px wide, and reads top to bottom like a document on `--color-paper`. The owner view and the public view use the same component; the owner gets an extra toolbar.

**Order:**

1. **Header.** Agency logo (white-label) or WebAuth wordmark. Site favicon, domain, audit date. Screenshot thumbnail of the site from PSI.
2. **Overall score.** The 72px mono number in its band color, the only huge thing on the page. It sits to the left of the column, and the verdict sits beside it in Plex Sans italic, generated from the score and the top finding: "Good foundation. Slow mobile load time is costing you the most."
3. **Top 5 fixes.** The heart of the report. Numbered like defects in a survey (01-05, mono), ranked by impact (severity × category weight). Each item:
   - Title in plain English ("Images are much larger than they need to be")
   - Why it matters, one sentence, business-framed ("Adds about 3s to load time on phones; slow pages lose visitors.")
   - Severity word + category tag
   - "How to fix" expandable, written for a developer, with affected URLs/elements in mono
4. **Category scores.** A table, not cards: Speed 35%, SEO 25%, Accessibility 20%, Security 20%. Each row shows its score and issue count, and expands to the full findings list for that category.
5. **Broken links.** Table of URL, status code, and the page it was found on. Collapsed to 5 rows with "Show all 23".
6. **Technical details.** Collapsed by default: Core Web Vitals, raw Lighthouse scores, security headers table. For the developer the client forwards this to.
7. **Footer.** "Prepared by [Agency]" or "Audited with WebAuth" (hidden on white-label), the audit timestamp, and a note that scores change over time. This works like the signature block on a survey.

**Owner toolbar** (sticky top, owner only): Copy share link, Download PDF (Pro, otherwise locked with an upgrade tooltip), Branding (Pro), Allow search engines (toggles `noindex`), Re-run audit.

**Share preview.** The OG image is generated per report: domain, overall score in band color, and the #1 fix title, set in the same Plex type on paper. This is what shows up in Slack, email and LinkedIn, so it has to work as a teaser on its own.

### 5.7 PDF export

Same content and order as the report, laid out for A4/Letter:
- Page 1: header, overall score, top 5 fixes. If a client reads only one page, this is it.
- Following pages: category detail, broken links, technical details.
- Agency logo top-left on every page, page numbers bottom-right, no WebAuth mark on Pro.
- Expandables are printed fully expanded.
- Plex fonts are embedded so the PDF matches the web report.

### 5.8 Branding settings `/settings/branding` (Pro)

- Logo upload (SVG/PNG, shown against a paper-colored preview background)
- Accent color picker
- Agency name and website (used in footer: "Prepared by Acme Digital")
- Toggle: hide "Audited with WebAuth"
- Live preview of a report header and fix card on the right

**Contrast guard:** if the chosen accent fails 4.5:1 against paper, show a warning and use a darkened version for text and buttons automatically, keeping the original for borders and the score ring. An agency picking a light yellow shouldn't produce an unreadable report.

### 5.9 Billing `/settings/billing`

- Current plan, credit balance, and the ledger as a plain list ("+5 Purchase · 3 Dec", "-1 Audit example.com · 4 Dec", "+1 Refund (check failed)"). Showing the ledger builds trust, and it's already in the data model.
- Buttons: Buy credits (opens Checkout), Upgrade to Pro, Manage subscription (opens Stripe portal).
- Past-due banner when `invoice.payment_failed` has fired, linking to the portal.

## 6. States to design for

Every screen needs these, not just the happy path:

| State | Treatment |
|---|---|
| Out of credits | Submitting a URL opens a small panel: "You're out of audits." Buy 5 for $5 / Go Pro. The URL stays filled in so the audit starts right after purchase. |
| Invalid / blocked URL | Inline under the input: "That address points to a private network, so we can't audit it." (SSRF guard), "That doesn't look like a website address." |
| Site unreachable | Audit finishes as failed with the reason and "Your credit has been refunded." |
| Rate limited | "You've run a lot of audits in the last hour. Try again in 12 minutes." with an actual time. |
| Stuck audit (sweep) | Shows as failed + refunded, same as unreachable. |
| Report not found / private | Designed 404: "This report doesn't exist or the link has changed." No login prompt for strangers. A general site 404 uses the same layout. |
| Webhook delay after payment | After Checkout redirect, show "Payment received, adding your credits…" and poll the balance for up to 10s before showing it. |

Every interactive element has designed **hover, focus-visible, active and disabled** states. Disabled buttons say why on hover or focus ("PDF export is a Pro feature").

## 7. Copy and voice

Write like someone at the agency explaining the report to the client across a desk.

- The first sentence on any page says what it is and what it does, for the person reading it.
- Write for the client, not for us. "Your homepage takes 6.2s to load on phones" beats "LCP exceeds threshold".
- Specific numbers over adjectives. "23 broken links", not "several broken links". Marketing copy only uses numbers we can back up (prices, check counts, weights). No invented stats.
- Calm, not alarmist. A 45 is "needs work", not "critical failure". Agencies will forward these to people they want to work with.
- Buttons say what happens: "Audit this site", "Buy 5 audits for $5", "Copy share link", "Download the PDF". Never "Submit", "Get started", "Learn more".
- Severity words: **Critical** (breaks something or costs real traffic), **Should fix** (measurable impact), **Minor** (polish).

**Banned** (from `avoid-ai-slop.md`):
- Words: elevate, seamless, unleash, unlock, supercharge, revolutionize, streamline, empower, cutting-edge, next-generation, all-in-one, game-changer, "in today's fast-paced world", "welcome to".
- Constructions: "Not just X, but Y", "X made simple", "Your all-in-one solution for…", three-adjective taglines, rhetorical-question headlines.
- At most one em dash per page. No exclamation marks, no emoji.
- Fake social proof of any kind: user counts, star ratings, "Trusted by", placeholder testimonials or avatars.

Each finding definition in code carries four strings: `title` (plain), `why` (business impact), `fix` (developer instructions), `docsUrl` (optional reference). The report never shows a finding without a `why`. Finding copy follows the same banned list.

## 8. Accessibility

The product sells accessibility audits, so it must pass one:
- Semantic HTML: `<header>`, `<nav>`, `<main>`, `<article>` for the report, `<table>` for tabular data, `<button>` (never `<div onClick>`).
- Keyboard: every expandable is a `<button>` with `aria-expanded` (or a native `<details>`/`<summary>`); visible focus ring (2px `accent-deep` outline, 2px offset); logical tab order.
- Live progress uses `aria-live="polite"` so screen readers hear "SEO check complete, score 74".
- Score rings have the number as text, not only as a drawn arc.
- Alt text on site screenshots ("Screenshot of example.com homepage") and agency logos.
- Minimum 44px touch targets on mobile.

## 9. Motion

One signature moment, everything else nearly still:
- **Signature:** sections filling in as checks complete. 250ms fade + 8px rise, `cubic-bezier(0.2, 0.7, 0.2, 1)`.
- Expand/collapse: 180ms height transition, same curve.
- Hover/press: 150ms color change only. No `scale`, no lift.
- Score number in reports: no count-up animation. It's a measurement, not a slot machine.
- **Landing hero exception (owner decision, Dec 2026):** the sample score (54px, an approved exception to the type scale) has a 132px ring around it (stroke 5/100 of the ring's size, `--color-line` track). On page load, after 400ms, it dips 72 → 30 (650ms, ease-in-out, orange-red), springs up and eases into 100 (1250ms, ease-out-quint, `--color-good`), holds for 450ms, then settles back to 72 (900ms, ease-in-out). Color blends through the bands while it moves. All of this is skipped under `prefers-reduced-motion`. Report pages never animate scores.
- No fade-up-on-scroll, parallax, floating shapes or looping animation anywhere, including the landing page.
- `prefers-reduced-motion`: all of the above become instant.

## 10. Responsive

- Report: single column at all widths, so it already works on phones. The score and verdict stack below 640px. Prospects often open the shared link on a phone from an email.
- Dashboard: the audit table becomes a list below 640px; "New audit" becomes a full-width button at the top.
- Landing: the hero split stacks with the input first and the report fragment second. Headline drops to 28px below 640px. The checks table becomes a stacked list below 768px.
- Pricing: table becomes stacked plans, Pro first.

## 11. Component inventory

Build these once and reuse them across the report, dashboard and PDF (where they apply). Any library components (Radix etc.) are restyled through the tokens above until they no longer look stock.

| Component | Used in |
|---|---|
| `UrlInput` (input + submit + inline error) | Landing, dashboard, empty state |
| `ScoreBadge` (number + band color + label) | Report, dashboard rows, OG image |
| `ScoreHero` (72px score + verdict) | Report header, PDF page 1 |
| `StatusLabel` (queued / running / done / failed) | Dashboard, report header |
| `FixItem` (number, title, why, severity, expandable fix) | Top fixes, category detail |
| `SeverityTag` | FixItem, findings lists |
| `CategoryRow` (name, weight, score, count, expand) | Report |
| `CheckProgress` (pending section placeholder) | Live audit view |
| `LinkTable` (collapsible) | Broken links section |
| `CreditMeter` / `PlanLabel` | Header, billing |
| `BrandingProvider` (sets `--color-accent` + logo) | Report, PDF, branding preview |

White-labelling works through `BrandingProvider` setting CSS variables on the report root, so no component needs to know whether it's branded.

Site-wide details: favicon, per-page `<title>` and meta description, OG image for the landing and every report, custom `::selection`.

## 12. Verify before calling a screen done

From `avoid-ai-slop.md` section 4, applied to WebAuth:

1. Run the app and screenshot at **375, 768 and 1440px** (Playwright). Look at the screenshots.
2. Run WebAuth (or Lighthouse/axe) on the page itself. It must score 90+ with no contrast or label failures.
3. Squint test: on the report, the score and the first fix should be the clear focal points.
4. Read all copy aloud and cut anything that sounds like a brochure.

### Checklist
- [ ] Matches this doc (brief, tokens, type scale)
- [ ] Passes the swap test
- [ ] Nothing from the banned lists (visual, layout, type, motion, copy)
- [ ] Plex Sans + Plex Mono only, on the 14/16/20/28/44/72 scale
- [ ] Only the defined tokens; no stock Tailwind colors; accent under 10% of the screen
- [ ] Landing sections each use a different layout; not everything centered
- [ ] No fake stats, testimonials, logos or lorem ipsum; missing content marked `TODO:`
- [ ] Hover, focus-visible, active and disabled states; 404, empty, loading and error states
- [ ] Looks intentional at 375 / 768 / 1440
- [ ] Reduced motion respected; AA contrast passes

## 13. Out of scope for v1

- Charts of score history per domain
- Multi-user agency teams
- Custom domains for reports (`reports.agency.com`)
- Editing or annotating findings before sending

These are good Pro upsells later. v1 is: audit, report, share, pay.
