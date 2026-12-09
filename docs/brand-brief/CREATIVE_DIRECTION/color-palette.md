# Colour palette

**One ink, neutral paper, state colours that always come with a word.** Values are dlite 0.4.0 primitives (Puente brand). Contrast ratios are computed against white `#ffffff` unless noted. Where the proposal differs from what Manage ships today, the token change goes into dlite, not into a Manage override.

## The ink

| Role | Token today | Proposed | Hex | Contrast | Use |
|---|---|---|---|---|---|
| Puente blue | `action-primary` | same; also `semantic-color-primary` for Puente | `#1b5fdb` (blue-600) | 5.67:1 (5.29:1 on `#f7f7f7`) | The mark, primary actions, links, current nav item, focus ring |
| Ink, hover | `action-primary-hover` | same | `#0a46b6` (blue-700) | 8.19:1 | Hover only |
| Ink, pressed | `action-primary-active` | same | `#043393` (blue-800) | 11.05:1 | Pressed only |
| Ink, dark mode | `action-primary` (dark) | same | `#70a1fc` (blue-400) | 7.06:1 with `#161616` text on it | As above, in dark mode |
| Retired | `semantic-color-primary` | — | `#3d80fc` (blue-500) | 3.69:1, fails | Leaves Manage. puente-dr.org decides for itself |

Blue means *this is Puente* or *you can act here*. If blue shows up anywhere else on a screen (a chart series, a decorative rule, an info badge), it is wrong. `feedback-info` is blue-600 today, so an info message reads as a link; use a neutral surface with an icon and a word instead, or give info its own hue in dlite.

## Paper

| Role | Token | Hex | Contrast | Use |
|---|---|---|---|---|
| Page | `background` | `#f7f7f7` | — | Behind everything |
| Surface | `surface-base`, `surface-raised` | `#ffffff` | — | Tables, panels, the record inspector |
| Text 1 | `text-primary` | `#161616` | 18.1:1 | Body, values, counts |
| Text 2 | `text-secondary` | `#464646` | 9.44:1 | Labels, subtitles, "quiet 18 days" |
| Text 3 | `text-tertiary` | `#6e6e6e` | 5.10:1 (4.76:1 on `#f7f7f7`) | Small uppercase section labels and metadata only |
| Rule | `border`, `border-subtle` | `#d4d4d4`, `#e9e9e9` | decorative | Row rules, panel edges |
| Control edge | `border-control` | `#6e6e6e` | 5.10:1 | Inputs, checkboxes, radios (3:1 needed). Review T3 suggests a lighter primitive near `#858585`; still open |

Depth is a border, not a shadow. Shadows only on things that float: dialogs, sheets, menus.

## State

Always a word with the colour. Never a dot alone, never a colour alone.

| State or severity | Token pair | Hex (fg on bg) | Words |
|---|---|---|---|
| Complete / passes | `feedback-success-fg` on `-bg` | `#006210` on `#e7f1cb` (6.48:1) | Complete · Nothing needs attention |
| Warning / fixable | `feedback-warning-fg` on `-bg` | `#623e00` on `#faefc5` (8.25:1) | Missing fields · Fixable · Possible duplicate |
| Danger / blocking | `feedback-danger-fg` on `-bg` | `#bf3813` on `#fbe8e1` (4.68:1) | Blocks exports · Needs repair · No sync in over three days |
| Needs review | neutral | `#464646` on `#e9e9e9` (7.77:1) | Needs review |

Yellow is warning and nothing else inside Manage.

## Outward only

| Colour | Hex | Where | Status |
|---|---|---|---|
| Puente website yellow | `#ffe680` (yellow-200) | puente-dr.org today; proposed for the landing page and printed guides as a ground behind the one-ink mark | Hope's call. `#161616` on it is 14.55:1; Puente blue on it is 4.55:1, just enough for text, fine for the mark |

Nobody in the peer set uses yellow (see [peer tools](../REFERENCES/peer-tools.md)), which is why it is worth keeping somewhere. It stays out of the product because there it already means *warning*.

## Avoid

- A darker, navy Puente blue for a "serious" variant: that is DHIS2's `#0040A0`.
- Cyan and sky blues: Kobo, SurveyCTO, ODK.
- Indigo or periwinkle: CommCare.
- Orange as a brand colour: Ona.
- Green as a brand colour: the spreadsheet incumbents, and it would collide with *Complete*.
- Gradients of any kind.
