# Puente Manage · Brand vision (December 2026)

**One ink, one arch, the row first.** This is the direction for the Manage rebuild. It replaces the borrowed identities the product wears today. The [brief](BRAND_BRIEF.md) holds the assignment and the [design direction](../design-direction.md) holds the product thesis; this page turns both into a system. The full vision is also a [web page](vision/index.html), published as a private artifact for review.

## Why today's Manage feels borrowed

Manage wears three identities, and none of them is Puente's.

1. **A SaaS template.** The `saas-landing` catalog still ships "Amazing company deserve amazing software", "Millions of happy users" and "$24/user/month" in all three languages. The landing page has its own version: "Field-grade data collection, built for the last mile", mock dashboards with invented figures ("62% Treated water", "↑ +12%"), and a "Service operational" badge that nothing measures.
2. **A component library's look.** Material-UI set the inputs, dialogs and icons. The overhaul is removing it, which leaves a gap the brand has to fill.
3. **A generic app mark.** A blue square with a white "P" could belong to any startup. Three auth screens show it yellow instead (design review C14).

Meanwhile Puente already has a real mark, the bridge, and Manage has never used it. And the best thing in the product isn't visual at all. It's the dashboard's honesty: "estimated", "Blocks exports / Needs repair / Fixable", "Nothing found, but not everything could be checked". The design review called it the best writing in the product.

So the identity comes from two things Puente already owns: **the bridge and the honesty.** Nothing gets added for decoration.

**The discipline to borrow** is that of public-service design systems such as the [GOV.UK Design System](https://design-system.service.gov.uk/): one typeface, colour kept for links, focus and status, and content written for someone reading in a hurry. We borrow the discipline, not the look. Their users are citizens filling in one form. Ours are coordinators who check hundreds of rows a week and answer for each one.

## The bridge is the crossing

*Puente* means bridge. The org says so on its own site: "We chose Puente as our name because in Spanish it means bridge."

In Manage, the bridge is literal. A record starts on one bank, a phone in a community with no signal. It crosses when the phone syncs. It lands on the other bank, here. Everything a coordinator needs to know about trusting it is about that crossing: when did it leave, when did it arrive, did it arrive whole.

That is why the mark and the signature are the same idea at two scales:

- **The arch** is the mark. It signs the product.
- **The provenance strip** is the crossing written out: *Collected 12 Aug · Synced 15 Aug*. The gap between those two dates is the span of the bridge for that record.

The metaphor stays in the artwork and the structure. It never goes into copy: no "bridging the gap", no "bridge to better data".

## The system

- **Mark:** Puente's bridge, the arch of six piers from the PUENTE logo, in one ink. Two lockups. The **full lockup** (PUENTE / DESARROLLO INTERNACIONAL over the arch) is redrawn from the master vector and used where there's room: the landing page, the sign-in brand column at `md` and up, emails, printed guides. The **arch mark** (the six piers and the span, no letters) is used at small sizes: the app shell corner, the favicon, the installed-app icon, and a future Collect icon. "Puente Manage" is set beside the arch in the UI typeface, as live text, never as artwork. The arch never gets a gradient, a shadow, a tile colour of its own, or a new drawing. See [logo concepts](CREATIVE_DIRECTION/logo-concepts.md).
- **Ink:** **Puente blue, blue-600 `#1b5fdb`** (5.67:1 on white). It is the only blue in the product, and it means one of two things: *this is Puente* (the mark, once per screen) or *you can act here* (primary action, links, the current nav item, the focus ring). Blue-500 `#3d80fc`, today's `semantic-color-primary`, retires from Manage: it fails text contrast at 3.69:1 and puts two blues side by side (review T5). In dark mode the ink follows `action-primary` (blue-400 `#70a1fc`, with `#161616` text on it at 7.06:1).
- **Paper:** neutrals carry everything else. Background `#f7f7f7`, surfaces white, text in three steps (`#161616`, `#464646`, `#6e6e6e`) and borders that separate without boxing. Depth comes from rules and borders, not shadows. A table is a list, not a stack of cards.
- **State colours:** green, amber and red appear only on a record's state and always with its word: **Complete**, **Missing fields**, **Possible duplicate**, **Needs review**, and the severities **Blocks exports**, **Needs repair**, **Fixable**. Yellow means warning and nothing else. Puente's website yellow (`#ffe680`) stays on puente-dr.org and, if Hope agrees, on outward pieces. It never appears in the product chrome, where it would read as a warning.
- **Type (proposed):** **Atkinson Hyperlegible Next** for everything, from page titles to table cells, and **Atkinson Hyperlegible Mono** for identifiers only. Both are OFL, both cover Spanish and Creole accents, and Next has verified tabular figures. It was designed by the Braille Institute for readers with low vision, the closest of the candidates to a coordinator reading a phone in sunlight. It also stays clear of the sector's faces (Inter, Roboto, Nunito Sans, Rubik). **Plus Jakarta Sans** is the fallback if the proof fails, and it also has verified tabular figures. Source Serif 4, dlite's body face, which Manage uses on the auth column and the landing page, retires from Manage. See the [font shortlist](REFERENCES/free-font-shortlist.md).
- **Mono rule:** mono is for identifiers only: record IDs, household IDs, cédulas, form field keys. Never prose, never counts, never "Showing 1–2 of 2". Identifiers are things you copy and compare character by character. Quantities are things you compare by size.
- **Figure rule:** every count uses tabular figures and sits right-aligned in its column. Every count states what it counts, out of what, and as of when: "2 of 2 records missing key fields", "Synced 69d ago". A sampled number says it is sampled.
- **Signature:** the provenance strip, on every record row (collapsed) and in the record inspector (expanded), always in this order: *Collected · Synced · account · community · Key fields n/8 · edited*. The sync ribbon is the same strip at organization scale. If it gets cut for space, the direction is gone.
- **Imagery:** the tool, with synthetic data and obviously fake names ("Ana Ejemplo", "Example Health Trust"). Never a photograph of a person in the data, blurred or not. Field photography only from Puente's own work, with consent, showing the work: a phone in a hand, a paper form, a road, never a face as texture.
- **Icons:** one small in-house SVG set, `currentColor`, `aria-hidden`, always next to a word. No emoji-glyph icons (today's ⊟ ✦ ⊞ ◇ in the nav, ⌁ ⏚ ◉ ⛨ on the landing page).
- **Motion:** almost none. A row hover, a drawer, a dialog. Nothing pulses. A pulse is a liveness claim, and a sampled number can't make one.
- **Voice:** a careful colleague at the next desk. What happened, why, what to do, then stop. Spanish in **usted**. See [voice](CREATIVE_DIRECTION/voice.md).
- **Line:** *Know what came back from the field.* Outward surfaces only.

## Neighbourhood check (December 9)

Checked from each peer's own site and stylesheet. Details and sources are in [peer tools](REFERENCES/peer-tools.md).

- **Blue is crowded.** KoboToolbox `#2094F3`, SurveyCTO `#047CC2`, ODK `#0A80A3`, DHIS2 `#0040A0` and CommCare's indigo `#3843D0` all lead with blue. Ona's orange is the only warm brand.
- **DHIS2 is the nearest collision.** Its site blue sits at about 216°; Puente blue sits at about 219°. Don't darken Puente blue toward navy for a "serious" variant, because that is DHIS2.
- **Marks to avoid:** check marks (Kobo, SurveyCTO), diamonds and stacked layers (DHIS2, ODK), overlapping circles (Ona). Nobody uses an arch or a bridge.
- **Type:** the sector uses Inter, Roboto, Nunito Sans, HK Grotesk and Rubik. Atkinson Hyperlegible and Plus Jakarta Sans are both clear.
- **Copy:** every homepage chases "anywhere", "offline", "impact", "every data point". A specific claim stands out by being specific.

Conclusion: Puente blue is right for Puente's own users and wrong as the thing that makes Puente recognizable. Recognition comes from the arch, the provenance strip and the voice.

## Ledger

| Choice | Source | Call |
|---|---|---|
| Name: Puente Manage | Hope, Dec 9 | Keep: never translated, also in `spa` and `hat` |
| Partner organizations as first audience | Hope, Dec 9 | Keep |
| Blue "P" tile mark | AppShell, login, landing | Retire: the bridge replaces it |
| Yellow "P" on register, verify, reset | Design review C14 | Retire |
| Bridge logo (PUENTE / DESARROLLO INTERNACIONAL over the arch) | puente-dr.org | Keep: Manage's mark, in one ink; arch-only at small sizes |
| Puente blue | Hope, Dec 9; dlite 0.4.0 | Keep: blue-600 `#1b5fdb` is the one ink |
| Blue-500 `#3d80fc` as brand primary | dlite `semantic-color-primary` | Retire from Manage: fails contrast, second blue (T5) |
| Website yellow `#ffe680` | puente-dr.org stylesheets | Change: outward pieces only, if Hope agrees; never in the product |
| dlite as the token source | Hope, Dec 9 | Keep: change tokens to fit this direction, not the reverse |
| Plus Jakarta Sans | dlite `font-heading` | Change: fallback, pending the Atkinson proof |
| Atkinson Hyperlegible Next + Mono | Font check, Dec 9 | Proposed: the whole type system |
| Source Serif 4 | dlite `font-body`; auth column, landing | Retire from Manage |
| Source Code Pro | dlite `font-mono` | Change: Atkinson Mono takes identifiers, if the proof holds |
| Records instrument, trust as north star | design-direction.md §1–2 | Keep: this is the brand's argument |
| Provenance strip and sync ribbon | design-direction.md §4, §11 | Keep: the signature |
| Dashboard trust language | Design review, "What works" | Keep: the voice model |
| "Good morning, {{name}}" greeting | design-direction.md §11.3 | Retire |
| Pulsing dot, colour-by-index form dots | design-direction.md §11.3 | Retire |
| `saas-landing` catalog (template copy, pricing) | `public/locales/*/saas-landing.json` | Retire: delete the namespace |
| "Field-grade data collection, built for the last mile" | Landing hero | Change: jargon, and it fails the swap test |
| Invented figures in landing mocks, "Service operational" | Landing page | Change: synthetic and obviously fake, no live-status claim |
| "Less software. More fieldwork." | Landing CTA band | Keep |
| "One workflow, three people" | Landing | Keep: it explains two apps without a diagram |
| "Humanitarian data platform" eyebrow | Landing | Change, Hope's call: puente-dr.org says development, and humanitarian suggests emergency response |
| Login line "The clinic ran in a school courtyard…" | Login, PR 4 (X20) | Keep: no attribution |
| Nav as page names (Dashboard, Form Manager, Data Curation…) | Overhaul PR 2 (X6) | Keep the rule: nav label = page title |
| "Marketplace" / "Mercado" / "Mache" | Nav, page title | Change: proposed "Form library". It's free templates, and a nonprofit tool shouldn't sound like a shop |
| tú in Spanish | Design review glossary | Change: usted (Hope, Dec 9) |
| Glossary: Sign in, Record, Organization, Delete vs Remove, sentence case | Design review, Part 3 | Keep |
| Material-UI | Overhaul plan | Retire: in progress |
| Emoji-glyph icons | AppShell, landing | Retire: one SVG set |
| Photos of people in the data | design-direction.md §9 | Retire, permanently |
| Gradients behind auth cards | Design review C4 | Retire |
| BUSL 1.1, "source-available" | `LICENSE` | Keep: Change Date June 5, 2029 → Apache 2.0 |

## Next

1. **Get the master vector** of the bridge logo and Puente's rules for it. Redraw the arch-only mark from it, not from the PNG.
2. **Proof the arch mark** at 16, 24, 32 and 48 px, in blue-600 on white and knocked out of blue-600, on a low-end Android phone and an old laptop. If the six piers fill in at 16 px, draw a 16 px version with fewer piers. This is the one place the drawing may change.
3. **Proof the type.** Build one page (the dashboard with the sync ribbon, the needs-attention queue and one provenance strip) in Atkinson Hyperlegible Next and in Plus Jakarta Sans, in all three languages. Look at both on the same phone outdoors. Hope picks.
4. **Change the tokens in dlite to match**, in one release: `font-heading` and `font-body` to the chosen face, `font-mono` to its mono, `semantic-color-primary` to blue-600 for Puente. Bump Manage and check Collect and the website, which use the same package.
5. **Rewrite the Spanish catalog in usted**, and decide whether Collect follows (a store release). Then send `spa` and every new `hat` string for native review.
6. **Confirm the open calls** listed in the [README](README.md): the category word, the line, the website yellow, "Form library".
7. **Rebuild the vision page** with the real mark once it is redrawn, and plan the Manage rebuild from this brief: sign-in, shell, dashboard and record inspector first.
