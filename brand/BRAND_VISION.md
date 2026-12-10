# Puente Manage · Brand vision (December 2026)

**Yellow at the door, paper at the desk.** This is the direction for the Manage rebuild. Puente's own brand (sunny yellow, the black bridge, bold capitals and flat illustrations) meets you where you arrive. The work surfaces are quiet paper. Puente blue is the colour you act with, in both places. The [brief](BRAND_BRIEF.md) holds the assignment and the [design direction](../docs/design-direction.md) holds the product thesis. This page turns both into a system. The full vision is also a [web page](vision/index.html), published as a private artifact for review.

**Update, December 9: closer to puente-dr.org.** The first draft made Puente blue the brand's one ink. The peer check then showed blue is the sector's default, and Hope asked to move closer to the org's brand at [puente-dr.org](https://www.puente-dr.org/). The org's site leads with yellow and black, not blue. That direction is below and replaces the "one ink, one arch" draft.

## What puente-dr.org already is

Measured on the live site and in its stylesheets (`puente-react-gatsby-website`), December 9:

- **Yellow `#ffe680` is the field.** The hero is an illustrated map of the island in yellows and ochres. Stat panels and "Read more" buttons are yellow. Every stylesheet declares the same five colours: `$yellow #ffe680`, `$black #000`, `$white`, `$off-white #f7f7f7` and `$blue #3d80fc`.
- **Black is the ink.** The bridge logo, every heading and the Donate button are black.
- **Headings are bold capitals.** "THE BRIDGE BETWEEN DATA & DEVELOPMENT", in Roboto 700, uppercase, some with a hard offset shadow.
- **Blue is a band, not the identity.** It appears as one full-width section ("Casa a Casa") with white text, at 3.69:1, which fails body-text contrast.
- **Flat illustrations** in yellow-ochre dunes, white houses with blue windows, black palms and faceless people doing the work, with a white sun half sunk at the horizon. They were drawn as vectors and animated in After Effects; see [illustration](illustration.md).

So Puente already has a brand, and Manage has never worn it. Manage's blue "P" tile and blue-first look came from a template, not from Puente.

## Why today's Manage feels borrowed

Manage wears three identities, and none of them is Puente's.

1. **A SaaS template.** The `saas-landing` catalog still ships "Amazing company deserve amazing software", "Millions of happy users" and "$24/user/month" in all three languages. The landing page has its own version: "Field-grade data collection, built for the last mile", mock dashboards with invented figures ("62% Treated water", "↑ +12%"), and a "Service operational" badge that nothing measures.
2. **A component library's look.** Material-UI set the inputs, dialogs and icons. The overhaul is removing it, which leaves a gap the brand has to fill.
3. **A generic app mark.** A blue square with a white "P" could belong to any startup. Three auth screens show it yellow instead (design review C14), the one accidental echo of the real brand.

And the best thing in the product isn't visual at all. It's the dashboard's honesty: "estimated", "Blocks exports / Needs repair / Fixable", "Nothing found, but not everything could be checked". The design review called it the best writing in the product.

So the identity comes from things Puente already owns: **the yellow, the black bridge, the illustrations and the honesty.** Nothing gets added for decoration.

## The door and the desk

*Puente* means bridge. A record starts on one bank, a phone in a community with no signal. It crosses when the phone syncs. It lands on the other bank, here.

People cross too. A partner's coordinator arrives from Puente's world (the website, an email, a training) and sits down to work. So the product has two kinds of surface, and the brand behaves differently on each:

- **The door** is where you arrive or have nothing to work on yet: the landing page, sign-in, register, verify and reset, emails, empty states, the 404, onboarding, and the mark in the shell's corner. This is Puente's world: a yellow field, the black bridge, bold capitals, an illustration. It says *you're with Puente*.
- **The desk** is where you work: the dashboard, records, curation, the record inspector, Form Manager, the form builder, settings. This is paper: white and light grey, black text, colour only on a record's state. The data is the brightest thing on the screen. It says *nothing here is decoration*.
- **Puente blue crosses the bridge.** It is the colour of what you can do (buttons, links, the current nav item, the focus ring) at the door and at the desk alike, because you act in both.

The provenance strip is the crossing written out for each record: *Collected 12 Aug · Synced 15 Aug*. It stays the signature at the desk. The bridge metaphor stays in the artwork and the structure. It never goes into copy: no "bridging the gap".

The discipline at the desk is that of public-service design systems such as the [GOV.UK Design System](https://design-system.service.gov.uk/): one typeface, colour kept for links, focus and status, copy written for someone reading in a hurry. The door is allowed to be warm. The desk is not allowed to be decorated.

## The system

- **Mark:** Puente's bridge, in **black**, the way the org prints it. Two lockups. The **full lockup** (PUENTE / DESARROLLO INTERNACIONAL over the arch) goes on the landing page, the sign-in column, emails and printed guides. The **arch mark** (the six piers and the span, no letters) is for small sizes. In the app shell's corner and as the favicon and installed-app icon, it is a **black arch on a yellow square**. That is the one place yellow appears at the desk, and no peer tool's icon looks like it. White on dark grounds. Redrawn from the master vector; never a new bridge, gradient or shadow. See [logo concepts](logo-concepts.md).
- **Yellow, `#ffe680`, the door's field.** Full-width fields only: the sign-in column, landing bands, empty-state panels, email headers. Black text on it is 16.9:1. Never at badge size, never inside a table, never behind data. Warning badges are a paler yellow (`#faefc5`), so the two must never sit side by side; see the [palette](color-palette.md).
- **Black, the ink.** The mark, door headings, and body text at the desk (`#161616`, 18.1:1).
- **Puente blue, blue-600 `#1b5fdb`, the action.** Primary buttons, links, current nav, focus ring. 5.67:1 on white; 4.55:1 on yellow, enough for a link and well past the 3:1 a button's edge needs. Puente's site uses blue-500 `#3d80fc`, which fails with white text (3.69:1), so blue-500 retires from Manage, and outward blue bands should use blue-600.
- **Paper, the desk.** Background `#f7f7f7`, surfaces white, text in three steps (`#161616`, `#464646`, `#6e6e6e`), depth from rules and borders, not shadows. A table is a list, not a stack of cards.
- **State colours** appear only at the desk, only on a record's state, and always with the word: **Complete**, **Missing fields**, **Possible duplicate**, **Needs review**, **Blocks exports**, **Needs repair**, **Fixable**.
- **Type (proposed):** **Atkinson Hyperlegible Next** for everything and **Atkinson Hyperlegible Mono** for identifiers. Both are OFL with full Spanish and Creole accents, and Next has verified tabular figures. It was designed for readers with low vision, the closest of the candidates to someone reading a phone in sunlight. **Plus Jakarta Sans** is the fallback. Door headings borrow the org's treatment (bold capitals, short) in the same face, so the brand comes from the treatment, not from a second font. Roboto, the website's face, isn't carried over: it is also SurveyCTO's. If the website later moves to Atkinson, the org and its products share one face. See the [font shortlist](references/free-font-shortlist.md).
- **Capitals rule:** bold capitals are for door headings of a few words ("WELCOME BACK", "NO RECORDS YET"). Never at the desk, never for sentences, never for buttons. Capitals are harder to read in a long line and in Creole, where accents on capitals (È, Ò) must stay legible.
- **Illustration:** new scenes drawn in the website's style (Puente owns the originals; Manage learns from them rather than reusing them). At the door only: the sign-in column, empty states, onboarding, the 404. They show the work (a phone, a house, a map pin, people surveying), drawn and generic, never a portrait of anyone in the data. Static SVG under 10 KB, not Lottie. The first two and the rules are in [illustration](illustration.md).
- **Mono rule:** mono is for identifiers only: record IDs, household IDs, cédulas, form field keys. Never prose, never counts.
- **Figure rule:** every count uses tabular figures, sits right-aligned, and says what it counts, out of what, and as of when. A sampled number says it is sampled.
- **Signature:** the provenance strip on every record row and in the record inspector, always *Collected · Synced · account · community · Key fields n/8 · edited*. The sync ribbon is the same strip at organization scale.
- **Photographs:** none of people in the data, blurred or not. Field photos only of the work, from Puente's own team, with consent, and only at the door.
- **Icons:** one small in-house SVG set, `currentColor`, always beside a word. No emoji glyphs.
- **Motion:** almost none at the desk. Nothing pulses. The door may let the bridge draw itself once on the landing page, and never under reduced motion.
- **Voice:** a careful colleague at the next desk. Spanish in **usted**. See [voice](voice.md).
- **Line:** *Know what came back from the field.* Outward surfaces only.

## Neighbourhood check (December 9)

Checked from each peer's own site and stylesheet. Details are in [peer tools](references/peer-tools.md).

- **Blue is crowded.** KoboToolbox `#2094F3`, SurveyCTO `#047CC2`, ODK `#0A80A3`, DHIS2 `#0040A0` and CommCare's indigo `#3843D0` all lead with blue. DHIS2's blue sits at about 216°, three degrees from Puente blue.
- **Yellow and black are empty.** Ona's orange is the only warm brand. Nobody uses yellow, and nobody uses black as a brand ink.
- **Marks:** check marks, diamonds, stacked layers and circles are taken. Nobody uses an arch.
- **Type:** Inter, Roboto, Nunito Sans, HK Grotesk, Rubik. Atkinson Hyperlegible is clear; Roboto is not.

Conclusion: lead with Puente's yellow and black at the door, where recognition happens. Keep Puente blue for action, where it does a job rather than carrying the identity.

## Ledger

| Choice | Source | Call |
|---|---|---|
| Name: Puente Manage | Hope, Dec 9 | Keep: never translated, also in `spa` and `hat` |
| Partner organizations as first audience | Hope, Dec 9 | Keep |
| Closer to puente-dr.org | Hope, Dec 9 (follow-up) | Keep: the direction on this page |
| Puente yellow `#ffe680` | puente-dr.org | Keep: the door's field; never badge-sized or behind data |
| Black ink | puente-dr.org logo, headings | Keep: the mark, door headings, desk text |
| Bridge logo | puente-dr.org | Keep: black, one ink; arch alone at small sizes; black arch on yellow as the app icon |
| Blue "P" tile, and the yellow "P" | AppShell, auth screens (C14) | Retire: the bridge replaces it |
| Puente blue | Hope, Dec 9; dlite 0.4.0 | Keep: blue-600 `#1b5fdb` is the action colour |
| Blue-600 as the brand's one ink | First draft, Dec 9 | Retire: superseded the same day; blue is crowded |
| Blue-500 `#3d80fc` | dlite `semantic-color-primary`; puente-dr.org `$blue` | Retire from Manage: fails with white text |
| Puente's illustration style | puente-dr.org; Hope, Dec 9 | Keep: Puente owns the originals; Manage draws new scenes in the style, door only, static SVG |
| Primary buttons in Puente blue | Hope, Dec 9 (follow-up) | Keep: not black like the website's Donate button |
| Bold capital headings | puente-dr.org | Keep: door headings of a few words only |
| Roboto | puente-dr.org | Change: not carried into Manage; SurveyCTO uses it |
| dlite as the token source | Hope, Dec 9 | Keep: tokens change to fit the direction |
| Plus Jakarta Sans | dlite `font-heading` | Change: fallback, pending the Atkinson proof |
| Atkinson Hyperlegible Next + Mono | Font check, Dec 9 | Proposed: the whole type system |
| Source Serif 4 | dlite `font-body`; auth column, landing | Retire from Manage |
| Records instrument, trust as north star | design-direction.md §1–2 | Keep: the desk's argument |
| Provenance strip and sync ribbon | design-direction.md §4, §11 | Keep: the signature |
| Dashboard trust language | Design review, "What works" | Keep: the voice model |
| "Good morning, {{name}}" greeting | design-direction.md §11.3 | Retire |
| Pulsing dot, colour-by-index form dots | design-direction.md §11.3 | Retire |
| `saas-landing` catalog | `public/locales/*/saas-landing.json` | Retire: delete the namespace |
| "Built for the last mile" hero | Landing page | Change: jargon; fails the swap test |
| Invented figures in landing mocks | Landing page | Change: synthetic and obviously fake |
| "Less software. More fieldwork." | Landing CTA band | Keep |
| "One workflow, three people" | Landing | Keep |
| "Humanitarian data platform" eyebrow | Landing | Change, Hope's call: puente-dr.org says development |
| Login line "The clinic ran in a school courtyard…" | Login, PR 4 (X20) | Keep: no attribution |
| Nav label = page title | Overhaul PR 2 (X6) | Keep |
| "Marketplace" | Nav, page title | Change: proposed "Form library" |
| tú in Spanish | Design review glossary | Change: usted (Hope, Dec 9) |
| Material-UI, emoji-glyph icons, gradients | Overhaul, review | Retire |
| Photos of people in the data | design-direction.md §9 | Retire, permanently |
| BUSL 1.1, "source-available" | `LICENSE` | Keep: Apache 2.0 on June 5, 2029 |

## Next

1. **Get the master vector** of the bridge logo and Puente's rules for it. Review the [first two illustrations](illustration.md#what-exists), then draw the 404, onboarding and email scenes.
2. **Proof the app icon:** black arch on a yellow square at 16, 24, 32 and 48 px, on a low-end Android phone and an old laptop. If the piers fill in at 16 px, draw a 16 px version with fewer piers.
3. **Build the door once:** the sign-in screen with the yellow column, the full lockup, a capital heading and one illustration, at 375 and 1440 px in three languages. It's the first thing a partner sees, and it tests yellow, black, blue and type together.
4. **Proof the type:** the dashboard in Atkinson Hyperlegible Next and in Plus Jakarta Sans, in three languages, on the same phone outdoors. Hope picks.
5. **Change dlite in one release:** add the brand yellow and black as Puente semantic tokens (`brand-field`, `brand-ink`), set `semantic-color-primary` to blue-600, change the fonts. Check Collect and the website, which use the same package.
6. **Rewrite Spanish in usted**, decide whether Collect follows, and send `spa` and new `hat` strings for native review.
7. **Plan the rebuild from this brief:** the door first (sign-in, empty states, landing), then the shell, dashboard and record inspector.
