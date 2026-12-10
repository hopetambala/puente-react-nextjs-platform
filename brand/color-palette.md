# Colour palette

**Yellow and black at the door, paper at the desk, blue to act.** Brand colours come from puente-dr.org's stylesheets; everything else is dlite 0.4.0 (Puente brand). Contrast ratios are against white `#ffffff` unless noted. Where the proposal differs from what ships today, the change goes into dlite, not into a Manage override.

## Brand: the door

| Role | Proposed token | Hex | Contrast | Use |
|---|---|---|---|---|
| Puente yellow | `brand-field` (new, Puente only) | `#ffe680` (yellow-200) | `#000` on it 16.88:1; `#161616` 14.55:1 | Full-width fields at the door: sign-in column, landing bands, empty-state panels, email headers, the app icon's square |
| Puente black | `brand-ink` (new, Puente only) | `#000000` on yellow; `#161616` elsewhere | 16.88:1 on yellow | The mark, door headings in bold capitals |

Yellow is a field, never a detail. It never appears at badge size, inside a table, behind data, or next to a warning badge. In dark mode the door keeps its yellow field with black ink: it is Puente's colour, not a theme colour.

## Action: both sides

| Role | Token | Hex | Contrast | Use |
|---|---|---|---|---|
| Puente blue | `action-primary` | `#1b5fdb` (blue-600) | 5.67:1 on white, 5.29:1 on `#f7f7f7`, 4.55:1 on yellow | Primary buttons, links, current nav item, focus ring |
| Hover | `action-primary-hover` | `#0a46b6` (blue-700) | 8.19:1 | Hover only |
| Pressed | `action-primary-active` | `#043393` (blue-800) | 11.05:1 | Pressed only |
| Dark mode | `action-primary` (dark) | `#70a1fc` (blue-400) | 7.06:1 with `#161616` text on it | As above |
| Retired | `semantic-color-primary` | `#3d80fc` (blue-500) | 3.69:1 with white, fails | Leaves Manage. puente-dr.org's blue bands should move to blue-600 too |

Blue means *you can act here*. If blue shows up as decoration, a chart series or an info badge, it is wrong. `feedback-info` is blue-600 today, so an info message reads as a link; give info a neutral surface with an icon and a word instead.

## Paper: the desk

| Role | Token | Hex | Contrast | Use |
|---|---|---|---|---|
| Page | `background` | `#f7f7f7` | — | Behind everything (also the website's `$off-white`) |
| Surface | `surface-base`, `surface-raised` | `#ffffff` | — | Tables, panels, the record inspector |
| Text 1 | `text-primary` | `#161616` | 18.1:1 | Body, values, counts |
| Text 2 | `text-secondary` | `#464646` | 9.44:1 | Labels, subtitles, "quiet 18 days" |
| Text 3 | `text-tertiary` | `#6e6e6e` | 5.10:1 (4.76:1 on `#f7f7f7`) | Small uppercase section labels and metadata only |
| Rule | `border`, `border-subtle` | `#d4d4d4`, `#e9e9e9` | decorative | Row rules, panel edges |
| Control edge | `border-control` | `#6e6e6e` | 5.10:1 | Inputs, checkboxes, radios. Review T3 suggests a lighter primitive near `#858585`; still open |

Depth is a border, not a shadow. Shadows only on things that float: dialogs, sheets, menus.

## State: the desk only

Always a word with the colour. Warning badges also carry an icon, so they never read as a scrap of brand yellow.

| State or severity | Token pair | Hex (fg on bg) | Words |
|---|---|---|---|
| Complete / passes | `feedback-success-fg` on `-bg` | `#006210` on `#e7f1cb` (6.48:1) | Complete · Nothing needs attention |
| Warning / fixable | `feedback-warning-fg` on `-bg` | `#623e00` on `#faefc5` (8.25:1) | Missing fields · Fixable · Possible duplicate |
| Danger / blocking | `feedback-danger-fg` on `-bg` | `#bf3813` on `#fbe8e1` (4.68:1) | Blocks exports · Needs repair · No sync in over three days |
| Needs review | neutral | `#464646` on `#e9e9e9` (7.77:1) | Needs review |

**The one collision to manage.** Brand yellow `#ffe680` and the warning background `#faefc5` are close in lightness (1.08:1). They stay apart by size and place: brand yellow is a field at the door, warning is a small badge with a word and an icon at the desk. If a screen ever needs both, the warning moves to text with an icon on paper.

## Avoid

- A navy Puente blue for a "serious" variant: that is DHIS2's `#0040A0`.
- Cyan and sky blues (Kobo, SurveyCTO, ODK), indigo (CommCare), orange (Ona).
- Green as a brand colour: the spreadsheets own it, and it would collide with *Complete*.
- Yellow text on white (1.24:1) or white text on yellow.
- Gradients of any kind.
