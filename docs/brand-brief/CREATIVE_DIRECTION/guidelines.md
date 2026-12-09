# First-round guidelines

**Recommended for the rebuild:** the bridge in one ink, Puente blue as the only blue, neutral paper, Atkinson Hyperlegible Next (with Plus Jakarta Sans as the fallback if the proof fails), the provenance strip on every record. None of it is final until the proofs in [the vision's Next list](../BRAND_VISION.md#next) are done. The rules below sit on top of the [design direction](../../design-direction.md) and the WCAG 2.2 AA gate from the overhaul, never in place of them.

| Application | Treatment | Use |
| --- | --- | --- |
| Sign-in, register, verify, reset | Full lockup in the brand column at `md` and up; arch mark in a 56 px header below `md`; one column on phones | First contact. Phone number or email first. Language switcher on the page. No testimonial attribution |
| App shell | Arch mark, "Puente Manage", the organization's name. Nav as a drawer below `lg` | The one place blue appears without being an action |
| Dashboard | Sync ribbon at the top, needs-attention queue as the focal point, coverage beside it, totals in a footer | Opens on the work. No greeting, no chart, no KPI tiles |
| Records (curation, Form Manager) | Provenance strip on each row; three densities (40, 48 and 56 px); needs-attention sort first | The row is the atom |
| Record inspector | Strip expanded; edits show who and when | Correcting field data should feel deliberate |
| Export | File name `puente-{organization}-{form}-{from}-{to}.csv` | The only place Puente signs outside the app. A proposal: it changes the export path, so check the aggregator and its consumers first |
| Landing page `/` | Full lockup, the line, "One workflow, three people", screenshots with synthetic data | Manage's front door; the only place in this repo that may sell |

## Type

| Role | Face (proposed) | Size and weight | Notes |
| --- | --- | --- | --- |
| Page title | Atkinson Hyperlegible Next | `font-size-800` (1.875 rem), 700 | One per page; same words as the nav item |
| Section label | Atkinson Hyperlegible Next | `font-size-200` (0.75 rem), 600, uppercase, `letter-spacing-wider` | `text-tertiary`; it must still read as a label |
| Body, cells | Atkinson Hyperlegible Next | `font-size-400` (1 rem), 400 | Inputs at least 16 px on touch so iOS doesn't zoom |
| Counts | Atkinson Hyperlegible Next | as body, 600, `tabular-nums`, right-aligned | Weight and colour make the hierarchy, not size |
| Identifiers | Atkinson Hyperlegible Mono | `font-size-300` (0.875 rem), 400 | Record IDs, household IDs, cédulas, field keys only |

Headings use weight and space, not a size ramp. Two sizes on a table screen is usually enough.

## Colour

See [colour palette](color-palette.md). The short version: blue-600 signs and acts, neutrals carry the rest, and green, amber and red only mark a record's state, always with its word.

## Space and density

- Spacing comes from the dlite scale only.
- Three table densities, the user's choice, remembered: Condensed 40 px, Regular 48 px, Relaxed 56 px rows.
- Touch targets: 24 px minimum everywhere (WCAG 2.5.8), 44 px for primary actions on touch screens.
- Borders separate; cards don't nest inside cards. A bordered table inside a bordered card wastes about 50 px at tablet width (review C6).

## Proof before adopting

- **Mark:** the arch at 16, 24, 32 and 48 px, blue on white and white on blue, on a low-end Android phone and an old laptop. Check the gaps between the piers stay open.
- **Type:** the dashboard page in Atkinson and in Plus Jakarta Sans, in English, Spanish and Creole, at 375 and 1440 px. Look at both outdoors on the same phone. Check the Spanish sync ribbon doesn't wrap one word per line (review C19).
- **Colour:** run the dlite contrast gate after any token change; both modes.
- **Strings:** usted throughout `spa`; native review of `hat` before Haitian staff see it.

## Screenshots and demos

Synthetic data only, with obviously fake names (Ana Ejemplo, Example Health Trust). No real records, names, places or household IDs, blurred or not. Every screenshot spec says so.
