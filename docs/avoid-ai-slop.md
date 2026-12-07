# Web design rules: no AI slop

These rules apply to every website, landing page, or UI you build in this repo. If a rule conflicts with a default habit of yours, the rule wins.

The test for every page: **if you swapped the logo and company name, could this page belong to any other company?** If yes, it is generic. Redo it.

---

## 1. Before writing any code

1. Write `DESIGN.md` in the project root with these decisions. Do not start UI work until it exists.
   - **Audience** and what they came to do (one sentence).
   - **Tone**: 3 adjectives, and 1 adjective it must NOT be.
   - **One real-world reference** (a magazine, a product, a poster, a physical object) that sets the mood. Not "modern and clean".
   - **Type**: 1 display font + 1 body font (or 1 family used well). Name them.
   - **Color**: 1 tinted neutral ramp, 1 accent, hex values. Written as CSS variables.
   - **Radius, spacing, shadow system**: pick one of each and reuse it.
2. If the user has not given real content (copy, logo, product screenshots, photos), ask for it. If you can't ask, use clearly marked `TODO:` placeholders. Never invent facts, customers, stats, or testimonials.
3. Build from `DESIGN.md`. Do not drift from it mid-build.

---

## 2. Banned patterns (do not ship these)

**Visual**
- Purple/indigo/blue gradients, gradient text, glowing blobs, mesh-gradient hero backgrounds.
- Glassmorphism / frosted cards over gradients.
- Neon-glow dark mode as the default look.
- `rounded-2xl` + `shadow-lg` on every element. Card inside card inside card.
- Emoji used as icons. Icons in colored rounded squares or circles above every feature title.
- Unmodified default Tailwind or shadcn palette (indigo-600, slate-900, gray-50 everywhere). Always override tokens.
- Pure `#000` text on pure `#fff`.
- Gradient CTA buttons with `hover:scale-105`.
- Floating "badge" pill above the hero headline ("✨ Now in beta", "🚀 Launching soon").
- Stock-photo people shaking hands, 3D blob illustrations, generic isometric art.

**Layout**
- The default stack: centered hero, giant headline, subhead, two buttons, "Trusted by" logo row, 3-column icon feature grid, testimonial carousel, pricing in 3 cards, final CTA banner, 4-column footer. Do not build this sequence.
- Every section centered, same max-width, same vertical padding, same structure.
- Three of anything as a reflex (3 features, 3 steps, 3 plans) when the content has a different natural count.
- Footer with columns of dead `#` links.

**Type**
- Inter, Roboto, Poppins, Space Grotesk, or the system font stack as the only typeface. These are the AI default. Choose something with character from Google Fonts, Fontshare, or Fontsource.
- Same font size and weight for everything with only color changing.
- More than 2 families.

**Motion**
- Fade-up-on-scroll on every element.
- Parallax, floating shapes, or looping animations with no purpose.

**Copy**
- Banned words: elevate, seamless, unleash, unlock, supercharge, revolutionize, streamline, empower, cutting-edge, next-generation, all-in-one, game-changer, "in today's fast-paced world", "welcome to".
- Constructions: "Not just X, but Y", "X made simple", "Your all-in-one solution for…", three-adjective taglines, rhetorical-question headlines.
- Em dashes as a punctuation crutch. Max one per page.
- Fake social proof: "10,000+ users", "4.9★", "Trusted by teams at…", "John Doe, CEO", placeholder avatars.

---

## 3. What to do instead

**Typography is the main design tool.**
- Build a real scale (e.g. 14 / 16 / 20 / 28 / 44 / 72). Display text gets tight tracking and tight line-height (1.0 to 1.1). Body is 16 to 18px, line-height 1.5 to 1.7, line length 60 to 75ch.
- Use scale contrast boldly. One huge thing, small supporting things. Not everything medium.
- Use weight, italics, or a second family for emphasis on purpose.

**Color is restrained.**
- Neutrals tinted toward the brand hue (warm or cool), not pure gray.
- Accent covers under 10% of any screen. It marks the one thing that matters.
- Check WCAG AA contrast on all text and interactive states.

**Layout has intent.**
- Vary section structure. Mix full-bleed, asymmetric splits, offset grids, tables, big type, and inline media. No two adjacent sections should share a layout.
- Use a spacing scale (4/8px base). Be generous with whitespace, but not uniform.
- Let something break the grid on purpose, like an oversized number, an overlapping image, or a pulled quote.
- Pick one corner-radius system (including 0) and one shadow approach (or none; prefer 1px borders). Apply consistently.

**Imagery is real or absent.**
- Use actual product screenshots, real photos, or purposeful diagrams/illustrations made for this content.
- If none exist, use typography, data, or layout as the visual. A page with no image beats a page with a fake one.
- Never ship gray placeholder boxes, `via.placeholder`, or lorem ipsum.

**Copy is specific.**
- First sentence says what the thing is and does, in plain words, for the named audience.
- Concrete nouns and verbs. Real numbers only if the user gave them.
- Write like a person at the company talking to a customer. Short sentences. No filler.
- Button labels say what happens ("Book a call", "Download the PDF"), not "Get started" or "Learn more".

**Motion is rare and purposeful.**
- At most 1 to 2 signature moments (page-load stagger, a considered hover, a scroll-linked reveal for one key section).
- Respect `prefers-reduced-motion`.
- Durations 150 to 300ms for UI, easing curves that aren't default `ease`.

**Finish the details.** These separate crafted from generated:
- Real hover, focus-visible, active, and disabled states on every interactive element.
- Custom `::selection` color, favicon, `<title>`, meta description, OG image.
- 404 page, empty states, loading states, error states.
- Sensible tab order, alt text, semantic HTML (`<nav>`, `<main>`, `<article>`, `<button>` not `<div onClick>`).
- Restyle component-library defaults (shadcn, Radix, MUI) via tokens until they no longer look stock.

---

## 4. Verify before saying you're done

1. Run the site and screenshot it at **375px, 768px, and 1440px** (Playwright). Look at the screenshots yourself.
2. Go through the checklist below. Fix every failure, then re-screenshot.
3. Squint test: blur your eyes mentally. Is there a clear focal point and hierarchy, or is it uniform mush?
4. Re-read all copy aloud. Delete anything that sounds like a brochure.
5. Run Lighthouse (or axe) for accessibility. No contrast or label failures.

### Final checklist
- [ ] `DESIGN.md` exists and the build matches it
- [ ] Passes the "swap the logo" test
- [ ] No banned pattern from section 2
- [ ] Fonts are deliberate, with a real type scale and strong hierarchy
- [ ] One accent color, tinted neutrals, tokens defined as CSS variables
- [ ] Section layouts vary; not every block is centered
- [ ] No fake stats, testimonials, logos, or lorem ipsum
- [ ] Copy is specific, with no banned words
- [ ] All interactive states, 404, empty and error states exist
- [ ] Looks intentional at 375 / 768 / 1440
- [ ] Reduced-motion respected; contrast passes AA

---

## 5. When in doubt

Choose the more specific, more opinionated, more restrained option. Generic and safe is the failure mode. A page with a clear point of view that the user dislikes is easier to fix than a page with none.