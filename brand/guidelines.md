# First-round guidelines

**Recommended for the rebuild:** yellow at the door, paper at the desk. Puente's yellow, the black bridge, bold capitals and illustrations where people arrive; neutral paper where they work; Puente blue for every action; Atkinson Hyperlegible Next (Plus Jakarta Sans as the fallback); the provenance strip on every record. None of it is final until the proofs in [the vision's Next list](BRAND_VISION.md#next) are done. The rules below sit on top of the [design direction](../docs/design-direction.md) and the WCAG 2.2 AA gate from the overhaul, never in place of them.

| Application | Treatment | Use |
| --- | --- | --- |
| Sign-in, register, verify, reset | **Door.** Yellow column with the black full lockup, a capital heading and one illustration in its own white frame ([door-sign-in.svg](illustrations/door-sign-in.svg)) at `md` and up; a yellow 56 px header with the black arch below `md`; the form on white | First contact. Phone number or email first. Language switcher on the page. No testimonial attribution |
| App shell | Black arch on a yellow square, "Puente Manage", the organization's name. Nav as a drawer below `lg` | The one place yellow appears at the desk |
| Empty states, 404, onboarding | **Door inside the app.** A pale panel with one illustration ([empty-no-records.svg](illustrations/empty-no-records.svg)), a capital heading of a few words, a plain sentence, one blue action | "NO RECORDS YET. Records appear here when field staff sync from the mobile app." |
| Dashboard | Sync ribbon at the top, needs-attention queue as the focal point, coverage beside it, totals in a footer | Opens on the work. No greeting, no chart, no KPI tiles |
| Records (curation, Form Manager) | Provenance strip on each row; three densities (40, 48 and 56 px); needs-attention sort first | The row is the atom |
| Record inspector | Strip expanded; edits show who and when | Correcting field data should feel deliberate |
| Export | File name `puente-{organization}-{form}-{from}-{to}.csv` | The only place Puente signs outside the app. A proposal: it changes the export path, so check the aggregator and its consumers first |
| Landing page `/` | **Door.** Yellow bands, the black lockup, capital headings, new scenes in Puente's illustration style, screenshots with synthetic data | Manage's front door. It should feel like a page of puente-dr.org. The only place in this repo that may sell |

## Type

| Role | Face (proposed) | Size and weight | Notes |
| --- | --- | --- | --- |
| Door heading | Atkinson Hyperlegible Next | `font-size-900` (2.25 rem), 700, uppercase | A few words only, black on yellow or white. Never at the desk |
| Page title | Atkinson Hyperlegible Next | `font-size-800` (1.875 rem), 700, sentence case | One per page; same words as the nav item |
| Section label | Atkinson Hyperlegible Next | `font-size-200` (0.75 rem), 600, uppercase, `letter-spacing-wider` | `text-tertiary`; it must still read as a label |
| Body, cells | Atkinson Hyperlegible Next | `font-size-400` (1 rem), 400 | Inputs at least 16 px on touch so iOS doesn't zoom |
| Counts | Atkinson Hyperlegible Next | as body, 600, `tabular-nums`, right-aligned | Weight and colour make the hierarchy, not size |
| Identifiers | Atkinson Hyperlegible Mono | `font-size-300` (0.875 rem), 400 | Record IDs, household IDs, cédulas, field keys only |

Headings use weight and space, not a size ramp. Two sizes on a table screen is usually enough.

## Colour

See [colour palette](color-palette.md). The short version: yellow and black are Puente and live at the door; blue-600 is for acting, everywhere; neutrals carry the desk; green, amber and red only mark a record's state, always with its word.

## Space and density

- Spacing comes from the dlite scale only.
- Three table densities, the user's choice, remembered: Condensed 40 px, Regular 48 px, Relaxed 56 px rows.
- Touch targets: 24 px minimum everywhere (WCAG 2.5.8), 44 px for primary actions on touch screens.
- Borders separate; cards don't nest inside cards. A bordered table inside a bordered card wastes about 50 px at tablet width (review C6).

## Proof before adopting

- **Mark:** the black arch on a yellow square at 16, 24, 32 and 48 px, on a low-end Android phone and an old laptop. Check the gaps between the piers stay open.
- **Door:** the sign-in screen with the yellow column, at 375 and 1440 px, in three languages, before anything else is built.
- **Type:** the dashboard page in Atkinson and in Plus Jakarta Sans, in English, Spanish and Creole, at 375 and 1440 px. Look at both outdoors on the same phone. Check the Spanish sync ribbon doesn't wrap one word per line (review C19).
- **Colour:** run the dlite contrast gate after any token change; both modes.
- **Strings:** usted throughout `spa`; native review of `hat` before Haitian staff see it.

## Screenshots and demos

Synthetic data only, with obviously fake names (Ana Ejemplo, Example Health Trust). No real records, names, places or household IDs, blurred or not. Every screenshot spec says so.
